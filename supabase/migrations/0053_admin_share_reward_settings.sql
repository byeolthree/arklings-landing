-- 운영자 화면 「앱 설정·고객센터」 공유 보상 탭: 공유 보상 두 값을 운영자가 고치는 길.
-- 0048 다음에 실행한다(0042가 이 두 값을 읽고, 0038이 처음 값을 넣었다). 여러 번 실행해도 안전하다.
--
-- 규칙 요약
--   · app_settings 표에는 지금도 쓰기 권한·정책을 열지 않는다(0038 그대로). 운영자는 아래 함수로만 두 값을 고친다.
--   · 함수가 건드리는 키는 share_reward_credits, share_reward_daily_cap 둘뿐이다. 다른 키는 이 함수로 못 바꾼다.
--   · 함수는 맨 앞에서 로그인·app_is_admin()을 다시 확인한다. 서버 전용 열쇠는 쓰지 않는다(로그인한 운영자 본인 연결로 부른다).
--   · share_reward_credits: 0 이상 정수(0이면 보상 지급 안 함). share_reward_daily_cap: 1 이상 정수, null이면 하루 제한 없음.
--     화면 검사(lib/admin/settings.ts)와 같은 범위를 DB가 한 번 더 막는다(상한은 1,000,000).
--   · 두 값은 같은 처리 안에서 바뀐다. 하나만 바뀌는 일이 없다.

create or replace function public.admin_set_share_reward(p_credits integer, p_daily_cap integer) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.app_is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  if p_credits is null or p_credits < 0 or p_credits > 1000000 then
    raise exception 'bad_credits' using errcode = '22023';
  end if;
  if p_daily_cap is not null and (p_daily_cap < 1 or p_daily_cap > 1000000) then
    raise exception 'bad_daily_cap' using errcode = '22023';
  end if;

  insert into public.app_settings (key, value, note) values
    ('share_reward_credits', to_jsonb(p_credits),
     '공유 링크로 가입한 사람 1명당 링크 만든 회원이 받는 크레딧. 0이면 기록만 하고 지급하지 않는다(명세서 5: 계획)')
  on conflict (key) do update set value = excluded.value, updated_at = now();

  insert into public.app_settings (key, value, note) values
    ('share_reward_daily_cap', coalesce(to_jsonb(p_daily_cap), 'null'::jsonb),
     '한 회원이 하루에 보상받을 수 있는 가입자 수 상한. null이면 제한 없음')
  on conflict (key) do update set value = excluded.value, updated_at = now();

  return jsonb_build_object('ok', true, 'share_reward_credits', p_credits, 'share_reward_daily_cap', p_daily_cap);
end $$;

revoke all on function public.admin_set_share_reward(integer, integer) from public, anon;
grant execute on function public.admin_set_share_reward(integer, integer) to authenticated;
