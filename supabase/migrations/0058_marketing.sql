-- 마케팅 자동화 1차(티켓 010): 채널별 게시물·추적 링크·성적·목표·조정 기록·수요 알아보기.
-- 0057 다음에 실행한다. 기존 표는 고치지 않고 새 표(mkt_*)와 함수만 더한다. 여러 번 실행해도 안전하다.
--
-- 규칙 요약
--   · 운영자 화면이 쓰는 표는 운영자(app_is_admin())만 읽고 쓴다. 운영자 본인 연결과 RLS로 쓴다.
--   · 방문자가 남기는 기록(링크 누름·소개 페이지 봄·관심·질문 답)은 아래 함수로만 들어온다. 표에는 방문자용 쓰기 권한이 없다.
--   · 방문자는 브라우저의 무작위 값(anon_id, 쿠키 arklings_anon)으로만 구분한다. 이 표들에 회원 번호·접속 주소를 적지 않는다.
--   · 알림 신청의 이메일은 개인정보다. 접수(mkt_signup_request)는 서버 전용 열쇠로만 부를 수 있고,
--     메일의 확인 링크를 눌러야 신청으로 센다. 확인과 수신거부는 메일에 든 비밀 값(해시로 보관)으로만 한다.
--   · 감상 기록은 새로 만들지 않고 0043의 story_events를 읽는다. 가입은 0021의 usage_events(signup)를 읽는다.
--   · 보관: 방문 기록은 12개월, 확인하지 않은 신청은 7일, 수신거부한 신청은 바로 지운다(mkt_cleanup, 매일 새벽 정리 작업이 부른다).

-- 1) 수요 알아보기 -------------------------------------------------------------------------------------------
create table if not exists public.mkt_demands (
  id               uuid primary key default gen_random_uuid(),
  title            text not null check (char_length(title) between 1 and 60 and title !~ '[\u0001-\u001f\u007f<>]'),
  preview          text not null default '' check (char_length(preview) <= 5000),       -- 미리보기 글(선택)
  question         text not null default '' check (char_length(question) <= 100),       -- 방문자에게 묻는 말 하나(선택)
  starts_on        date,                                                                -- 작품 시작 예정일(선택)
  goal             integer check (goal is null or goal between 1 and 1000000),          -- 알림 신청 목표(명)
  goal_first       integer,                                                             -- 처음 적은 목표. 고쳐도 남는다(P-15)
  days             integer not null default 14 check (days between 1 and 90),
  status           text not null default 'draft' check (status in ('draft', 'open', 'closed')),
  opened_at        timestamptz,
  work_id          uuid references public.story_works(id) on delete set null,           -- 시작한 뒤 이어진 작품. 있으면 소개 페이지 주소가 작품으로 간다(P-16)
  start_mail_at    timestamptz,                                                         -- 시작 소식을 보낸 때
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists public.mkt_angles (                                           -- 홍보 판(작품은 그대로, 소개만 다르다)
  id          uuid primary key default gen_random_uuid(),
  demand_id   uuid not null references public.mkt_demands(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 40),
  intro       text not null check (char_length(intro) between 1 and 1000),
  audience    text not null default '' check (char_length(audience) <= 100),
  image_path  text check (image_path is null or char_length(image_path) <= 200),          -- home-banners 보관함의 파일 이름
  is_current  boolean not null default true,
  created_at  timestamptz not null default now()
);
create unique index if not exists mkt_angles_current_key on public.mkt_angles (demand_id) where is_current;

create table if not exists public.mkt_decisions (                                        -- 결정과 이유. 뒤에 실제 결과 옆에 다시 보여 준다
  id          uuid primary key default gen_random_uuid(),
  demand_id   uuid not null references public.mkt_demands(id) on delete cascade,
  angle_id    uuid references public.mkt_angles(id) on delete set null,
  decision    text not null check (decision in ('start', 'start_new', 'again', 'hold')),
  reason      text not null default '' check (char_length(reason) <= 300),
  expect      text not null default '' check (char_length(expect) <= 300),
  visitors    integer not null default 0,                                                -- 결정할 때의 숫자
  signups     integer not null default 0,
  created_at  timestamptz not null default now()
);

-- 2) 채널 게시물과 규칙 ----------------------------------------------------------------------------------------
create table if not exists public.mkt_posts (
  id            uuid primary key default gen_random_uuid(),
  code          text not null unique check (code ~ '^[a-z0-9]{7}$'),                     -- 추적 링크 /go/<code>
  kind          text not null check (kind in ('episode', 'work', 'demand')),             -- 링크가 데려갈 곳
  work_id       uuid references public.story_works(id) on delete set null,
  episode_id    uuid references public.story_episodes(id) on delete set null,
  demand_id     uuid references public.mkt_demands(id) on delete set null,
  angle_id      uuid references public.mkt_angles(id) on delete set null,
  channel       text not null check (channel in ('instagram', 'threads', 'youtube', 'naver', 'tistory')),
  title         text not null default '' check (char_length(title) <= 120),
  parts         text[] not null default '{}' check (cardinality(parts) <= 60),            -- 채널에 맞게 나눈 글(카드·이어지는 글·본문)
  caption       text not null default '' check (char_length(caption) <= 5000),            -- 소개 문구
  hashtags      text not null default '' check (char_length(hashtags) <= 500),
  status        text not null default 'ready' check (status in ('ready', 'posted')),
  planned_at    timestamptz,
  posted_at     timestamptz,
  external_url  text check (external_url is null or (char_length(external_url) <= 500 and external_url ~ '^https://')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint mkt_posts_posted_check check (status <> 'posted' or posted_at is not null)
);
create index if not exists mkt_posts_work_idx on public.mkt_posts (work_id, created_at desc);
create index if not exists mkt_posts_episode_idx on public.mkt_posts (episode_id);
create index if not exists mkt_posts_demand_idx on public.mkt_posts (demand_id);

create table if not exists public.mkt_channel_rules (                                    -- 「다음에도 이렇게」
  channel    text primary key check (channel in ('instagram', 'threads', 'youtube', 'naver', 'tistory')),
  link_text  text not null default '' check (char_length(link_text) <= 200),
  hashtags   text not null default '' check (char_length(hashtags) <= 500),
  updated_at timestamptz not null default now()
);

create table if not exists public.mkt_stats (                                            -- 채널이 보여 주는 숫자. 지금은 직접 적는다
  id           uuid primary key default gen_random_uuid(),
  post_id      uuid not null references public.mkt_posts(id) on delete cascade,
  measured_at  timestamptz not null default now(),
  views        integer not null check (views >= 0),
  source       text not null default 'manual' check (source in ('manual', 'api'))
);
create index if not exists mkt_stats_post_idx on public.mkt_stats (post_id, measured_at desc);

-- 3) 목표와 조정 기록 --------------------------------------------------------------------------------------------
create table if not exists public.mkt_goals (
  work_id    uuid not null references public.story_works(id) on delete cascade,
  metric     text not null check (metric in ('inflow', 'complete', 'next', 'fan', 'revisit')),
  target     numeric(5, 1) not null check (target > 0 and target <= 100),
  updated_at timestamptz not null default now(),
  primary key (work_id, metric)
);

