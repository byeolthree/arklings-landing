-- 창작자의 「내 작품」(티켓 010 바로잡기): 작품·회차 올리기와 배포함·성적판·조정 기록·수요 알아보기의 주인을 창작자로 바꾼다.
-- 0059 다음에 실행한다. 기존 자료를 지우지 않는다. 여러 번 실행해도 안전하다. (0058을 다시 실행했다면 이 파일도 다시 실행한다)
--
-- 규칙 요약
--   · 1차 창작은 아클링스가 공인한 크리에이터만 한다(2026-12-25 아키텍터). 공인은 운영자가 정하고(admin_set_creator), 본인은 바꿀 수 없다.
--     공인하지 않은 회원은 작품·회차·수요 소개 페이지를 만들 수 없다. 운영자 계정은 공인한 것으로 본다.
--   · 작품의 주인은 story_works.author_id다. 작가는 자기 작품과 회차·본문만 만들고 고친다. 남의 것은 읽지도 쓰지도 못한다(공개된 것은 지금처럼 누구나 읽는다).
--   · 작품도 회차도 운영자의 승인을 받아 공개한다. 승인하지 않으면 이유가 작가에게 전달된다.
--     공개된 회차를 고치면 고친 글은 따로 두었다가(story_episode_edits) 승인한 뒤에 바뀐다. 그동안 독자는 전에 승인한 글을 본다.
--     승인받은 것을 작가가 숨겼다가 그대로 다시 여는 것은 직접 한다. 운영자가 숨긴 작품·회차는 다시 승인을 받아야 열린다.
--   · 배포함·성적판·조정 기록은 작품의 작가만, 수요 알아보기는 만든 사람(mkt_demands.owner_id)만 읽고 쓴다. 운영자도 남의 것은 앱에서 못 본다.
--   · 프로필 링크 페이지(/links/<끝 글자>)는 창작자마다 하나다.

-- 0) 회원 등급: 사람마다 받은 등급을 한 줄씩 둔다. 지금은 공인한 크리에이터 하나뿐이고, 등급이 늘면 아래 grade 허용 값에 더한다 --------------
create table if not exists public.member_grades (
  user_id     uuid not null references auth.users(id) on delete cascade,
  grade       text not null check (grade in ('certified_creator')),
  granted_at  timestamptz not null default now(),
  granted_by  uuid references auth.users(id) on delete set null,
  primary key (user_id, grade)
);
alter table public.member_grades enable row level security;
revoke all on public.member_grades from anon, authenticated;
grant select on public.member_grades to authenticated;      -- 쓰기 권한은 아무에게도 없다. 아래 함수로만 바뀐다
drop policy if exists "member_grades read" on public.member_grades;
create policy "member_grades read" on public.member_grades for select to authenticated
  using (user_id = (select auth.uid()) or (select public.app_is_admin()));

create or replace function public.is_certified_creator() returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_email_confirmed() and (public.app_is_admin() or exists (
    select 1 from public.member_grades g where g.user_id = (select auth.uid()) and g.grade = 'certified_creator'))
$$;
revoke all on function public.is_certified_creator() from public, anon;
grant execute on function public.is_certified_creator() to authenticated;

create or replace function public.admin_set_creator(p_user uuid, p_on boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.app_is_admin() then raise exception 'permission denied'; end if;
  if p_on then
    insert into public.member_grades (user_id, grade, granted_by) values (p_user, 'certified_creator', (select auth.uid())) on conflict do nothing;
  else
    delete from public.member_grades where user_id = p_user and grade = 'certified_creator';
  end if;
  if found then
    insert into public.admin_audit (admin_id, target_table, target_id, action, detail)
    values ((select auth.uid()), 'member_grades', p_user::text, case when p_on then 'grant' else 'revoke' end, jsonb_build_object('grade', 'certified_creator'));
  end if;
end $$;
revoke all on function public.admin_set_creator(uuid, boolean) from public, anon;
grant execute on function public.admin_set_creator(uuid, boolean) to authenticated;

-- 작가 본인인가(0039). 공인이 풀리면 자기 작품이라도 고치거나 배포할 수 없다. 표지 올리기(0044)와 배포·성적도 모두 이 함수를 거친다
create or replace function public.story_is_author(p_work_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_certified_creator() and exists (select 1 from public.story_works w where w.id = p_work_id and w.author_id = (select auth.uid()))
$$;
revoke all on function public.story_is_author(uuid) from public;
grant execute on function public.story_is_author(uuid) to anon, authenticated;

-- 1) 작품: 한 줄 소개와 승인 -------------------------------------------------------------------------
alter table public.story_works add column if not exists tagline text not null default '' check (char_length(tagline) <= 100 and tagline !~ '[\u0001-\u001f\u007f<>]');
alter table public.story_works add column if not exists open_approved_at timestamptz;       -- 운영자가 공개를 승인한 때
alter table public.story_works add column if not exists review_requested_at timestamptz;    -- 작가가 승인을 신청한 때(처리하면 비운다)
alter table public.story_works add column if not exists review_note text not null default '' check (char_length(review_note) <= 500);  -- 승인하지 않은 이유(공개된 작품에서는 늘 비어 있다)

create or replace function public.story_works_author_guard() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null or public.app_is_admin() then
    if new.is_published then
      new.open_approved_at := coalesce(new.open_approved_at, now());
      new.review_requested_at := null;
      new.review_note := '';
    elsif tg_op = 'UPDATE' and old.is_published and uid is not null and new.author_id is distinct from uid then
      new.open_approved_at := null;                                   -- 운영자가 남의 작품을 숨겼다: 다시 승인을 받아야 열린다
    end if;
    return new;
  end if;

  if tg_op = 'INSERT' then
    if (select count(*) from public.story_works where author_id = uid) >= 30 then raise exception 'too_many_works'; end if;
    new.author_id := uid;
    new.is_published := false;
    new.open_approved_at := null;
    new.review_requested_at := null;
    new.review_note := '';
    new.sort_order := 0;
    new.teaser_video_path := null;
    new.cover_path := null;
    return new;
  end if;

  -- 작가가 고칠 수 없는 칸은 원래 값으로 둔다
  new.id := old.id;
  new.author_id := old.author_id;
  new.created_at := old.created_at;
  new.sort_order := old.sort_order;
  new.teaser_video_path := old.teaser_video_path;
  new.open_approved_at := old.open_approved_at;
  new.review_note := old.review_note;
  if new.cover_path is distinct from old.cover_path and new.cover_path is not null and new.cover_path not like old.id::text || '/%' then
    raise exception 'bad_cover_path';
  end if;
  if new.is_published and old.open_approved_at is null then raise exception 'not_approved'; end if;
  if old.open_approved_at is not null then
    new.review_requested_at := null;
  elsif new.review_requested_at is distinct from old.review_requested_at and new.review_requested_at is not null then
    if not exists (select 1 from public.story_episodes e where e.work_id = old.id and (e.is_published or e.review_requested_at is not null) and e.paragraph_count > 0) then
      raise exception 'no_episode';
    end if;
    new.review_requested_at := now();                                 -- 다시 신청하면 시각이 바뀌어, 운영자가 전에 본 내용으로 승인할 수 없다
    new.review_note := '';
  end if;
  return new;
end $$;
revoke all on function public.story_works_author_guard() from public, anon, authenticated;
drop trigger if exists story_works_author_trg on public.story_works;
create trigger story_works_author_trg before insert or update on public.story_works
  for each row execute function public.story_works_author_guard();

-- 이미 열려 있는 작품은 승인을 받은 것으로 둔다
update public.story_works set open_approved_at = coalesce(first_published_at, now()) where is_published and open_approved_at is null;

-- 2) 작가가 직접 쓰는 규칙(운영자 규칙은 0039·0040 그대로 둔다) -----------------------------------------------------------
create or replace function public.story_is_episode_author(p_episode_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.story_episodes e where e.id = p_episode_id and public.story_is_author(e.work_id))
$$;
revoke all on function public.story_is_episode_author(uuid) from public, anon;
grant execute on function public.story_is_episode_author(uuid) to authenticated;

