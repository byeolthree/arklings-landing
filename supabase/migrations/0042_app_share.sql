-- 앱·웹 공통 데이터 설계 5/6: 공유 링크·가입 경로·공유 보상, 그리고 공개 집계 보기(인기 지수·프로듀서 프로필 숫자).
-- 0041 다음에 실행한다. 기존 표는 고치지 않는다. 여러 번 실행해도 안전하다.
--
-- 규칙 요약
--   · 공유 링크(share_links): 작품·회차·킹덤 글마다, 만든 회원마다 한 줄. 같은 대상을 또 공유하면 같은 코드를 돌려주고 share_count만 늘린다.
--   · 가입 경로(signup_sources): 링크로 들어와 가입한 회원마다 한 줄(명세서 5: 링크마다 만든 회원을 가입의 「들어온 곳」으로 기록).
--       - claim_signup_source()는 가입한 지 24시간 안, 한 사람당 한 번, 자기 링크는 안 되고, 앱이 보낸 보상 금액은 받지 않는다.
--       - 보상 크레딧은 app_settings의 share_reward_credits가 정한다(지금 0이면 기록만 하고 지급하지 않는다). 하루 상한은 share_reward_daily_cap.
--   · 링크를 만든 회원의 신원은 링크를 받은 사람에게 내보내지 않는다(resolve_share_link는 대상만 돌려준다).
--   · 아래 보기 세 개는 숫자·공개 정보만 내보낸다(소유자 권한으로 읽는다). 크레딧 장부 줄 자체는 본인만 읽는다.

create table if not exists public.share_links (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique check (code ~ '^[0-9a-f]{10}$'),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  kind        text not null check (kind in ('work', 'episode', 'post')),
  work_id     uuid references public.story_works(id) on delete cascade,
  episode_id  uuid references public.story_episodes(id) on delete cascade,
  post_id     uuid references public.kingdom_posts(id) on delete cascade,
  share_count integer not null default 1 check (share_count >= 1),   -- 이 링크로 공유를 누른 횟수
  created_at  timestamptz not null default now(),
  constraint share_links_one_target check (
    num_nonnulls(work_id, episode_id, post_id) = 1
    and ((kind = 'work' and work_id is not null) or (kind = 'episode' and episode_id is not null) or (kind = 'post' and post_id is not null))
  )
);
create unique index if not exists share_links_owner_target_key on public.share_links (owner_id, (coalesce(work_id, episode_id, post_id)));
create index if not exists share_links_owner_idx on public.share_links (owner_id);

create table if not exists public.signup_sources (
  user_id         uuid primary key references auth.users(id) on delete cascade,   -- 새로 가입한 회원(한 사람당 한 줄)
  source          text not null default 'share_link' check (source in ('share_link')),
  share_link_id   uuid references public.share_links(id) on delete set null,
  referrer_id     uuid references auth.users(id) on delete set null,              -- 링크를 만든 회원
  reward_credits  integer not null default 0 check (reward_credits >= 0),         -- 실제로 지급한 크레딧(0이면 지급 없음)
  created_at      timestamptz not null default now()
);
create index if not exists signup_sources_referrer_idx on public.signup_sources (referrer_id, created_at desc) where referrer_id is not null;

alter table public.share_links enable row level security;
alter table public.signup_sources enable row level security;
revoke all on public.share_links, public.signup_sources from anon, authenticated;
grant select on public.share_links, public.signup_sources to authenticated;
-- 쓰기 권한·정책 없음 → 아래 함수로만 줄이 생긴다.

drop policy if exists "share_links read own" on public.share_links;
create policy "share_links read own" on public.share_links
  for select to authenticated using (owner_id = (select auth.uid()));

drop policy if exists "signup_sources read own" on public.signup_sources;
create policy "signup_sources read own" on public.signup_sources
  for select to authenticated using (user_id = (select auth.uid()));

-- 1) 공유 링크 만들기(공유 버튼을 누를 때마다 부른다) -----------------------------------------------------
-- p_kind: work / episode / post. 돌려주는 값: 링크 코드(10자) 또는 null(조건이 안 맞음).
create or replace function public.create_share_link(p_kind text, p_target uuid, p_platform text default null) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid     uuid := (select auth.uid());
  w_id    uuid;
  e_id    uuid;
  p_id    uuid;
  result  text;
  tries   integer := 0;
begin
  if uid is null or not public.is_email_confirmed() then return null; end if;
  if p_platform is not null and p_platform not in ('web', 'app') then return null; end if;

  if p_kind = 'work' then
    select w.id into w_id from public.story_works w where w.id = p_target and w.is_published;
    if w_id is null then return null; end if;
  elsif p_kind = 'episode' then
    select e.id, e.work_id into e_id, w_id
      from public.story_episodes e join public.story_works w on w.id = e.work_id
     where e.id = p_target and e.is_published and w.is_published;
    if e_id is null then return null; end if;
    -- 이 줄 이후 w_id는 회차의 작품 번호이지만 share_links에는 회차 번호만 넣는다
  elsif p_kind = 'post' then
    select p.id into p_id from public.kingdom_posts p where p.id = p_target and p.hidden_at is null;
    if p_id is null then return null; end if;
  else
    return null;
  end if;

  loop
    begin
      insert into public.share_links (code, owner_id, kind, work_id, episode_id, post_id)
      values (
        left(replace(gen_random_uuid()::text, '-', ''), 10), uid, p_kind,
        case when p_kind = 'work' then w_id end,
        e_id,
        p_id
      )
      on conflict (owner_id, (coalesce(work_id, episode_id, post_id)))
      do update set share_count = public.share_links.share_count + 1
      returning code into result;
      exit;
    exception when unique_violation then
      tries := tries + 1;                       -- 코드가 우연히 겹친 경우만 다시 만든다
      if tries >= 5 then return null; end if;
    end;
  end loop;

  if p_kind in ('work', 'episode') then
    perform public._log_story_event(uid, null, p_platform, 'share', w_id, e_id, null, jsonb_build_object('kind', p_kind));
  end if;
  return result;
