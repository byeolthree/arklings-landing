-- 앱·웹 공통 데이터 설계 2/6: 스토리(작품·회차) 목록.
-- 0038 다음에 실행한다. 기존 표는 고치지 않는다. 여러 번 실행해도 안전하다.
-- 웹의 creator_works(크리에이터 포트폴리오 작품)와 다른 표다. 이쪽은 독자가 읽는 작품이다.
--
-- 규칙 요약
--   · 작품·회차의 소개(제목·줄거리·회차 소개)는 공개된 것만 누구나 읽는다(구경은 로그인 없이 자유, 명세서 C-3).
--   · 회차 「본문」은 이 파일에 없다. 본문은 0040의 story_paragraphs이고,
--     무료(access='free') 회차는 로그인 없이 누구나, 유료(access='pass') 회차는 이용권으로 연 사람만 읽는다.
--   · 쓰기(작품·회차 만들기·고치기)는 운영자만 한다. 작가가 직접 올리는 길은 정해지지 않았다(설계 문서 「열린 질문」).
--   · 작가(author_id)는 자기 작품이 공개 전이어도 읽을 수 있다.

-- 1) 작품 ------------------------------------------------------------------------------------
create table if not exists public.story_works (
  id                 uuid primary key default gen_random_uuid(),
  author_id          uuid references auth.users(id) on delete set null,   -- 작가. 탈퇴해도 작품은 남는다(운영자가 정리)
  title              text not null check (char_length(title) between 1 and 60 and title !~ '[\u0001-\u001f\u007f<>]'),
  synopsis           text not null default '' check (char_length(synopsis) <= 3000),   -- 전체 줄거리
  status             text not null default 'serializing' check (status in ('serializing', 'completed')),
  serial_day         text check (serial_day is null or serial_day in ('mon','tue','wed','thu','fri','sat','sun')),
  genres             text[] not null default '{}' check (cardinality(genres) <= 13),   -- 장르 이름 목록은 미정(명세서 7)이라 앱이 정한다
  teaser_youtube_id  text check (teaser_youtube_id is null or teaser_youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  cover_path         text check (cover_path is null or char_length(cover_path) <= 200),
  is_published       boolean not null default false,
  first_published_at timestamptz,                                          -- 처음 공개한 시각(한 번만 찍힌다)
  sort_order         integer not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists story_works_list_idx on public.story_works (is_published, first_published_at desc);
create index if not exists story_works_author_idx on public.story_works (author_id) where author_id is not null;

create or replace function public.story_works_before() returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.first_published_at := case when new.is_published then now() else null end;
  else
    -- 처음 공개한 시각은 한 번만 찍히고 바뀌지 않는다
    if old.first_published_at is not null then
      new.first_published_at := old.first_published_at;
    elsif new.is_published then
      new.first_published_at := now();
    end if;
  end if;
  return new;
end $$;

drop trigger if exists story_works_before_trg on public.story_works;
create trigger story_works_before_trg
  before insert or update on public.story_works
  for each row execute function public.story_works_before();

-- 작품의 나라(나라 필터·「같은 나라」용) / 같은 세계의 스토리(운영자가 직접 이어 둔 관계)
create table if not exists public.story_work_nations (
  work_id    uuid not null references public.story_works(id) on delete cascade,
  nation_id  smallint not null references public.nations(id),
  primary key (work_id, nation_id)
);
create index if not exists story_work_nations_nation_idx on public.story_work_nations (nation_id);

create table if not exists public.story_work_relations (
  work_id          uuid not null references public.story_works(id) on delete cascade,
  related_work_id  uuid not null references public.story_works(id) on delete cascade,
  kind             text not null check (kind in ('same_character', 'same_nation')),   -- 딱지: 같은 인물 / 같은 나라
  primary key (work_id, related_work_id, kind),
  constraint story_work_relations_not_self check (work_id <> related_work_id)
);

-- 2) 회차 ------------------------------------------------------------------------------------
create table if not exists public.story_episodes (
  id               uuid primary key default gen_random_uuid(),
  work_id          uuid not null references public.story_works(id) on delete cascade,
  episode_no       integer not null check (episode_no >= 1),
  title            text not null check (char_length(title) between 1 and 80 and title !~ '[\u0001-\u001f\u007f<>]'),
  intro            text not null default '' check (char_length(intro) <= 300),    -- 회차 소개
  access           text not null default 'pass' check (access in ('free', 'pass')),  -- free: 로그인 없이 본문을 읽는다(1화 등) / pass: 로그인+이용권
  is_published     boolean not null default false,
  published_at     timestamptz,
  paragraph_count  integer not null default 0 check (paragraph_count >= 0),      -- 0040의 문단 표가 채운다(앱이 못 바꾼다)
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint story_episodes_work_no_key unique (work_id, episode_no)
);

create or replace function public.story_episodes_before() returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.published_at := case when new.is_published then now() else null end;
  else
    if old.published_at is not null then
      new.published_at := old.published_at;
    elsif new.is_published then
      new.published_at := now();
    end if;
  end if;
  return new;
end $$;

drop trigger if exists story_episodes_before_trg on public.story_episodes;
create trigger story_episodes_before_trg
  before insert or update on public.story_episodes
  for each row execute function public.story_episodes_before();

-- 3) 접근 규칙 --------------------------------------------------------------------------------
-- 작가 확인(정책 안에서 표를 다시 읽다 생기는 순환을 막으려고 security definer)
create or replace function public.story_is_author(p_work_id uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.story_works w
     where w.id = p_work_id and w.author_id = (select auth.uid())
  );
