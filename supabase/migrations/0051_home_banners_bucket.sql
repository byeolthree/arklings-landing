-- 운영자 화면 A2 홈 화면 관리: 배너·하이라이트 썸네일·인터뷰 사진 보관함 (2026-12-18)
-- 0050 다음에 실행한다. 표·열은 바꾸지 않는다. 여러 번 실행해도 안전하다. 실행은 계획 세션이 한다.
--
-- 규칙 요약 (0045 방식 참고)
--   · 공개 버킷 home-banners. 읽기는 로그인 없이(앱 홈이 주소로 바로 그림을 불러온다).
--   · 올리기·지우기·목록 확인은 운영자(app_is_admin())만 한다. 서버 전용 열쇠 없이 로그인한 본인 연결로 한다.
--   · 이미지는 webp·jpeg·png, 2MB 이하. 파일 이름은 「<uuid>.(webp|jpg|png)」 모양만 받는다.
--   · home_banners.image_path에는 이 파일 이름만 적는다(주소는 코드 한 곳 lib/story-files.ts에서 만든다).
--   · 영상은 파일을 올리지 않는다. video_path에는 https 주소만 적는다.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('home-banners', 'home-banners', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
   set public = true,
       file_size_limit = 2097152,
       allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

drop policy if exists "home banners admin select" on storage.objects;
create policy "home banners admin select" on storage.objects
  for select to authenticated
  using (bucket_id = 'home-banners' and (select public.app_is_admin()));

drop policy if exists "home banners admin insert" on storage.objects;
create policy "home banners admin insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'home-banners'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg|png)$'
    and (select public.app_is_admin())
  );

drop policy if exists "home banners admin delete" on storage.objects;
create policy "home banners admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'home-banners' and (select public.app_is_admin()));
