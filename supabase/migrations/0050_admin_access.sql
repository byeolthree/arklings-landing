-- 운영자 화면 보충: 운영자 읽기, 킹덤 숨김·삭제, 회원 목록, 자동 알림, 자주 묻는 질문, 필터 이름 바꾸기, 주소 검사, 기기 토큰 옮기기.
-- 0049 다음에 실행한다. 0046~0049는 고치지 않았다. 기존 데이터를 지우지 않고 여러 번 실행해도 안전하다.
-- 실행 순서: 0046 → 0047 → 0048 → 0049 → 0050.
--
-- 정정: 0049 맨 위 설명의 「운영자 함수 셋」은 넷이 맞다(admin_adjust_credit, admin_grant_pass, admin_revoke_pass, admin_send_notification).
--
-- 규칙 요약
--   · 서버 전용 열쇠는 쓰지 않는다. 운영자 본인 연결과 RLS(app_is_admin())로 읽고 쓴다.
--   · 회원 정보 함수는 닉네임·가입 방식·이메일 확인 여부·가입 시각·크레딧 잔액·이용권 수만 돌려준다. 이메일·연락처는 돌려주지 않는다.
--   · 자동 알림은 DB 트리거가 넣는다(앱이 직접 쓸 수 없다). member_settings.notif_prefs에서 그 종류를 false로 끈 회원에게는 넣지 않는다.
--   · 알림의 이동 주소(link_url)는 웹 주소 모양(스토리 /stories/<작품 번호>, 킹덤 /kingdom)으로 넣는다. 앱 쪽 이동 규칙이 다르면 이 파일의 함수 안 한 줄씩 고친다.

-- 1) 운영자가 읽는 규칙(이용권·크레딧·주문) -----------------------------------------------------------
-- 이 네 표는 본인 줄 읽기만 있었다(0040). 운영자 읽기를 더한다. 쓰기는 여전히 함수로만 한다.
drop policy if exists "credit_ledger read admin" on public.credit_ledger;
create policy "credit_ledger read admin" on public.credit_ledger
  for select to authenticated using ((select public.app_is_admin()));

drop policy if exists "credit_balances read admin" on public.credit_balances;
create policy "credit_balances read admin" on public.credit_balances
  for select to authenticated using ((select public.app_is_admin()));

drop policy if exists "passes read admin" on public.passes;
create policy "passes read admin" on public.passes
  for select to authenticated using ((select public.app_is_admin()));

drop policy if exists "pass_orders read admin" on public.pass_orders;
create policy "pass_orders read admin" on public.pass_orders
  for select to authenticated using ((select public.app_is_admin()));

-- 2) 킹덤 글·댓글 숨김과 삭제(운영자) ---------------------------------------------------------------
-- 글쓴이도 자기 글을 고칠 수 있는 정책이 있어서 hidden_at 열 권한만 열면 글쓴이가 숨김을 풀 수 있다.
-- 그래서 hidden_at은 운영자만 바꾸게 하는 막이를 함께 둔다.
create or replace function public.kingdom_guard_hidden() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.hidden_at is distinct from old.hidden_at and not public.app_is_admin() then
    raise exception 'hidden_admin_only';
  end if;
  return new;
end $$;

drop trigger if exists kingdom_posts_guard_hidden on public.kingdom_posts;
create trigger kingdom_posts_guard_hidden
  before update on public.kingdom_posts
  for each row execute function public.kingdom_guard_hidden();

drop trigger if exists kingdom_comments_guard_hidden on public.kingdom_comments;
create trigger kingdom_comments_guard_hidden
  before update on public.kingdom_comments
  for each row execute function public.kingdom_guard_hidden();

grant update (hidden_at) on public.kingdom_posts, public.kingdom_comments to authenticated;

drop policy if exists "kingdom_posts update admin" on public.kingdom_posts;
create policy "kingdom_posts update admin" on public.kingdom_posts
  for update to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

drop policy if exists "kingdom_posts delete admin" on public.kingdom_posts;
create policy "kingdom_posts delete admin" on public.kingdom_posts
  for delete to authenticated using ((select public.app_is_admin()));

drop policy if exists "kingdom_comments update admin" on public.kingdom_comments;
create policy "kingdom_comments update admin" on public.kingdom_comments
  for update to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

