-- 앱·웹 공통 데이터 설계 1/6: 소속 나라, 앱 설정값, 프로듀서 프로필.
-- 설계 문서: docs/shared-data-design.md. 실행은 계획 세션이 한다(이 파일은 실행만 하면 기존 화면에 영향이 없다).
-- 기존 표는 하나도 고치지 않는다. 여러 번 실행해도 안전하다. 0037 다음에 0038~0043을 번호 순서대로 한 번에 실행한다
-- (0040의 함수가 0043의 기록 함수를 부르므로, 0043까지 실행하기 전에는 이용권·추천 함수를 쓰지 않는다).
--
-- 규칙 요약
--   · nations: 나라·계열은 바뀔 수 있어 표로 둔다(명세서 3). 읽기 누구나, 쓰기는 운영자만.
--   · app_settings: 아직 정하지 않은 숫자(이용권 1장당 크레딧, 공유 보상 등)를 코드가 아니라 표에 둔다(명세서 7).
--     읽기 로그인한 사람, 쓰기는 서버 전용 열쇠(또는 SQL Editor)만(정책 없음).
--   · producer_profiles: 독자(프로듀서) 공개 프로필. 웹의 profiles(공개 이름)·creator_profiles(크리에이터)와 별개다.
--     한 사람이 프로듀서와 크리에이터를 겸할 수 있으므로 셋 모두 같은 user_id(auth.users)를 쓴다.

-- 0) 운영자 확인(앱 표 정책 전용) ---------------------------------------------------------------
-- 기존 is_admin()(0003)은 로그인한 사람만 실행할 수 있어서, 로그인 없는 구경(anon)이 읽는 표의 정책에서 부르면 「permission denied」가 난다.
-- 기존 함수의 권한은 바꾸지 않고, anon도 부를 수 있는 같은 뜻의 함수를 하나 더 둔다(로그인 없으면 false).
create or replace function public.app_is_admin() returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke all on function public.app_is_admin() from public;
grant execute on function public.app_is_admin() to anon, authenticated;

-- 0-2) 앱 회원 확인(앱 표·함수 전용) ----------------------------------------------------------------
-- 앱은 이메일·카카오·네이버·구글로 가입한다(명세서 C-9). 카카오처럼 이메일 없이 들어온 소셜 계정도 회차 열기·추천·킹덤 글쓰기·공유를 할 수 있어야 한다.
-- 그래서 웹의 is_email_confirmed()(이메일 확인을 마친 계정만, 0007)와 별개로, 앱 쪽 표·함수는 아래 함수를 쓴다. is_email_confirmed()는 그대로다.
--   · 통과: ① 이메일 확인을 마친 계정  또는  ② 소셜 로그인(이메일이 아닌 방식) 연결이 있는 계정
--   · 막힘: 이메일로 가입만 하고 확인 메일을 누르지 않은 계정, 로그인하지 않은 사람
create or replace function public.app_is_member() returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.users u
     where u.id = (select auth.uid())
       and (
         (u.email is not null and u.email_confirmed_at is not null)
         or exists (select 1 from auth.identities i where i.user_id = u.id and i.provider <> 'email')
       )
  );
$$;
revoke all on function public.app_is_member() from public, anon;
grant execute on function public.app_is_member() to authenticated;

-- 1) 소속 나라 ------------------------------------------------------------------------------
create table if not exists public.nations (
  id          smallint primary key generated always as identity,
  code        text not null unique check (code ~ '^[a-z][a-z0-9_]{1,19}$'),   -- 코드에서 쓰는 영문 이름(바뀌지 않는다)
  name        text not null check (char_length(name) between 1 and 20),         -- 화면에 보이는 이름
  lineage     text not null check (lineage in ('silla', 'goguryeo', 'baekje', 'etc')),  -- 계열
  sort_order  integer not null default 0,
  is_active   boolean not null default true,                                   -- 나중에 없애도 옛 글·프로필이 끊기지 않게 지우지 않고 끈다
  created_at  timestamptz not null default now()
);

alter table public.nations enable row level security;
revoke all on public.nations from anon, authenticated;
grant select on public.nations to anon, authenticated;
grant insert, update on public.nations to authenticated;   -- 아래 정책이 운영자만 통과시킨다

drop policy if exists "nations read all" on public.nations;
create policy "nations read all" on public.nations
  for select to anon, authenticated using (true);

drop policy if exists "nations insert admin" on public.nations;
create policy "nations insert admin" on public.nations
  for insert to authenticated with check ((select public.app_is_admin()));

drop policy if exists "nations update admin" on public.nations;
create policy "nations update admin" on public.nations
  for update to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

