-- 운영자 화면 1/4: 운영 기록, 홈 화면 콘텐츠, 필터 항목, 스토리 고정, 나라 색, 작품 칸 더하기.
-- 기준: docs/admin-spec.md 3장. 0045 다음에 실행한다(0038~0041의 표·함수를 쓴다). 기존 데이터를 지우지 않고 여러 번 실행해도 안전하다.
-- 실행 순서: 0046 → 0047 → 0048 → 0049. 0046이 만드는 admin_audit를 뒤 파일이 쓴다.
--
-- 규칙 요약
--   · 쓰기는 모두 운영자(app_is_admin(), admins 표에 UUID가 있는 계정)만. 서버 전용 열쇠는 쓰지 않는다. 운영자 본인 연결과 RLS로 쓴다.
--   · 읽기: 게시 중인 배너·켜진 필터 항목·고정 목록은 로그인 없이도 읽는다(앱 홈·필터가 읽는다). 숨긴 것은 운영자만 본다.
--   · 이 파일은 이미지·영상을 올리는 보관함(Storage)을 만들지 않는다. home_banners의 image_path·video_path에는 경로만 적는다(보관함은 명세 3장 목록에 없어 따로 정한다).

-- 1) 운영 기록(admin_audit) ---------------------------------------------------------------------
-- 운영자가 무엇을 언제 고쳤는지 줄마다 남긴다. 운영자만 읽고 쓴다. 고치거나 지울 수 없다(기록은 늘기만 한다).
create table if not exists public.admin_audit (
  id           bigint primary key generated always as identity,
  admin_id     uuid references auth.users(id) on delete set null,
  at           timestamptz not null default now(),
  target_table text not null check (char_length(target_table) between 1 and 60),
  target_id    text check (target_id is null or char_length(target_id) <= 80),
  action       text not null check (action in ('create', 'update', 'delete', 'hide', 'publish', 'grant', 'revoke', 'reply', 'send', 'process')),
  detail       jsonb not null default '{}'::jsonb
);
create index if not exists admin_audit_at_idx on public.admin_audit (at desc);
create index if not exists admin_audit_target_idx on public.admin_audit (target_table, at desc);

alter table public.admin_audit enable row level security;
revoke all on public.admin_audit from anon, authenticated;
grant select, insert on public.admin_audit to authenticated;   -- 아래 정책이 운영자만 통과시킨다

drop policy if exists "admin_audit read admin" on public.admin_audit;
create policy "admin_audit read admin" on public.admin_audit
  for select to authenticated using ((select public.app_is_admin()));

drop policy if exists "admin_audit insert admin" on public.admin_audit;
create policy "admin_audit insert admin" on public.admin_audit
  for insert to authenticated
  with check ((select public.app_is_admin()) and admin_id = (select auth.uid()));

