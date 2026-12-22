-- 0056: 앱 간편 로그인(카카오·구글) 동의 기록 함수. 0055 다음에 실행한다. 실행은 아키텍터가 한다.
-- 내용은 앱 저장소(byeolthree/arklings-app, 가지 feature/app-foundation)의 docs/sql-request-consent.sql 그대로다.
-- 앱의 간편 로그인(카카오·구글) 동의 기록. profile_consents 는 앱이 직접 쓸 수 없어 함수로 남긴다.
create or replace function public.record_my_consent(p_version text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or p_version !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}[-a-z]{0,20}$' then return; end if;
  insert into public.profile_consents (user_id, consent_version)
  values ((select auth.uid()), p_version)
  on conflict (user_id) do nothing;
end $$;
revoke all on function public.record_my_consent(text) from public, anon;
grant execute on function public.record_my_consent(text) to authenticated;
