-- 0054: 운영자 대시보드 「오늘 읽은 회차」 숫자 함수 + 필터 첫 값(장르 13개·시대 6개)
-- 0053 다음에 실행한다. 표·열은 바꾸지 않는다. 여러 번 실행해도 안전하다. 실행은 아키텍터가 한다.

-- 1) 오늘(한국 시간 0시부터) 읽은 회차 수. 숫자 하나만 돌려주고, 회원별 기록은 돌려주지 않는다.
--    reading_progress는 본인만 읽을 수 있으므로(0040), 운영자 확인 뒤에 세는 함수로만 연다.
create or replace function public.admin_count_episodes_read_today()
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  day_start timestamptz := date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
  n integer;
begin
  if (select auth.uid()) is null or not public.app_is_admin() then
    raise exception 'not_admin';
  end if;
  -- 오늘 읽은 기록이 갱신된 (회원, 회차) 쌍의 수
  select count(*)::integer into n from public.reading_progress p where p.updated_at >= day_start;
  return n;
end $$;
revoke all on function public.admin_count_episodes_read_today() from public, anon;
grant execute on function public.admin_count_episodes_read_today() to authenticated;

-- 2) 필터 첫 값(시안 Filters). 이미 있는 이름은 건드리지 않는다(unique(kind, name) 충돌 시 넘어감).
insert into public.taxonomy_items (kind, name, sort_order) values
  ('genre', '드라마', 1), ('genre', '로맨스', 2), ('genre', '코미디', 3), ('genre', '액션', 4),
  ('genre', '스릴러', 5), ('genre', '오컬트', 6), ('genre', '미스터리', 7), ('genre', '범죄', 8),
  ('genre', 'SF', 9), ('genre', '판타지', 10), ('genre', '전쟁', 11), ('genre', '애니메이션', 12),
  ('genre', '다큐멘터리', 13),
  ('era', '신화의 시대', 1), ('era', '옛조선', 2), ('era', '열국시대', 3),
  ('era', '삼국시대', 4), ('era', '남북국 시대', 5), ('era', '후삼국 시대', 6)
on conflict (kind, name) do nothing;
