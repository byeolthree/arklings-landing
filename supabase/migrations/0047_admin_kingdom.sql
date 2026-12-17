-- 운영자 화면 2/4: 킹덤 신고와 진영전 점수.
-- 0046 다음에 실행한다(0041의 kingdom_posts, 0038의 nations를 쓴다). 기존 데이터를 지우지 않고 여러 번 실행해도 안전하다.
--
-- 규칙 요약
--   · 신고(kingdom_reports): 앱 회원이 본인 이름으로 넣고(글 하나에 한 사람 한 번), 처리 상태는 운영자만 바꾼다. 읽기는 신고한 본인과 운영자.
--   · 진영전(faction_weeks): 주마다 나라별 점수. 누구나 읽고 쓰기는 운영자만. 점수 계산 규칙은 앱 명세 9-11 제안이 확인되기 전이라
--     규칙 메모(rule_memo)에 글로만 남기고, 점수는 운영자가 넣거나 나중에 계산 함수가 채운다.

-- 1) 신고 --------------------------------------------------------------------------------------
create table if not exists public.kingdom_reports (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.kingdom_posts(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason      text not null check (char_length(reason) between 1 and 200 and reason !~ '[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]'),
  status      text not null default 'open' check (status in ('open', 'done', 'dismissed')),   -- 접수 / 처리함 / 문제 없음
  handled_by  uuid references auth.users(id) on delete set null,
  handled_at  timestamptz,
  created_at  timestamptz not null default now(),
  constraint kingdom_reports_once unique (post_id, reporter_id)
);
create index if not exists kingdom_reports_status_idx on public.kingdom_reports (status, created_at desc);
create index if not exists kingdom_reports_post_idx on public.kingdom_reports (post_id);

alter table public.kingdom_reports enable row level security;
revoke all on public.kingdom_reports from anon, authenticated;
grant select on public.kingdom_reports to authenticated;
grant insert (post_id, reporter_id, reason) on public.kingdom_reports to authenticated;   -- 상태 칸은 회원이 못 정한다
grant update (status, handled_by, handled_at) on public.kingdom_reports to authenticated;   -- 아래 정책이 운영자만 통과시킨다
grant delete on public.kingdom_reports to authenticated;

drop policy if exists "kingdom_reports read" on public.kingdom_reports;
create policy "kingdom_reports read" on public.kingdom_reports
  for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.app_is_admin()));

drop policy if exists "kingdom_reports insert own" on public.kingdom_reports;
create policy "kingdom_reports insert own" on public.kingdom_reports
  for insert to authenticated
  with check (reporter_id = (select auth.uid()) and (select public.app_is_member()));

drop policy if exists "kingdom_reports update admin" on public.kingdom_reports;
create policy "kingdom_reports update admin" on public.kingdom_reports
  for update to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

drop policy if exists "kingdom_reports delete admin" on public.kingdom_reports;
create policy "kingdom_reports delete admin" on public.kingdom_reports
  for delete to authenticated using ((select public.app_is_admin()));

-- 2) 진영전 점수 ---------------------------------------------------------------------------------
create table if not exists public.faction_weeks (
  id         uuid primary key default gen_random_uuid(),
  week_start date not null,
  nation_id  smallint not null references public.nations(id),
  score      integer not null default 0 check (score >= 0),
  rule_memo  text not null default '' check (char_length(rule_memo) <= 500 and rule_memo !~ '[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint faction_weeks_once unique (week_start, nation_id)
);
create index if not exists faction_weeks_week_idx on public.faction_weeks (week_start desc);

drop trigger if exists faction_weeks_set_updated_at on public.faction_weeks;
create trigger faction_weeks_set_updated_at
  before update on public.faction_weeks
  for each row execute function public.set_updated_at();

alter table public.faction_weeks enable row level security;
revoke all on public.faction_weeks from anon, authenticated;
grant select on public.faction_weeks to anon, authenticated;
grant insert, update, delete on public.faction_weeks to authenticated;   -- 아래 정책이 운영자만 통과시킨다

drop policy if exists "faction_weeks read" on public.faction_weeks;
create policy "faction_weeks read" on public.faction_weeks
  for select to anon, authenticated using (true);

drop policy if exists "faction_weeks insert admin" on public.faction_weeks;
create policy "faction_weeks insert admin" on public.faction_weeks
  for insert to authenticated with check ((select public.app_is_admin()));

drop policy if exists "faction_weeks update admin" on public.faction_weeks;
create policy "faction_weeks update admin" on public.faction_weeks
  for update to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

drop policy if exists "faction_weeks delete admin" on public.faction_weeks;
create policy "faction_weeks delete admin" on public.faction_weeks
  for delete to authenticated using ((select public.app_is_admin()));