drop policy if exists "story_works insert author" on public.story_works;
create policy "story_works insert author" on public.story_works
  for insert to authenticated
  with check (author_id = (select auth.uid()) and (select public.is_certified_creator()));
drop policy if exists "story_works update author" on public.story_works;
create policy "story_works update author" on public.story_works
  for update to authenticated
  using (author_id = (select auth.uid()) and (select public.is_certified_creator()))
  with check (author_id = (select auth.uid()));

drop policy if exists "story_episodes insert author" on public.story_episodes;
create policy "story_episodes insert author" on public.story_episodes
  for insert to authenticated
  with check (public.story_is_author(work_id) and (select public.is_certified_creator()));
drop policy if exists "story_episodes update author" on public.story_episodes;
create policy "story_episodes update author" on public.story_episodes
  for update to authenticated
  using (public.story_is_author(work_id)) with check (public.story_is_author(work_id));

drop policy if exists "story_paragraphs write author" on public.story_paragraphs;
create policy "story_paragraphs write author" on public.story_paragraphs
  for all to authenticated
  using (public.story_is_episode_author(episode_id) and (select public.is_certified_creator()))
  with check (public.story_is_episode_author(episode_id) and (select public.is_certified_creator()));

drop policy if exists "story_work_nations write author" on public.story_work_nations;
create policy "story_work_nations write author" on public.story_work_nations
  for all to authenticated
  using (public.story_is_author(work_id) and (select public.is_certified_creator()))
  with check (public.story_is_author(work_id) and (select public.is_certified_creator()));

-- 2-1) 회차 승인 ---------------------------------------------------------------------------------------------
-- 아래 세 칸은 앱에 쓰기 권한을 주지 않는다(0039가 열 단위로 준 것만 쓴다). 함수로만 바뀐다
alter table public.story_episodes add column if not exists approved_at timestamptz;           -- 운영자가 공개를 승인한 때. 숨긴 뒤 글을 고치면 비워진다
alter table public.story_episodes add column if not exists review_requested_at timestamptz;   -- 작가가 승인을 신청한 때
alter table public.story_episodes add column if not exists review_note text not null default '' check (char_length(review_note) <= 500);

-- 공개된 회차에서 고친 글. 승인하면 회차에 옮기고 지운다
create table if not exists public.story_episode_edits (
  episode_id    uuid primary key references public.story_episodes(id) on delete cascade,
  title         text not null check (char_length(title) between 1 and 80 and title !~ '[\u0001-\u001f\u007f<>]'),
  access        text not null check (access in ('free', 'pass')),
  paragraphs    text[] not null check (cardinality(paragraphs) between 1 and 2000),
  requested_at  timestamptz,                                                                   -- 비어 있으면 돌려보낸 것이다
  note          text not null default '' check (char_length(note) <= 500)
);
alter table public.story_episode_edits enable row level security;
revoke all on public.story_episode_edits from anon, authenticated;
grant select, delete on public.story_episode_edits to authenticated;
drop policy if exists "story_episode_edits read" on public.story_episode_edits;
create policy "story_episode_edits read" on public.story_episode_edits for select to authenticated
  using ((select public.app_is_admin()) or public.story_is_episode_author(episode_id));
drop policy if exists "story_episode_edits delete author" on public.story_episode_edits;
create policy "story_episode_edits delete author" on public.story_episode_edits for delete to authenticated
  using (public.story_is_episode_author(episode_id));

create or replace function public.story_episodes_author_guard() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null or public.app_is_admin() then
    if new.is_published then
      new.approved_at := coalesce(new.approved_at, now());
      new.review_requested_at := null;
      new.review_note := '';
    elsif tg_op = 'UPDATE' and old.is_published and uid is not null
      and not exists (select 1 from public.story_works w where w.id = new.work_id and w.author_id = uid) then
      new.approved_at := null;                                        -- 운영자가 남의 회차를 숨겼다: 다시 승인을 받아야 열린다
    end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.is_published then raise exception 'not_approved'; end if;
    return new;
  end if;
  if (new.title, new.intro, new.access, new.episode_no) is distinct from (old.title, old.intro, old.access, old.episode_no) then
    if old.is_published then raise exception 'episode_is_public'; end if;
    new.approved_at := null;
    new.review_requested_at := null;
  end if;
  if new.is_published and not old.is_published and new.approved_at is null then raise exception 'not_approved'; end if;
  return new;
