-- 앱·웹 공통 데이터 설계 4/6: 킹덤(커뮤니티 피드).
-- 0040 다음에 실행한다. 기존 표는 고치지 않는다. 여러 번 실행해도 안전하다.
--
-- 규칙 요약
--   · 구경(읽기)은 로그인 없이 자유. 글·댓글·좋아요를 쓰려면 이메일 확인을 마친 로그인이 필요하고, 프로듀서 프로필(닉네임·나라)이 있어야 한다.
--   · 글과 댓글에는 쓴 순간의 소속 나라(nation_id)를 DB가 적는다. 나중에 나라를 옮겨도 지난 진영전 집계가 바뀌지 않는다.
--   · 좋아요·댓글 수는 DB 트리거가 센다(앱이 직접 못 바꾼다).
--   · 지우기는 본인이 한다. 운영자가 숨기려면 hidden_at을 서버 전용 열쇠(또는 SQL Editor)로 채운다(숨긴 글은 목록에서 빠진다).
--   · 사진·영상 파일을 담을 보관함(Storage)은 이 파일에서 만들지 않는다. 경로 칸만 있다(설계 문서 「열린 질문」).
--   · 「밈」: 명세서에 정의가 없어 kind('post' 글 / 'meme' 밈) 칸만 열어 둔다(잠정).

