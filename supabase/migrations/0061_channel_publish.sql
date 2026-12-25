-- 배포함: AI 각색, 작가의 스타일 파일, 채널 계정 연결(스레드부터), 직접 게시·예약, 성적 가져오기.
-- 0060 다음에 실행한다. 새 칸과 새 표만 더하고 있던 자료는 바꾸지 않는다. 여러 번 실행해도 안전하다.
--
-- 규칙 요약
--   · AI 각색(adapt_channel)은 채널 하나를 한 번으로 센다. 하루 한도: 창작자 40번, 운영자 1000번.
--   · 스타일 파일은 창작자마다 하나다. 본인만 읽고 쓴다. 글자만 두고, 파일 자체는 보관하지 않는다.
--   · 채널 계정의 출입증(토큰)은 서버가 잠가서(암호화) 두고, 서버 전용 열쇠로만 읽는다. 본인에게도 계정 이름과 연결한 때만 보인다.
--   · 게시 상태(pub_*)는 서버만 바꾼다. 창작자는 예약을 걸고(queued) 거두는 것만 할 수 있다. 올리는 중이거나 일부가 올라간 글은 고치거나 지울 수 없다.

-- 1) AI 사용 횟수에 새 기능 이름을 더한다(0034와 같은 방식) ------------------------------------------------------------
do $$
declare c record;
begin
  for c in select conname from pg_constraint where conrelid = 'public.ai_usage'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%evaluate_logline%' loop
    execute format('alter table public.ai_usage drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.ai_usage add constraint ai_usage_feature_check
  check (feature in ('evaluate_logline', 'library_ask', 'estimate_project', 'adapt_channel'));

create or replace function public.ai_daily_limit(p_feature text) returns integer
language sql stable set search_path = ''
as $$
  select case
    when p_feature not in ('evaluate_logline', 'library_ask', 'estimate_project', 'adapt_channel') then null
    when (select public.is_admin()) then 1000
    when p_feature = 'adapt_channel' then 40
    else 10
  end
$$;
revoke all on function public.ai_daily_limit(text) from public, anon, authenticated;

-- 2) 작가의 스타일 파일 ---------------------------------------------------------------------------------------------
create table if not exists public.mkt_styles (
  owner_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 120 and name !~ '[\u0001-\u001f\u007f<>]'),
  body        text not null check (char_length(body) between 1 and 20000),
  updated_at  timestamptz not null default now()
);
alter table public.mkt_styles enable row level security;
revoke all on public.mkt_styles from anon, authenticated;
grant select, insert, update, delete on public.mkt_styles to authenticated;
drop policy if exists "mkt_styles owner" on public.mkt_styles;
create policy "mkt_styles owner" on public.mkt_styles for all to authenticated
  using (owner_id = (select auth.uid()) and (select public.is_certified_creator()))
  with check (owner_id = (select auth.uid()) and (select public.is_certified_creator()));

-- 3) 채널 계정 연결 -------------------------------------------------------------------------------------------------
create table if not exists public.mkt_accounts (
  owner_id      uuid not null references auth.users(id) on delete cascade,
  channel       text not null check (channel in ('threads')),             -- 연결할 수 있는 채널이 늘면 여기에 더한다
  account_id    text not null check (account_id ~ '^[0-9]{1,40}$'),
  username      text not null default '' check (char_length(username) <= 100),
  token_enc     text not null check (char_length(token_enc) <= 4000),     -- 서버가 잠가 둔 출입증
  expires_at    timestamptz not null,
  broken        boolean not null default false,                          -- 채널이 더는 받아 주지 않으면 켠다(다시 연결 안내)
  refreshed_at  timestamptz not null default now(),
  connected_at  timestamptz not null default now(),
  primary key (owner_id, channel)
);
alter table public.mkt_accounts enable row level security;
revoke all on public.mkt_accounts from anon, authenticated;
grant select (owner_id, channel, username, expires_at, broken, connected_at) on public.mkt_accounts to authenticated;
grant select, insert, update, delete on public.mkt_accounts to service_role;
drop policy if exists "mkt_accounts read" on public.mkt_accounts;
create policy "mkt_accounts read" on public.mkt_accounts for select to authenticated using (owner_id = (select auth.uid()));