insert into public.nations (code, name, lineage, sort_order) values
  ('saro',      '사로국', 'silla',    10),
  ('guya',      '구야국', 'silla',    20),
  ('apdok',     '압독국', 'silla',    30),
  ('buyeo',     '부여',   'goguryeo', 40),
  ('dongokjeo', '동옥저', 'goguryeo', 50),
  ('dongye',    '동예',   'goguryeo', 60),
  ('baekje',    '백제국', 'baekje',   70),
  ('mokji',     '목지국', 'baekje',   80),
  ('geonma',    '건마국', 'baekje',   90),
  ('tamna',     '탐라',   'etc',     100),
  ('eulru',     '읍루',   'etc',     110)
on conflict (code) do nothing;

-- 2) 앱 설정값 ------------------------------------------------------------------------------
create table if not exists public.app_settings (
  key         text primary key check (key ~ '^[a-z][a-z0-9_]{1,59}$'),
  value       jsonb not null,
  note        text not null default '',
  updated_at  timestamptz not null default now()
);

alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
grant select on public.app_settings to authenticated;

drop policy if exists "app_settings read signed in" on public.app_settings;
create policy "app_settings read signed in" on public.app_settings
  for select to authenticated using (true);
-- 쓰기 정책 없음 → 바꾸려면 서버 전용 열쇠(또는 SQL Editor)로만.

insert into public.app_settings (key, value, note) values
  ('pass_cost_per_episode',  '1'::jsonb,    '유료 회차 하나를 열 때 쓰는 이용권 수(명세서 7: 미정, 잠정 1)'),
  ('credits_per_pass',       '1'::jsonb,    '이용권 1장을 쓸 때 받는 크레딧(명세서 7: 크레딧 지급량 미정, 잠정 1)'),
  ('share_reward_credits',   '0'::jsonb,    '공유 링크로 가입한 사람 1명당 링크 만든 회원이 받는 크레딧. 0이면 기록만 하고 지급하지 않는다(명세서 5: 계획)'),
  ('share_reward_daily_cap', 'null'::jsonb, '한 회원이 하루에 보상받을 수 있는 가입자 수 상한. null이면 제한 없음')
on conflict (key) do nothing;

-- 3) 프로듀서 프로필 -------------------------------------------------------------------------
create table if not exists public.producer_profiles (
  user_id           uuid primary key references auth.users(id) on delete cascade,
  nickname          text not null check (char_length(nickname) between 2 and 12 and nickname !~ '[\u0001-\u001f\u007f<>]'),
  nation_id         smallint not null references public.nations(id),
  avatar_character  text check (avatar_character is null or avatar_character ~ '^[a-z0-9_-]{1,30}$'),   -- 「따라 하고 싶은 캐릭터」 코드
  avatar_parts      jsonb not null default '{}'::jsonb
                    check (jsonb_typeof(avatar_parts) = 'object' and pg_column_size(avatar_parts) < 512),  -- 예: {"hat":"gwanmo01","clothes":"..","accessory":".."}
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- 닉네임은 대소문자·앞뒤 공백 없이 겹치지 않게
create unique index if not exists producer_profiles_nickname_key on public.producer_profiles (lower(btrim(nickname)));
create index if not exists producer_profiles_nation_idx on public.producer_profiles (nation_id);

drop trigger if exists producer_profiles_set_updated_at on public.producer_profiles;
create trigger producer_profiles_set_updated_at
  before update on public.producer_profiles
  for each row execute function public.set_updated_at();

alter table public.producer_profiles enable row level security;
revoke all on public.producer_profiles from anon, authenticated;
grant select on public.producer_profiles to anon, authenticated;
grant insert, update on public.producer_profiles to authenticated;

-- 읽기: 누구나(피드·프로필에 보인다). 쓰기: 앱 회원(app_is_member: 이메일 확인을 마친 계정 또는 소셜 로그인 계정)인 본인만.
drop policy if exists "producer_profiles read all" on public.producer_profiles;
create policy "producer_profiles read all" on public.producer_profiles
  for select to anon, authenticated using (true);

drop policy if exists "producer_profiles insert own" on public.producer_profiles;
create policy "producer_profiles insert own" on public.producer_profiles
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.app_is_member()));

drop policy if exists "producer_profiles update own" on public.producer_profiles;
create policy "producer_profiles update own" on public.producer_profiles
  for update to authenticated
  using (user_id = (select auth.uid()) and (select public.app_is_member()))
  with check (user_id = (select auth.uid()) and (select public.app_is_member()));
-- 삭제 정책 없음: 탈퇴(계정 삭제)의 연쇄 삭제로만 지워진다.
