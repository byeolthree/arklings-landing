-- 예약한 글 올리기와 성적 가져오기를 5분마다 깨운다. 0061과 새 코드(/api/channels/tick)가 배포된 뒤에 실행한다. 여러 번 실행해도 안전하다.
-- Vercel 예약 작업은 하루 한 번이라 데이터베이스의 일정(pg_cron)과 주소 부르기(pg_net)를 쓴다. 새 비밀값은 필요 없다.
-- 부르는 주소는 mkt_tick_target 한 줄에 있다. main에 올린 뒤에는 그 줄을 실제 사이트 주소로 바꾼다:
--   update public.mkt_tick_target set url = 'https://arklings-main-deploy.vercel.app/api/channels/tick';
-- 멈출 때: select cron.unschedule('channel-tick');
create extension if not exists pg_cron;
create extension if not exists pg_net;

create table if not exists public.mkt_tick_target (id boolean primary key default true check (id), url text not null check (url ~ '^https://'));
alter table public.mkt_tick_target enable row level security;
revoke all on public.mkt_tick_target from anon, authenticated;
insert into public.mkt_tick_target (url) values ('https://arklings-main-deploy-git-dev-chongaaa19-7825s-projects.vercel.app/api/channels/tick') on conflict do nothing;

create or replace function public._mkt_tick() returns void
language plpgsql security definer set search_path = ''
as $$
declare n uuid;
begin
  delete from public.mkt_ticks where created_at < now() - interval '1 hour';
  if not exists (select 1 from public.mkt_accounts where not broken) then return; end if;    -- 연결한 사람이 없으면 부르지 않는다
  insert into public.mkt_ticks default values returning nonce into n;
  perform net.http_post(url := (select url from public.mkt_tick_target), body := jsonb_build_object('nonce', n), timeout_milliseconds := 5000);
end $$;
revoke all on function public._mkt_tick() from public, anon, authenticated;
select cron.schedule('channel-tick', '*/5 * * * *', $$select public._mkt_tick()$$);
