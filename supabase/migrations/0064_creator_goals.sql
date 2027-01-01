-- 성적판의 목표(2026-12-27 아키텍터 지시). 0060 다음에 실행한다. 기존 표는 고치지 않는다. 여러 번 실행해도 안전하다.
--   · mkt_boards: 작품마다 한 줄. focus = 지금 하나만 집중할 숫자, targets = 사람 수·횟수 목표.
--     비율 목표(끝까지 본 비율 등)는 지금처럼 mkt_goals에 둔다.
--   · mkt_north_star(): 아클링스 전체에서, 그리고 내 작품에서 기간 안에 회차를 끝까지 본 사람 수. 숫자만 돌려준다.

create table if not exists public.mkt_boards (
  work_id    uuid primary key references public.story_works(id) on delete cascade,
  focus      text not null default 'next' check (focus in ('inflow', 'complete', 'next', 'fan', 'revisit')),
  targets    jsonb not null default '{}'::jsonb check (jsonb_typeof(targets) = 'object' and pg_column_size(targets) < 1024),
  updated_at timestamptz not null default now()
);
alter table public.mkt_boards enable row level security;
revoke all on public.mkt_boards from anon, authenticated;
grant select, insert, update on public.mkt_boards to authenticated;
drop policy if exists "mkt_boards own" on public.mkt_boards;
create policy "mkt_boards own" on public.mkt_boards
  for all to authenticated using (public.story_is_author(work_id)) with check (public.story_is_author(work_id));

create or replace function public.mkt_north_star(p_work uuid, p_from timestamptz, p_to timestamptz) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare r jsonb;
begin
  if not public.story_is_author(p_work) then raise exception 'permission denied'; end if;
  with done as (
    -- 운영자와 그 작품의 작가가 읽은 것은 세지 않는다
    select coalesce(s.user_id::text, s.anon_id) as who, s.work_id
      from public.story_events s
      join public.story_episodes e on e.id = s.episode_id
      join public.story_works w on w.id = s.work_id
     where s.event = 'episode_exit' and s.created_at >= p_from and s.created_at < p_to
       and e.paragraph_count > 0 and s.paragraph_no >= e.paragraph_count
       and (s.user_id is null or (s.user_id is distinct from w.author_id and s.user_id not in (select user_id from public.admins)))
  )
  select jsonb_build_object('all', count(distinct who), 'mine', count(distinct who) filter (where work_id = p_work)) into r from done;
  return r;
end $$;
revoke all on function public.mkt_north_star(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.mkt_north_star(uuid, timestamptz, timestamptz) to authenticated;

-- 채널마다 다른 스타일 파일(2026-12-27 아키텍터 지시). 없는 채널은 지금의 mkt_styles 파일(공통)을 따른다.
create table if not exists public.mkt_channel_styles (
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  channel     text not null check (channel in ('instagram', 'threads', 'x', 'youtube')),
  name        text not null check (char_length(name) between 1 and 120 and name !~ '[\u0001-\u001f\u007f<>]'),
  body        text not null check (char_length(body) between 1 and 20000),
  updated_at  timestamptz not null default now(),
  primary key (owner_id, channel)
);
alter table public.mkt_channel_styles enable row level security;
revoke all on public.mkt_channel_styles from anon, authenticated;
grant select, insert, update, delete on public.mkt_channel_styles to authenticated;
drop policy if exists "mkt_channel_styles owner" on public.mkt_channel_styles;
create policy "mkt_channel_styles owner" on public.mkt_channel_styles for all to authenticated
  using (owner_id = (select auth.uid()) and (select public.is_certified_creator()))
  with check (owner_id = (select auth.uid()) and (select public.is_certified_creator()));
