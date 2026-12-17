-- 운영자 화면 4/4: 환불 요청, 앱 알림, 기기 토큰, 회원 설정, 운영자 지급·회수·발송 함수.
-- 0048 다음에 실행한다(0046의 admin_audit, 0040의 이용권·크레딧 표와 함수를 쓴다). 기존 데이터를 지우지 않고 여러 번 실행해도 안전하다.
--
-- 규칙 요약
--   · 비회원 구매 표는 만들지 않는다(명세 9-2 확인 전). 웹의 notifications(프로젝트 알림 5종)는 그대로 두고 앱 알림은 app_notifications로 따로 둔다.
--   · 회원 개인 정보가 든 표(환불 요청, 알림 읽음, 기기 토큰, 회원 설정)는 본인과 운영자만 읽는다. 회원은 본인 줄만 쓴다.
--   · 이용권·크레딧은 앱이 직접 못 쓴다(0040). 운영자 지급·회수도 서버 전용 열쇠 대신 아래 함수 셋으로만 한다.
--     함수 안에서 맨 위에 운영자 여부를 다시 확인하고, 이유(필수)와 함께 admin_audit에 남긴다.
--       admin_adjust_credit   : 크레딧 지급(+)·회수(-). 잔액이 모자라면 막는다.
--       admin_grant_pass      : 이용권 지급(passes.source='admin')
--       admin_revoke_pass     : 이용권 회수(쓰지 않은 이용권을 지금 시각으로 만료시킨다. 줄은 남는다)
--       admin_send_notification: 만들어 둔 알림을 보낸 것으로 바꾸고 받는 사람 수를 센다

-- 1) 환불 요청 ----------------------------------------------------------------------------------
-- 환불 규칙은 앱 명세 9-3 확인 전이다. 이 표는 요청과 처리 상태만 받는다(돈을 움직이지 않는다).
create table if not exists public.refund_requests (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete set null,
  order_id    uuid references public.pass_orders(id) on delete set null,
  reason      text not null check (char_length(reason) between 1 and 60 and reason !~ '[\u0001-\u001f\u007f<>]'),
  detail      text not null default '' check (char_length(detail) <= 2000 and detail !~ '[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]'),
  status      text not null default 'requested' check (status in ('requested', 'approved', 'rejected', 'done')),
  handled_by  uuid references auth.users(id) on delete set null,
  handled_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists refund_requests_status_idx on public.refund_requests (status, created_at desc);
create index if not exists refund_requests_user_idx on public.refund_requests (user_id, created_at desc);
-- 같은 주문에 처리 중인 요청은 하나만
create unique index if not exists refund_requests_open_order_key on public.refund_requests (order_id) where order_id is not null and status in ('requested', 'approved');

drop trigger if exists refund_requests_set_updated_at on public.refund_requests;
create trigger refund_requests_set_updated_at
  before update on public.refund_requests
  for each row execute function public.set_updated_at();

alter table public.refund_requests enable row level security;
revoke all on public.refund_requests from anon, authenticated;
grant select on public.refund_requests to authenticated;
grant insert (user_id, order_id, reason, detail) on public.refund_requests to authenticated;   -- 상태 칸은 회원이 못 쓴다
grant update (status, handled_by, handled_at) on public.refund_requests to authenticated;   -- 아래 정책이 운영자만 통과시킨다

drop policy if exists "refund_requests read" on public.refund_requests;
create policy "refund_requests read" on public.refund_requests
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.app_is_admin()));

-- 본인 주문에 대해서만 낼 수 있다(주문 표의 본인 읽기 규칙이 적용된다)
drop policy if exists "refund_requests insert own" on public.refund_requests;
create policy "refund_requests insert own" on public.refund_requests
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select public.app_is_member())
    and exists (select 1 from public.pass_orders o where o.id = order_id and o.user_id = (select auth.uid()))
  );

drop policy if exists "refund_requests update admin" on public.refund_requests;
create policy "refund_requests update admin" on public.refund_requests
  for update to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