-- 2) 홈 화면 콘텐츠(home_banners) -----------------------------------------------------------------
-- 종류: notice(공지)·event(이벤트 배너)·highlight(하이라이트)·interview(크리에이터 인터뷰). A2 화면 한 표로 넷을 다룬다.
--   · highlight: video_path(가로 영상) + thumb_x·thumb_y(세로 썸네일로 자를 위치, 0~1) + 제목 + work_id(연결 작품)
--   · interview: title=크리에이터 이름, summary=한 줄 소개, image_path=사진, link_url=크리에이터 프로필 주소,
--                interview={"role":"역할","nation":"담당 나라","qa":[{"q":"질문","a":"답"}]}
--   · notice·event: summary=한 줄 설명, body=공지 상세 본문, bg_color=배경 색, link_url=누르면 이동할 곳, work_id=연결 작품(선택)
create table if not exists public.home_banners (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null check (kind in ('notice', 'event', 'highlight', 'interview')),
  title        text not null check (char_length(title) between 1 and 80 and title !~ '[\u0001-\u001f\u007f<>]'),
  summary      text not null default '' check (char_length(summary) <= 200 and summary !~ '[\u0001-\u001f\u007f<>]'),
  body         text not null default '' check (char_length(body) <= 5000 and body !~ '[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]'),
  image_path   text check (image_path is null or char_length(image_path) <= 200),
  video_path   text check (video_path is null or char_length(video_path) <= 200),
  thumb_x      numeric(4, 3) check (thumb_x is null or (thumb_x >= 0 and thumb_x <= 1)),
  thumb_y      numeric(4, 3) check (thumb_y is null or (thumb_y >= 0 and thumb_y <= 1)),
  work_id      uuid references public.story_works(id) on delete set null,
  link_url     text check (link_url is null or (char_length(link_url) <= 500 and link_url ~ '^(https?://|/)')),
  bg_color     text check (bg_color is null or bg_color ~ '^#[0-9A-Fa-f]{6}$'),
  interview    jsonb check (interview is null or jsonb_typeof(interview) = 'object'),
  starts_at    timestamptz,
  ends_at      timestamptz,
  sort_order   integer not null default 0,
  is_published boolean not null default false,
  created_by   uuid references auth.users(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint home_banners_period check (starts_at is null or ends_at is null or ends_at >= starts_at)
);
create index if not exists home_banners_list_idx on public.home_banners (kind, is_published, sort_order);

drop trigger if exists home_banners_set_updated_at on public.home_banners;
create trigger home_banners_set_updated_at
  before update on public.home_banners
  for each row execute function public.set_updated_at();

alter table public.home_banners enable row level security;
revoke all on public.home_banners from anon, authenticated;
grant select on public.home_banners to anon, authenticated;
grant insert, update, delete on public.home_banners to authenticated;   -- 아래 정책이 운영자만 통과시킨다

-- 읽기: 게시 중이고 노출 기간 안인 것만 누구나. 운영자는 전부.
drop policy if exists "home_banners read" on public.home_banners;
create policy "home_banners read" on public.home_banners
  for select to anon, authenticated
  using (
    (select public.app_is_admin())
    or (is_published and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now()))
  );

drop policy if exists "home_banners insert admin" on public.home_banners;
create policy "home_banners insert admin" on public.home_banners
  for insert to authenticated with check ((select public.app_is_admin()));

drop policy if exists "home_banners update admin" on public.home_banners;
create policy "home_banners update admin" on public.home_banners
  for update to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

drop policy if exists "home_banners delete admin" on public.home_banners;
create policy "home_banners delete admin" on public.home_banners
  for delete to authenticated using ((select public.app_is_admin()));

-- 3) 필터 항목(taxonomy_items): 장르·시대 ---------------------------------------------------------
-- 나라는 이미 있는 nations 표를 쓴다(아래 4). 스토리 필터와 킹덤 필터가 같은 목록을 읽는다.
-- 첫 값(장르 13개·시대 6개)은 이 파일에서 넣지 않는다. 운영자가 A8 화면에서 넣는다.
create table if not exists public.taxonomy_items (
  id         smallint primary key generated always as identity,
  kind       text not null check (kind in ('genre', 'era')),
  name       text not null check (char_length(name) between 1 and 20 and name !~ '[\u0001-\u001f\u007f<>]'),
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  constraint taxonomy_items_kind_name_key unique (kind, name)
);

alter table public.taxonomy_items enable row level security;
revoke all on public.taxonomy_items from anon, authenticated;
grant select on public.taxonomy_items to anon, authenticated;
grant insert, update, delete on public.taxonomy_items to authenticated;   -- 아래 정책이 운영자만 통과시킨다

drop policy if exists "taxonomy_items read" on public.taxonomy_items;
create policy "taxonomy_items read" on public.taxonomy_items
  for select to anon, authenticated using (is_active or (select public.app_is_admin()));

drop policy if exists "taxonomy_items insert admin" on public.taxonomy_items;
create policy "taxonomy_items insert admin" on public.taxonomy_items
  for insert to authenticated with check ((select public.app_is_admin()));