create table if not exists public.mkt_changes (
  id           uuid primary key default gen_random_uuid(),
  work_id      uuid not null references public.story_works(id) on delete cascade,
  item         text not null check (char_length(item) between 1 and 60),
  channel      text check (channel is null or channel in ('instagram', 'threads', 'youtube', 'naver', 'tistory')),
  metric       text not null check (metric in ('inflow', 'complete', 'next', 'fan', 'revisit')),
  before_text  text not null default '' check (char_length(before_text) <= 300),
  after_text   text not null default '' check (char_length(after_text) <= 300),
  expect       text not null default '' check (char_length(expect) <= 200),
  days         integer not null default 14 check (days in (7, 14, 28)),
  started_at   timestamptz not null default now(),
  decision     text check (decision is null or decision in ('keep', 'revert', 'again')),
  decided_at   timestamptz,
  prev_id      uuid references public.mkt_changes(id) on delete set null,
  created_at   timestamptz not null default now()
);
create index if not exists mkt_changes_work_idx on public.mkt_changes (work_id, started_at desc);

-- 4) 방문자가 남기는 기록 -----------------------------------------------------------------------------------------
create table if not exists public.mkt_hits (
  id         bigint primary key generated always as identity,
  at         timestamptz not null default now(),
  anon_id    text not null check (anon_id ~ '^[A-Za-z0-9_-]{16,64}$'),
  kind       text not null check (kind in ('click', 'work', 'view', 'preview_open', 'preview_done')),   -- 링크 누름 / 작품 화면 봄 / 소개 페이지 봄 / 미리보기 열음·끝까지 봄
  post_id    uuid references public.mkt_posts(id) on delete cascade,
  work_id    uuid references public.story_works(id) on delete cascade,
  demand_id  uuid references public.mkt_demands(id) on delete cascade,
  angle_id   uuid references public.mkt_angles(id) on delete set null,
  constraint mkt_hits_target check (post_id is not null or demand_id is not null or work_id is not null)
);
create index if not exists mkt_hits_anon_idx on public.mkt_hits (anon_id, at desc);
create index if not exists mkt_hits_post_idx on public.mkt_hits (post_id, at desc);
create index if not exists mkt_hits_work_idx on public.mkt_hits (work_id, at desc) where work_id is not null;
create index if not exists mkt_hits_demand_idx on public.mkt_hits (demand_id, at desc);

