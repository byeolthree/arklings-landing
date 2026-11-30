-- 앱·웹 공통 데이터 설계 3/6: 회차 본문, 이용권, 회차 열기, 읽은 위치, 크레딧.
-- 0039 다음에 실행한다. 기존 표는 고치지 않는다. 여러 번 실행해도 안전하다.
-- 이 파일의 함수들은 0043의 _log_story_event를 부른다(0043까지 실행한 뒤에 쓴다).
--
-- 규칙 요약
--   · 본문(story_paragraphs): 문단 번호(paragraph_no)로 한 줄씩. 읽기 규칙은 story_can_read_episode() 한 곳에 모았다.
--       - 무료(access='free') 공개 회차: 로그인 없이 누구나 읽는다(팝업 페이지에서 1화를 설치·로그인 없이 본다).
--       - 유료(access='pass') 회차: 이용권으로 연 사람(episode_unlocks 줄이 있는 사람)만. 그 밖에 그 작품의 작가와 운영자.
--       - 쓰기는 운영자만(서버 전용 열쇠 포함).
--   · 이용권(passes)·결제 주문(pass_orders)·크레딧 장부(credit_ledger)·잔액(credit_balances)은 앱이 직접 쓸 수 없다.
--     줄을 만드는 길은 아래 security definer 함수뿐이다. 금액·개수는 설정표(app_settings)와 DB가 정하고 앱이 보내지 않는다.
--       open_episode        : 회차 열기(무료는 기록만, 유료는 이용권 차감 + 크레딧 적립을 한 번에)
--       save_reading_progress: 읽은 위치 저장(연 회차만)
--       recommend_work      : 크레딧으로 작품 추천(작품을 본 회원만, 잔액 안에서만)
--       grant_passes        : 이용권 지급(서버 전용 열쇠만. 결제 확인 뒤 서버가 부른다)
--   · 크레딧은 충전이 없다. 쌓이는 길은 「이용권 사용」(pass_use), 「공유 보상」(share_reward, 0042), 운영자 조정(adjust)뿐이다.

-- 0) 작은 도우미 ------------------------------------------------------------------------------
create or replace function public._setting_int(p_key text, p_default integer) returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select case when jsonb_typeof(s.value) = 'number' then (s.value #>> '{}')::numeric::integer end
       from public.app_settings s where s.key = p_key),
    p_default);
$$;
revoke all on function public._setting_int(text, integer) from public;

-- 1) 본문(문단) -------------------------------------------------------------------------------
create table if not exists public.story_paragraphs (
  episode_id    uuid not null references public.story_episodes(id) on delete cascade,
  paragraph_no  integer not null check (paragraph_no >= 1),
  body          text not null check (char_length(body) between 1 and 5000 and body !~ '[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]'),
  primary key (episode_id, paragraph_no)
);

-- 회차의 문단 수를 DB가 센다(앱이 직접 못 바꾼다)
create or replace function public.story_paragraphs_count() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ep uuid := coalesce(new.episode_id, old.episode_id);
begin
  update public.story_episodes e
     set paragraph_count = (select count(*) from public.story_paragraphs p where p.episode_id = ep)
   where e.id = ep;
  return null;
end $$;

drop trigger if exists story_paragraphs_count_trg on public.story_paragraphs;
create trigger story_paragraphs_count_trg
  after insert or delete on public.story_paragraphs
  for each row execute function public.story_paragraphs_count();

