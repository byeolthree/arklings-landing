-- 협업 채팅: 협업 신청이 수락되면 신청한 사람과 받은 사람, 두 사람만 볼 수 있는 채팅창이 열린다.
-- Supabase 화면의 SQL Editor에서 0058 다음에 실행한다. 기존 신청·답장·알림은 지우지 않고, 여러 번 실행해도 안전하다.
-- 기준: 아키텍터 결정 2026-12-25 「협업신청을 보내서 수락하면 채팅창이 열리는 걸로 해」.
--
-- 규칙 요약
--   · 읽기: 그 신청의 신청자 본인과 받는 사람만(아클링스 앞 신청은 운영자가 받는 사람이다). 회원끼리의 대화는 운영자도 앱에서 읽지 못한다.
--   · 쓰기: 위 두 사람 가운데 이메일 확인을 마친 사람이, 신청이 「수락」 상태이고 두 사람의 계정이 모두 있을 때만.
--     보낸 사람 번호는 본인 번호여야 하고, 보낸 시각은 DB가 찍는다. 보낸 글은 고치거나 지울 수 없다.
--   · 로그인하지 않고 보낸 신청은 신청자를 알 수 없어 채팅이 없다.
--   · 신청이 지워지면 대화도 함께 지워진다(on delete cascade).
--   · 알림: 수락되면 신청자에게, 새 글이 오면 상대에게 사이트 알림(0032 notifications)을 넣는다.
--     같은 대화의 안 읽은 알림이 이미 있으면 새로 넣지 않는다(글마다 알림이 쌓이지 않게). 알림에 대화 내용은 담지 않는다.
--
-- 이 파일이 쓰는 것: collab_requests(0003·0008), notifications·_notify()(0032·0035), is_admin()(0003), is_email_confirmed()(0007), profiles(0002).

-- 1) 대화 표 ----------------------------------------------------------------------------------------
create table if not exists public.collab_messages (
  id          uuid primary key default gen_random_uuid(),
  request_id  uuid not null references public.collab_requests(id) on delete cascade,
  sender_id   uuid references auth.users(id) on delete set null,   -- 보낸 사람이 탈퇴하면 비워진다
  body        text not null,
  created_at  timestamptz not null default clock_timestamp()
);

alter table public.collab_messages drop constraint if exists collab_messages_body_check;
alter table public.collab_messages add constraint collab_messages_body_check
  check (char_length(body) between 1 and 2000 and body ~ '\S');

create index if not exists collab_messages_request_idx on public.collab_messages (request_id, created_at desc);
create index if not exists collab_messages_sender_idx  on public.collab_messages (sender_id);

-- 2) 이 사람이 이 대화를 볼 수 있는지(p_write가 참이면 쓸 수 있는지) -------------------------------------------
create or replace function public.can_use_collab_chat(p_request uuid, p_write boolean) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.collab_requests r
     where r.id = p_request
       and (
         r.applicant_id = (select auth.uid())
         or r.recipient_id = (select auth.uid())
         or (r.recipient_kind = 'arklings' and (select public.is_admin()))
       )
       and (
         not p_write
         or (r.status = 'accepted' and r.applicant_id is not null
             and (r.recipient_kind = 'arklings' or r.recipient_id is not null)
             and (select public.is_email_confirmed()))
       )
  );
$$;
revoke all on function public.can_use_collab_chat(uuid, boolean) from public, anon, authenticated;
grant execute on function public.can_use_collab_chat(uuid, boolean) to authenticated;

-- 3) 접근 규칙(RLS) ----------------------------------------------------------------------------------
alter table public.collab_messages enable row level security;

revoke all on public.collab_messages from anon, authenticated;
grant select on public.collab_messages to authenticated;
grant insert (request_id, sender_id, body) on public.collab_messages to authenticated;   -- 번호와 시각은 DB가 정한다

drop policy if exists "collab messages select" on public.collab_messages;
create policy "collab messages select" on public.collab_messages
  for select to authenticated
  using (public.can_use_collab_chat(request_id, false));

drop policy if exists "collab messages insert" on public.collab_messages;
create policy "collab messages insert" on public.collab_messages
  for insert to authenticated
  with check (sender_id = (select auth.uid()) and public.can_use_collab_chat(request_id, true));

