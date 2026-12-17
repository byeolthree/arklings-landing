-- 운영자 화면 3/4: 이용권 상품, 앱 고정 문구, 약관, 앱 동작 스위치, 고객 문의.
-- 0047 다음에 실행한다. 기존 데이터를 지우지 않고 여러 번 실행해도 안전하다.
--
-- 규칙 요약
--   · 이용권 이름·가격·기간·크레딧은 이 파일이 값을 넣지 않는다. 운영자가 A7 화면에서 pass_products에 넣는다(2026-12-14 결정: 이용권 방식).
--   · 게시 중인 상품·고정 문구·약관·스위치는 누구나 읽는다(로그인 전 팝업과 점검 안내가 읽는다). 쓰기는 운영자만.
--   · 고객 문의는 보낸 본인과 운영자만 읽는다. 회원은 새 문의만 넣고 상태·답변 칸은 못 쓴다.
--   · 약관(legal_docs)은 고치면 버전이 오르는 방식이라 줄을 고치거나 지울 수 없고 새 줄만 더한다.
--   · 웹의 동의 문구 lib/consent.ts(CONSENT_VERSION)와 이 표의 버전을 어떻게 맞출지는 정해지지 않았다(명세 A7). 이 파일은 둘을 잇지 않는다.

-- 0) 운영자가 고친 사람·때를 자동으로 채우는 작은 함수(아래 표들이 쓴다) ---------------------------------
create or replace function public.admin_touch() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  return new;
end $$;

-- 1) 이용권 상품 ----------------------------------------------------------------------------------
create table if not exists public.pass_products (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 1 and 40 and name !~ '[\u0001-\u001f\u007f<>]'),
  price_won    integer not null check (price_won >= 0),
  duration_days integer check (duration_days is null or duration_days between 1 and 3650),   -- 이용 기간. 비면 기간 제한 없음
  credits      integer not null default 0 check (credits >= 0),   -- 받는 크레딧
  sort_order   integer not null default 0,
  is_published boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  updated_by   uuid references auth.users(id) on delete set null
);
create index if not exists pass_products_list_idx on public.pass_products (is_published, sort_order);

drop trigger if exists pass_products_touch on public.pass_products;
create trigger pass_products_touch
  before update on public.pass_products
  for each row execute function public.admin_touch();

alter table public.pass_products enable row level security;
revoke all on public.pass_products from anon, authenticated;
grant select on public.pass_products to anon, authenticated;
grant insert, update, delete on public.pass_products to authenticated;   -- 아래 정책이 운영자만 통과시킨다

drop policy if exists "pass_products read" on public.pass_products;
create policy "pass_products read" on public.pass_products
  for select to anon, authenticated using (is_published or (select public.app_is_admin()));

drop policy if exists "pass_products insert admin" on public.pass_products;
create policy "pass_products insert admin" on public.pass_products
  for insert to authenticated with check ((select public.app_is_admin()));

drop policy if exists "pass_products update admin" on public.pass_products;
create policy "pass_products update admin" on public.pass_products
  for update to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

drop policy if exists "pass_products delete admin" on public.pass_products;
create policy "pass_products delete admin" on public.pass_products
  for delete to authenticated using ((select public.app_is_admin()));

-- 2) 앱 고정 문구 ---------------------------------------------------------------------------------
-- 자리 이름(key)은 앱이 정한다(예: capture_warning, credit_empty, login_needed, pass_guide). 처음 값은 운영자가 앱 명세 C-4·C-5의 확정 문구로 넣는다.
create table if not exists public.app_texts (
  key        text primary key check (key ~ '^[a-z][a-z0-9_]{1,59}$'),
  body       text not null check (char_length(body) between 1 and 2000 and body !~ '[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]'),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

drop trigger if exists app_texts_touch on public.app_texts;
create trigger app_texts_touch
  before update on public.app_texts
  for each row execute function public.admin_touch();

alter table public.app_texts enable row level security;
revoke all on public.app_texts from anon, authenticated;
grant select on public.app_texts to anon, authenticated;
grant insert, update, delete on public.app_texts to authenticated;   -- 아래 정책이 운영자만 통과시킨다

drop policy if exists "app_texts read" on public.app_texts;
create policy "app_texts read" on public.app_texts
  for select to anon, authenticated using (true);

drop policy if exists "app_texts insert admin" on public.app_texts;
create policy "app_texts insert admin" on public.app_texts
  for insert to authenticated with check ((select public.app_is_admin()));

drop policy if exists "app_texts update admin" on public.app_texts;
create policy "app_texts update admin" on public.app_texts
  for update to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

drop policy if exists "app_texts delete admin" on public.app_texts;
create policy "app_texts delete admin" on public.app_texts
  for delete to authenticated using ((select public.app_is_admin()));

-- 3) 약관 ---------------------------------------------------------------------------------------
-- 고치면 같은 종류의 새 버전 줄을 더한다. 시행일(effective_at)이 지난 줄 가운데 가장 높은 버전이 지금 약관이다.
create table if not exists public.legal_docs (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null check (kind in ('terms', 'privacy', 'marketing')),   -- 이용약관 / 개인정보 수집·이용 / 마케팅 수신
  version      integer not null check (version >= 1),
  body         text not null check (char_length(body) between 1 and 50000),
  effective_at timestamptz not null default now(),
  created_by   uuid references auth.users(id) on delete set null,
  created_at   timestamptz not null default now(),
  constraint legal_docs_kind_version_key unique (kind, version)
);

