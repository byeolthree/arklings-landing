-- 웹 스토리 화면: 작품 표지 보관함 + 표지 경로 기록 함수 (2026-12-13)
-- 0043 다음에 실행한다. 표·열·표 쓰기 규칙은 바꾸지 않는다. 여러 번 실행해도 안전하다.
--
-- 규칙 요약 (docs/decisions-payment-traffic-video-2026-12-13.md 2장)
--   · 표지는 로그아웃한 독자에게도 보이는 홍보 그림이라 공개 버킷으로 둔다(주소가 같아야 브라우저·CDN이 저장해 두고 전송량이 줄어든다).
--   · 올리기·교체·삭제·목록 확인은 「운영자」 또는 「그 작품의 작가 본인(이메일 확인을 마친 계정)」만 한다.
--     서버 전용 열쇠 없이 로그인한 본인 연결로 한다. 작가 확인은 파일 경로 맨 앞의 작품 번호로 한다.
--   · 파일은 올리기 전에 브라우저에서 줄이고 압축한다: <작품 번호>/<시각>/full.webp(가로 1600px), thumb.webp(가로 480px).
--     <시각>은 숫자(밀리초). story_works.cover_path에는 「<작품 번호>/<시각>」 경로만 적는다. 주소는 코드 한 곳(lib/story-files.ts)에서만 만든다.
--   · story_works의 쓰기 규칙(운영자만)은 그대로다. 작가가 고칠 수 있는 칸은 아래 set_story_cover() 함수가 cover_path 하나뿐이다.
--   · 나중에 Cloudflare R2로 옮길 때는 주소 함수와 올리기 동작만 고친다.

-- 1) 버킷 ---------------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('story-covers', 'story-covers', true, 1048576, array['image/webp', 'image/jpeg'])
on conflict (id) do update
   set public = true,
       file_size_limit = 1048576,
       allowed_mime_types = array['image/webp', 'image/jpeg'];

-- 2) 파일 이름 검사 + 쓸 수 있는 사람 확인 ---------------------------------------------------------
-- 이름이 「<작품 번호>/<숫자>/(full|thumb).webp」 모양이 아니면 항상 false(번호를 uuid로 바꾸는 일은 모양이 맞을 때만 한다).
create or replace function public.story_cover_can_write(p_name text) returns boolean
language sql
stable
set search_path = ''
as $$
  select case
    when p_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9]{10,16}/(full|thumb)\.webp$'
      then (select public.app_is_admin())
        or ((select public.is_email_confirmed()) and (select public.story_is_author(substr(p_name, 1, 36)::uuid)))
    else false
  end;
$$;
revoke all on function public.story_cover_can_write(text) from public, anon;
grant execute on function public.story_cover_can_write(text) to authenticated;

drop policy if exists "story covers admin select" on storage.objects;
drop policy if exists "story covers admin insert" on storage.objects;
drop policy if exists "story covers admin update" on storage.objects;
drop policy if exists "story covers admin delete" on storage.objects;

drop policy if exists "story covers author select" on storage.objects;
create policy "story covers author select" on storage.objects
  for select to authenticated
  using (bucket_id = 'story-covers' and (select public.story_cover_can_write(name)));

drop policy if exists "story covers author insert" on storage.objects;
create policy "story covers author insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'story-covers' and (select public.story_cover_can_write(name)));

drop policy if exists "story covers author update" on storage.objects;
create policy "story covers author update" on storage.objects
  for update to authenticated
  using (bucket_id = 'story-covers' and (select public.story_cover_can_write(name)))
  with check (bucket_id = 'story-covers' and (select public.story_cover_can_write(name)));

drop policy if exists "story covers author delete" on storage.objects;
create policy "story covers author delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'story-covers' and (select public.story_cover_can_write(name)));

-- 3) 표지 경로 기록 ------------------------------------------------------------------------------
-- 작품의 작가 본인(이메일 확인) 또는 운영자만, cover_path 한 칸만 바꾼다. 빈 값(null)을 주면 표지를 지운다.
create or replace function public.set_story_cover(p_work_id uuid, p_path text) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'login_required';
  end if;
  if not ((select public.app_is_admin())
          or ((select public.is_email_confirmed()) and (select public.story_is_author(p_work_id)))) then
    raise exception 'not_allowed';
  end if;
  if p_path is not null and p_path !~ ('^' || p_work_id::text || '/[0-9]{10,16}$') then
    raise exception 'bad_cover_path';
  end if;
  update public.story_works set cover_path = p_path where id = p_work_id;
  if not found then
    raise exception 'work_not_found';
  end if;
end $$;
revoke all on function public.set_story_cover(uuid, text) from public, anon;
grant execute on function public.set_story_cover(uuid, text) to authenticated;