-- 2) 이용권·결제 주문 ---------------------------------------------------------------------------
-- 결제 방식은 미정(명세서 7)이라 공급자 이름(provider)과 공급자 쪽 번호(provider_ref)만 열어 둔다. 웹의 payments(계약 결제)와 별개다.
create table if not exists public.pass_orders (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users(id) on delete set null,   -- 탈퇴해도 결제 기록은 남긴다(보관 기간은 전문가 확인 필요)
  provider      text not null check (char_length(provider) between 1 and 30),
  provider_ref  text check (provider_ref is null or char_length(provider_ref) <= 200),
  amount_won    integer not null check (amount_won >= 0),
  pass_count    integer not null check (pass_count between 1 and 1000),
  status        text not null default 'ready' check (status in ('ready', 'paid', 'failed', 'refunded')),
  paid_at       timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create unique index if not exists pass_orders_provider_ref_key on public.pass_orders (provider, provider_ref) where provider_ref is not null;
create index if not exists pass_orders_user_idx on public.pass_orders (user_id, created_at desc);

drop trigger if exists pass_orders_set_updated_at on public.pass_orders;
create trigger pass_orders_set_updated_at
  before update on public.pass_orders
  for each row execute function public.set_updated_at();

-- 이용권 한 장 = 한 줄. used_at이 비어 있으면 아직 안 쓴 것.
create table if not exists public.passes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  source      text not null check (source in ('purchase', 'event', 'admin')),
  order_id    uuid references public.pass_orders(id) on delete set null,
  expires_at  timestamptz,
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists passes_unused_idx on public.passes (user_id, expires_at nulls last, created_at) where used_at is null;

-- 3) 연 회차 · 읽은 위치 ------------------------------------------------------------------------
-- 로그인한 회원이 회차를 열면 한 줄. 무료 회차를 연 것도 남긴다(이어보기·「작품을 본 회원만 추천」 근거).
create table if not exists public.episode_unlocks (
  user_id      uuid not null references auth.users(id) on delete cascade,
  episode_id   uuid not null references public.story_episodes(id) on delete cascade,
  work_id      uuid not null references public.story_works(id) on delete cascade,
  via          text not null check (via in ('free', 'pass')),
  pass_id      uuid references public.passes(id) on delete set null,
  unlocked_at  timestamptz not null default now(),
  primary key (user_id, episode_id),
  constraint episode_unlocks_pass_check check (via = 'pass' or pass_id is null)   -- 무료로 연 줄에는 이용권이 붙지 않는다
);
create index if not exists episode_unlocks_work_idx on public.episode_unlocks (work_id);
create index if not exists episode_unlocks_episode_idx on public.episode_unlocks (episode_id);

-- 가장 멀리 간 문단·마지막으로 있던 문단·읽은 시간(초). 문단 번호는 story_paragraphs.paragraph_no.
create table if not exists public.reading_progress (
  user_id        uuid not null references auth.users(id) on delete cascade,
  episode_id     uuid not null references public.story_episodes(id) on delete cascade,
  work_id        uuid not null references public.story_works(id) on delete cascade,
  max_paragraph  integer not null default 0 check (max_paragraph >= 0),   -- 가장 멀리 간 문단
  last_paragraph integer not null default 0 check (last_paragraph >= 0),   -- 나간 문단(이어보기 위치)
  read_seconds   integer not null default 0 check (read_seconds >= 0),
  updated_at     timestamptz not null default now(),
  primary key (user_id, episode_id)
);
create index if not exists reading_progress_recent_idx on public.reading_progress (user_id, updated_at desc);
create index if not exists reading_progress_work_idx on public.reading_progress (work_id);

-- 4) 크레딧 장부·잔액 -----------------------------------------------------------------------------
create table if not exists public.credit_balances (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  balance     integer not null default 0 check (balance >= 0),   -- 마이너스가 될 수 없다
  updated_at  timestamptz not null default now()
);

create table if not exists public.credit_ledger (
  id          bigint primary key generated always as identity,
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null check (kind in ('pass_use', 'recommend', 'share_reward', 'adjust')),
  amount      integer not null check (amount <> 0),              -- 받으면 +, 추천하면 -
  work_id     uuid references public.story_works(id) on delete set null,   -- recommend일 때 어느 작품에
  episode_id  uuid references public.story_episodes(id) on delete set null, -- pass_use일 때 어느 회차에(추천은 작품 홈에서도 해서 비어 있을 수 있다)
  created_at  timestamptz not null default now(),
  constraint credit_ledger_sign check (
    (kind = 'recommend' and amount < 0 and work_id is not null)
    or (kind in ('pass_use', 'share_reward') and amount > 0)
    or kind = 'adjust'
  )
);
create index if not exists credit_ledger_user_idx on public.credit_ledger (user_id, created_at desc);
create index if not exists credit_ledger_recommend_idx on public.credit_ledger (work_id) where kind = 'recommend';

