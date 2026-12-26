-- 조회수는 채널에서 가져온 것만 남긴다(2026-12-26 아키텍터 지적: 직접 적으면 조작할 수 있다).
-- 창작자는 mkt_stats를 읽기만 하고, 쓰는 것은 서버 전용 열쇠(성적 가져오기)뿐이다. 성적 계산도 가져온 숫자만 센다.
-- 저장된 줄은 지우지 않는다. 0060을 다시 실행하면 이 파일도 다시 실행한다. 여러 번 실행해도 안전하다.
drop policy if exists "mkt_stats owner" on public.mkt_stats;
create policy "mkt_stats owner" on public.mkt_stats for select to authenticated using (public.mkt_owns_post(post_id));
revoke insert, update, delete on public.mkt_stats from anon, authenticated;

do $$
declare src text;
begin
  select pg_get_functiondef('public.mkt_report(uuid, timestamptz, timestamptz, text)'::regprocedure) into src;
  if position('t.source = ''api''' in src) = 0 then
    execute replace(src, 't.post_id = p.id and', 't.post_id = p.id and t.source = ''api'' and');
  end if;
end $$;
