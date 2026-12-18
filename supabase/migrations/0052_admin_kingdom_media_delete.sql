-- 운영자 A4 킹덤 관리: 운영자가 킹덤 그림 파일을 지울 수 있게 한다 (2026-12-18)
-- 0045 다음에 실행한다. 표·열은 바꾸지 않는다. 여러 번 실행해도 안전하다. 실행은 계획 세션이 한다.
--
-- 왜: 0045 규칙은 파일을 올린 본인(owner)만 지우게 해서, 운영자가 남의 글을 지울 때 그림 파일이 보관함에 남는다.
-- 규칙: kingdom-media 보관함에서 운영자(app_is_admin())만 목록 확인·삭제를 더한다. 기존 본인 규칙은 그대로 둔다. 올리기 규칙은 건드리지 않는다.

drop policy if exists "kingdom media admin select" on storage.objects;
create policy "kingdom media admin select" on storage.objects
  for select to authenticated
  using (bucket_id = 'kingdom-media' and (select public.app_is_admin()));

drop policy if exists "kingdom media admin delete" on storage.objects;
create policy "kingdom media admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'kingdom-media' and (select public.app_is_admin()));