-- 2) 앱 알림 ------------------------------------------------------------------------------------
-- audience: all(전체) / work_recommenders(audience_ref 작품을 추천한 회원) / user(audience_ref 한 사람).
-- 「나에게 먼저 보내 보기」는 audience='user', audience_ref=운영자 본인으로 만들어 보낸다.
-- 보내기는 admin_send_notification()으로만 한다(sent_at·sent_count 칸은 직접 못 쓴다). 보낸 알림은 고치거나 지울 수 없다.
create table if not exists public.app_notifications (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(title) between 1 and 80 and title !~ '[\u0001-\u001f\u007f<>]'),
  body         text not null check (char_length(body) between 1 and 1000 and body !~ '[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]'),
  audience     text not null check (audience in ('all', 'work_recommenders', 'user')),
  audience_ref uuid,
  link_url     text check (link_url is null or (char_length(link_url) <= 500 and link_url ~ '^(https?://|/)')),
  scheduled_at timestamptz,
  sent_at      timestamptz,
  sent_count   integer check (sent_count is null or sent_count >= 0),
  created_by   uuid references auth.users(id) on delete set null,
  created_at   timestamptz not null default now(),
  constraint app_notifications_ref check ((audience = 'all' and audience_ref is null) or (audience <> 'all' and audience_ref is not null)),
  constraint app_notifications_sent check ((sent_at is null) = (sent_count is null))
);
create index if not exists app_notifications_sent_idx on public.app_notifications (sent_at desc);
create index if not exists app_notifications_due_idx on public.app_notifications (scheduled_at) where sent_at is null;

alter table public.app_notifications enable row level security;
revoke all on public.app_notifications from anon, authenticated;
grant select on public.app_notifications to authenticated;
grant insert (title, body, audience, audience_ref, link_url, scheduled_at, created_by) on public.app_notifications to authenticated;
grant update (title, body, audience, audience_ref, link_url, scheduled_at) on public.app_notifications to authenticated;
grant delete on public.app_notifications to authenticated;   -- 아래 정책이 운영자만(보내기 전 줄만) 통과시킨다

-- 읽기: 운영자는 전부. 회원은 보낸 알림 가운데 자기에게 온 것만.
drop policy if exists "app_notifications read" on public.app_notifications;
create policy "app_notifications read" on public.app_notifications
  for select to authenticated
  using (
    (select public.app_is_admin())
    or (
      sent_at is not null and sent_at <= now()
      and (
        audience = 'all'
        or (audience = 'user' and audience_ref = (select auth.uid()))
        or (audience = 'work_recommenders' and exists (
              select 1 from public.credit_ledger l
               where l.user_id = (select auth.uid()) and l.kind = 'recommend' and l.work_id = audience_ref))
      )
    )
  );

drop policy if exists "app_notifications insert admin" on public.app_notifications;
create policy "app_notifications insert admin" on public.app_notifications
  for insert to authenticated
  with check ((select public.app_is_admin()) and created_by = (select auth.uid()));

drop policy if exists "app_notifications update admin" on public.app_notifications;
create policy "app_notifications update admin" on public.app_notifications
  for update to authenticated
  using ((select public.app_is_admin()) and sent_at is null)
  with check ((select public.app_is_admin()) and sent_at is null);

drop policy if exists "app_notifications delete admin" on public.app_notifications;
create policy "app_notifications delete admin" on public.app_notifications
  for delete to authenticated using ((select public.app_is_admin()) and sent_at is null);

-- 읽음 기록
create table if not exists public.app_notification_reads (
  notification_id uuid not null references public.app_notifications(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  read_at         timestamptz not null default now(),
  primary key (notification_id, user_id)
);
create index if not exists app_notification_reads_user_idx on public.app_notification_reads (user_id, read_at desc);

alter table public.app_notification_reads enable row level security;
revoke all on public.app_notification_reads from anon, authenticated;
grant select, insert on public.app_notification_reads to authenticated;

drop policy if exists "app_notification_reads read" on public.app_notification_reads;
create policy "app_notification_reads read" on public.app_notification_reads
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.app_is_admin()));

-- 자기에게 보이는 알림만 읽음으로 표시할 수 있다(알림 표의 읽기 규칙이 적용된다)
drop policy if exists "app_notification_reads insert own" on public.app_notification_reads;
create policy "app_notification_reads insert own" on public.app_notification_reads
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.app_notifications n where n.id = notification_id)
  );