drop policy if exists "kingdom_comments delete admin" on public.kingdom_comments;
create policy "kingdom_comments delete admin" on public.kingdom_comments
  for delete to authenticated using ((select public.app_is_admin()));

-- 주의: 글을 지워도 올린 사진·영상 파일(kingdom-media 보관함)은 이 규칙이 지우지 못한다. 운영자 삭제 서버 동작이 파일도 지워야 한다.

-- 3) 회원 목록과 오늘 가입 수(운영자만 부른다) -----------------------------------------------------------
-- 돌려주는 값에 이메일·연락처는 없다. 닉네임은 프로듀서 닉네임이 있으면 그것, 없으면 공개 이름(profiles.display_name).
-- 가입 방식은 처음 가입한 방식(email / google / kakao ...)이다.
create or replace function public.admin_list_members(p_search text default null, p_limit integer default 50, p_offset integer default 0)
returns table (
  user_id         uuid,
  nickname        text,
  provider        text,
  email_confirmed boolean,
  created_at      timestamptz,
  credit_balance  integer,
  pass_count      integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.app_is_admin() then
    raise exception 'not_admin';
  end if;
  return query
    select u.id,
           coalesce(pp.nickname, pr.display_name, '(이름 없음)')::text,
           coalesce(u.raw_app_meta_data ->> 'provider', 'email')::text,
           (u.email_confirmed_at is not null),
           u.created_at,
           coalesce(cb.balance, 0)::integer,
           coalesce((select count(*) from public.passes ps
                      where ps.user_id = u.id and ps.used_at is null and (ps.expires_at is null or ps.expires_at > now())), 0)::integer
      from auth.users u
      left join public.profiles pr on pr.id = u.id
      left join public.producer_profiles pp on pp.user_id = u.id
      left join public.credit_balances cb on cb.user_id = u.id
     where p_search is null or p_search = ''
        or coalesce(pp.nickname, pr.display_name, '') ilike '%' || replace(replace(p_search, '%', ''), '_', '') || '%'
     order by u.created_at desc
     limit greatest(1, least(coalesce(p_limit, 50), 200))
    offset greatest(0, coalesce(p_offset, 0));
end $$;
revoke all on function public.admin_list_members(text, integer, integer) from public, anon;
grant execute on function public.admin_list_members(text, integer, integer) to authenticated;

-- 오늘(한국 시간 0시부터) 가입한 수: 이메일로 가입한 수와 그 밖의 방식(소셜)의 수를 따로 센다
create or replace function public.admin_count_signups_today()
returns table (total integer, via_email integer, via_social integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  day_start timestamptz := date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
begin
  if (select auth.uid()) is null or not public.app_is_admin() then
    raise exception 'not_admin';
  end if;
  return query
    select count(*)::integer,
           (count(*) filter (where coalesce(u.raw_app_meta_data ->> 'provider', 'email') = 'email'))::integer,
           (count(*) filter (where coalesce(u.raw_app_meta_data ->> 'provider', 'email') <> 'email'))::integer
      from auth.users u
     where u.created_at >= day_start;
end $$;
revoke all on function public.admin_count_signups_today() from public, anon;
grant execute on function public.admin_count_signups_today() to authenticated;

-- 4) 이동 주소 검사(//로 시작하는 주소 막기) ------------------------------------------------------------
-- 「//example.com」「/\example.com」은 브라우저가 다른 사이트 주소로 읽는다. 공백·역슬래시·제어 글자가 든 주소도 막는다.
alter table public.home_banners drop constraint if exists home_banners_link_url_check;
alter table public.home_banners drop constraint if exists home_banners_link_url_ck;
alter table public.home_banners add constraint home_banners_link_url_ck
  check (link_url is null or (char_length(link_url) <= 500 and link_url !~ '[\u0001-\u0020\u007f\\]'
         and (link_url ~ '^https?://[^/]' or (link_url ~ '^/' and link_url !~ '^//')))) not valid;

alter table public.app_notifications drop constraint if exists app_notifications_link_url_check;
alter table public.app_notifications drop constraint if exists app_notifications_link_url_ck;
alter table public.app_notifications add constraint app_notifications_link_url_ck
  check (link_url is null or (char_length(link_url) <= 500 and link_url !~ '[\u0001-\u0020\u007f\\]'
         and (link_url ~ '^https?://[^/]' or (link_url ~ '^/' and link_url !~ '^//')))) not valid;

-- 5) 알림 종류와 자동 알림 -----------------------------------------------------------------------------
alter table public.app_notifications add column if not exists kind text not null default 'notice';
alter table public.app_notifications drop constraint if exists app_notifications_kind_ck;
alter table public.app_notifications add constraint app_notifications_kind_ck
  check (kind in ('new_episode', 'comment', 'like', 'ticket_answer', 'refund_result', 'pass_expiring', 'notice'));
grant insert (kind) on public.app_notifications to authenticated;
grant update (kind) on public.app_notifications to authenticated;
create index if not exists app_notifications_auto_idx on public.app_notifications (audience_ref, kind, created_at desc) where audience = 'user';

-- 한 사람에게 보낸 알림 한 줄을 넣는다(다른 함수 안에서만 부른다. 아무에게도 실행 권한을 주지 않는다).
-- 그 회원이 알림 설정에서 이 종류를 false로 껐으면 넣지 않는다. 넣었으면 true.
create or replace function public._notify_user(p_user uuid, p_kind text, p_title text, p_body text, p_link text) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user is null or p_kind = 'notice' then return false; end if;
  if exists (select 1 from public.member_settings s where s.user_id = p_user and s.notif_prefs ->> p_kind = 'false') then
    return false;
  end if;
  insert into public.app_notifications (kind, title, body, audience, audience_ref, link_url, sent_at, sent_count)
  values (p_kind, left(p_title, 80), left(p_body, 1000), 'user', p_user, p_link, now(), 1);
  return true;
end $$;
revoke all on function public._notify_user(uuid, text, text, text, text) from public, anon, authenticated;

-- 5-1) 회차를 공개하면 그 작품을 읽던 회원에게 ------------------------------------------------------------
create or replace function public.notify_new_episode() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  w public.story_works%rowtype;
  r record;