-- 4) 게시물: 각색한 모델과 게시 상태 -------------------------------------------------------------------------------------
alter table public.mkt_posts add column if not exists ai_model text not null default '' check (char_length(ai_model) <= 100);      -- 비어 있으면 AI가 쓴 글이 아니다(예전 판)
alter table public.mkt_posts add column if not exists ai_style text not null default '' check (char_length(ai_style) <= 120);      -- 각색할 때 쓴 스타일 파일 이름
alter table public.mkt_posts add column if not exists pub_state text check (pub_state in ('queued', 'sending', 'failed'));          -- 예약됨 / 올리는 중 / 못 올림
alter table public.mkt_posts add column if not exists pub_at timestamptz;                                                          -- 마지막으로 올리기 시작한 때
alter table public.mkt_posts add column if not exists pub_error text not null default '' check (char_length(pub_error) <= 300);
alter table public.mkt_posts add column if not exists pub_ids text[] not null default '{}';                                        -- 채널이 준 글 번호(이어지는 글이면 차례대로)
alter table public.mkt_posts add column if not exists pub_container text;                                                          -- 채널에 넣었지만 아직 공개를 확인하지 못한 글
create index if not exists mkt_posts_due_idx on public.mkt_posts (planned_at) where pub_state = 'queued';
grant select, update on public.mkt_posts to service_role;
grant select, insert on public.mkt_stats to service_role;
grant select on public.story_works, public.story_episodes, public.mkt_demands, public.member_grades, public.admins to service_role;

alter table public.mkt_stats add column if not exists likes integer check (likes >= 0);
alter table public.mkt_stats add column if not exists replies integer check (replies >= 0);
alter table public.mkt_stats add column if not exists shares integer check (shares >= 0);       -- 다시 올림과 인용을 더한 수

create or replace function public.mkt_posts_pub_guard() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if (select auth.uid()) is null then return case when tg_op = 'DELETE' then old else new end; end if;   -- 서버와 정리 작업
  if tg_op = 'INSERT' then
    new.pub_state := null; new.pub_at := null; new.pub_error := ''; new.pub_ids := '{}'; new.pub_container := null;
    return new;
  end if;
  if tg_op = 'DELETE' then
    if old.pub_state = 'sending' or (old.status = 'ready' and cardinality(old.pub_ids) > 0) then raise exception 'post_sending'; end if;
    return old;
  end if;
  if (old.pub_state = 'sending' or (old.status = 'ready' and (cardinality(old.pub_ids) > 0 or old.pub_container is not null)))
     and ((new.title, new.parts, new.caption, new.hashtags, new.pub_state) is distinct from (old.title, old.parts, old.caption, old.hashtags, old.pub_state)
          or (old.pub_state = 'sending' and new.status <> old.status)) then
    raise exception 'post_sending';     -- 일부가 올라간 글은 이어서 올리거나, 채널에서 직접 확인하고 올린 것으로 적는 것만 된다
  end if;
  if old.status = 'posted' and new.status = 'ready' and cardinality(old.pub_ids) > 0 then raise exception 'post_is_live'; end if;   -- 아클링스가 올린 글은 되돌리면 같은 글이 두 번 올라간다
  if new.pub_state is distinct from old.pub_state and new.pub_state is not null and new.pub_state <> 'queued' then new.pub_state := old.pub_state; end if;
  if new.status = 'posted' then new.pub_state := null; end if;
  if new.pub_state = 'queued' and (new.status <> 'ready' or new.planned_at is null) then raise exception 'post_no_time'; end if;
  new.pub_at := old.pub_at; new.pub_ids := old.pub_ids; new.pub_container := old.pub_container;
  if new.pub_error is distinct from old.pub_error then new.pub_error := ''; end if;
  return new;
end $$;
revoke all on function public.mkt_posts_pub_guard() from public, anon, authenticated;
drop trigger if exists mkt_posts_pub_guard_trg on public.mkt_posts;
create trigger mkt_posts_pub_guard_trg before insert or update or delete on public.mkt_posts
  for each row execute function public.mkt_posts_pub_guard();

-- 5) 정해진 때마다 서버를 깨우는 표식. 데이터베이스가 한 번 쓰는 번호를 만들어 보내고, 서버는 그 번호가 맞을 때만 일한다 --------------------------
create table if not exists public.mkt_ticks (nonce uuid primary key default gen_random_uuid(), created_at timestamptz not null default now());
alter table public.mkt_ticks enable row level security;
revoke all on public.mkt_ticks from anon, authenticated;
grant select, delete on public.mkt_ticks to service_role;