end $$;
revoke all on function public.story_episodes_author_guard() from public, anon, authenticated;
-- 이름 순서로 도니 0039의 story_episodes_before_trg보다 먼저 돈다
drop trigger if exists story_episodes_author_trg on public.story_episodes;

-- 이미 공개된 회차는 승인을 받은 것으로 둔다
update public.story_episodes set approved_at = coalesce(published_at, now()) where is_published and approved_at is null;
create trigger story_episodes_author_trg before insert or update on public.story_episodes
  for each row execute function public.story_episodes_author_guard();

create or replace function public.story_paragraphs_author_guard() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare ep uuid := case when tg_op = 'DELETE' then old.episode_id else new.episode_id end;
begin
  if (select auth.uid()) is not null and not public.app_is_admin() and not (tg_op = 'UPDATE' and new is not distinct from old) then
    if exists (select 1 from public.story_episodes e where e.id = ep and e.is_published) then raise exception 'episode_is_public'; end if;
    update public.story_episodes set approved_at = null, review_requested_at = null
     where id = ep and (approved_at is not null or review_requested_at is not null);          -- 글이 바뀌면 승인도 신청도 처음부터다
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
revoke all on function public.story_paragraphs_author_guard() from public, anon, authenticated;
drop trigger if exists story_paragraphs_author_trg on public.story_paragraphs;
create trigger story_paragraphs_author_trg before insert or update or delete on public.story_paragraphs
  for each row execute function public.story_paragraphs_author_guard();

-- 아직 공개 전인 작품에서 신청한 회차가 하나도 남지 않으면 작품 신청도 거둔다
create or replace function public.story_episodes_unrequest() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.review_requested_at is not null and new.review_requested_at is null and not new.is_published then
    update public.story_works w set review_requested_at = null
     where w.id = new.work_id and w.review_requested_at is not null
       and not exists (select 1 from public.story_episodes e where e.work_id = w.id and (e.is_published or e.review_requested_at is not null));
  end if;
  return null;
end $$;
revoke all on function public.story_episodes_unrequest() from public, anon, authenticated;
drop trigger if exists story_episodes_unrequest_trg on public.story_episodes;
create trigger story_episodes_unrequest_trg after update of review_requested_at, approved_at, title, access on public.story_episodes
  for each row execute function public.story_episodes_unrequest();

create or replace function public._story_notify_admins(p_body text) returns void
language sql security definer set search_path = ''
as $$ select public._notify(a.user_id, 'story_review', '/admin/stories', p_body) from public.admins a $$;
revoke all on function public._story_notify_admins(text) from public, anon, authenticated;

-- 작가: 회차 공개 신청. 작품이 아직 승인 전이면 작품도 함께 신청한다. 돌려주는 값: published(바로 공개됨) / asked(신청함)
create or replace function public.story_request_review(p_episode uuid) returns text
language plpgsql security definer set search_path = ''
as $$
declare e public.story_episodes; w public.story_works; direct boolean := public.app_is_admin();
begin
  select * into e from public.story_episodes where id = p_episode for update;
  if not found or not public.story_is_author(e.work_id) then raise exception 'permission denied'; end if;
  if e.paragraph_count = 0 then raise exception 'no_episode'; end if;
  select * into w from public.story_works where id = e.work_id;
  if not e.is_published then
    if direct or e.approved_at is not null then
      update public.story_episodes set is_published = true, review_requested_at = null, review_note = '' where id = e.id;
    else
      update public.story_episodes set review_requested_at = now(), review_note = '' where id = e.id;
      if w.open_approved_at is not null and e.review_requested_at is null then
        perform public._story_notify_admins('「' || w.title || '」 ' || e.episode_no || '화를 공개해 달라는 신청이 왔어요');
      end if;
    end if;
  end if;
  if w.open_approved_at is null then
    if direct then update public.story_works set is_published = true where id = w.id;
    else update public.story_works set review_requested_at = now() where id = w.id; end if;
  end if;
  return case when direct or (e.approved_at is not null and w.open_approved_at is not null) then 'published' else 'asked' end;
end $$;
revoke all on function public.story_request_review(uuid) from public, anon;
grant execute on function public.story_request_review(uuid) to authenticated;

