-- 「프로젝트」 탭(작품 일대기): 저절로 쌓이는 기록, 특이사항·성과 글, 저장, 댓글, 알림 신청 (2027-01-01)
-- 0060·0061·0063 다음에 실행한다(0064는 다른 작업의 파일이라 순서와 상관없다). 기존 자료는 지우지 않고, 여러 번 실행해도 안전하다.
-- main에 올리기 전에 실행한다(실제 사이트의 메뉴 「프로젝트」가 이 함수를 읽는다). 0060을 다시 실행하면 이 파일도 이어서 다시 실행한다.
--
-- 규칙 요약
--   · 한 줄 기록은 따로 저장하지 않는다. 공개 기획안, 작품 표지, 작품·회차 공개, 채널 배포, 조정 기록을 읽을 때 그 자리에서 모은다(_project_records).
--     그래서 창작자가 따로 올릴 것이 없고, 기획안을 비공개로 바꾸거나 작품을 내리면 기록도 바로 안 보인다.
--   · 공개된 작품의 것만 나온다. 회원 번호, 배포한 글의 내용, 조정 기록의 「바꾸기 전·바꾼 뒤·기대」는 내보내지 않는다.
--   · 기획안과 작품은 잇는 칸이 없어서, 같은 사람의 것이고 제목이 같으면 한 작품으로 묶는다.
--   · 특이사항·성과 글(project_notes)은 자기 기록에만 쓴다. 저장과 댓글은 이 글이 있는 기록에만 된다. 자기 글은 저장할 수 없다.
--   · 작품의 단계가 바뀌면 알림을 신청한 사람에게 알린다. 같은 단계에서 여러 번 일어난 일은 한 번만 알린다.
--   · 저장이 많은 크리에이터에게 주는 크레딧은 몇 번에 얼마인지 정해지지 않아 넣지 않았다.

