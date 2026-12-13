-- 앱·웹 공통 데이터 설계 6/6: 감상 측정(자체 DB 기록)과 작가용 작품 보고서.
-- 0042 다음에 실행한다. 기존 표(usage_events 포함)는 고치지 않는다. 여러 번 실행해도 안전하다.
--
-- 왜 usage_events를 쓰지 않고 새 표(story_events)를 두는가
--   · usage_events는 읽기가 운영자 전용이고 보관 90일·부가 값 5칸이라(0021·0025), 작가가 자기 작품 반응을 오래 보는 용도와 맞지 않는다.
--   · 웹의 측정 코드(lib/measure)와 허용 목록을 건드리지 않는다.
--
-- 규칙 요약
--   · 모든 감상 이벤트에 작품 번호(work_id)를 붙이고, 회차 단위 이벤트에는 회차 번호(episode_id)도 반드시 붙는다(명세서 6, 표의 제약).
--     recommend·share는 작품 홈에서도 하므로 회차 번호가 비어 있을 수 있다(작품 번호는 항상 있다).
--   · 서버가 일어난 일을 아는 이벤트는 DB 함수가 직접 적는다: unlock(0040), recommend·recommend_no_credit(0040, 크레딧 양 포함), share(0042).
--     화면에서만 아는 이벤트는 record_story_event로 받는다: episode_open, episode_exit, screenshot_detected, lock_click.
--   · 로그인 없이 무료 회차를 읽는 사람의 기록은 anon_id(브라우저·앱이 만든 무작위 값)로 남긴다. 글 내용·이메일·이름은 기록하지 않는다.
--   · 읽기는 운영자만. 작가는 표를 직접 못 읽고 author_story_report()의 합계 숫자만 본다(누가 읽었는지는 알려 주지 않는다).
--   · 보관 기간은 정해지지 않았다. 그래서 자동 삭제를 만들지 않았다(설계 문서 「열린 질문」). 정해지면 새 번호의 SQL로 더한다.

create table if not exists public.story_events (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  user_id     uuid references auth.users(id) on delete set null,   -- 로그인했으면 DB가 auth.uid()로 채운다. 탈퇴하면 비워진다
  anon_id     text check (anon_id is null or anon_id ~ '^[A-Za-z0-9_-]{16,64}$'),
  platform    text check (platform is null or platform in ('web', 'app')),
  event       text not null check (event in (
                'episode_open', 'episode_exit', 'screenshot_detected', 'lock_click',
                'unlock', 'share', 'recommend', 'recommend_no_credit')),
  work_id     uuid not null references public.story_works(id) on delete cascade,
  episode_id  uuid references public.story_episodes(id) on delete cascade,
  paragraph_no integer check (paragraph_no is null or paragraph_no >= 0),   -- episode_exit: 가장 멀리 간 문단 번호
  props       jsonb not null default '{}'::jsonb check (jsonb_typeof(props) = 'object' and pg_column_size(props) < 512),
  constraint story_events_episode_required check (
    event not in ('episode_open', 'episode_exit', 'screenshot_detected', 'lock_click', 'unlock') or episode_id is not null
  )
);
create index if not exists story_events_work_idx on public.story_events (work_id, created_at desc);
create index if not exists story_events_episode_idx on public.story_events (episode_id, event);
create index if not exists story_events_user_idx on public.story_events (user_id, created_at desc) where user_id is not null;
create index if not exists story_events_anon_idx on public.story_events (anon_id, created_at desc) where anon_id is not null;

alter table public.story_events enable row level security;
revoke all on public.story_events from anon, authenticated;
grant select on public.story_events to authenticated;

drop policy if exists "story_events read admin" on public.story_events;
create policy "story_events read admin" on public.story_events
  for select to authenticated using ((select public.app_is_admin()));
-- 쓰기 정책·권한 없음 → 아래 함수로만 들어온다.

-- 1) 서버 안에서 쓰는 기록 함수(아무에게도 실행 권한을 주지 않는다) -----------------------------------------
-- 측정이 본 일(이용권 차감·추천)을 막으면 안 되므로, 기록이 실패해도 부른 쪽은 계속 진행한다.
create or replace function public._log_story_event(p_user uuid, p_anon text, p_platform text, p_event text, p_work uuid, p_episode uuid, p_paragraph integer, p_props jsonb) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    insert into public.story_events (user_id, anon_id, platform, event, work_id, episode_id, paragraph_no, props)
    values (p_user, p_anon, p_platform, p_event, p_work, p_episode, p_paragraph, coalesce(p_props, '{}'::jsonb));
  exception when others then
    null;
  end;
end $$;
revoke all on function public._log_story_event(uuid, text, text, text, uuid, uuid, integer, jsonb) from public;

-- 2) 화면에서 받는 기록(로그인 없이도 부를 수 있다) ---------------------------------------------------------
-- p_platform: web / app. 돌려주는 값: 기록했으면 true.
create or replace function public.record_story_event(p_anon_id text, p_platform text, p_event text, p_work_id uuid, p_episode_id uuid, p_paragraph integer default null, p_props jsonb default '{}'::jsonb) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid     uuid := (select auth.uid());
  props   jsonb := coalesce(p_props, '{}'::jsonb);
  recent  integer;
  kv      record;
  n_keys  integer := 0;
  pc      integer;