-- 작가: 신청 거두기(회차)
create or replace function public.story_cancel_review(p_episode uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.story_is_episode_author(p_episode) then raise exception 'permission denied'; end if;
  update public.story_episodes set review_requested_at = null where id = p_episode and review_requested_at is not null;
  delete from public.story_episode_edits where episode_id = p_episode;
end $$;
revoke all on function public.story_cancel_review(uuid) from public, anon;
grant execute on function public.story_cancel_review(uuid) to authenticated;

-- 작가: 공개된 회차에서 고친 글의 승인 신청
create or replace function public.story_submit_edit(p_episode uuid, p_title text, p_access text, p_paragraphs text[]) returns void
language plpgsql security definer set search_path = ''
as $$
declare e public.story_episodes; had boolean;
begin
  select * into e from public.story_episodes where id = p_episode for update;
  if not found or not public.story_is_author(e.work_id) then raise exception 'permission denied'; end if;
  if not e.is_published then raise exception 'not_public'; end if;
  if exists (select 1 from unnest(p_paragraphs) b where b is null or char_length(b) not between 1 and 5000 or b ~ '[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]') then
    raise exception 'violates check constraint';
  end if;
  select requested_at is not null into had from public.story_episode_edits where episode_id = p_episode;
  insert into public.story_episode_edits (episode_id, title, access, paragraphs, requested_at) values (p_episode, p_title, p_access, p_paragraphs, now())
  on conflict (episode_id) do update set title = excluded.title, access = excluded.access, paragraphs = excluded.paragraphs, requested_at = now(), note = '';
  if had is not true then
    perform public._story_notify_admins('「' || (select title from public.story_works where id = e.work_id) || '」 ' || e.episode_no || '화를 고쳐 달라는 신청이 왔어요');
  end if;
end $$;
revoke all on function public.story_submit_edit(uuid, text, text, text[]) from public, anon;
grant execute on function public.story_submit_edit(uuid, text, text, text[]) to authenticated;

-- 운영자: 승인하거나 이유를 적어 돌려보낸다. p_kind = work(작품과 함께 신청한 회차) / episode / edit(공개된 회차에서 고친 글)
-- p_seen은 운영자가 화면에서 본 신청의 시각이다. 그사이 작가가 고치거나 거뒀으면 already_handled로 멈춘다
create or replace function public.admin_review_story(p_kind text, p_id uuid, p_seen timestamptz, p_ok boolean, p_note text default '') returns void
language plpgsql security definer set search_path = ''
as $$
declare e public.story_episodes; x public.story_episode_edits; w public.story_works; v_note text := btrim(coalesce(p_note, ''));
begin
  if not public.app_is_admin() then raise exception 'permission denied'; end if;
  if not p_ok and (v_note = '' or char_length(v_note) > 500) then raise exception 'note_required'; end if;
  if p_kind = 'work' then
    select * into w from public.story_works where id = p_id and review_requested_at = p_seen for update;
    if not found then raise exception 'already_handled'; end if;
    if p_ok then
      update public.story_works set is_published = true where id = p_id;
      update public.story_episodes set is_published = true where work_id = p_id and review_requested_at is not null and paragraph_count > 0;
    else
      update public.story_works set review_requested_at = null, review_note = v_note where id = p_id;
    end if;
  else
    if p_kind = 'episode' then
      select * into e from public.story_episodes where id = p_id and review_requested_at = p_seen for update;
    elsif p_kind = 'edit' then
      select * into e from public.story_episodes where id = p_id for update;
      select * into x from public.story_episode_edits where episode_id = p_id and requested_at = p_seen for update;
    else
      raise exception 'bad_kind';
    end if;
    if e.id is null or (p_kind = 'edit' and x.episode_id is null) then raise exception 'already_handled'; end if;
    select * into w from public.story_works where id = e.work_id;
    if p_kind = 'episode' and p_ok then
      update public.story_episodes set is_published = true where id = e.id;
    elsif p_kind = 'episode' then
      update public.story_episodes set review_requested_at = null, review_note = v_note where id = e.id;
    elsif p_ok then
      update public.story_episodes set title = x.title, access = x.access where id = e.id;
      insert into public.story_paragraphs (episode_id, paragraph_no, body) select e.id, n, b from unnest(x.paragraphs) with ordinality u(b, n)
        on conflict (episode_id, paragraph_no) do update set body = excluded.body where story_paragraphs.body is distinct from excluded.body;
      delete from public.story_paragraphs where episode_id = e.id and paragraph_no > cardinality(x.paragraphs);
      delete from public.story_episode_edits where episode_id = e.id;
    else
      update public.story_episode_edits set requested_at = null, note = v_note where episode_id = e.id;
    end if;
    if w.author_id is not null and w.author_id <> (select auth.uid()) then
      perform public._notify(w.author_id, case when p_ok then 'story_opened' else 'story_returned' end, '/studio/works/' || w.id || '/episode?ep=' || e.id,
        '「' || w.title || '」 ' || e.episode_no || case when p_ok and p_kind = 'episode' then '화가 공개됐어요' when p_ok then '화의 고친 글이 공개됐어요'
          when p_kind = 'episode' then '화가 승인되지 않았어요. 이유를 확인해 주세요' else '화의 고친 글이 승인되지 않았어요. 이유를 확인해 주세요' end);
    end if;
  end if;
  insert into public.admin_audit (admin_id, target_table, target_id, action, detail)
  values ((select auth.uid()), case when p_kind = 'work' then 'story_works' else 'story_episodes' end, p_id::text, case when p_ok then 'publish' else 'update' end,
          jsonb_build_object('review', p_kind, 'approved', p_ok));
end $$;
revoke all on function public.admin_review_story(text, uuid, timestamptz, boolean, text) from public, anon;
grant execute on function public.admin_review_story(text, uuid, timestamptz, boolean, text) to authenticated;

-- 3) 알림: 작품 승인 신청(운영자에게)·공개됨·승인하지 않음(작가에게) --------------------------------------------------------------------
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('project_new_application', 'project_accepted', 'project_auto_rejected', 'project_rejected', 'project_closed',
                  'contract_offered', 'contract_agreed', 'contract_declined', 'contract_signed', 'contract_cancelled',
                  'payment_paid', 'delivery_requested', 'work_completed',
                  'collab_accepted', 'collab_message',
                  'story_review', 'story_opened', 'story_returned'));

create or replace function public.story_works_review_notify() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare a record;
begin
  if new.review_requested_at is not null and old.review_requested_at is null then
    for a in select user_id from public.admins loop
      perform public._notify(a.user_id, 'story_review', '/admin/stories', '「' || new.title || '」 작품을 공개해 달라는 신청이 왔어요');
    end loop;
  end if;
  if new.author_id is null or new.author_id = (select auth.uid()) then return null; end if;
  if new.is_published and not old.is_published then
    perform public._notify(new.author_id, 'story_opened', '/studio?work=' || new.id, '「' || new.title || '」 작품이 공개됐어요. 이제 독자가 볼 수 있어요');
  elsif new.review_note <> '' and new.review_note is distinct from old.review_note then
    perform public._notify(new.author_id, 'story_returned', '/studio?work=' || new.id, '「' || new.title || '」 작품이 승인되지 않았어요. 이유를 확인해 주세요');
  end if;
  return null;
end $$;
revoke all on function public.story_works_review_notify() from public, anon, authenticated;
drop trigger if exists story_works_review_notify_trg on public.story_works;
create trigger story_works_review_notify_trg after update of review_requested_at, is_published, review_note on public.story_works
  for each row execute function public.story_works_review_notify();

-- 4) 수요 알아보기의 주인 -----------------------------------------------------------------------------------------
alter table public.mkt_demands add column if not exists owner_id uuid references auth.users(id) on delete cascade;
-- 지금까지 만든 것은 운영자가 만든 것이다
update public.mkt_demands set owner_id = (select user_id from public.admins order by created_at, user_id limit 1) where owner_id is null;
create index if not exists mkt_demands_owner_idx on public.mkt_demands (owner_id, created_at desc);

