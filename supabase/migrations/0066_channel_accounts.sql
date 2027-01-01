-- 인스타그램·X·유튜브 계정 연결, 인스타그램 카드 그림, 웹 공유 세기(2027-01-01). 0065 다음에 실행한다.
-- 새 표·버킷을 더하고 mkt_accounts의 허용 값만 넓힌다. 있던 자료는 바꾸지 않는다. 여러 번 실행해도 안전하다.

-- 1) 연결할 수 있는 채널을 넓힌다. 계정 번호에는 글자도 온다(유튜브 채널 번호)
alter table public.mkt_accounts drop constraint if exists mkt_accounts_channel_check;
alter table public.mkt_accounts add constraint mkt_accounts_channel_check check (channel in ('threads', 'instagram', 'x', 'youtube'));
alter table public.mkt_accounts drop constraint if exists mkt_accounts_account_id_check;
alter table public.mkt_accounts add constraint mkt_accounts_account_id_check check (account_id ~ '^[A-Za-z0-9_-]{1,80}$');

-- 2) 인스타그램에 올릴 카드 그림. 인스타그램이 주소로 가져가므로 공개 버킷이다. 올리고 지우는 것은 서버만 하고, 올린 뒤에는 지운다
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mkt-cards', 'mkt-cards', true, 2097152, array['image/jpeg'])
on conflict (id) do nothing;

-- 3) 웹에서 작품을 공유한 횟수. 한 브라우저는 작품마다 하루 한 번만 센다. 적는 것은 서버만, 읽는 것은 작가만
create table if not exists public.mkt_shares (
  work_id  uuid not null references public.story_works(id) on delete cascade,
  anon_id  text not null check (anon_id ~ '^[A-Za-z0-9_-]{16,64}$'),
  day      date not null default ((now() at time zone 'Asia/Seoul')::date),
  at       timestamptz not null default now(),
  primary key (work_id, anon_id, day)
);
alter table public.mkt_shares enable row level security;
revoke all on public.mkt_shares from anon, authenticated;
grant select on public.mkt_shares to authenticated;
grant select, insert on public.mkt_shares to service_role;
drop policy if exists "mkt_shares author" on public.mkt_shares;
create policy "mkt_shares author" on public.mkt_shares for select to authenticated using (public.story_is_author(work_id));

notify pgrst, 'reload schema';