-- 1) 표 -------------------------------------------------------------------------------------------------------
create table if not exists public.project_notes (
  record_id   text primary key check (record_id ~ '^(plan|cover|work|episode|post|change)-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body        text not null check (char_length(btrim(body)) between 1 and 2000),
  media_path  text check (media_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|mp4|webm|mov)$'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists project_notes_owner_idx on public.project_notes (owner_id);

create table if not exists public.project_saves (
  record_id   text not null references public.project_notes(record_id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (record_id, user_id)
);
create index if not exists project_saves_user_idx on public.project_saves (user_id, created_at desc);

create table if not exists public.project_comments (
  id          uuid primary key default gen_random_uuid(),
  record_id   text not null references public.project_notes(record_id) on delete cascade,
  author_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body        text not null check (char_length(btrim(body)) between 1 and 500),
  created_at  timestamptz not null default now()
);
create index if not exists project_comments_record_idx on public.project_comments (record_id, created_at);
create index if not exists project_comments_author_idx on public.project_comments (author_id);

create table if not exists public.project_follows (      -- group_id: 작품 번호, 아직 작품이 없으면 기획안 번호
  user_id     uuid not null references auth.users(id) on delete cascade,
  group_id    uuid not null,
  created_at  timestamptz not null default now(),
  primary key (user_id, group_id)
);
create index if not exists project_follows_group_idx on public.project_follows (group_id);

create table if not exists public.project_stages (       -- 마지막으로 알린 단계. 서버 안에서만 쓴다
  work_id  uuid primary key references public.story_works(id) on delete cascade,
  stage    text not null check (stage in ('기획', '제작', '홍보', '공개', '조정')),
  at       timestamptz not null default now()
);

-- 2) 저절로 모이는 기록 -------------------------------------------------------------------------------------------
-- 이 작품과 한 작품으로 묶이는 기획안(같은 주인, 같은 제목)
create or replace function public._project_plan_work(p_owner uuid, p_title text) returns uuid
language sql stable security definer set search_path = ''
as $$
  select w.id from public.story_works w
   where w.author_id = p_owner and w.is_published and w.first_published_at is not null
     and lower(btrim(w.title)) = lower(btrim(p_title))
   order by w.first_published_at, w.id limit 1;
$$;

create or replace function public._project_records()
returns table (record_id text, stage text, owner_id uuid, group_id uuid, work_title text, line text, happened_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  with w as (
    select s.id, s.author_id, s.title, s.cover_path, s.first_published_at, s.created_at
      from public.story_works s
     where s.is_published and s.author_id is not null and s.first_published_at is not null
  )
  select 'plan-' || p.id, '기획', p.owner_id, coalesce(public._project_plan_work(p.owner_id, p.title), p.id),
         p.title, '「' || p.title || '」 기획안', p.first_published_at
    from public.plans p
   where p.is_public and p.first_published_at is not null and btrim(p.title) <> ''
  union all
  -- 표지를 올린 때는 파일 경로 끝의 시각(밀리초)에서 읽는다. 공개한 뒤에 바꾼 표지가 공개보다 늦은 「제작」으로 보이지 않게 공개한 때를 넘기지 않는다
  select 'cover-' || w.id, '제작', w.author_id, w.id, w.title, '「' || w.title || '」 표지',
         least(w.first_published_at, case when w.cover_path ~ '/[0-9]{13}$' then to_timestamp(right(w.cover_path, 13)::bigint / 1000.0) else w.created_at end)
    from w where w.cover_path is not null
  union all
  select 'work-' || w.id, '공개', w.author_id, w.id, w.title, '「' || w.title || '」 공개', w.first_published_at from w
  union all
  select 'episode-' || e.id, '공개', w.author_id, w.id, w.title, '「' || w.title || '」 ' || e.episode_no || '화', e.published_at
    from w join public.story_episodes e on e.work_id = w.id
   where e.is_published and e.published_at > w.first_published_at      -- 작품과 함께 열린 회차는 「작품 공개」 한 줄에 들어 있다
  union all
  select 'post-' || m.id, '홍보', w.author_id, w.id, w.title,
         '「' || w.title || '」 ' || case when m.kind = 'episode' then e.episode_no || '화를 ' else '소개를 ' end
         || case m.channel when 'instagram' then '인스타그램' when 'threads' then '스레드' when 'x' then 'X' else '유튜브' end || '에 배포',
         m.posted_at
    from w join public.mkt_posts m on m.work_id = w.id left join public.story_episodes e on e.id = m.episode_id
   where m.status = 'posted' and m.posted_at is not null and m.channel in ('instagram', 'threads', 'x', 'youtube')
     and (m.kind = 'work' or (m.kind = 'episode' and e.is_published))
  union all
  select 'change-' || c.id, '조정', w.author_id, w.id, w.title, '「' || w.title || '」 ' || c.item || ' 조정', c.started_at
    from w join public.mkt_changes c on c.work_id = w.id
   where c.started_at <= now();
$$;
revoke all on function public._project_plan_work(uuid, text) from public, anon, authenticated;
revoke all on function public._project_records() from public, anon, authenticated;

-- 이 기록이 지금 보이고 내 것인지
create or replace function public.project_record_mine(p_record text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public._project_records() r where r.record_id = p_record and r.owner_id = (select auth.uid()));
$$;
-- 남의 글이 있는, 지금 보이는 기록인지(p_own을 주면 내 글도 된다)
create or replace function public.project_note_open(p_record text, p_own boolean) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public._project_records() r join public.project_notes n on n.record_id = r.record_id and n.owner_id = r.owner_id
     where r.record_id = p_record and (p_own or r.owner_id <> (select auth.uid()))
  );
$$;
revoke all on function public.project_record_mine(text) from public, anon;
revoke all on function public.project_note_open(text, boolean) from public, anon;
grant execute on function public.project_record_mine(text) to authenticated;
grant execute on function public.project_note_open(text, boolean) to authenticated;

-- 화면이 읽는 한 곳. 최신 p_limit건에, 그보다 오래됐어도 특이사항·성과 글이 있는 기록을 더한다.
create or replace function public.project_feed(p_limit integer default 300)
returns table (record_id text, stage text, group_id uuid, work_title text, creator text, line text, happened_at timestamptz, mine boolean,
               body text, media_path text, saves integer, saved_at timestamptz, followed boolean, comments jsonb)
language sql stable security definer set search_path = ''
as $$
  with me as (select auth.uid() as id),
  r as (select x.*, row_number() over (order by x.happened_at desc, x.record_id) as rn from public._project_records() x)
  select r.record_id, r.stage, r.group_id, r.work_title, pr.display_name, r.line, r.happened_at, coalesce(r.owner_id = me.id, false),
         n.body, n.media_path,
         (select count(*)::integer from public.project_saves s where s.record_id = n.record_id),
         (select s.created_at from public.project_saves s where s.record_id = n.record_id and s.user_id = me.id),
         exists (
           select 1 from public.project_follows f
            where f.user_id = me.id
              and (f.group_id = r.group_id
                   or f.group_id in (select p.id from public.plans p where p.owner_id = r.owner_id and public._project_plan_work(p.owner_id, p.title) = r.group_id))
         ),
         case when n.record_id is null then '[]'::jsonb else coalesce((
           select jsonb_agg(jsonb_build_object('id', c.id, 'who', cp.display_name, 'text', c.body, 'mine', coalesce(c.author_id = me.id, false)) order by c.created_at, c.id)
             from (select * from public.project_comments k where k.record_id = n.record_id order by k.created_at desc limit 100) c
             join public.profiles cp on cp.id = c.author_id
         ), '[]'::jsonb) end
    from r
    cross join me
    join public.profiles pr on pr.id = r.owner_id
    left join public.project_notes n on n.record_id = r.record_id and n.owner_id = r.owner_id
   where r.rn <= least(greatest(p_limit, 1), 500) or n.record_id is not null
   order by r.happened_at desc, r.record_id;
$$;
revoke all on function public.project_feed(integer) from public;
grant execute on function public.project_feed(integer) to anon, authenticated;

-- 3) 접근 규칙 -------------------------------------------------------------------------------------------------
alter table public.project_notes enable row level security;
alter table public.project_saves enable row level security;
alter table public.project_comments enable row level security;
alter table public.project_follows enable row level security;
alter table public.project_stages enable row level security;
revoke all on public.project_notes, public.project_saves, public.project_comments, public.project_follows, public.project_stages from anon, authenticated;

grant select, delete on public.project_notes to authenticated;
grant insert (record_id, body, media_path), update (body, media_path) on public.project_notes to authenticated;
grant select, delete on public.project_saves to authenticated;
grant insert (record_id) on public.project_saves to authenticated;
grant select, delete on public.project_comments to authenticated;
grant insert (record_id, body) on public.project_comments to authenticated;

drop policy if exists "project notes read own" on public.project_notes;
create policy "project notes read own" on public.project_notes for select to authenticated using (owner_id = (select auth.uid()));
drop policy if exists "project notes write own" on public.project_notes;
create policy "project notes write own" on public.project_notes for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select public.is_email_confirmed()) and public.project_record_mine(record_id));
drop policy if exists "project notes edit own" on public.project_notes;
create policy "project notes edit own" on public.project_notes for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and (select public.is_email_confirmed()) and public.project_record_mine(record_id));
drop policy if exists "project notes delete own" on public.project_notes;
create policy "project notes delete own" on public.project_notes for delete to authenticated using (owner_id = (select auth.uid()));

