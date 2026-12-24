-- 예시 자료(studio-demo.sql)를 모두 지운다. 번호가 de300000으로, 방문자 값이 demo-visitor-로 시작하는 것만 지운다.
begin;
delete from public.usage_events where anon_id like 'demo-visitor-%';
delete from public.story_events where work_id::text like 'de300000-%';
delete from public.mkt_posts where id::text like 'de300000-%' or work_id::text like 'de300000-%' or demand_id::text like 'de300000-%';
delete from public.mkt_demands where id::text like 'de300000-%';
delete from public.story_works where id::text like 'de300000-%';
commit;
