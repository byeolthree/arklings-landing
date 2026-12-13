-- 웹 스토리 화면: 작품 표지 보관함 (2026-12-13)
-- 0043 다음에 실행한다. 표·열은 바꾸지 않는다. 여러 번 실행해도 안전하다.
--
-- 규칙 요약 (docs/decisions-payment-traffic-video-2026-12-13.md 2장)
--   · 표지는 로그아웃한 독자에게도 보이는 홍보 그림이라 공개 버킷으로 둔다(주소가 같아야 브라우저·CDN이 저장해 두고 전송량이 줄어든다).
--   · 올리기·교체·삭제·목록 확인은 운영자(app_is_admin())만 한다. 서버 전용 열쇠 없이 로그인한 운영자 연결로 한다.
--   · 파일은 올리기 전에 브라우저에서 줄이고 압축한다: <작품 번호>/<시각>/full.webp(가로 1600px), thumb.webp(가로 480px).
--     story_works.cover_path에는 「<작품 번호>/<시각>」 경로만 적는다. 주소는 코드 한 곳(lib/story-files.ts)에서만 만든다.
--   · 나중에 Cloudflare R2로 옮길 때는 그 함수와 올리기 동작만 고친다.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('story-covers', 'story-covers', true, 1048576, array['image/webp', 'image/jpeg'])
on conflict (id) do update
   set public = true,
       file_size_limit = 1048576,
       allowed_mime_types = array['image/webp', 'image/jpeg'];

drop policy if exists "story covers admin select" on storage.objects;
create policy "story covers admin select" on storage.objects
  for select to authenticated
  using (bucket_id = 'story-covers' and (select public.app_is_admin()));

drop policy if exists "story covers admin insert" on storage.objects;
create policy "story covers admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'story-covers' and (select public.app_is_admin()));

drop policy if exists "story covers admin update" on storage.objects;
create policy "story covers admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'story-covers' and (select public.app_is_admin()))
  with check (bucket_id = 'story-covers' and (select public.app_is_admin()));

drop policy if exists "story covers admin delete" on storage.objects;
create policy "story covers admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'story-covers' and (select public.app_is_admin()));