$$;
revoke all on function public.story_is_author(uuid) from public;
grant execute on function public.story_is_author(uuid) to anon, authenticated;

alter table public.story_works enable row level security;
alter table public.story_work_nations enable row level security;
alter table public.story_work_relations enable row level security;
alter table public.story_episodes enable row level security;

revoke all on public.story_works, public.story_work_nations, public.story_work_relations, public.story_episodes from anon, authenticated;
grant select on public.story_works, public.story_work_nations, public.story_work_relations, public.story_episodes to anon, authenticated;
grant insert, update, delete on public.story_works, public.story_work_nations, public.story_work_relations to authenticated;  -- 아래 정책이 운영자만 통과시킨다
grant delete on public.story_episodes to authenticated;
-- 회차는 문단 수(paragraph_count)를 앱이 직접 못 바꾸게 열 단위로 쓰기 권한을 준다
grant insert (work_id, episode_no, title, intro, access, is_published) on public.story_episodes to authenticated;
grant update (episode_no, title, intro, access, is_published) on public.story_episodes to authenticated;

drop policy if exists "story_works read" on public.story_works;
create policy "story_works read" on public.story_works
  for select to anon, authenticated
  using (is_published or (select public.app_is_admin()) or author_id = (select auth.uid()));

drop policy if exists "story_works write admin" on public.story_works;
create policy "story_works write admin" on public.story_works
  for all to authenticated
  using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

drop policy if exists "story_episodes read" on public.story_episodes;
create policy "story_episodes read" on public.story_episodes
  for select to anon, authenticated
  using (
    (is_published and exists (select 1 from public.story_works w where w.id = work_id and w.is_published))
    or (select public.app_is_admin())
    or (select public.story_is_author(work_id))
  );

drop policy if exists "story_episodes write admin" on public.story_episodes;
create policy "story_episodes write admin" on public.story_episodes
  for all to authenticated
  using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

drop policy if exists "story_work_nations read" on public.story_work_nations;
create policy "story_work_nations read" on public.story_work_nations
  for select to anon, authenticated
  using (exists (select 1 from public.story_works w where w.id = work_id));   -- 보이는 작품의 것만

drop policy if exists "story_work_nations write admin" on public.story_work_nations;
create policy "story_work_nations write admin" on public.story_work_nations
  for all to authenticated
  using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

drop policy if exists "story_work_relations read" on public.story_work_relations;
create policy "story_work_relations read" on public.story_work_relations
  for select to anon, authenticated
  using (
    exists (select 1 from public.story_works w where w.id = work_id)
    and exists (select 1 from public.story_works w where w.id = related_work_id)
  );

drop policy if exists "story_work_relations write admin" on public.story_work_relations;
create policy "story_work_relations write admin" on public.story_work_relations
  for all to authenticated
  using ((select public.app_is_admin())) with check ((select public.app_is_admin()));