drop policy if exists "project saves read own" on public.project_saves;
create policy "project saves read own" on public.project_saves for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "project saves add" on public.project_saves;
create policy "project saves add" on public.project_saves for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_email_confirmed()) and public.project_note_open(record_id, false));
drop policy if exists "project saves remove" on public.project_saves;
create policy "project saves remove" on public.project_saves for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "project comments read own" on public.project_comments;
create policy "project comments read own" on public.project_comments for select to authenticated using (author_id = (select auth.uid()));
drop policy if exists "project comments add" on public.project_comments;
create policy "project comments add" on public.project_comments for insert to authenticated
  with check (author_id = (select auth.uid()) and (select public.is_email_confirmed()) and public.project_note_open(record_id, true));
drop policy if exists "project comments remove" on public.project_comments;
create policy "project comments remove" on public.project_comments for delete to authenticated using (author_id = (select auth.uid()));

create or replace function public.project_notes_touch() returns trigger
language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists project_notes_touch_trg on public.project_notes;
create trigger project_notes_touch_trg before update on public.project_notes for each row execute function public.project_notes_touch();

-- 알림 신청 켜기·끄기. 끌 때는 작품이 되기 전 기획안에 해 둔 신청도 함께 끈다.
create or replace function public.project_follow(p_group uuid, p_on boolean) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null or not public.is_email_confirmed() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_on then
    if not exists (select 1 from public._project_records() r where r.group_id = p_group and r.owner_id <> v_uid) then
      raise exception 'project_not_found';
    end if;
    insert into public.project_follows (user_id, group_id) values (v_uid, p_group) on conflict do nothing;
  else
    delete from public.project_follows f
     where f.user_id = v_uid
       and (f.group_id = p_group or f.group_id in (select p.id from public.plans p where public._project_plan_work(p.owner_id, p.title) = p_group));
  end if;
end $$;
revoke all on function public.project_follow(uuid, boolean) from public, anon;
grant execute on function public.project_follow(uuid, boolean) to authenticated;

-- 4) 단계가 바뀌면 알리기 -------------------------------------------------------------------------------------------
-- 알림 종류에 project_stage 하나를 더한다. 그사이 다른 파일이 더한 종류를 지우지 않도록, 지금 걸린 규칙에 이어 붙인다.
do $$
declare v_def text;
begin
  select pg_get_constraintdef(oid) into v_def from pg_constraint
   where conrelid = 'public.notifications'::regclass and conname = 'notifications_kind_check';
  if v_def is not null and v_def not like '%project_stage%' then
    alter table public.notifications drop constraint notifications_kind_check;
    execute 'alter table public.notifications add constraint notifications_kind_check check ((' || substring(v_def from '^CHECK \((.*)\)$') || ') or kind = ''project_stage'')';
  end if;
end $$;