create or replace function public.mkt_demands_before() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' then
    new.owner_id := old.owner_id;                           -- 만든 사람은 바뀌지 않는다
  elsif (select auth.uid()) is not null then
    new.owner_id := (select auth.uid());
    if (select count(*) from public.mkt_demands where owner_id = new.owner_id) >= 30 then raise exception 'too_many_demands'; end if;
  end if;
  if tg_op = 'UPDATE' and old.goal_first is not null then
    new.goal_first := old.goal_first;                       -- 처음 적은 목표는 바뀌지 않는다
  elsif new.status = 'open' then
    new.goal_first := new.goal;                             -- 공개하는 순간의 목표가 「처음 목표」다
  else
    new.goal_first := null;
  end if;
  if new.status = 'open' and new.opened_at is null then new.opened_at := now(); end if;
  return new;
end $$;

create or replace function public.mkt_owns_demand(p_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.mkt_demands d where d.id = p_id and d.owner_id = (select auth.uid())) and public.is_certified_creator() $$;
revoke all on function public.mkt_owns_demand(uuid) from public;
grant execute on function public.mkt_owns_demand(uuid) to anon, authenticated;

create or replace function public.mkt_owns_post(p_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.mkt_posts p left join public.story_works w on w.id = p.work_id left join public.mkt_demands d on d.id = p.demand_id
                  where p.id = p_id and (select auth.uid()) in (w.author_id, d.owner_id)) and public.is_certified_creator()
$$;
revoke all on function public.mkt_owns_post(uuid) from public, anon;
grant execute on function public.mkt_owns_post(uuid) to authenticated;

-- 회차는 그 작품의 것, 소개는 그 수요의 것이어야 한다
create or replace function public.mkt_parts_match(p_work uuid, p_episode uuid, p_demand uuid, p_angle uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select (p_episode is null or exists (select 1 from public.story_episodes e where e.id = p_episode and e.work_id = p_work))
     and (p_angle is null or exists (select 1 from public.mkt_angles a where a.id = p_angle and a.demand_id = p_demand))
$$;
revoke all on function public.mkt_parts_match(uuid, uuid, uuid, uuid) from public, anon;
grant execute on function public.mkt_parts_match(uuid, uuid, uuid, uuid) to authenticated;

-- 5) 채널 규칙(「다음에도 이렇게」)은 사람마다 따로 -----------------------------------------------------------------------
alter table public.mkt_channel_rules add column if not exists owner_id uuid default auth.uid() references auth.users(id) on delete cascade;
update public.mkt_channel_rules set owner_id = (select user_id from public.admins order by created_at, user_id limit 1) where owner_id is null;
alter table public.mkt_channel_rules drop constraint if exists mkt_channel_rules_pkey;
alter table public.mkt_channel_rules add constraint mkt_channel_rules_pkey primary key (owner_id, channel);

-- 채널: X를 넣는다. 네이버 블로그·티스토리는 화면에서 뺐지만(2026-12-25) 예전 자료가 남아 있어 허용 값에는 둔다
do $$
declare t text;
begin
  foreach t in array array['mkt_posts','mkt_channel_rules','mkt_changes'] loop
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_channel_check');
    execute format('alter table public.%I add constraint %I check (channel is null or channel in (''instagram'', ''threads'', ''x'', ''youtube'', ''naver'', ''tistory''))', t, t || '_channel_check');
  end loop;
end $$;

-- 6) 접근 규칙: 운영자 기준을 주인 기준으로 바꾼다 --------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['mkt_demands','mkt_angles','mkt_decisions','mkt_posts','mkt_channel_rules','mkt_stats','mkt_goals','mkt_changes'] loop
    execute format('drop policy if exists "%s admin" on public.%I', t, t);
    execute format('drop policy if exists "%s owner" on public.%I', t, t);
  end loop;
  -- 방문 한 건 한 건의 기록은 아무도 직접 읽지 않는다. 숫자는 아래 보고 함수로만 나간다
  foreach t in array array['mkt_hits','mkt_interests','mkt_answers'] loop
    execute format('drop policy if exists "%s read admin" on public.%I', t, t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
create policy "mkt_demands owner" on public.mkt_demands for all to authenticated
  using (owner_id = (select auth.uid()) and (select public.is_certified_creator()))
  with check (owner_id = (select auth.uid()) and (select public.is_certified_creator()) and (work_id is null or public.story_is_author(work_id)));
create policy "mkt_angles owner" on public.mkt_angles for all to authenticated
  using (public.mkt_owns_demand(demand_id)) with check (public.mkt_owns_demand(demand_id));
create policy "mkt_decisions owner" on public.mkt_decisions for all to authenticated
  using (public.mkt_owns_demand(demand_id)) with check (public.mkt_owns_demand(demand_id) and public.mkt_parts_match(null, null, demand_id, angle_id));
create policy "mkt_posts owner" on public.mkt_posts for all to authenticated
  using ((work_id is not null and public.story_is_author(work_id)) or (demand_id is not null and public.mkt_owns_demand(demand_id)))
  with check ((work_id is not null or demand_id is not null)
    and (work_id is null or public.story_is_author(work_id)) and (demand_id is null or public.mkt_owns_demand(demand_id))
    and public.mkt_parts_match(work_id, episode_id, demand_id, angle_id) and (select public.is_certified_creator()));
create policy "mkt_channel_rules owner" on public.mkt_channel_rules for all to authenticated
  using (owner_id = (select auth.uid()) and (select public.is_certified_creator())) with check (owner_id = (select auth.uid()) and (select public.is_certified_creator()));
create policy "mkt_stats owner" on public.mkt_stats for all to authenticated
  using (public.mkt_owns_post(post_id)) with check (public.mkt_owns_post(post_id));
create policy "mkt_goals owner" on public.mkt_goals for all to authenticated
  using (public.story_is_author(work_id)) with check (public.story_is_author(work_id));
create policy "mkt_changes owner" on public.mkt_changes for all to authenticated
  using (public.story_is_author(work_id)) with check (public.story_is_author(work_id));

-- 7) 방문자용 함수: 주인이 자기 링크를 눌러 보는 것은 세지 않는다. 공개 전 미리보기는 만든 사람만 -----------------------------------------
create or replace function public.mkt_open_link(p_code text, p_anon text default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare p public.mkt_posts; ep integer; d public.mkt_demands; w_ok boolean;
begin
  select * into p from public.mkt_posts where code = p_code;
  if not found then return null; end if;
  if p_anon is not null and p_anon ~ '^[A-Za-z0-9_-]{16,64}$' and not public.app_is_admin()
     and not (p.work_id is not null and public.story_is_author(p.work_id)) and not (p.demand_id is not null and public.mkt_owns_demand(p.demand_id)) and not public._mkt_too_many(p_anon) then
    insert into public.mkt_hits (anon_id, kind, post_id, demand_id, angle_id) values (p_anon, 'click', p.id, p.demand_id, p.angle_id);
  end if;
  if p.demand_id is not null then
    select * into d from public.mkt_demands where id = p.demand_id;
    if d.work_id is not null and exists (select 1 from public.story_works where id = d.work_id and is_published) then
      return jsonb_build_object('path', '/stories/' || d.work_id);
    end if;
    return jsonb_build_object('path', '/soon/' || d.id);
  end if;
  select w.is_published into w_ok from public.story_works w where w.id = p.work_id;
  if w_ok is not true then return jsonb_build_object('path', '/stories'); end if;
  select e.episode_no into ep from public.story_episodes e where e.id = p.episode_id and e.is_published;
  if ep is not null then return jsonb_build_object('path', '/stories/' || p.work_id || '/read/' || ep); end if;
  return jsonb_build_object('path', '/stories/' || p.work_id);      -- 회차가 지워졌거나 비공개면 작품으로
end $$;

create or replace function public.mkt_public_demand(p_id uuid, p_anon text default null) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', d.id, 'title', d.title, 'preview', d.preview, 'question', d.question, 'starts_on', d.starts_on, 'status', d.status,
    'intro', a.intro, 'image_path', a.image_path, 'angle_id', a.id,
    'work_id', (select w.id from public.story_works w where w.id = d.work_id and w.is_published),
    'interested', exists (select 1 from public.mkt_interests i where i.demand_id = d.id and i.anon_id = p_anon),
    'answered', exists (select 1 from public.mkt_answers x where x.demand_id = d.id and x.anon_id = p_anon))
    from public.mkt_demands d join public.mkt_angles a on a.demand_id = d.id and a.is_current
   where d.id = p_id and (d.status <> 'draft' or public.mkt_owns_demand(d.id))