-- 5) 접근 규칙 --------------------------------------------------------------------------------
-- 회차 본문을 읽을 수 있는 사람인가(story_paragraphs 정책이 쓴다). 로그인 없는 사람도 부를 수 있어 security definer.
create or replace function public.story_can_read_episode(p_episode_id uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.story_episodes e
      join public.story_works w on w.id = e.work_id
     where e.id = p_episode_id
       and (
         (e.is_published and w.is_published and e.access = 'free')                       -- 무료 회차: 누구나
         or (e.is_published and w.is_published and exists (                              -- 유료 회차: 연 사람
               select 1 from public.episode_unlocks u
                where u.episode_id = e.id and u.user_id = (select auth.uid())))
         or w.author_id = (select auth.uid())                                            -- 작가
         or public.app_is_admin()                                                        -- 운영자
       )
  );
$$;
revoke all on function public.story_can_read_episode(uuid) from public;
grant execute on function public.story_can_read_episode(uuid) to anon, authenticated;

alter table public.story_paragraphs enable row level security;
alter table public.pass_orders enable row level security;
alter table public.passes enable row level security;
alter table public.episode_unlocks enable row level security;
alter table public.reading_progress enable row level security;
alter table public.credit_balances enable row level security;
alter table public.credit_ledger enable row level security;

revoke all on public.story_paragraphs, public.pass_orders, public.passes, public.episode_unlocks,
  public.reading_progress, public.credit_balances, public.credit_ledger from anon, authenticated;

grant select on public.story_paragraphs to anon, authenticated;
grant insert, update, delete on public.story_paragraphs to authenticated;   -- 아래 정책이 운영자만 통과시킨다
grant select on public.pass_orders, public.passes, public.episode_unlocks,
  public.reading_progress, public.credit_balances, public.credit_ledger to authenticated;
-- 위 여섯 표는 본인 줄 읽기만. 쓰기 권한·쓰기 정책이 없어서 앱이 직접 만들거나 고칠 수 없다.

drop policy if exists "story_paragraphs read" on public.story_paragraphs;
create policy "story_paragraphs read" on public.story_paragraphs
  for select to anon, authenticated
  using ((select public.story_can_read_episode(episode_id)));

drop policy if exists "story_paragraphs write admin" on public.story_paragraphs;
create policy "story_paragraphs write admin" on public.story_paragraphs
  for all to authenticated
  using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

drop policy if exists "pass_orders read own" on public.pass_orders;
create policy "pass_orders read own" on public.pass_orders
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "passes read own" on public.passes;
create policy "passes read own" on public.passes
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "episode_unlocks read own" on public.episode_unlocks;
create policy "episode_unlocks read own" on public.episode_unlocks
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "reading_progress read own" on public.reading_progress;
create policy "reading_progress read own" on public.reading_progress
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "credit_balances read own" on public.credit_balances;
create policy "credit_balances read own" on public.credit_balances
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "credit_ledger read own" on public.credit_ledger;
create policy "credit_ledger read own" on public.credit_ledger
  for select to authenticated using (user_id = (select auth.uid()));

-- 6) 크레딧 한 줄 쌓기(다른 함수 안에서만 부른다. 아무에게도 실행 권한을 주지 않는다) -----------------------
create or replace function public._apply_credit(p_user uuid, p_kind text, p_amount integer, p_work uuid, p_episode uuid) returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  cur integer;
begin
  insert into public.credit_balances (user_id) values (p_user) on conflict (user_id) do nothing;
  select balance into cur from public.credit_balances where user_id = p_user for update;   -- 같은 회원의 동시 요청을 한 줄로 세운다
  if cur + p_amount < 0 then
    raise exception 'insufficient_credit';
  end if;
  update public.credit_balances set balance = cur + p_amount, updated_at = now() where user_id = p_user;
  insert into public.credit_ledger (user_id, kind, amount, work_id, episode_id)
  values (p_user, p_kind, p_amount, p_work, p_episode);
  return cur + p_amount;
end $$;
revoke all on function public._apply_credit(uuid, text, integer, uuid, uuid) from public;