alter table public.legal_docs enable row level security;
revoke all on public.legal_docs from anon, authenticated;
grant select on public.legal_docs to anon, authenticated;
grant insert on public.legal_docs to authenticated;   -- 줄을 고치거나 지우는 권한은 아무에게도 없다(버전은 늘기만 한다)

drop policy if exists "legal_docs read" on public.legal_docs;
create policy "legal_docs read" on public.legal_docs
  for select to anon, authenticated using (effective_at <= now() or (select public.app_is_admin()));

drop policy if exists "legal_docs insert admin" on public.legal_docs;
create policy "legal_docs insert admin" on public.legal_docs
  for insert to authenticated with check ((select public.app_is_admin()));

-- 4) 앱 동작 스위치(app_flags) ---------------------------------------------------------------------
-- 앱 설정표(app_settings, 숫자)와 따로 둔다. 켜짐/꺼짐만 다룬다. 「비회원 구매 허용」 스위치는 만들지 않는다(명세 9-2 확인 전).
create table if not exists public.app_flags (
  key        text primary key check (key ~ '^[a-z][a-z0-9_]{1,59}$'),
  enabled    boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

drop trigger if exists app_flags_touch on public.app_flags;
create trigger app_flags_touch
  before update on public.app_flags
  for each row execute function public.admin_touch();

alter table public.app_flags enable row level security;
revoke all on public.app_flags from anon, authenticated;
grant select on public.app_flags to anon, authenticated;
grant insert, update, delete on public.app_flags to authenticated;   -- 아래 정책이 운영자만 통과시킨다

drop policy if exists "app_flags read" on public.app_flags;
create policy "app_flags read" on public.app_flags
  for select to anon, authenticated using (true);

drop policy if exists "app_flags insert admin" on public.app_flags;
create policy "app_flags insert admin" on public.app_flags
  for insert to authenticated with check ((select public.app_is_admin()));

drop policy if exists "app_flags update admin" on public.app_flags;
create policy "app_flags update admin" on public.app_flags
  for update to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

drop policy if exists "app_flags delete admin" on public.app_flags;
create policy "app_flags delete admin" on public.app_flags
  for delete to authenticated using ((select public.app_is_admin()));

-- 첫 스위치(앱 명세 A7). 이미 있으면 건드리지 않는다.
insert into public.app_flags (key, enabled) values
  ('maintenance', false),            -- 점검 안내
  ('capture_warning', true),         -- 캡처 경고 사용
  ('social_login_buttons', true),    -- 간편 로그인 버튼 보이기
  ('signup_open', true)              -- 새 회원 가입 받기
on conflict (key) do nothing;

-- 5) 고객 문의 ----------------------------------------------------------------------------------
create table if not exists public.support_tickets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete set null,   -- 탈퇴해도 문의 기록은 남는다(보관 기간은 전문가 확인 필요)
  kind        text not null check (kind in ('bug', 'payment', 'account', 'suggestion', 'other')),
  title       text not null check (char_length(title) between 1 and 100 and title !~ '[\u0001-\u001f\u007f<>]'),
  body        text not null check (char_length(body) between 1 and 3000 and body !~ '[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]'),
  reply_email text check (reply_email is null or (char_length(reply_email) <= 200 and reply_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  status      text not null default 'open' check (status in ('open', 'answered')),
  answer      text check (answer is null or (char_length(answer) between 1 and 3000 and answer !~ '[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]')),
  answered_by uuid references auth.users(id) on delete set null,
  answered_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint support_tickets_answered check (status = 'open' or (answer is not null and answered_at is not null))
);
create index if not exists support_tickets_status_idx on public.support_tickets (status, created_at desc);
create index if not exists support_tickets_user_idx on public.support_tickets (user_id, created_at desc);

drop trigger if exists support_tickets_set_updated_at on public.support_tickets;
create trigger support_tickets_set_updated_at
  before update on public.support_tickets
  for each row execute function public.set_updated_at();

alter table public.support_tickets enable row level security;
revoke all on public.support_tickets from anon, authenticated;
grant select on public.support_tickets to authenticated;
grant insert (user_id, kind, title, body, reply_email) on public.support_tickets to authenticated;   -- 상태·답변 칸은 회원이 못 쓴다
grant update (status, answer, answered_by, answered_at) on public.support_tickets to authenticated;   -- 아래 정책이 운영자만 통과시킨다

drop policy if exists "support_tickets read" on public.support_tickets;
create policy "support_tickets read" on public.support_tickets
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.app_is_admin()));

drop policy if exists "support_tickets insert own" on public.support_tickets;
create policy "support_tickets insert own" on public.support_tickets
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.app_is_member()));

drop policy if exists "support_tickets update admin" on public.support_tickets;
create policy "support_tickets update admin" on public.support_tickets
  for update to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()));