-- 3) 기기 토큰(푸시) ----------------------------------------------------------------------------
-- 푸시 발송은 이 표가 채워진 뒤에 붙인다. 지금은 앱이 토큰을 저장하는 자리만 만든다.
create table if not exists public.push_tokens (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  token        text not null check (char_length(token) between 1 and 500),
  platform     text not null check (platform in ('ios', 'android', 'web')),
  last_used_at timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  constraint push_tokens_token_key unique (token)
);
create index if not exists push_tokens_user_idx on public.push_tokens (user_id);

alter table public.push_tokens enable row level security;
revoke all on public.push_tokens from anon, authenticated;
grant select, delete on public.push_tokens to authenticated;
grant insert (user_id, token, platform) on public.push_tokens to authenticated;
grant update (last_used_at) on public.push_tokens to authenticated;

drop policy if exists "push_tokens read" on public.push_tokens;
create policy "push_tokens read" on public.push_tokens
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.app_is_admin()));

drop policy if exists "push_tokens insert own" on public.push_tokens;
create policy "push_tokens insert own" on public.push_tokens
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.app_is_member()));

drop policy if exists "push_tokens update own" on public.push_tokens;
create policy "push_tokens update own" on public.push_tokens
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "push_tokens delete own" on public.push_tokens;
create policy "push_tokens delete own" on public.push_tokens
  for delete to authenticated using (user_id = (select auth.uid()));

-- 4) 회원 설정 ----------------------------------------------------------------------------------
-- notif_prefs: {"알림종류": true|false} 모양. 알림 종류 이름은 앱 명세 9-8이 정한다. 비어 있으면 앱의 기본값을 쓴다.
create table if not exists public.member_settings (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  notif_prefs jsonb not null default '{}'::jsonb check (jsonb_typeof(notif_prefs) = 'object'),
  newsletter  boolean not null default false,   -- 소식 받기(마케팅 수신)
  updated_at  timestamptz not null default now()
);

drop trigger if exists member_settings_set_updated_at on public.member_settings;
create trigger member_settings_set_updated_at
  before update on public.member_settings
  for each row execute function public.set_updated_at();

alter table public.member_settings enable row level security;
revoke all on public.member_settings from anon, authenticated;
grant select on public.member_settings to authenticated;
grant insert (user_id, notif_prefs, newsletter) on public.member_settings to authenticated;
grant update (notif_prefs, newsletter) on public.member_settings to authenticated;

drop policy if exists "member_settings read" on public.member_settings;
create policy "member_settings read" on public.member_settings
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.app_is_admin()));

drop policy if exists "member_settings insert own" on public.member_settings;
create policy "member_settings insert own" on public.member_settings
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.app_is_member()));

drop policy if exists "member_settings update own" on public.member_settings;
create policy "member_settings update own" on public.member_settings
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 5) 운영자 지급·회수·발송 함수 --------------------------------------------------------------------
-- 돌려주는 값: {ok:true, ...} 또는 {ok:false, reason}
--   reason: login_required / not_admin / bad_request / not_found / insufficient_credit
create or replace function public.admin_adjust_credit(p_user uuid, p_amount integer, p_reason text) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  newbal integer;
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'login_required'); end if;
  if not public.app_is_admin() then return jsonb_build_object('ok', false, 'reason', 'not_admin'); end if;
  if p_user is null or p_amount is null or p_amount = 0 or abs(p_amount) > 100000
     or p_reason is null or char_length(btrim(p_reason)) not between 1 and 200 then
    return jsonb_build_object('ok', false, 'reason', 'bad_request');
  end if;
  if not exists (select 1 from auth.users u where u.id = p_user) then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;
  begin
    newbal := public._apply_credit(p_user, 'adjust', p_amount, null, null);
  exception when others then
    if sqlerrm = 'insufficient_credit' then
      return jsonb_build_object('ok', false, 'reason', 'insufficient_credit');
    end if;
    raise;
  end;
  insert into public.admin_audit (admin_id, target_table, target_id, action, detail)
  values (uid, 'credit_ledger', p_user::text, case when p_amount > 0 then 'grant' else 'revoke' end,
          jsonb_build_object('amount', p_amount, 'reason', btrim(p_reason)));
  return jsonb_build_object('ok', true, 'balance', newbal);