-- 7) 회차 열기 ----------------------------------------------------------------------------------
-- 돌려주는 값: {ok, via, credits_granted, balance} 또는 {ok:false, reason}
--   reason: login_required / email_required / not_found / no_pass(이용권 안내 팝업을 띄운다)
create or replace function public.open_episode(p_episode_id uuid, p_platform text default null) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid       uuid := (select auth.uid());
  ep        record;
  cost      integer := greatest(public._setting_int('pass_cost_per_episode', 1), 1);
  per_pass  integer := greatest(public._setting_int('credits_per_pass', 1), 0);
  got       uuid[];
  granted   integer := 0;
  bal       integer;
begin
  if p_platform is not null and p_platform not in ('web', 'app') then return jsonb_build_object('ok', false, 'reason', 'bad_request'); end if;
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'login_required'); end if;
  if not public.is_email_confirmed() then return jsonb_build_object('ok', false, 'reason', 'email_required'); end if;

  select e.id, e.work_id, e.access into ep
    from public.story_episodes e join public.story_works w on w.id = e.work_id
   where e.id = p_episode_id and e.is_published and w.is_published;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;

  -- 회원 한 명의 요청을 한 줄로 세운다(이용권 이중 사용 방지)
  insert into public.credit_balances (user_id) values (uid) on conflict (user_id) do nothing;
  perform 1 from public.credit_balances where user_id = uid for update;

  if exists (select 1 from public.episode_unlocks where user_id = uid and episode_id = ep.id) then
    return jsonb_build_object('ok', true, 'via', 'already', 'credits_granted', 0);
  end if;

  if ep.access = 'free' then
    insert into public.episode_unlocks (user_id, episode_id, work_id, via) values (uid, ep.id, ep.work_id, 'free');
    perform public._log_story_event(uid, null, p_platform, 'unlock', ep.work_id, ep.id, null, jsonb_build_object('via', 'free'));
    return jsonb_build_object('ok', true, 'via', 'free', 'credits_granted', 0);
  end if;

  -- 유료: 안 쓴 이용권 cost장을 만료가 가까운 것부터 고른다
  select array_agg(id) into got from (
    select p.id from public.passes p
     where p.user_id = uid and p.used_at is null and (p.expires_at is null or p.expires_at > now())
     order by p.expires_at nulls last, p.created_at
     limit cost
       for update skip locked
  ) s;
  if got is null or cardinality(got) < cost then
    return jsonb_build_object('ok', false, 'reason', 'no_pass');
  end if;

  update public.passes set used_at = now() where id = any (got);
  insert into public.episode_unlocks (user_id, episode_id, work_id, via, pass_id) values (uid, ep.id, ep.work_id, 'pass', got[1]);

  granted := cost * per_pass;
  if granted > 0 then
    bal := public._apply_credit(uid, 'pass_use', granted, ep.work_id, ep.id);
  else
    select balance into bal from public.credit_balances where user_id = uid;
  end if;
  perform public._log_story_event(uid, null, p_platform, 'unlock', ep.work_id, ep.id, null, jsonb_build_object('via', 'pass', 'credits', granted));
  return jsonb_build_object('ok', true, 'via', 'pass', 'credits_granted', granted, 'balance', bal);
end $$;

revoke all on function public.open_episode(uuid, text) from public;
grant execute on function public.open_episode(uuid, text) to authenticated;

-- 8) 읽은 위치 저장 ----------------------------------------------------------------------------
-- 연 회차에만 저장한다. 가장 멀리 간 문단은 줄어들지 않는다. 한 번에 더할 수 있는 읽은 시간은 600초까지.
create or replace function public.save_reading_progress(p_episode_id uuid, p_max_paragraph integer, p_last_paragraph integer, p_add_seconds integer default 0) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid  uuid := (select auth.uid());
  ep   record;
  mx   integer;
  ls   integer;
  secs integer := least(greatest(coalesce(p_add_seconds, 0), 0), 600);
begin
  if uid is null then return false; end if;
  select u.work_id, e.paragraph_count into ep
    from public.episode_unlocks u join public.story_episodes e on e.id = u.episode_id
   where u.user_id = uid and u.episode_id = p_episode_id;
  if not found or ep.paragraph_count < 1 then return false; end if;

  mx := least(greatest(coalesce(p_max_paragraph, 0), 0), ep.paragraph_count);
  ls := least(greatest(coalesce(p_last_paragraph, 0), 0), ep.paragraph_count);

  insert into public.reading_progress (user_id, episode_id, work_id, max_paragraph, last_paragraph, read_seconds)
  values (uid, p_episode_id, ep.work_id, mx, ls, secs)
  on conflict (user_id, episode_id) do update
    set max_paragraph  = greatest(public.reading_progress.max_paragraph, excluded.max_paragraph),
        last_paragraph = excluded.last_paragraph,
        read_seconds   = public.reading_progress.read_seconds + excluded.read_seconds,
        updated_at     = now();
  return true;