create table if not exists public.kingdom_posts (
  id             uuid primary key default gen_random_uuid(),
  author_id      uuid not null references auth.users(id) on delete cascade,
  nation_id      smallint not null references public.nations(id),   -- 쓴 순간의 소속 나라(DB가 채운다)
  kind           text not null default 'post' check (kind in ('post', 'meme')),
  body           text not null default '' check (char_length(body) <= 2000 and body !~ '[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]'),
  like_count     integer not null default 0 check (like_count >= 0),
  comment_count  integer not null default 0 check (comment_count >= 0),
  hidden_at      timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists kingdom_posts_feed_idx on public.kingdom_posts (created_at desc) where hidden_at is null;
create index if not exists kingdom_posts_author_idx on public.kingdom_posts (author_id, created_at desc);
create index if not exists kingdom_posts_nation_idx on public.kingdom_posts (nation_id, created_at desc);

create table if not exists public.kingdom_post_media (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.kingdom_posts(id) on delete cascade,
  position    integer not null check (position between 0 and 3),
  kind        text not null check (kind in ('image', 'video')),
  file_path   text check (file_path is null or file_path ~ '^[0-9a-f-]{36}\.(jpg|png|webp|mp4)$'),
  youtube_id  text check (youtube_id is null or youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  file_bytes  integer check (file_bytes is null or file_bytes > 0),
  created_at  timestamptz not null default now(),
  constraint kingdom_post_media_pos_key unique (post_id, position),
  constraint kingdom_post_media_shape check (
    (kind = 'image' and file_path is not null and youtube_id is null)
    or (kind = 'video' and ((file_path is not null) <> (youtube_id is not null)))
  )
);

-- 글에 붙이는 작품 태그(#악의 꽃). 한 글에 3개까지(잠정).
create table if not exists public.kingdom_post_works (
  post_id  uuid not null references public.kingdom_posts(id) on delete cascade,
  work_id  uuid not null references public.story_works(id) on delete cascade,
  primary key (post_id, work_id)
);
create index if not exists kingdom_post_works_work_idx on public.kingdom_post_works (work_id);

create table if not exists public.kingdom_likes (
  post_id     uuid not null references public.kingdom_posts(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists kingdom_likes_user_idx on public.kingdom_likes (user_id, created_at desc);

create table if not exists public.kingdom_comments (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.kingdom_posts(id) on delete cascade,
  author_id   uuid not null references auth.users(id) on delete cascade,
  nation_id   smallint not null references public.nations(id),
  body        text not null check (char_length(btrim(body)) between 1 and 500 and body !~ '[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]'),
  hidden_at   timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists kingdom_comments_post_idx on public.kingdom_comments (post_id, created_at) where hidden_at is null;

-- 1) 트리거 ---------------------------------------------------------------------------------------
-- 쓴 순간의 소속 나라를 적는다. 프로듀서 프로필이 없으면 쓸 수 없다.
create or replace function public.kingdom_set_nation() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  n smallint;
begin
  select nation_id into n from public.producer_profiles where user_id = new.author_id;
  if n is null then raise exception 'producer_profile_required'; end if;
  new.nation_id := n;
  return new;
end $$;

drop trigger if exists kingdom_posts_set_nation on public.kingdom_posts;
create trigger kingdom_posts_set_nation before insert on public.kingdom_posts
  for each row execute function public.kingdom_set_nation();

drop trigger if exists kingdom_comments_set_nation on public.kingdom_comments;
create trigger kingdom_comments_set_nation before insert on public.kingdom_comments
  for each row execute function public.kingdom_set_nation();

drop trigger if exists kingdom_posts_set_updated_at on public.kingdom_posts;
create trigger kingdom_posts_set_updated_at before update on public.kingdom_posts
  for each row execute function public.set_updated_at();

-- 글당 작품 태그 3개, 미디어 4개(위치 0~3 제약과 함께)
create or replace function public.kingdom_post_works_limit() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.kingdom_post_works where post_id = new.post_id) >= 3 then
    raise exception 'work_tag_limit_reached';
  end if;
  return new;
end $$;

drop trigger if exists kingdom_post_works_limit_trg on public.kingdom_post_works;
create trigger kingdom_post_works_limit_trg before insert on public.kingdom_post_works
  for each row execute function public.kingdom_post_works_limit();

-- 좋아요·댓글 수 세기
create or replace function public.kingdom_count_likes() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.kingdom_posts set like_count = like_count + 1 where id = new.post_id;
  else
    update public.kingdom_posts set like_count = greatest(like_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end $$;

drop trigger if exists kingdom_likes_count_trg on public.kingdom_likes;
create trigger kingdom_likes_count_trg after insert or delete on public.kingdom_likes
  for each row execute function public.kingdom_count_likes();

create or replace function public.kingdom_count_comments() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.hidden_at is null then
    update public.kingdom_posts set comment_count = comment_count + 1 where id = new.post_id;
  elsif tg_op = 'DELETE' and old.hidden_at is null then
    update public.kingdom_posts set comment_count = greatest(comment_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end $$;

drop trigger if exists kingdom_comments_count_trg on public.kingdom_comments;
create trigger kingdom_comments_count_trg after insert or delete on public.kingdom_comments
  for each row execute function public.kingdom_count_comments();

-- 2) 접근 규칙 -------------------------------------------------------------------------------------
alter table public.kingdom_posts enable row level security;
alter table public.kingdom_post_media enable row level security;
alter table public.kingdom_post_works enable row level security;
alter table public.kingdom_likes enable row level security;
alter table public.kingdom_comments enable row level security;

revoke all on public.kingdom_posts, public.kingdom_post_media, public.kingdom_post_works,
  public.kingdom_likes, public.kingdom_comments from anon, authenticated;

grant select on public.kingdom_posts, public.kingdom_post_media, public.kingdom_post_works, public.kingdom_comments to anon, authenticated;
grant select, insert, delete on public.kingdom_likes to authenticated;
grant insert, delete on public.kingdom_post_media, public.kingdom_post_works to authenticated;
grant delete on public.kingdom_posts, public.kingdom_comments to authenticated;
-- 글·댓글은 열 단위로 쓰기 권한을 준다: 나라·좋아요 수·숨김은 앱이 직접 못 바꾼다
grant insert (author_id, kind, body) on public.kingdom_posts to authenticated;
grant update (kind, body) on public.kingdom_posts to authenticated;
grant insert (post_id, author_id, body) on public.kingdom_comments to authenticated;
grant update (body) on public.kingdom_comments to authenticated;

-- 글
drop policy if exists "kingdom_posts read" on public.kingdom_posts;
create policy "kingdom_posts read" on public.kingdom_posts
  for select to anon, authenticated
  using (hidden_at is null or author_id = (select auth.uid()) or (select public.app_is_admin()));

drop policy if exists "kingdom_posts insert own" on public.kingdom_posts;
create policy "kingdom_posts insert own" on public.kingdom_posts
  for insert to authenticated
  with check (author_id = (select auth.uid()) and (select public.is_email_confirmed()));

drop policy if exists "kingdom_posts update own" on public.kingdom_posts;
create policy "kingdom_posts update own" on public.kingdom_posts
  for update to authenticated
  using (author_id = (select auth.uid()) and (select public.is_email_confirmed()))
  with check (author_id = (select auth.uid()));

drop policy if exists "kingdom_posts delete own" on public.kingdom_posts;
create policy "kingdom_posts delete own" on public.kingdom_posts
  for delete to authenticated using (author_id = (select auth.uid()));

-- 미디어·작품 태그: 보이는 글의 것만 읽고, 글쓴이만 붙이고 뗀다
drop policy if exists "kingdom_post_media read" on public.kingdom_post_media;
create policy "kingdom_post_media read" on public.kingdom_post_media
  for select to anon, authenticated
  using (exists (select 1 from public.kingdom_posts p where p.id = post_id));

drop policy if exists "kingdom_post_media insert own" on public.kingdom_post_media;
create policy "kingdom_post_media insert own" on public.kingdom_post_media
  for insert to authenticated
  with check (exists (select 1 from public.kingdom_posts p where p.id = post_id and p.author_id = (select auth.uid())));

drop policy if exists "kingdom_post_media delete own" on public.kingdom_post_media;
create policy "kingdom_post_media delete own" on public.kingdom_post_media
  for delete to authenticated
  using (exists (select 1 from public.kingdom_posts p where p.id = post_id and p.author_id = (select auth.uid())));

drop policy if exists "kingdom_post_works read" on public.kingdom_post_works;
create policy "kingdom_post_works read" on public.kingdom_post_works
  for select to anon, authenticated
  using (exists (select 1 from public.kingdom_posts p where p.id = post_id));

drop policy if exists "kingdom_post_works insert own" on public.kingdom_post_works;
create policy "kingdom_post_works insert own" on public.kingdom_post_works
  for insert to authenticated
  with check (
    exists (select 1 from public.kingdom_posts p where p.id = post_id and p.author_id = (select auth.uid()))
    and exists (select 1 from public.story_works w where w.id = work_id and w.is_published)
  );

drop policy if exists "kingdom_post_works delete own" on public.kingdom_post_works;
create policy "kingdom_post_works delete own" on public.kingdom_post_works
  for delete to authenticated
  using (exists (select 1 from public.kingdom_posts p where p.id = post_id and p.author_id = (select auth.uid())));

-- 좋아요: 내 줄만 보이고, 보이는 글에만 누른다
drop policy if exists "kingdom_likes read own" on public.kingdom_likes;
create policy "kingdom_likes read own" on public.kingdom_likes
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "kingdom_likes insert own" on public.kingdom_likes;
create policy "kingdom_likes insert own" on public.kingdom_likes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select public.is_email_confirmed())
    and exists (select 1 from public.kingdom_posts p where p.id = post_id)
  );

drop policy if exists "kingdom_likes delete own" on public.kingdom_likes;
create policy "kingdom_likes delete own" on public.kingdom_likes
  for delete to authenticated using (user_id = (select auth.uid()));

-- 댓글
drop policy if exists "kingdom_comments read" on public.kingdom_comments;
create policy "kingdom_comments read" on public.kingdom_comments
  for select to anon, authenticated
  using (
    (hidden_at is null or author_id = (select auth.uid()) or (select public.app_is_admin()))
    and exists (select 1 from public.kingdom_posts p where p.id = post_id)
  );

drop policy if exists "kingdom_comments insert own" on public.kingdom_comments;
create policy "kingdom_comments insert own" on public.kingdom_comments
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (select public.is_email_confirmed())
    and exists (select 1 from public.kingdom_posts p where p.id = post_id)
  );

drop policy if exists "kingdom_comments update own" on public.kingdom_comments;
create policy "kingdom_comments update own" on public.kingdom_comments
  for update to authenticated
  using (author_id = (select auth.uid()) and (select public.is_email_confirmed()))
  with check (author_id = (select auth.uid()));

drop policy if exists "kingdom_comments delete own" on public.kingdom_comments;
create policy "kingdom_comments delete own" on public.kingdom_comments
  for delete to authenticated using (author_id = (select auth.uid()));

-- 3) 이번 주 진영전 재료 ------------------------------------------------------------------------------
-- 이번 주(한국 시간 월요일 0시부터)의 나라별 글·댓글·받은 좋아요 수. 「점수」 계산식은 정해지지 않았다(명세서 7).
-- 점수는 이 세 숫자로 앱이 계산한다. 숨긴 글·댓글은 빠진다. 이 보기는 숫자만 내보내고 개인 정보는 없다(소유자 권한으로 읽는다).
create or replace view public.kingdom_nation_week as
with wk as (
  select (date_trunc('week', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul') as start_at
)
select
  n.id as nation_id,
  n.code as nation_code,
  (select start_at from wk) as week_start,
  (select count(*) from public.kingdom_posts p
    where p.nation_id = n.id and p.hidden_at is null and p.created_at >= (select start_at from wk)) as post_count,
  (select count(*) from public.kingdom_comments c
    where c.nation_id = n.id and c.hidden_at is null and c.created_at >= (select start_at from wk)) as comment_count,
  (select count(*) from public.kingdom_likes l join public.kingdom_posts p on p.id = l.post_id
    where p.nation_id = n.id and p.hidden_at is null and l.created_at >= (select start_at from wk)) as like_count
from public.nations n
where n.is_active;

revoke all on public.kingdom_nation_week from anon, authenticated;
grant select on public.kingdom_nation_week to anon, authenticated;