begin
  if not new.is_published or (tg_op = 'UPDATE' and old.is_published) then return null; end if;
  select * into w from public.story_works where id = new.work_id;
  if not found or not w.is_published then return null; end if;
  for r in select distinct rp.user_id from public.reading_progress rp where rp.work_id = new.work_id loop
    perform public._notify_user(r.user_id, 'new_episode', w.title || ' ' || new.episode_no || '화가 올라왔어요',
                                new.title, '/stories/' || new.work_id::text);
  end loop;
  return null;
end $$;
revoke all on function public.notify_new_episode() from public, anon, authenticated;

drop trigger if exists story_episodes_notify_new on public.story_episodes;
create trigger story_episodes_notify_new
  after insert or update of is_published on public.story_episodes
  for each row execute function public.notify_new_episode();

-- 5-2) 내 글에 댓글이 달리면 ------------------------------------------------------------------------------
create or replace function public.notify_comment() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner uuid;
begin
  select p.author_id into owner from public.kingdom_posts p where p.id = new.post_id;
  if owner is null or owner = new.author_id or new.hidden_at is not null then return null; end if;
  perform public._notify_user(owner, 'comment', '내 글에 댓글이 달렸어요', left(new.body, 100), '/kingdom');
  return null;
end $$;
revoke all on function public.notify_comment() from public, anon, authenticated;

drop trigger if exists kingdom_comments_notify on public.kingdom_comments;
create trigger kingdom_comments_notify
  after insert on public.kingdom_comments
  for each row execute function public.notify_comment();

-- 5-3) 내 글에 좋아요가 눌리면 글 주인에게 알림(글 주인 한 사람에게 하루 한 번만. 어느 글·누가 눌렀는지와 상관없이 하루 안에 이미 받았으면 새로 만들지 않는다) --------------------
create or replace function public.notify_like() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner uuid;
begin
  select p.author_id into owner from public.kingdom_posts p where p.id = new.post_id;
  if owner is null or owner = new.user_id then return null; end if;
  if exists (select 1 from public.app_notifications n
              where n.audience = 'user' and n.audience_ref = owner and n.kind = 'like'
                and n.link_url = '/kingdom' and n.created_at > now() - interval '1 day') then
    return null;
  end if;
  perform public._notify_user(owner, 'like', '내 글에 좋아요가 눌렸어요', '킹덤에서 확인해 보세요.', '/kingdom');
  return null;
end $$;
revoke all on function public.notify_like() from public, anon, authenticated;