begin
  if p_event is null or p_event not in ('episode_open', 'episode_exit', 'screenshot_detected', 'lock_click') then return false; end if;
  if p_platform is null or p_platform not in ('web', 'app') then return false; end if;
  if p_anon_id is not null and p_anon_id !~ '^[A-Za-z0-9_-]{16,64}$' then return false; end if;
  if uid is null and p_anon_id is null then return false; end if;
  if p_work_id is null or p_episode_id is null then return false; end if;   -- 클라이언트 이벤트는 모두 회차 단위

  -- 공개된 작품의 공개된 회차이고, 그 회차가 그 작품의 것인지
  select e.paragraph_count into pc
    from public.story_episodes e join public.story_works w on w.id = e.work_id
   where e.id = p_episode_id and e.work_id = p_work_id and e.is_published and w.is_published;
  if not found then return false; end if;

  -- 본문 화면 이벤트는 그 본문을 읽을 수 있는 사람(무료 회차는 누구나, 유료는 연 사람)만 남긴다. 잠금 클릭만 누구나.
  if p_event <> 'lock_click' and not public.story_can_read_episode(p_episode_id) then return false; end if;

  if p_paragraph is not null and (p_paragraph < 0 or p_paragraph > greatest(pc, 0)) then return false; end if;

  if jsonb_typeof(props) <> 'object' or pg_column_size(props) >= 512 then return false; end if;
  for kv in select key, value from jsonb_each(props) loop
    n_keys := n_keys + 1;
    if n_keys > 5 or char_length(kv.key) > 30 then return false; end if;
    if jsonb_typeof(kv.value) not in ('string', 'number', 'boolean') then return false; end if;
    if jsonb_typeof(kv.value) = 'string' and char_length(kv.value #>> '{}') > 40 then return false; end if;
  end loop;

  -- 남용 방지: 같은 브라우저·앱 또는 같은 회원이 1분에 60건을 넘으면 받지 않는다
  select count(*) into recent
    from public.story_events e
   where e.created_at > now() - interval '1 minute'
     and ((p_anon_id is not null and e.anon_id = p_anon_id) or (uid is not null and e.user_id = uid));
  if recent >= 60 then return false; end if;

  insert into public.story_events (user_id, anon_id, platform, event, work_id, episode_id, paragraph_no, props)
  values (uid, p_anon_id, p_platform, p_event, p_work_id, p_episode_id, p_paragraph, props);
  return true;
end $$;

revoke all on function public.record_story_event(text, text, text, uuid, uuid, integer, jsonb) from public;
grant execute on function public.record_story_event(text, text, text, uuid, uuid, integer, jsonb) to anon, authenticated;

-- 3) 작가용 작품 보고서 ---------------------------------------------------------------------------------------
-- 자기 작품(또는 운영자)만 부를 수 있다. 회차별 합계 숫자만 돌려주고 누가 읽었는지는 알려 주지 않는다.
create or replace function public.author_story_report(p_work_id uuid) returns table (
  episode_id          uuid,
  episode_no          integer,
  title               text,
  access              text,
  paragraph_count     integer,
  unlocked_users      bigint,   -- 이 회차를 연 회원 수
  readers             bigint,   -- 읽은 기록이 있는 회원 수
  finished_readers    bigint,   -- 끝 문단까지 간 회원 수
  avg_max_paragraph   numeric,  -- 가장 멀리 간 문단의 평균
  read_seconds_total  bigint,
  opens               bigint,   -- episode_open 횟수(로그인 없이 본 무료 회차 포함)
  screenshots         bigint,   -- screenshot_detected 횟수
  lock_clicks         bigint    -- 잠긴 회차를 누른 횟수
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (public.story_is_author(p_work_id) or public.app_is_admin()) then
    raise exception 'forbidden';
  end if;

  return query
  select
    e.id,
    e.episode_no,
    e.title,
    e.access,
    e.paragraph_count,
    (select count(*) from public.episode_unlocks u where u.episode_id = e.id),
    (select count(*) from public.reading_progress r where r.episode_id = e.id),
    (select count(*) from public.reading_progress r where r.episode_id = e.id and e.paragraph_count > 0 and r.max_paragraph >= e.paragraph_count),
    (select round(avg(r.max_paragraph)::numeric, 1) from public.reading_progress r where r.episode_id = e.id),
    (select coalesce(sum(r.read_seconds), 0) from public.reading_progress r where r.episode_id = e.id),
    (select count(*) from public.story_events v where v.episode_id = e.id and v.event = 'episode_open'),
    (select count(*) from public.story_events v where v.episode_id = e.id and v.event = 'screenshot_detected'),
    (select count(*) from public.story_events v where v.episode_id = e.id and v.event = 'lock_click')
  from public.story_episodes e
  where e.work_id = p_work_id
  order by e.episode_no;
end $$;

revoke all on function public.author_story_report(uuid) from public;
grant execute on function public.author_story_report(uuid) to authenticated;