drop policy if exists "taxonomy_items update admin" on public.taxonomy_items;
create policy "taxonomy_items update admin" on public.taxonomy_items
  for update to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

drop policy if exists "taxonomy_items delete admin" on public.taxonomy_items;
create policy "taxonomy_items delete admin" on public.taxonomy_items
  for delete to authenticated using ((select public.app_is_admin()));

-- 4) 나라(nations)에 태그 색 더하기 ---------------------------------------------------------------
-- 계열(lineage)·순서(sort_order)는 0038에 이미 있다. 태그 색만 더한다. 쓰인 곳이 있는 나라는 외래키가 막아서 지워지지 않는다.
alter table public.nations add column if not exists tag_color text check (tag_color is null or tag_color ~ '^#[0-9A-Fa-f]{6}$');
grant delete on public.nations to authenticated;   -- 아래 정책이 운영자만 통과시킨다

drop policy if exists "nations delete admin" on public.nations;
create policy "nations delete admin" on public.nations
  for delete to authenticated using ((select public.app_is_admin()));

-- 5) 스토리 고정(story_pins): 인기 고정·작가's Pick ----------------------------------------------
create table if not exists public.story_pins (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null check (kind in ('popular', 'pick')),
  work_id    uuid not null references public.story_works(id) on delete cascade,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint story_pins_kind_work_key unique (kind, work_id)
);
create index if not exists story_pins_list_idx on public.story_pins (kind, sort_order);

alter table public.story_pins enable row level security;
revoke all on public.story_pins from anon, authenticated;
grant select on public.story_pins to anon, authenticated;
grant insert, update, delete on public.story_pins to authenticated;   -- 아래 정책이 운영자만 통과시킨다

drop policy if exists "story_pins read" on public.story_pins;
create policy "story_pins read" on public.story_pins
  for select to anon, authenticated using (true);   -- 작품 번호와 순서뿐이다. 작품 자체의 공개 여부는 story_works 규칙이 막는다

drop policy if exists "story_pins insert admin" on public.story_pins;
create policy "story_pins insert admin" on public.story_pins
  for insert to authenticated with check ((select public.app_is_admin()));

drop policy if exists "story_pins update admin" on public.story_pins;
create policy "story_pins update admin" on public.story_pins
  for update to authenticated using ((select public.app_is_admin())) with check ((select public.app_is_admin()));

drop policy if exists "story_pins delete admin" on public.story_pins;
create policy "story_pins delete admin" on public.story_pins
  for delete to authenticated using ((select public.app_is_admin()));

-- 6) 작품(story_works)에 칸 더하기 ----------------------------------------------------------------
-- 연재 요일(serial_day)·장르 이름 목록(genres)·티저 유튜브 번호(teaser_youtube_id)는 0039에 이미 있다.
-- 아래는 새로 더하는 칸이다. 쓰기 규칙(운영자만)은 0039의 정책을 그대로 쓴다.
alter table public.story_works add column if not exists teaser_video_path text check (teaser_video_path is null or char_length(teaser_video_path) <= 200);
alter table public.story_works add column if not exists teaser_thumb_x numeric(4, 3) check (teaser_thumb_x is null or (teaser_thumb_x >= 0 and teaser_thumb_x <= 1));
alter table public.story_works add column if not exists teaser_thumb_y numeric(4, 3) check (teaser_thumb_y is null or (teaser_thumb_y >= 0 and teaser_thumb_y <= 1));
alter table public.story_works add column if not exists era text check (era is null or (char_length(era) between 1 and 20 and era !~ '[\u0001-\u001f\u007f<>]'));   -- 시대 배경(taxonomy_items의 시대 이름)
alter table public.story_works add column if not exists protagonist text check (protagonist is null or protagonist in ('queen', 'king'));   -- 퀸 앤 프린세스 / 킹 앤 프린스