drop trigger if exists kingdom_likes_notify on public.kingdom_likes;
create trigger kingdom_likes_notify
  after insert on public.kingdom_likes
  for each row execute function public.notify_like();

-- 5-4) 문의에 답변이 달리면 -------------------------------------------------------------------------------
create or replace function public.notify_ticket_answer() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'answered' and old.status <> 'answered' and new.user_id is not null then
    perform public._notify_user(new.user_id, 'ticket_answer', '문의에 답변이 도착했어요', new.title, null);
  end if;
  return null;
end $$;
revoke all on function public.notify_ticket_answer() from public, anon, authenticated;

drop trigger if exists support_tickets_notify on public.support_tickets;
create trigger support_tickets_notify
  after update of status on public.support_tickets
  for each row execute function public.notify_ticket_answer();

-- 5-5) 환불 요청의 상태가 바뀌면 ---------------------------------------------------------------------------
create or replace function public.notify_refund_result() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status <> old.status and new.status <> 'requested' and new.user_id is not null then
    perform public._notify_user(new.user_id, 'refund_result', '환불 요청 처리 결과를 알려 드려요',
      case new.status when 'approved' then '환불 요청이 승인되었어요.' when 'rejected' then '환불 요청이 받아들여지지 않았어요.' else '환불이 완료되었어요.' end,
      null);
  end if;
  return null;
end $$;
revoke all on function public.notify_refund_result() from public, anon, authenticated;

drop trigger if exists refund_requests_notify on public.refund_requests;
create trigger refund_requests_notify
  after update of status on public.refund_requests
  for each row execute function public.notify_refund_result();

-- 5-6) 이용권 기간 끝 3일 전 알림(함수만. 서버 전용 일정이 매일 부른다) ---------------------------------------
-- 지금부터 2~3일 뒤에 만료되는, 쓰지 않은 이용권이 있는 회원에게 한 통씩. 하루에 한 번만 부르면 같은 이용권이 두 번 걸리지 않는다.
-- 아무에게도 실행 권한을 주지 않는다(일정이 소유자 권한으로 부른다).
create or replace function public.notify_expiring_passes() returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  sent integer := 0;
begin
  for r in
    select ps.user_id, count(*)::integer as n, min(ps.expires_at) as first_end
      from public.passes ps
     where ps.used_at is null and ps.expires_at > now() + interval '2 days' and ps.expires_at <= now() + interval '3 days'
     group by ps.user_id
  loop
    if public._notify_user(r.user_id, 'pass_expiring', '이용권 기간이 곧 끝나요',
                           '쓰지 않은 이용권 ' || r.n || '장이 3일 안에 만료돼요.', null) then
      sent := sent + 1;
    end if;
  end loop;
  return sent;
end $$;
revoke all on function public.notify_expiring_passes() from public, anon, authenticated;
-- 일정(아키텍터가 승인한 뒤 서울 SQL Editor에서 실행. 0025와 같은 방식. 지금은 주석으로만 둔다):
--   create extension if not exists pg_cron;
--   select cron.schedule('notify-expiring-passes', '0 0 * * *', $$select public.notify_expiring_passes()$$);   -- 매일 00:00(UTC) = 한국 시간 오전 9시
--   들어낼 때: select cron.unschedule('notify-expiring-passes');

-- 6) 자주 묻는 질문 --------------------------------------------------------------------------------------
create table if not exists public.faq_items (
  id           uuid primary key default gen_random_uuid(),
  question     text not null check (char_length(question) between 1 and 200 and question !~ '[\u0001-\u001f\u007f<>]'),
  answer       text not null check (char_length(answer) between 1 and 3000 and answer !~ '[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]'),
  sort_order   integer not null default 0,
  is_published boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  updated_by   uuid references auth.users(id) on delete set null
);
create index if not exists faq_items_list_idx on public.faq_items (is_published, sort_order);

drop trigger if exists faq_items_touch on public.faq_items;
create trigger faq_items_touch
  before update on public.faq_items
  for each row execute function public.admin_touch();

alter table public.faq_items enable row level security;
revoke all on public.faq_items from anon, authenticated;
grant select on public.faq_items to anon, authenticated;
grant insert, update, delete on public.faq_items to authenticated;   -- 아래 정책이 운영자만 통과시킨다

drop policy if exists "faq_items read" on public.faq_items;
create policy "faq_items read" on public.faq_items
  for select to anon, authenticated using (is_published or (select public.app_is_admin()));

