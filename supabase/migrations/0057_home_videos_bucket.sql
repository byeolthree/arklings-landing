-- 운영자 화면 A2 하이라이트 영상 보관함 (2026-12-24)
-- 0051 다음에 실행한다. 표·열은 바꾸지 않는다. 여러 번 실행해도 안전하다.
--   · 공개 버킷 home-videos(앱 홈 하이라이트가 주소로 바로 튼다). mp4, 50MB 이하.
--   · 올리기·지우기·목록 확인은 운영자(app_is_admin())만. 파일 이름은 「<uuid>.mp4」만.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('home-videos', 'home-videos', true, 52428800, array['video/mp4'])
on conflict (id) do update
   set public = true,
       file_size_limit = 52428800,
       allowed_mime_types = array['video/mp4'];

drop policy if exists "home videos admin select" on storage.objects;
create policy "home videos admin select" on storage.objects
  for select to authenticated
  using (bucket_id = 'home-videos' and (select public.app_is_admin()));

drop policy if exists "home videos admin insert" on storage.objects;
create policy "home videos admin insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'home-videos'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.mp4$'
    and (select public.app_is_admin())
  );

drop policy if exists "home videos admin delete" on storage.objects;
create policy "home videos admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'home-videos' and (select public.app_is_admin()));