-- 4) 알림 종류 두 가지를 더한다(기존 종류는 그대로 둔다) -----------------------------------------------------
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('project_new_application', 'project_accepted', 'project_auto_rejected', 'project_rejected', 'project_closed',
                  'contract_offered', 'contract_agreed', 'contract_declined', 'contract_signed', 'contract_cancelled',
                  'payment_paid', 'delivery_requested', 'work_completed',
                  'collab_accepted', 'collab_message'));

-- 알림 문구에 넣는 이름: 알림 표가 받지 않는 글자(< > 와 줄바꿈 같은 제어 글자)를 뺀다.
create or replace function public._collab_name(p_name text, p_default text) returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(nullif(btrim(regexp_replace(left(coalesce(p_name, ''), 40), '[\u0001-\u001f\u007f<>]', '', 'g')), ''), p_default);
$$;
revoke all on function public._collab_name(text, text) from public, anon, authenticated;

-- 5) 새 글이 오면 상대에게 알린다 ---------------------------------------------------------------------------
create or replace function public.collab_messages_notify() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req  public.collab_requests%rowtype;
  v_href text := '/collab/' || new.request_id::text || '/chat';
  v_name text;
  v_to   uuid;
begin
  select * into v_req from public.collab_requests where id = new.request_id;
  if new.sender_id = v_req.applicant_id then
    v_name := public._collab_name(v_req.applicant_name, '신청자');
  elsif v_req.recipient_kind = 'arklings' then
    v_name := '아클링스';
  else
    v_name := public._collab_name((select display_name from public.profiles where id = new.sender_id), '상대');
  end if;

  for v_to in
    select v_req.applicant_id where new.sender_id is distinct from v_req.applicant_id and v_req.applicant_id is not null
    union
    select v_req.recipient_id where new.sender_id = v_req.applicant_id and v_req.recipient_id is not null
    union
    select a.user_id from public.admins a where new.sender_id = v_req.applicant_id and v_req.recipient_kind = 'arklings'
  loop
    if v_to is distinct from new.sender_id and not exists (
      select 1 from public.notifications n
       where n.user_id = v_to and n.kind = 'collab_message' and n.href = v_href and n.read_at is null
    ) then
      perform public._notify(v_to, 'collab_message', v_href, v_name || '님이 새 메시지를 보냈어요');
    end if;
  end loop;
  return new;
end;
$$;
revoke all on function public.collab_messages_notify() from public, anon, authenticated;

drop trigger if exists collab_messages_notify on public.collab_messages;
create trigger collab_messages_notify
  after insert on public.collab_messages
  for each row execute function public.collab_messages_notify();

-- 6) 신청이 수락되면 신청자에게 알린다 -------------------------------------------------------------------------
create or replace function public.collab_requests_notify_accepted() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  if new.recipient_kind = 'arklings' then
    v_name := '아클링스';
  else
    v_name := public._collab_name((select display_name from public.profiles where id = new.recipient_id), '상대');
  end if;
  perform public._notify(new.applicant_id, 'collab_accepted', '/collab/' || new.id::text || '/chat',
                         v_name || '님이 협업 신청을 수락했어요. 이제 대화할 수 있어요');
  return new;
end;
$$;
revoke all on function public.collab_requests_notify_accepted() from public, anon, authenticated;

drop trigger if exists collab_requests_notify_accepted on public.collab_requests;
create trigger collab_requests_notify_accepted
  after update of status on public.collab_requests
  for each row
  when (new.status = 'accepted' and old.status is distinct from 'accepted' and new.applicant_id is not null)
  execute function public.collab_requests_notify_accepted();

-- 7) 실시간: 새 글이 새로고침 없이 뜨게 한다. 전송도 위 읽기 규칙(RLS)을 그대로 따라 두 사람에게만 간다. ----------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'collab_messages'
  ) then
    alter publication supabase_realtime add table public.collab_messages;
  end if;
end $$;

-- 화면이 새 표를 바로 알아보게 한다.
notify pgrst, 'reload schema';

-- 실행 뒤 확인(읽기만): 아래 한 줄에서 1이 나오면 된다.
--   select count(*) from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'collab_messages';