end $$;

revoke all on function public.save_reading_progress(uuid, integer, integer, integer) from public;
grant execute on function public.save_reading_progress(uuid, integer, integer, integer) to authenticated;

-- 9) 크레딧으로 작품 추천 ------------------------------------------------------------------------
-- 돌려주는 값: {ok, balance} 또는 {ok:false, reason}
--   reason: login_required / email_required / not_found / not_viewed(작품을 본 회원만) / no_credit(잔액 0, 안내 팝업) / over_balance(잔액보다 큼)
create or replace function public.recommend_work(p_work_id uuid, p_amount integer, p_episode_id uuid default null, p_platform text default null) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid  uuid := (select auth.uid());
  cur  integer;
  ep   uuid;
  bal  integer;
begin
  if p_platform is not null and p_platform not in ('web', 'app') then return jsonb_build_object('ok', false, 'reason', 'bad_request'); end if;
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'login_required'); end if;
  if not public.is_email_confirmed() then return jsonb_build_object('ok', false, 'reason', 'email_required'); end if;
  if p_amount is null or p_amount < 1 or p_amount > 1000000 then return jsonb_build_object('ok', false, 'reason', 'bad_request'); end if;
  if not exists (select 1 from public.story_works w where w.id = p_work_id and w.is_published) then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;
  if not exists (select 1 from public.episode_unlocks u where u.user_id = uid and u.work_id = p_work_id) then
    return jsonb_build_object('ok', false, 'reason', 'not_viewed');
  end if;

  -- 회차 번호는 그 작품의 공개 회차일 때만 기록에 붙인다
  if p_episode_id is not null then
    select e.id into ep from public.story_episodes e where e.id = p_episode_id and e.work_id = p_work_id and e.is_published;
  end if;

  insert into public.credit_balances (user_id) values (uid) on conflict (user_id) do nothing;
  select balance into cur from public.credit_balances where user_id = uid for update;

  if cur = 0 then
    perform public._log_story_event(uid, null, p_platform, 'recommend_no_credit', p_work_id, ep, null, '{}'::jsonb);
    return jsonb_build_object('ok', false, 'reason', 'no_credit');
  end if;
  if p_amount > cur then
    return jsonb_build_object('ok', false, 'reason', 'over_balance', 'balance', cur);
  end if;

  bal := public._apply_credit(uid, 'recommend', -p_amount, p_work_id, null);
  perform public._log_story_event(uid, null, p_platform, 'recommend', p_work_id, ep, null, jsonb_build_object('credits', p_amount));
  return jsonb_build_object('ok', true, 'balance', bal);
end $$;

revoke all on function public.recommend_work(uuid, integer, uuid, text) from public;
grant execute on function public.recommend_work(uuid, integer, uuid, text) to authenticated;

-- 10) 이용권 지급(서버 전용 열쇠만) -----------------------------------------------------------------
-- 결제가 확인된 뒤 서버가 부른다. 같은 주문(p_order)으로 두 번 부르면 두 번째는 0장을 지급한다.
create or replace function public.grant_passes(p_user uuid, p_count integer, p_source text, p_order uuid default null, p_expires_at timestamptz default null) returns integer
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_count is null or p_count < 1 or p_count > 1000 then raise exception 'bad_count'; end if;
  if p_source not in ('purchase', 'event', 'admin') then raise exception 'bad_source'; end if;
  if p_order is not null and exists (select 1 from public.passes where order_id = p_order) then return 0; end if;
  insert into public.passes (user_id, source, order_id, expires_at)
  select p_user, p_source, p_order, p_expires_at from generate_series(1, p_count);
  return p_count;
end $$;

revoke all on function public.grant_passes(uuid, integer, text, uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.grant_passes(uuid, integer, text, uuid, timestamptz) to service_role;