drop policy if exists "faq_items insert admin" on public.faq_items;
create policy "faq_items insert admin" on public.faq_items
  for insert to authenticated with check ((select public.app_is_admin()));

drop policy if exists "faq_items update admin" on public.faq_items;
create policy "faq_items update admin" on public.faq_items
  for update to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

drop policy if exists "faq_items delete admin" on public.faq_items;
create policy "faq_items delete admin" on public.faq_items
  for delete to authenticated using ((select public.app_is_admin()));

-- 7) 장르·시대 이름 바꾸기(이미 붙은 작품도 함께) ---------------------------------------------------------
-- 돌려주는 값: {ok:true, works:바뀐 작품 수} 또는 {ok:false, reason}
--   reason: login_required / not_admin / bad_request / not_found / duplicate(같은 종류에 이미 그 이름이 있다)
create or replace function public.admin_rename_taxonomy_item(p_id smallint, p_new_name text) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  t public.taxonomy_items%rowtype;
  new_name text := btrim(coalesce(p_new_name, ''));
  n integer := 0;
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'login_required'); end if;
  if not public.app_is_admin() then return jsonb_build_object('ok', false, 'reason', 'not_admin'); end if;
  if char_length(new_name) not between 1 and 20 or new_name ~ '[\u0001-\u001f\u007f<>]' then
    return jsonb_build_object('ok', false, 'reason', 'bad_request');
  end if;
  select * into t from public.taxonomy_items where id = p_id for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if t.name = new_name then return jsonb_build_object('ok', true, 'works', 0); end if;
  if exists (select 1 from public.taxonomy_items x where x.kind = t.kind and x.name = new_name) then
    return jsonb_build_object('ok', false, 'reason', 'duplicate');
  end if;
  update public.taxonomy_items set name = new_name where id = p_id;
  if t.kind = 'genre' then
    -- 이름을 바꾸고, 새 이름이 이미 있던 작품은 중복을 걸러 순서를 지킨다
    update public.story_works w
       set genres = (select coalesce(array_agg(g order by first_pos), '{}')
                       from (select g, min(pos) as first_pos
                               from unnest(array_replace(w.genres, t.name, new_name)) with ordinality as x(g, pos)
                              group by g) d)
     where t.name = any (w.genres);
  else
    update public.story_works set era = new_name where era = t.name;
  end if;
  get diagnostics n = row_count;
  insert into public.admin_audit (admin_id, target_table, target_id, action, detail)
  values (uid, 'taxonomy_items', p_id::text, 'update', jsonb_build_object('kind', t.kind, 'from', t.name, 'to', new_name, 'works', n));
  return jsonb_build_object('ok', true, 'works', n);
end $$;
revoke all on function public.admin_rename_taxonomy_item(smallint, text) from public, anon;
grant execute on function public.admin_rename_taxonomy_item(smallint, text) to authenticated;

-- 8) 기기 토큰 옮기기 -----------------------------------------------------------------------------------
-- 같은 기기 토큰으로 다른 계정이 로그인하면 그 토큰을 지금 로그인한 계정으로 옮긴다(이전 계정에는 더 이상 알림이 가지 않는다).
-- 돌려주는 값: {ok:true, moved:다른 계정에서 옮겼는지} 또는 {ok:false, reason}  reason: login_required / email_required / bad_request
create or replace function public.claim_push_token(p_token text, p_platform text) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  prev uuid;
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'login_required'); end if;
  if not public.app_is_member() then return jsonb_build_object('ok', false, 'reason', 'email_required'); end if;
  if p_token is null or char_length(p_token) not between 1 and 500 or p_platform is null or p_platform not in ('ios', 'android', 'web') then
    return jsonb_build_object('ok', false, 'reason', 'bad_request');
  end if;
  select user_id into prev from public.push_tokens where token = p_token for update;
  if not found then
    insert into public.push_tokens (user_id, token, platform) values (uid, p_token, p_platform);
    return jsonb_build_object('ok', true, 'moved', false);
  end if;
  update public.push_tokens set user_id = uid, platform = p_platform, last_used_at = now() where token = p_token;
  return jsonb_build_object('ok', true, 'moved', prev <> uid);
end $$;
revoke all on function public.claim_push_token(text, text) from public, anon;
grant execute on function public.claim_push_token(text, text) to authenticated;