create or replace function public._project_stage(p_work uuid, p_stage text, p_record text) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_work record; v_user uuid; v_new boolean;
begin
  select w.id, w.author_id, w.title into v_work from public.story_works w
   where w.id = p_work and w.is_published and w.author_id is not null;
  if not found then return; end if;
  -- 같은 순간에 여러 번 불려도 단계가 정말 바뀐 한 번만 지나간다
  insert into public.project_stages as s (work_id, stage) values (p_work, p_stage)
    on conflict (work_id) do update set stage = excluded.stage, at = now() where s.stage <> excluded.stage
    returning true into v_new;
  if v_new is not true then return; end if;
  for v_user in
    select distinct f.user_id from public.project_follows f
     where f.user_id <> v_work.author_id
       and (f.group_id = p_work or f.group_id in (
         select p.id from public.plans p where p.owner_id = v_work.author_id and lower(btrim(p.title)) = lower(btrim(v_work.title))))
  loop
    perform public._notify(v_user, 'project_stage', '/projects#r-' || p_record, '「' || v_work.title || '」 ' || p_stage || ' 단계 기록이 올라왔어요.');
  end loop;
exception when others then
  raise warning 'project stage notice failed: %', sqlerrm;    -- 알림이 실패해도 공개·배포·조정은 그대로 저장된다
end $$;
revoke all on function public._project_stage(uuid, text, text) from public, anon, authenticated;

create or replace function public.project_stage_trg() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_table_name = 'story_works' then
    perform public._project_stage(new.id, '공개', 'work-' || new.id);
  elsif tg_table_name = 'story_episodes' then
    perform public._project_stage(new.work_id, '공개', 'episode-' || new.id);
  elsif tg_table_name = 'mkt_posts' then
    if exists (select 1 from public._project_records() r where r.record_id = 'post-' || new.id) then
      perform public._project_stage(new.work_id, '홍보', 'post-' || new.id);
    end if;
  elsif tg_table_name = 'mkt_changes' then
    perform public._project_stage(new.work_id, '조정', 'change-' || new.id);
  end if;
  return null;
end $$;
revoke all on function public.project_stage_trg() from public, anon, authenticated;

drop trigger if exists project_stage_work_new on public.story_works;
create trigger project_stage_work_new after insert on public.story_works for each row
  when (new.is_published) execute function public.project_stage_trg();
drop trigger if exists project_stage_work on public.story_works;
create trigger project_stage_work after update on public.story_works for each row
  when (new.is_published and old.first_published_at is null) execute function public.project_stage_trg();
drop trigger if exists project_stage_episode_new on public.story_episodes;
create trigger project_stage_episode_new after insert on public.story_episodes for each row
  when (new.is_published) execute function public.project_stage_trg();
drop trigger if exists project_stage_episode on public.story_episodes;
create trigger project_stage_episode after update on public.story_episodes for each row
  when (new.is_published and old.published_at is null) execute function public.project_stage_trg();
drop trigger if exists project_stage_post_new on public.mkt_posts;
create trigger project_stage_post_new after insert on public.mkt_posts for each row
  when (new.status = 'posted' and new.work_id is not null) execute function public.project_stage_trg();
drop trigger if exists project_stage_post on public.mkt_posts;
create trigger project_stage_post after update on public.mkt_posts for each row
  when (new.status = 'posted' and old.status <> 'posted' and new.work_id is not null) execute function public.project_stage_trg();
drop trigger if exists project_stage_change on public.mkt_changes;
create trigger project_stage_change after insert on public.mkt_changes for each row execute function public.project_stage_trg();

-- 이미 공개된 작품의 지금 단계를 적어 둔다(알림은 보내지 않는다).
insert into public.project_stages (work_id, stage)
select distinct on (r.group_id) r.group_id, r.stage
  from public._project_records() r join public.story_works w on w.id = r.group_id
 order by r.group_id, r.happened_at desc
on conflict (work_id) do nothing;

-- 5) 이미지·영상 보관함 ----------------------------------------------------------------------------------------------
-- 공개 보관함, 파일 하나 30MB까지. 그림은 브라우저에서 줄여 webp로 올린다. 올리기는 이메일 확인을 마친 회원, 지우기는 올린 본인만.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-media', 'project-media', true, 31457280, array['image/webp', 'video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do update
   set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "project media insert" on storage.objects;
create policy "project media insert" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'project-media'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|mp4|webm|mov)$'
    and (select public.is_email_confirmed())
  );
drop policy if exists "project media owner select" on storage.objects;
create policy "project media owner select" on storage.objects for select to authenticated
  using (bucket_id = 'project-media' and owner = (select auth.uid()));
drop policy if exists "project media owner delete" on storage.objects;
create policy "project media owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'project-media' and owner = (select auth.uid()));

-- 확인: 오류 없이 실행되면 지금 모이는 기록의 수가 단계별로 나온다.
select stage, count(*) from public._project_records() group by stage order by 1;