create table if not exists public.mkt_interests (
  demand_id  uuid not null references public.mkt_demands(id) on delete cascade,
  anon_id    text not null check (anon_id ~ '^[A-Za-z0-9_-]{16,64}$'),
  angle_id   uuid references public.mkt_angles(id) on delete set null,
  at         timestamptz not null default now(),
  primary key (demand_id, anon_id)
);

create table if not exists public.mkt_answers (
  demand_id  uuid not null references public.mkt_demands(id) on delete cascade,
  anon_id    text not null check (anon_id ~ '^[A-Za-z0-9_-]{16,64}$'),
  body       text not null check (char_length(body) between 1 and 300),
  at         timestamptz not null default now(),
  primary key (demand_id, anon_id)
);

create table if not exists public.mkt_signups (
  id              uuid primary key default gen_random_uuid(),
  demand_id       uuid not null references public.mkt_demands(id) on delete cascade,
  angle_id        uuid references public.mkt_angles(id) on delete set null,
  email           text not null check (char_length(email) <= 254 and email = lower(email) and email ~ '^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$'),
  anon_id         text check (anon_id is null or anon_id ~ '^[A-Za-z0-9_-]{16,64}$'),
  consent_version text not null check (char_length(consent_version) <= 40),
  token_hash      text not null check (token_hash ~ '^[0-9a-f]{64}$'),                    -- 확인·수신거부에 쓰는 비밀 값의 해시
  mails_sent      integer not null default 1,
  last_mail_at    timestamptz not null default now(),
  confirmed_at    timestamptz,
  start_mail_at   timestamptz,                                                            -- 이 사람에게 시작 소식을 보낸 때(두 번 보내지 않게)
  created_at      timestamptz not null default now(),
  unique (demand_id, email)
);
create index if not exists mkt_signups_token_idx on public.mkt_signups (token_hash);

-- 5) 접근 규칙: 운영자만. 방문자용은 6) 이후의 함수뿐이다 ---------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['mkt_demands','mkt_angles','mkt_decisions','mkt_posts','mkt_channel_rules','mkt_stats','mkt_goals','mkt_changes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists "%s admin" on public.%I', t, t);
    execute format('create policy "%s admin" on public.%I for all to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()))', t, t);
  end loop;
  -- 방문자 기록은 운영자도 읽기만 한다(숫자를 고칠 수 없게)
  foreach t in array array['mkt_hits','mkt_interests','mkt_answers'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('drop policy if exists "%s read admin" on public.%I', t, t);
    execute format('create policy "%s read admin" on public.%I for select to authenticated using ((select public.app_is_admin()))', t, t);
  end loop;
end $$;
-- 이메일이 든 신청 표는 운영자 연결로도 직접 읽지 못한다(서버가 시작 소식을 보낼 때만 읽는다)
alter table public.mkt_signups enable row level security;
revoke all on public.mkt_signups from anon, authenticated;
grant select, insert, update, delete on public.mkt_signups to service_role;
grant select, insert, update, delete on public.mkt_demands, public.mkt_angles to service_role;

create or replace function public.mkt_demands_before() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' and old.goal_first is not null then
    new.goal_first := old.goal_first;                       -- 처음 적은 목표는 바뀌지 않는다
  elsif new.status = 'open' then
    new.goal_first := new.goal;                             -- 공개하는 순간의 목표가 「처음 목표」다
  else
    new.goal_first := null;
  end if;
  if new.status = 'open' and new.opened_at is null then new.opened_at := now(); end if;
  return new;
end $$;
drop trigger if exists mkt_demands_before_trg on public.mkt_demands;
create trigger mkt_demands_before_trg before insert or update on public.mkt_demands
  for each row execute function public.mkt_demands_before();

-- 홍보 판 바꾸기: 앞의 판을 내리고 새 판을 세우는 일을 한 번에 한다
create or replace function public.mkt_new_angle(p_demand uuid, p_name text, p_intro text, p_audience text, p_image text) returns uuid
language plpgsql
set search_path = ''
as $$
declare nid uuid;
begin
  update public.mkt_angles set is_current = false where demand_id = p_demand and is_current;
  insert into public.mkt_angles (demand_id, name, intro, audience, image_path, is_current)
  values (p_demand, p_name, p_intro, coalesce(p_audience, ''), nullif(p_image, ''), true) returning id into nid;
  return nid;
end $$;
revoke all on function public.mkt_new_angle(uuid, text, text, text, text) from public, anon;
grant execute on function public.mkt_new_angle(uuid, text, text, text, text) to authenticated;

-- 6) 방문자용 함수 ----------------------------------------------------------------------------------------------
-- 너무 잦은 기록은 받지 않는다: 같은 브라우저가 1분에 30건
create or replace function public._mkt_too_many(p_anon text) returns boolean
language sql stable security definer set search_path = ''
as $$ select count(*) >= 30 from public.mkt_hits where anon_id = p_anon and at > now() - interval '1 minute' $$;
revoke all on function public._mkt_too_many(text) from public, anon, authenticated;