end $$;
revoke all on function public.admin_adjust_credit(uuid, integer, text) from public, anon;
grant execute on function public.admin_adjust_credit(uuid, integer, text) to authenticated;

create or replace function public.admin_grant_pass(p_user uuid, p_count integer, p_expires_at timestamptz, p_reason text) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'login_required'); end if;
  if not public.app_is_admin() then return jsonb_build_object('ok', false, 'reason', 'not_admin'); end if;
  if p_user is null or p_count is null or p_count not between 1 and 100
     or (p_expires_at is not null and p_expires_at <= now())
     or p_reason is null or char_length(btrim(p_reason)) not between 1 and 200 then
    return jsonb_build_object('ok', false, 'reason', 'bad_request');
  end if;
  if not exists (select 1 from auth.users u where u.id = p_user) then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;
  insert into public.passes (user_id, source, expires_at)
  select p_user, 'admin', p_expires_at from generate_series(1, p_count);
  insert into public.admin_audit (admin_id, target_table, target_id, action, detail)
  values (uid, 'passes', p_user::text, 'grant',
          jsonb_build_object('count', p_count, 'expires_at', p_expires_at, 'reason', btrim(p_reason)));
  return jsonb_build_object('ok', true, 'granted', p_count);
end $$;
revoke all on function public.admin_grant_pass(uuid, integer, timestamptz, text) from public, anon;
grant execute on function public.admin_grant_pass(uuid, integer, timestamptz, text) to authenticated;

create or replace function public.admin_revoke_pass(p_user uuid, p_count integer, p_reason text) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  n integer;
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'login_required'); end if;
  if not public.app_is_admin() then return jsonb_build_object('ok', false, 'reason', 'not_admin'); end if;
  if p_user is null or p_count is null or p_count not between 1 and 100
     or p_reason is null or char_length(btrim(p_reason)) not between 1 and 200 then
    return jsonb_build_object('ok', false, 'reason', 'bad_request');
  end if;
  if not exists (select 1 from auth.users u where u.id = p_user) then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;
  -- 쓰지 않았고 아직 만료되지 않은 이용권 가운데 먼저 만료될 것부터 지금 시각으로 만료시킨다(줄은 남는다)
  with target as (
    select id from public.passes
     where user_id = p_user and used_at is null and (expires_at is null or expires_at > now())
     order by expires_at nulls last, created_at
     limit p_count
     for update
  )
  update public.passes p set expires_at = now() from target t where p.id = t.id;
  get diagnostics n = row_count;
  insert into public.admin_audit (admin_id, target_table, target_id, action, detail)
  values (uid, 'passes', p_user::text, 'revoke',
          jsonb_build_object('count', n, 'asked', p_count, 'reason', btrim(p_reason)));
  return jsonb_build_object('ok', true, 'revoked', n);
end $$;
revoke all on function public.admin_revoke_pass(uuid, integer, text) from public, anon;
grant execute on function public.admin_revoke_pass(uuid, integer, text) to authenticated;

create or replace function public.admin_send_notification(p_id uuid) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  n public.app_notifications%rowtype;
  cnt integer;
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'login_required'); end if;
  if not public.app_is_admin() then return jsonb_build_object('ok', false, 'reason', 'not_admin'); end if;
  select * into n from public.app_notifications where id = p_id for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if n.sent_at is not null then return jsonb_build_object('ok', false, 'reason', 'bad_request'); end if;
  if n.audience = 'all' then
    select count(*) into cnt from auth.users;
  elsif n.audience = 'user' then
    select count(*) into cnt from auth.users u where u.id = n.audience_ref;
  else
    select count(distinct l.user_id) into cnt from public.credit_ledger l where l.kind = 'recommend' and l.work_id = n.audience_ref;
  end if;
  update public.app_notifications set sent_at = now(), sent_count = cnt where id = p_id;
  insert into public.admin_audit (admin_id, target_table, target_id, action, detail)
  values (uid, 'app_notifications', p_id::text, 'send', jsonb_build_object('audience', n.audience, 'sent_count', cnt));
  return jsonb_build_object('ok', true, 'sent_count', cnt);
end $$;
revoke all on function public.admin_send_notification(uuid) from public, anon;
grant execute on function public.admin_send_notification(uuid) to authenticated;
