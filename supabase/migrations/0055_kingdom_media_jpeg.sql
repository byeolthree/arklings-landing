-- 0055: 킹덤 사진 올리기에 JPEG(.jpg)도 허용한다. 0054 다음에 실행한다. 실행은 아키텍터가 한다.
-- 목적: 아이폰은 webp를 만들지 못하므로 kingdom-media 보관함이 JPEG(.jpg)도 받게 한다. 표·열 변경 없음, 여러 번 실행해도 안전.
-- 내용은 앱 저장소(byeolthree/arklings-app, 가지 feature/app-foundation)의 docs/sql-request-kingdom-jpeg.sql 그대로다.
update storage.buckets set allowed_mime_types = array['image/webp','image/jpeg'] where id = 'kingdom-media';

drop policy if exists "kingdom media member insert" on storage.objects;
create policy "kingdom media member insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'kingdom-media'
    and name ~ '^(t/)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg)$'
    and (select public.app_is_member())
  );