-- 추적 링크: 데려갈 곳을 알려 주고, p_anon이 있으면 누른 것을 기록한다. 운영자 본인이 누른 것은 기록하지 않는다.
create or replace function public.mkt_open_link(p_code text, p_anon text default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare p public.mkt_posts; ep integer; d public.mkt_demands; w_ok boolean;
begin
  select * into p from public.mkt_posts where code = p_code;
  if not found then return null; end if;
  if p_anon is not null and p_anon ~ '^[A-Za-z0-9_-]{16,64}$' and not public.app_is_admin() and not public._mkt_too_many(p_anon) then
    insert into public.mkt_hits (anon_id, kind, post_id, demand_id, angle_id) values (p_anon, 'click', p.id, p.demand_id, p.angle_id);
  end if;
  if p.demand_id is not null then
    select * into d from public.mkt_demands where id = p.demand_id;
    if d.work_id is not null and exists (select 1 from public.story_works where id = d.work_id and is_published) then
      return jsonb_build_object('path', '/stories/' || d.work_id);
    end if;
    return jsonb_build_object('path', '/soon/' || d.id);
  end if;
  select w.is_published into w_ok from public.story_works w where w.id = p.work_id;
  if w_ok is not true then return jsonb_build_object('path', '/stories'); end if;
  select e.episode_no into ep from public.story_episodes e where e.id = p.episode_id and e.is_published;
  if ep is not null then return jsonb_build_object('path', '/stories/' || p.work_id || '/read/' || ep); end if;
  return jsonb_build_object('path', '/stories/' || p.work_id);      -- 회차가 지워졌거나 비공개면 작품으로
end $$;
revoke all on function public.mkt_open_link(text, text) from public;
grant execute on function public.mkt_open_link(text, text) to anon, authenticated;

-- 프로필 링크용 페이지: 그 채널에 올린 게시물(최근 것부터). 채널을 안 정하면 모두
create or replace function public.mkt_public_links(p_channel text default null) returns table (code text, channel text, kind text, title text, episode_no integer, episode_title text, cover_path text, image_path text, posted_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select p.code, p.channel, p.kind, coalesce(w.title, d.title), e.episode_no, e.title, w.cover_path, a.image_path, p.posted_at
    from public.mkt_posts p
    left join public.story_works w on w.id = p.work_id and w.is_published
    left join public.story_episodes e on e.id = p.episode_id and e.is_published
    left join public.mkt_demands d on d.id = p.demand_id and d.status <> 'draft'
    left join public.mkt_angles a on a.id = p.angle_id
   where p.status = 'posted' and p.posted_at <= now()
     and (p_channel is null or p.channel = p_channel)
     and (w.id is not null or d.id is not null)
     and (p.kind <> 'episode' or e.id is not null)
   order by p.posted_at desc limit 60
$$;
revoke all on function public.mkt_public_links(text) from public;
grant execute on function public.mkt_public_links(text) to anon, authenticated;

-- 소개 페이지: 공개한 것만. 운영자는 공개 전에도 미리 본다
create or replace function public.mkt_public_demand(p_id uuid, p_anon text default null) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', d.id, 'title', d.title, 'preview', d.preview, 'question', d.question, 'starts_on', d.starts_on, 'status', d.status,
    'intro', a.intro, 'image_path', a.image_path, 'angle_id', a.id,
    'work_id', (select w.id from public.story_works w where w.id = d.work_id and w.is_published),
    'interested', exists (select 1 from public.mkt_interests i where i.demand_id = d.id and i.anon_id = p_anon),
    'answered', exists (select 1 from public.mkt_answers x where x.demand_id = d.id and x.anon_id = p_anon))
    from public.mkt_demands d join public.mkt_angles a on a.demand_id = d.id and a.is_current
   where d.id = p_id and (d.status <> 'draft' or public.app_is_admin())
$$;
revoke all on function public.mkt_public_demand(uuid, text) from public;
grant execute on function public.mkt_public_demand(uuid, text) to anon, authenticated;

create or replace function public.mkt_record_demand(p_id uuid, p_anon text, p_kind text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare aid uuid;
begin
  if p_anon is null or p_anon !~ '^[A-Za-z0-9_-]{16,64}$' or p_kind not in ('view', 'preview_open', 'preview_done') then return false; end if;
  if public.app_is_admin() or public._mkt_too_many(p_anon) then return false; end if;
  select a.id into aid from public.mkt_demands d join public.mkt_angles a on a.demand_id = d.id and a.is_current where d.id = p_id and d.status = 'open';
  if not found then return false; end if;
  insert into public.mkt_hits (anon_id, kind, demand_id, angle_id) values (p_anon, p_kind, p_id, aid);
  return true;
end $$;
revoke all on function public.mkt_record_demand(uuid, text, text) from public;
grant execute on function public.mkt_record_demand(uuid, text, text) to anon, authenticated;

-- 작품 화면을 연 것(회차를 열지 않고 돌아간 방문도 세기 위해). 공개된 작품만
create or replace function public.mkt_record_work(p_work uuid, p_anon text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if p_anon is null or p_anon !~ '^[A-Za-z0-9_-]{16,64}$' then return false; end if;
  if public.app_is_admin() or public._mkt_too_many(p_anon) then return false; end if;
  if not exists (select 1 from public.story_works where id = p_work and is_published) then return false; end if;
  insert into public.mkt_hits (anon_id, kind, work_id) values (p_anon, 'work', p_work);
  return true;
end $$;
revoke all on function public.mkt_record_work(uuid, text) from public;
grant execute on function public.mkt_record_work(uuid, text) to anon, authenticated;

-- 관심 있어요: 한 번 더 누르면 꺼진다. 돌려주는 값 = 지금 켜져 있는지
create or replace function public.mkt_set_interest(p_id uuid, p_anon text, p_on boolean) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare aid uuid;
begin
  if p_anon is null or p_anon !~ '^[A-Za-z0-9_-]{16,64}$' then return false; end if;
  select a.id into aid from public.mkt_demands d join public.mkt_angles a on a.demand_id = d.id and a.is_current where d.id = p_id and d.status = 'open';
  if not found then return false; end if;
  if p_on is not true then
    delete from public.mkt_interests where demand_id = p_id and anon_id = p_anon;
    return false;
  end if;
  if public.app_is_admin() then return true; end if;       -- 운영자가 눌러 보는 것은 세지 않는다
  insert into public.mkt_interests (demand_id, anon_id, angle_id) values (p_id, p_anon, aid) on conflict do nothing;
  return true;
end $$;
revoke all on function public.mkt_set_interest(uuid, text, boolean) from public;
grant execute on function public.mkt_set_interest(uuid, text, boolean) to anon, authenticated;

create or replace function public.mkt_answer(p_id uuid, p_anon text, p_body text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if p_anon is null or p_anon !~ '^[A-Za-z0-9_-]{16,64}$' or p_body is null or char_length(btrim(p_body)) not between 1 and 300 then return false; end if;
  if not exists (select 1 from public.mkt_demands where id = p_id and status = 'open' and question <> '') then return false; end if;
  if (select count(*) from public.mkt_answers where demand_id = p_id) >= 5000 then return false; end if;
  insert into public.mkt_answers (demand_id, anon_id, body) values (p_id, p_anon, btrim(p_body))
    on conflict (demand_id, anon_id) do update set body = excluded.body, at = now();
  return true;
end $$;
revoke all on function public.mkt_answer(uuid, text, text) from public;
grant execute on function public.mkt_answer(uuid, text, text) to anon, authenticated;

-- 알림 신청 접수(서버 전용 열쇠로만). 돌려주는 값: 'mail'(확인 메일을 보내라) / 'quiet'(이미 확인했거나 너무 잦음) / 'closed'
create or replace function public.mkt_signup_request(p_id uuid, p_email text, p_anon text, p_token_hash text, p_consent text) returns text
language plpgsql security definer set search_path = ''
as $$
declare aid uuid; s public.mkt_signups;
begin
  select a.id into aid from public.mkt_demands d join public.mkt_angles a on a.demand_id = d.id and a.is_current where d.id = p_id and d.status = 'open';
  if not found then return 'closed'; end if;
  insert into public.mkt_signups (demand_id, angle_id, email, anon_id, consent_version, token_hash) values (p_id, aid, p_email, p_anon, p_consent, p_token_hash)
    on conflict (demand_id, email) do nothing returning * into s;
  if found then return 'mail'; end if;
  select * into s from public.mkt_signups where demand_id = p_id and email = p_email for update;
  if s.confirmed_at is not null or s.last_mail_at > now() - interval '60 seconds' or s.mails_sent >= 5 then return 'quiet'; end if;
  update public.mkt_signups set token_hash = p_token_hash, consent_version = p_consent, mails_sent = mails_sent + 1, last_mail_at = now() where id = s.id;
  return 'mail';
end $$;
revoke all on function public.mkt_signup_request(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.mkt_signup_request(uuid, text, text, text, text) to service_role;

-- 메일의 링크: 확인(confirm)·수신거부(stop). 돌려주는 값 = 소개 페이지 번호(없으면 null)
create or replace function public.mkt_signup_token(p_token_hash text, p_do text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare s public.mkt_signups;
begin
  select * into s from public.mkt_signups where token_hash = p_token_hash;
  if not found then return null; end if;
  if p_do = 'confirm' then
    if s.confirmed_at is null and s.last_mail_at < now() - interval '7 days' then return null; end if;
    update public.mkt_signups set confirmed_at = coalesce(confirmed_at, now()) where id = s.id;
  elsif p_do = 'stop' then
    delete from public.mkt_signups where id = s.id;                    -- 수신거부하면 이메일을 남기지 않는다
  else
    return null;
  end if;
  return s.demand_id;
end $$;
revoke all on function public.mkt_signup_token(text, text) from public;
grant execute on function public.mkt_signup_token(text, text) to anon, authenticated;

-- 7) 성적 계산(운영자만) ---------------------------------------------------------------------------------------------
-- 방문 한 번 = 추적 링크를 누를 때마다 새로 시작하고, 60분 동안 아무 기록이 없으면 끝난 것으로 본다.
-- 한 방문은 처음 누른 게시물에서 온 것으로 센다. 링크 없이 시작한 방문은 post_id가 비어 「알 수 없음」이다.
-- 운영자의 방문은 뺀다. 앱에서 읽은 기록(platform='app')은 이 사이트의 방문이 아니라 뺀다.
create or replace function public._mkt_sessions(p_work uuid, p_from timestamptz, p_to timestamptz)
returns table (anon_id text, started_at timestamptz, post_id uuid, opened integer, finished integer, finished_with_next integer, went_next integer, joined integer)
language sql stable security definer set search_path = ''
as $$
  with admins as (select user_id from public.admins),
  ev as (
    select h.anon_id, h.at, 'click'::text as k, h.post_id, null::integer as no, false as has_next
      from public.mkt_hits h join public.mkt_posts p on p.id = h.post_id
      left join public.mkt_demands d on d.id = p.demand_id
      left join public.story_works w on w.id = d.work_id
     where h.kind = 'click' and h.at >= p_from and h.at < p_to
       and (p.work_id = p_work or (d.work_id = p_work and h.at >= w.first_published_at))   -- 소개 링크는 작품이 열린 뒤부터 작품으로 온 방문이다
    union all
    select h.anon_id, h.at, 'work', null, null, false
      from public.mkt_hits h where h.kind = 'work' and h.work_id = p_work and h.at >= p_from and h.at < p_to
    union all
    select s.anon_id, s.created_at,
           case when s.event = 'episode_open' then 'open' else 'done' end, null, e.episode_no,
           exists (select 1 from public.story_episodes n where n.work_id = p_work and n.is_published and n.episode_no > e.episode_no)
      from public.story_events s join public.story_episodes e on e.id = s.episode_id
     where s.work_id = p_work and s.platform = 'web' and s.anon_id is not null and s.created_at >= p_from and s.created_at < p_to
       and (s.event = 'episode_open' or (s.event = 'episode_exit' and e.paragraph_count > 0 and s.paragraph_no >= e.paragraph_count))
       and (s.user_id is null or s.user_id not in (select user_id from admins))
  ),
  joins as (
    select u.anon_id, u.created_at as at, 'join'::text as k, null::uuid as post_id, null::integer as no, false as has_next
      from public.usage_events u
     where (u.event = 'signup' or (u.event = 'login' and exists (           -- 구글·카카오로 처음 들어온 사람은 가입 기록 대신 첫 로그인으로 안다
             select 1 from auth.users a where a.id = u.user_id and a.created_at > u.created_at - interval '1 day')))
       and u.created_at >= p_from and u.created_at < p_to and u.anon_id in (select ev.anon_id from ev)
  ),
  al as (select * from ev union all select * from joins),
  marked as (
    select al.*, case when k = 'click' or lag(at) over w is null or at - lag(at) over w > interval '60 minutes' then 1 else 0 end as fresh
      from al window w as (partition by al.anon_id order by at, k)
  ),
  numbered as (select m.*, sum(fresh) over (partition by m.anon_id order by at, k rows unbounded preceding) as sn from marked m)
  select n.anon_id, min(n.at), (array_agg(n.post_id order by n.at, n.k) filter (where n.k = 'click'))[1],
         max((n.k = 'open')::int), max((n.k = 'done')::int), max((n.k = 'done' and n.has_next)::int),
         max(case when n.k = 'done' and n.has_next and exists (
               select 1 from numbered o where o.anon_id = n.anon_id and o.sn = n.sn and o.k = 'open' and o.no > n.no) then 1 else 0 end),
         max((n.k = 'join')::int)
    from numbered n group by n.anon_id, n.sn
  having bool_or(n.k <> 'join')
$$;
revoke all on function public._mkt_sessions(uuid, timestamptz, timestamptz) from public, anon, authenticated;

create or replace function public.mkt_report(p_work uuid, p_from timestamptz, p_to timestamptz, p_channel text default null) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare r jsonb;
begin
  if not public.app_is_admin() then raise exception 'permission denied'; end if;
  with s as materialized (
    select x.*, p.channel from public._mkt_sessions(p_work, p_from, p_to) x left join public.mkt_posts p on p.id = x.post_id
     where p_channel is null or p.channel = p_channel
  ),
  views as (   -- 기간 안에 적은 조회수가 있는 게시물: 기간 끝 값에서 기간 시작 전 값을 뺀다
    select p.id as post_id, p.channel,
           greatest(0, (select t.views from public.mkt_stats t where t.post_id = p.id and t.measured_at < p_to order by t.measured_at desc limit 1)
             - coalesce((select t.views from public.mkt_stats t where t.post_id = p.id and t.measured_at < p_from order by t.measured_at desc limit 1), 0)) as v
      from public.mkt_posts p
     where p.work_id = p_work and (p_channel is null or p.channel = p_channel)
       and exists (select 1 from public.mkt_stats t where t.post_id = p.id and t.measured_at >= p_from and t.measured_at < p_to)
  ),
  people as (
    select anon_id, max(joined) as joined,
           bool_or(exists (select 1 from s b where b.anon_id = s.anon_id and b.started_at > s.started_at + interval '60 minutes' and b.started_at <= s.started_at + interval '7 days')) as again
      from s group by anon_id
  )
  select jsonb_build_object(
    'visits', (select count(*) from s), 'visitors', (select count(*) from people),
    'opened', (select count(*) from s where opened = 1), 'finished', (select count(*) from s where finished = 1),
    'finishedWithNext', (select count(*) from s where finished_with_next = 1), 'wentNext', (select count(*) from s where went_next = 1),
    'joined', (select count(*) from people where joined = 1), 'again', (select count(*) from people where again),
    'views', (select sum(v) from views), 'viewVisits', (select count(*) from s where post_id in (select post_id from views)),
    'channels', coalesce((select jsonb_agg(c) from (
        select channel, count(*) as visits, count(*) filter (where finished = 1) as finished, count(distinct anon_id) filter (where joined = 1) as joined,
               (select sum(v) from views where views.channel = s.channel) as views,
               count(*) filter (where post_id in (select post_id from views)) as "viewVisits"
          from s group by channel order by count(*) desc) c), '[]'::jsonb),
    'posts', coalesce((select jsonb_agg(c) from (
        select post_id as id, count(*) as visits, count(*) filter (where opened = 1) as opened, count(*) filter (where finished = 1) as finished,
               count(*) filter (where went_next = 1) as "wentNext", count(distinct anon_id) filter (where joined = 1) as joined
          from s where post_id is not null group by post_id order by count(*) desc) c), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke all on function public.mkt_report(uuid, timestamptz, timestamptz, text) from public, anon;
grant execute on function public.mkt_report(uuid, timestamptz, timestamptz, text) to authenticated;

-- 수요 결과: 판마다, 채널마다. 방문자는 소개 페이지를 본 브라우저 수. 채널은 그 사람이 처음 누른 추적 링크로 정한다.
create or replace function public.mkt_demand_report(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare r jsonb;
begin
  if not public.app_is_admin() then raise exception 'permission denied'; end if;
  with src as (
    select distinct on (h.anon_id) h.anon_id, p.channel from public.mkt_hits h join public.mkt_posts p on p.id = h.post_id
     where h.demand_id = p_id and h.kind = 'click' order by h.anon_id, h.at
  ),
  v as (select anon_id, angle_id, bool_or(kind = 'preview_open') as po, bool_or(kind = 'preview_done') as pd
          from public.mkt_hits where demand_id = p_id and kind <> 'click' group by anon_id, angle_id),
  sg as (select anon_id, angle_id from public.mkt_signups where demand_id = p_id and confirmed_at is not null)
  select jsonb_build_object(
    'visitors', (select count(distinct anon_id) from v), 'interests', (select count(*) from public.mkt_interests where demand_id = p_id),
    'signups', (select count(*) from sg), 'waiting', (select count(*) from public.mkt_signups where demand_id = p_id and confirmed_at is null),
    'unsent', (select count(*) from public.mkt_signups where demand_id = p_id and confirmed_at is not null and start_mail_at is null),
    'previewOpen', (select count(distinct anon_id) from v where po), 'previewDone', (select count(distinct anon_id) from v where pd),
    'channels', coalesce((select jsonb_agg(c) from (
        select src.channel, count(distinct v.anon_id) as visitors, (select count(*) from sg join src s2 on s2.anon_id = sg.anon_id where s2.channel is not distinct from src.channel) as signups
          from v left join src on src.anon_id = v.anon_id where src.channel is not null group by src.channel order by 2 desc) c), '[]'::jsonb),
    'unknownVisitors', (select count(distinct v.anon_id) from v where v.anon_id not in (select anon_id from src)),
    'unknownSignups', (select count(*) from sg where sg.anon_id is null or sg.anon_id not in (select anon_id from src)),
    'angles', coalesce((select jsonb_agg(c) from (
        select a.id, (select count(distinct v.anon_id) from v where v.angle_id = a.id) as visitors,
               (select count(*) from public.mkt_interests i where i.demand_id = p_id and i.angle_id = a.id) as interests,
               (select count(*) from sg where sg.angle_id = a.id) as signups
          from public.mkt_angles a where a.demand_id = p_id order by a.created_at) c), '[]'::jsonb),
    'answers', coalesce((select jsonb_agg(c) from (select body, at from public.mkt_answers where demand_id = p_id order by at desc limit 50) c), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke all on function public.mkt_demand_report(uuid) from public, anon;
grant execute on function public.mkt_demand_report(uuid) to authenticated;

-- 8) 오래된 기록 지우기(정리 작업이 서버 전용 열쇠로 부른다) ----------------------------------------------------------------
create or replace function public.mkt_cleanup() returns integer
language plpgsql security definer set search_path = ''
as $$
declare n integer; t integer := 0;
begin
  delete from public.mkt_hits where at < now() - interval '12 months'; get diagnostics n = row_count; t := t + n;
  delete from public.mkt_interests where at < now() - interval '12 months'; get diagnostics n = row_count; t := t + n;
  delete from public.mkt_answers where at < now() - interval '12 months'; get diagnostics n = row_count; t := t + n;
  delete from public.mkt_signups where (confirmed_at is null and last_mail_at < now() - interval '7 days') or created_at < now() - interval '12 months';
  get diagnostics n = row_count; t := t + n;
  return t;
end $$;
revoke all on function public.mkt_cleanup() from public, anon, authenticated;
grant execute on function public.mkt_cleanup() to service_role;

notify pgrst, 'reload schema';