$$;

create or replace function public.mkt_record_demand(p_id uuid, p_anon text, p_kind text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare aid uuid;
begin
  if p_anon is null or p_anon !~ '^[A-Za-z0-9_-]{16,64}$' or p_kind not in ('view', 'preview_open', 'preview_done') then return false; end if;
  if public.app_is_admin() or public.mkt_owns_demand(p_id) or public._mkt_too_many(p_anon) then return false; end if;
  select a.id into aid from public.mkt_demands d join public.mkt_angles a on a.demand_id = d.id and a.is_current where d.id = p_id and d.status = 'open';
  if not found then return false; end if;
  insert into public.mkt_hits (anon_id, kind, demand_id, angle_id) values (p_anon, p_kind, p_id, aid);
  return true;
end $$;

create or replace function public.mkt_record_work(p_work uuid, p_anon text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if p_anon is null or p_anon !~ '^[A-Za-z0-9_-]{16,64}$' then return false; end if;
  if public.app_is_admin() or public.story_is_author(p_work) or public._mkt_too_many(p_anon) then return false; end if;
  if not exists (select 1 from public.story_works where id = p_work and is_published) then return false; end if;
  insert into public.mkt_hits (anon_id, kind, work_id) values (p_anon, 'work', p_work);
  return true;
end $$;

create or replace function public.mkt_set_interest(p_id uuid, p_anon text, p_on boolean) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare aid uuid;
begin
  if p_anon is null or p_anon !~ '^[A-Za-z0-9_-]{16,64}$' then return false; end if;
  select a.id into aid from public.mkt_demands d join public.mkt_angles a on a.demand_id = d.id and a.is_current where d.id = p_id and d.status = 'open';
  if not found then return false; end if;
  if p_on is not true then
    delete from public.mkt_interests where demand_id = p_id and anon_id = p_anon;
    return false;
  end if;
  if public.app_is_admin() or public.mkt_owns_demand(p_id) then return true; end if;       -- 운영자와 만든 사람이 눌러 보는 것은 세지 않는다
  insert into public.mkt_interests (demand_id, anon_id, angle_id) values (p_id, p_anon, aid) on conflict do nothing;
  return true;
end $$;

-- 8) 성적 계산: 작품의 작가(수요는 만든 사람)만 부를 수 있다. 작가 본인의 방문은 뺀다 --------------------------------------------------
create or replace function public._mkt_sessions(p_work uuid, p_from timestamptz, p_to timestamptz)
returns table (anon_id text, started_at timestamptz, post_id uuid, opened integer, finished integer, finished_with_next integer, went_next integer, joined integer)
language sql stable security definer set search_path = ''
as $$
  with admins as (select user_id from public.admins union select author_id from public.story_works where id = p_work and author_id is not null),
  ev as (
    select h.anon_id, h.at, 'click'::text as k, h.post_id, null::integer as no, false as has_next
      from public.mkt_hits h join public.mkt_posts p on p.id = h.post_id
      left join public.mkt_demands d on d.id = p.demand_id
      left join public.story_works w on w.id = d.work_id
     where h.kind = 'click' and h.at >= p_from and h.at < p_to
       and (p.work_id = p_work or (d.work_id = p_work and h.at >= w.first_published_at))   -- 소개 링크는 작품이 열린 뒤부터 작품으로 온 방문이다
    union all
    select h.anon_id, h.at, 'work', null, null, false
      from public.mkt_hits h where h.kind = 'work' and h.work_id = p_work and h.at >= p_from and h.at < p_to
    union all
    select s.anon_id, s.created_at,
           case when s.event = 'episode_open' then 'open' else 'done' end, null, e.episode_no,
           exists (select 1 from public.story_episodes n where n.work_id = p_work and n.is_published and n.episode_no > e.episode_no)
      from public.story_events s join public.story_episodes e on e.id = s.episode_id
     where s.work_id = p_work and s.platform = 'web' and s.anon_id is not null and s.created_at >= p_from and s.created_at < p_to
       and (s.event = 'episode_open' or (s.event = 'episode_exit' and e.paragraph_count > 0 and s.paragraph_no >= e.paragraph_count))
       and (s.user_id is null or s.user_id not in (select user_id from admins))
  ),
  joins as (
    select u.anon_id, u.created_at as at, 'join'::text as k, null::uuid as post_id, null::integer as no, false as has_next
      from public.usage_events u
     where (u.event = 'signup' or (u.event = 'login' and exists (           -- 구글·카카오로 처음 들어온 사람은 가입 기록 대신 첫 로그인으로 안다
             select 1 from auth.users a where a.id = u.user_id and a.created_at > u.created_at - interval '1 day')))
       and u.created_at >= p_from and u.created_at < p_to and u.anon_id in (select ev.anon_id from ev)
  ),
  al as (select * from ev union all select * from joins),
  marked as (
    select al.*, case when k = 'click' or lag(at) over w is null or at - lag(at) over w > interval '60 minutes' then 1 else 0 end as fresh
      from al window w as (partition by al.anon_id order by at, k)
  ),
  numbered as (select m.*, sum(fresh) over (partition by m.anon_id order by at, k rows unbounded preceding) as sn from marked m)
  select n.anon_id, min(n.at), (array_agg(n.post_id order by n.at, n.k) filter (where n.k = 'click'))[1],
         max((n.k = 'open')::int), max((n.k = 'done')::int), max((n.k = 'done' and n.has_next)::int),
         max(case when n.k = 'done' and n.has_next and exists (
               select 1 from numbered o where o.anon_id = n.anon_id and o.sn = n.sn and o.k = 'open' and o.no > n.no) then 1 else 0 end),
         max((n.k = 'join')::int)
    from numbered n group by n.anon_id, n.sn
  having bool_or(n.k <> 'join')
$$;

create or replace function public.mkt_report(p_work uuid, p_from timestamptz, p_to timestamptz, p_channel text default null) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare r jsonb;
begin
  if not public.story_is_author(p_work) then raise exception 'permission denied'; end if;
  with s as materialized (
    select x.*, p.channel from public._mkt_sessions(p_work, p_from, p_to) x left join public.mkt_posts p on p.id = x.post_id and p.channel not in ('naver', 'tistory')   -- 뺀 채널로 온 방문은 「알 수 없음」으로 센다
     where p_channel is null or p.channel = p_channel
  ),
  views as (   -- 기간 안에 적은 조회수가 있는 게시물: 기간 끝 값에서 기간 시작 전 값을 뺀다
    select p.id as post_id, p.channel,
           greatest(0, (select t.views from public.mkt_stats t where t.post_id = p.id and t.measured_at < p_to order by t.measured_at desc limit 1)
             - coalesce((select t.views from public.mkt_stats t where t.post_id = p.id and t.measured_at < p_from order by t.measured_at desc limit 1), 0)) as v
      from public.mkt_posts p
     where p.work_id = p_work and p.channel not in ('naver', 'tistory') and (p_channel is null or p.channel = p_channel)
       and exists (select 1 from public.mkt_stats t where t.post_id = p.id and t.measured_at >= p_from and t.measured_at < p_to)
  ),
  people as (
    select anon_id, max(joined) as joined,
           bool_or(exists (select 1 from s b where b.anon_id = s.anon_id and b.started_at > s.started_at + interval '60 minutes' and b.started_at <= s.started_at + interval '7 days')) as again
      from s group by anon_id
  )
  select jsonb_build_object(
    'visits', (select count(*) from s), 'visitors', (select count(*) from people),
    'opened', (select count(*) from s where opened = 1), 'finished', (select count(*) from s where finished = 1),
    'finishedWithNext', (select count(*) from s where finished_with_next = 1), 'wentNext', (select count(*) from s where went_next = 1),
    'joined', (select count(*) from people where joined = 1), 'again', (select count(*) from people where again),
    'views', (select sum(v) from views), 'viewVisits', (select count(*) from s where post_id in (select post_id from views)),
    'channels', coalesce((select jsonb_agg(c) from (
        select channel, count(*) as visits, count(*) filter (where finished = 1) as finished, count(distinct anon_id) filter (where joined = 1) as joined,
               (select sum(v) from views where views.channel = s.channel) as views,
               count(*) filter (where post_id in (select post_id from views)) as "viewVisits"
          from s group by channel order by count(*) desc) c), '[]'::jsonb),
    'posts', coalesce((select jsonb_agg(c) from (
        select post_id as id, count(*) as visits, count(*) filter (where opened = 1) as opened, count(*) filter (where finished = 1) as finished,
               count(*) filter (where went_next = 1) as "wentNext", count(distinct anon_id) filter (where joined = 1) as joined
          from s where post_id is not null and channel is not null group by post_id order by count(*) desc) c), '[]'::jsonb)
  ) into r;
  return r;
end $$;

create or replace function public.mkt_demand_report(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare r jsonb;
begin
  if not public.mkt_owns_demand(p_id) then raise exception 'permission denied'; end if;
  with src as (
    select distinct on (h.anon_id) h.anon_id, p.channel from public.mkt_hits h join public.mkt_posts p on p.id = h.post_id
     where h.demand_id = p_id and h.kind = 'click' and p.channel not in ('naver', 'tistory') order by h.anon_id, h.at
  ),
  v as (select anon_id, angle_id, bool_or(kind = 'preview_open') as po, bool_or(kind = 'preview_done') as pd
          from public.mkt_hits where demand_id = p_id and kind <> 'click' group by anon_id, angle_id),
  sg as (select anon_id, angle_id from public.mkt_signups where demand_id = p_id and confirmed_at is not null)
  select jsonb_build_object(
    'visitors', (select count(distinct anon_id) from v), 'interests', (select count(*) from public.mkt_interests where demand_id = p_id),
    'signups', (select count(*) from sg), 'waiting', (select count(*) from public.mkt_signups where demand_id = p_id and confirmed_at is null),
    'unsent', (select count(*) from public.mkt_signups where demand_id = p_id and confirmed_at is not null and start_mail_at is null),
    'previewOpen', (select count(distinct anon_id) from v where po), 'previewDone', (select count(distinct anon_id) from v where pd),
    'channels', coalesce((select jsonb_agg(c) from (
        select src.channel, count(distinct v.anon_id) as visitors, (select count(*) from sg join src s2 on s2.anon_id = sg.anon_id where s2.channel is not distinct from src.channel) as signups
          from v left join src on src.anon_id = v.anon_id where src.channel is not null group by src.channel order by 2 desc) c), '[]'::jsonb),
    'unknownVisitors', (select count(distinct v.anon_id) from v where v.anon_id not in (select anon_id from src)),
    'unknownSignups', (select count(*) from sg where sg.anon_id is null or sg.anon_id not in (select anon_id from src)),
    'angles', coalesce((select jsonb_agg(c) from (
        select a.id, (select count(distinct v.anon_id) from v where v.angle_id = a.id) as visitors,
               (select count(*) from public.mkt_interests i where i.demand_id = p_id and i.angle_id = a.id) as interests,
               (select count(*) from sg where sg.angle_id = a.id) as signups
          from public.mkt_angles a where a.demand_id = p_id order by a.created_at) c), '[]'::jsonb),
    'answers', coalesce((select jsonb_agg(c) from (select body, at from public.mkt_answers where demand_id = p_id order by at desc limit 50) c), '[]'::jsonb)
  ) into r;
  return r;
end $$;

-- 회차마다: 읽기 시작한 독자 / 끝까지 읽은 독자 / 그 가운데 뒤의 회차도 연 독자. 독자는 회원 번호나 브라우저 무작위 값으로 한 번씩만 센다
create or replace function public.mkt_episode_report(p_work uuid) returns table (episode_id uuid, opened integer, finished integer, went_next integer)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.story_is_author(p_work) then raise exception 'permission denied'; end if;
  return query
  with ev as (
    select coalesce(s.user_id::text, s.anon_id) as who, e.id as ep, e.episode_no as no,
           bool_or(s.event = 'episode_exit' and e.paragraph_count > 0 and s.paragraph_no >= e.paragraph_count) as done
      from public.story_events s join public.story_episodes e on e.id = s.episode_id
     where s.work_id = p_work and s.event in ('episode_open', 'episode_exit') and coalesce(s.user_id::text, s.anon_id) is not null
       and (s.user_id is null or (s.user_id <> (select auth.uid()) and not exists (select 1 from public.admins a where a.user_id = s.user_id)))
     group by 1, 2, 3
  )
  select x.ep, count(*)::integer, (count(*) filter (where x.done))::integer,
         (count(*) filter (where x.done and exists (select 1 from ev y where y.who = x.who and y.no > x.no)))::integer
    from ev x group by x.ep;
end $$;
revoke all on function public.mkt_episode_report(uuid) from public, anon;
grant execute on function public.mkt_episode_report(uuid) to authenticated;

-- 9) 프로필 링크 페이지: 창작자마다 하나 ------------------------------------------------------------------------------
create table if not exists public.mkt_link_pages (
  owner_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  slug        text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,29}$'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.mkt_link_pages enable row level security;
revoke all on public.mkt_link_pages from anon, authenticated;
grant select, insert (owner_id, slug), update (slug, updated_at) on public.mkt_link_pages to authenticated;
drop policy if exists "mkt_link_pages owner" on public.mkt_link_pages;
create policy "mkt_link_pages owner" on public.mkt_link_pages for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()) and (select public.is_certified_creator()));