end $$;

revoke all on function public.create_share_link(text, uuid, text) from public;
grant execute on function public.create_share_link(text, uuid, text) to authenticated;

-- 2) 링크가 가리키는 곳 알아보기(로그인 없이. 만든 사람은 알려 주지 않는다) --------------------------------------
create or replace function public.resolve_share_link(p_code text) returns table (kind text, work_id uuid, episode_id uuid, post_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select s.kind, s.work_id, s.episode_id, s.post_id
    from public.share_links s
   where p_code ~ '^[0-9a-f]{10}$' and s.code = p_code;
$$;
revoke all on function public.resolve_share_link(text) from public;
grant execute on function public.resolve_share_link(text) to anon, authenticated;

-- 3) 가입 경로 기록 + 공유 보상 ---------------------------------------------------------------------------
-- 가입 직후 앱·웹이 부른다(링크 코드를 들고 온 경우만). 돌려주는 값: {ok, reward_credits} 또는 {ok:false, reason}
--   reason: login_required / bad_code / too_late(가입 24시간 지남) / already(이미 기록됨) / self(자기 링크)
create or replace function public.claim_signup_source(p_code text) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid       uuid := (select auth.uid());
  link      record;
  joined    timestamptz;
  reward    integer := greatest(coalesce(public._setting_int('share_reward_credits', 0), 0), 0);
  cap       integer := public._setting_int('share_reward_daily_cap', null);
  today     integer;
  paid      integer := 0;
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'login_required'); end if;
  if p_code is null or p_code !~ '^[0-9a-f]{10}$' then return jsonb_build_object('ok', false, 'reason', 'bad_code'); end if;

  select s.id, s.owner_id into link from public.share_links s where s.code = p_code;
  if not found then return jsonb_build_object('ok', false, 'reason', 'bad_code'); end if;
  if link.owner_id = uid then return jsonb_build_object('ok', false, 'reason', 'self'); end if;

  select u.created_at into joined from auth.users u where u.id = uid;
  if joined is null or joined < now() - interval '24 hours' then return jsonb_build_object('ok', false, 'reason', 'too_late'); end if;

  if exists (select 1 from public.signup_sources where user_id = uid) then return jsonb_build_object('ok', false, 'reason', 'already'); end if;

  if reward > 0 then
    -- 링크 주인이 하루에 받은 보상 가입자 수 상한(설정이 있을 때만)
    select count(*) into today from public.signup_sources
     where referrer_id = link.owner_id and reward_credits > 0 and created_at >= now() - interval '24 hours';
    if cap is null or today < cap then
      paid := reward;
    end if;
  end if;

  begin
    insert into public.signup_sources (user_id, share_link_id, referrer_id, reward_credits)
    values (uid, link.id, link.owner_id, paid);
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'reason', 'already');
  end;

  if paid > 0 then
    perform public._apply_credit(link.owner_id, 'share_reward', paid, null, null);
  end if;
  return jsonb_build_object('ok', true, 'reward_credits', paid);
end $$;

revoke all on function public.claim_signup_source(text) from public;
grant execute on function public.claim_signup_source(text) to authenticated;

-- 4) 공개 집계 보기 --------------------------------------------------------------------------------------
-- 작품의 인기 지수 재료: 추천 크레딧 합계와 추천한 프로듀서 수. 계산식(인기 지수)은 미정이라 두 숫자를 그대로 내보낸다(명세서 7).
create or replace view public.work_popularity as
select
  w.id as work_id,
  coalesce(sum(-l.amount), 0)::bigint as credit_total,
  count(distinct l.user_id)::bigint as recommender_count
from public.story_works w
left join public.credit_ledger l on l.work_id = w.id and l.kind = 'recommend'
where w.is_published
group by w.id;

-- 프로듀서 프로필의 「추천한 작품」(누구나 볼 수 있는 공개 프로필)
create or replace view public.producer_recommended_works as
select l.user_id, l.work_id, sum(-l.amount)::bigint as credits, max(l.created_at) as last_at
from public.credit_ledger l
join public.story_works w on w.id = l.work_id and w.is_published
where l.kind = 'recommend'
group by l.user_id, l.work_id;

-- 프로듀서 프로필 숫자(추천한 작품 수·추천 크레딧·공유 수·밈 수)
create or replace view public.producer_public_stats as
select
  p.user_id,
  (select count(distinct r.work_id) from public.producer_recommended_works r where r.user_id = p.user_id)::bigint as recommended_work_count,
  coalesce((select sum(r.credits) from public.producer_recommended_works r where r.user_id = p.user_id), 0)::bigint as recommended_credit_total,
  coalesce((select sum(s.share_count) from public.share_links s where s.owner_id = p.user_id), 0)::bigint as share_count,
  (select count(*) from public.kingdom_posts k where k.author_id = p.user_id and k.kind = 'meme' and k.hidden_at is null)::bigint as meme_count
from public.producer_profiles p;

revoke all on public.work_popularity, public.producer_recommended_works, public.producer_public_stats from anon, authenticated;
grant select on public.work_popularity, public.producer_recommended_works, public.producer_public_stats to anon, authenticated;
