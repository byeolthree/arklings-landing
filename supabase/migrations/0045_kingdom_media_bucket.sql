-- 웹 킹덤 글쓰기: 글에 붙이는 그림 보관함 (2026-12-13)
-- 0041, 0044 다음에 실행한다. 표·열은 바꾸지 않는다. 여러 번 실행해도 안전하다.
--
-- 규칙 요약 (docs/decisions-payment-traffic-video-2026-12-13.md 2장)
--   · 공개 버킷(구경은 로그인 없이). 올리기·삭제는 앱 회원 본인만 한다(서버 전용 열쇠 없이 로그인한 본인 연결).
--   · 0041의 kingdom_post_media.file_path 검사식이 「<uuid>.(jpg|png|webp|mp4)」 모양만 허용하므로 표·열은 그대로 두고,
--     큰 그림은 「<uuid>.webp」, 작은 미리보기는 같은 이름 앞에 「t/」를 붙인 「t/<uuid>.webp」로 둔다(DB에는 큰 그림 경로만 적는다).
--   · 올리기 전에 브라우저에서 줄이고 압축한다(큰 그림 가로 1280px 이하, 미리보기 가로 480px). 영상 파일은 받지 않는다(유튜브 링크만).
--   · 이름 모양이 맞지 않는 파일은 올릴 수 없다. 지우기는 올린 본인(owner)만 한다.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kingdom-media', 'kingdom-media', true, 1048576, array['image/webp'])
on conflict (id) do update
   set public = true,
       file_size_limit = 1048576,
       allowed_mime_types = array['image/webp'];

drop policy if exists "kingdom media member insert" on storage.objects;
create policy "kingdom media member insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'kingdom-media'
    and name ~ '^(t/)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'
    and (select public.app_is_member())
  );

drop policy if exists "kingdom media owner select" on storage.objects;
create policy "kingdom media owner select" on storage.objects
  for select to authenticated
  using (bucket_id = 'kingdom-media' and owner = (select auth.uid()));

drop policy if exists "kingdom media owner delete" on storage.objects;
create policy "kingdom media owner delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'kingdom-media' and owner = (select auth.uid()));