-- 독자가 보는 페이지: 공개 이름과, 그 채널에 올린 게시물(최근 것부터). 채널을 안 정하면 모두
drop function if exists public.mkt_public_links(text);
create or replace function public.mkt_link_page(p_slug text, p_channel text default null) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'name', coalesce((select pr.display_name from public.profiles pr where pr.id = l.owner_id), ''),
    'items', coalesce((select jsonb_agg(i order by i.posted_at desc) from (
      select p.code, p.channel, p.kind, coalesce(w.title, d.title) as title, e.episode_no, e.title as episode_title, w.cover_path, a.image_path, p.posted_at
        from public.mkt_posts p
        left join public.story_works w on w.id = p.work_id and w.is_published and w.author_id = l.owner_id
        left join public.story_episodes e on e.id = p.episode_id and e.is_published
        left join public.mkt_demands d on d.id = p.demand_id and d.status <> 'draft' and d.owner_id = l.owner_id
        left join public.mkt_angles a on a.id = p.angle_id
       where p.status = 'posted' and p.posted_at <= now() and p.channel not in ('naver', 'tistory')
         and (p_channel is null or p.channel = p_channel)
         and (w.id is not null or d.id is not null)
         and (p.kind <> 'episode' or e.id is not null)
       order by p.posted_at desc limit 60) i), '[]'::jsonb))
    from public.mkt_link_pages l where l.slug = p_slug
$$;
revoke all on function public.mkt_link_page(text, text) from public;
grant execute on function public.mkt_link_page(text, text) to anon, authenticated;

-- 10) 수요 소개 페이지의 그림 보관함: 「<수요 번호>/<무작위>.(webp|jpg|png)」, 만든 사람만 올린다. 읽기는 공개 -------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('demand-images', 'demand-images', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

create or replace function public.mkt_image_can_write(p_name text) returns boolean
language sql stable set search_path = ''
as $$
  select case
    when p_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg|png)$'
      then (select public.is_certified_creator()) and (select public.mkt_owns_demand(substr(p_name, 1, 36)::uuid))
    else false
  end
$$;
revoke all on function public.mkt_image_can_write(text) from public, anon;
grant execute on function public.mkt_image_can_write(text) to authenticated;
drop policy if exists "demand images owner select" on storage.objects;
create policy "demand images owner select" on storage.objects for select to authenticated
  using (bucket_id = 'demand-images' and (select public.mkt_image_can_write(name)));
drop policy if exists "demand images owner insert" on storage.objects;
create policy "demand images owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'demand-images' and (select public.mkt_image_can_write(name)));

notify pgrst, 'reload schema';
