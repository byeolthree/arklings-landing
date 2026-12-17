# 인계 문서: 웹 운영자 화면 (A1~A8) — 2026-12-18

이 문서는 운영자 화면을 만들 **새 세션**에게 넘기는 기록이다. 기준 문서: `docs/admin-spec.md`(운영자 명세), `docs/design/admin/`(시안 8장, README에 파일과 화면 대응), `docs/app-spec.md`(앱 명세 2026-12-18판), `AGENTS.md`.
이번 세션이 한 일은 **표·함수를 만드는 SQL(0046~0050)뿐**이다. 화면과 서버 동작은 하나도 만들지 않았다. SQL은 서울 DB에 실행하지 않았다(실행은 아키텍터).

## 1. 지금 상태

| 항목 | 상태 |
|---|---|
| 0046~0049 | 만들어 `dev`에 올림(커밋 `f5b72fd`). 웹 계획 세션이 검수 통과 |
| 0050 | 만들어 `dev`에 올림(이 문서와 같은 푸시). 웹 계획 세션이 지시한 8가지(운영자 읽기, 킹덤 숨김·삭제, 회원 목록, 자동 알림, FAQ, 필터 이름 바꾸기, 주소 검사, 토큰 옮기기) |
| 서울 DB 실행 | **아직 안 함.** 번호 순서대로 아키텍터가 SQL Editor에서 실행한다. 실행 전에는 화면이 저장할 곳이 없다 |
| 화면·서버 동작 | 없음. `docs/admin-spec.md` 4장의 1번(운영자 공통 틀)부터 시작한다 |
| 로컬 시험 | 임시 Postgres 16에 0038~0043을 적용한 뒤 0046~0050을 두 번 돌려 오류 없음. 아래 「확인한 것」 참고 |

## 2. 실행 순서

`0045`(이미 실행됨) 다음에 **0046 → 0047 → 0048 → 0049 → 0050** 순서로 한 파일씩 실행한다. 0046이 `admin_audit`를 만들고 뒤 파일이 쓴다. 0050은 0049의 `app_notifications`·`member_settings`·`push_tokens`를 쓴다. 모두 여러 번 실행해도 안전하다.

## 3. 표·칸 (파일별)

### 0046_admin_content.sql
- `admin_audit` (id, admin_id, at, target_table, target_id, action, detail) — 읽기·줄 더하기 모두 운영자만. 고치거나 지울 수 없다. `action` 값: create / update / delete / hide / publish / grant / revoke / reply / send / process.
- `home_banners` (kind: notice·event·highlight·interview, title, summary, body, image_path, video_path, thumb_x, thumb_y, work_id, link_url, bg_color, interview(json), starts_at, ends_at, sort_order, is_published, created_by …). 게시 중이고 노출 기간 안인 것은 누구나 읽는다. 인터뷰 칸 모양은 SQL 주석 참고(`interview = {"role","nation","qa":[{"q","a"}]}`).
- `taxonomy_items` (kind: genre·era, name, sort_order, is_active). 켜진 항목은 누구나 읽는다. **첫 값은 비어 있다**(장르 13개·시대 6개는 A8에서 넣는다).
- `story_pins` (kind: popular·pick, work_id, sort_order).
- `nations.tag_color` 칸 추가, 나라 삭제 권한(운영자. 쓰인 나라는 외래키가 막는다).
- `story_works` 새 칸: `teaser_video_path`, `teaser_thumb_x`, `teaser_thumb_y`, `era`, `protagonist`(queen/king). 연재 요일(`serial_day`)·장르 이름 목록(`genres`)·티저 유튜브 번호는 0039에 이미 있다.

### 0047_admin_kingdom.sql
- `kingdom_reports` (post_id, reporter_id, reason, status: open·done·dismissed, handled_by, handled_at). 회원은 본인 이름으로 신고만 넣을 수 있고(한 글에 한 번) 상태는 운영자만 바꾼다.
- `faction_weeks` (week_start, nation_id, score, rule_memo). 누구나 읽고 운영자가 쓴다. 점수 규칙(앱 명세 9-11)은 확인 전이라 점수는 운영자가 넣는다.

### 0048_admin_app_settings.sql
- `admin_touch()` 함수(고친 사람·때 자동).
- `pass_products` (name, price_won, duration_days, credits, sort_order, is_published) — 값은 운영자가 A7에서 넣는다(코드에 적지 않는다).
- `app_texts` (key, body), `app_flags` (key, enabled; 첫 값: maintenance=꺼짐, capture_warning=켜짐, social_login_buttons=켜짐, signup_open=켜짐), `legal_docs` (kind: terms·privacy·marketing, version, body, effective_at; 줄 고치기·지우기 없음, 새 버전 줄만 더한다), `support_tickets` (user_id, kind, title, body, reply_email, status, answer, answered_by, answered_at).

### 0049_admin_members_notify.sql
- `refund_requests` (user_id, order_id, reason, detail, status: requested·approved·rejected·done, handled_by, handled_at). 같은 주문에 처리 중인 요청은 하나만.
- `app_notifications` (title, body, audience: all·work_recommenders·user, audience_ref, link_url, scheduled_at, sent_at, sent_count, created_by) + `app_notification_reads`.
- `push_tokens`, `member_settings` (notif_prefs json, newsletter).
- 운영자 함수 **넷**: `admin_adjust_credit(user, amount, reason)`, `admin_grant_pass(user, count, expires_at, reason)`, `admin_revoke_pass(user, count, reason)`, `admin_send_notification(id)`. (0049 맨 위 설명의 「셋」은 오기이고 넷이 맞다. 0050 맨 위에 정정을 적었다.)

### 0050_admin_access.sql
- 운영자 읽기 정책: `credit_ledger`, `credit_balances`, `passes`, `pass_orders`.
- 킹덤: `kingdom_posts`·`kingdom_comments`에 `hidden_at` 열 권한과 운영자 수정·삭제 정책. `hidden_at`은 운영자만 바꾸게 하는 막이(트리거 `kingdom_guard_hidden`)가 있다(글쓴이가 숨김을 풀지 못한다).
- 회원 함수: `admin_list_members(p_search, p_limit, p_offset)` → (user_id, nickname, provider, email_confirmed, created_at, credit_balance, pass_count). 이메일·연락처는 돌려주지 않는다. 검색은 닉네임으로만. `admin_count_signups_today()` → (total, via_email, via_social), 한국 시간 하루.
- 이동 주소 검사: `home_banners.link_url`, `app_notifications.link_url`은 `https://…` 또는 `/…`만 되고 `//`·`/\`·공백·역슬래시는 막힌다(`not valid`로 추가해 이미 들어 있는 줄은 검사하지 않는다).
- 알림 종류: `app_notifications.kind`(new_episode·comment·like·ticket_answer·refund_result·pass_expiring·notice, 기본 notice).
- 자동 알림(트리거): 회차 공개(`story_episodes`, 그 작품을 읽던 회원), 내 글의 댓글(`kingdom_comments`), 내 글의 좋아요(`kingdom_likes`, 하루 한 번), 문의 답변(`support_tickets`), 환불 상태 변경(`refund_requests`). 회원이 `member_settings.notif_prefs`에서 그 종류를 false로 끈 경우 넣지 않는다.
- `notify_expiring_passes()`: 만료 2~3일 전 이용권 알림. **함수만** 있고 아무도 부를 수 없다. 일정(`pg_cron`, 0025 방식)은 SQL 파일에 주석으로만 적었다 → 아키텍터가 승인하면 별도로 실행한다.
- `faq_items` (question, answer, sort_order, is_published): 게시 중인 것은 누구나 읽고 운영자가 쓴다.
- `admin_rename_taxonomy_item(id, new_name)`: 장르·시대 이름을 바꾸면 `story_works.genres`·`era`도 함께 바꾼다. 같은 이름이 있으면 `duplicate`.
- `claim_push_token(token, platform)`: 같은 토큰이 다른 계정에 있으면 지금 계정으로 옮긴다.

## 4. 화면을 만들 때 지킬 서버 동작 규칙

1. 모든 쓰기 서버 동작(Server Action)은 **맨 위에서** 로그인 → 이메일 확인 → 운영자 여부(`isAdminUser`)를 다시 확인한다(`app/actions/admin-stories.ts`와 같은 순서). 화면 숨김만으로 막지 않는다.
2. 서버 전용 열쇠(`SUPABASE_SERVICE_ROLE_KEY`)를 새로 쓰지 않는다. 운영자 본인 연결(`createAuthClient`)과 RLS로 읽고 쓴다. 예외가 필요하면 만들기 전에 보고한다.
3. 지급·회수·알림 보내기·이름 바꾸기는 표를 직접 고치지 말고 SQL 함수(`admin_*`)로 한다. 함수가 돌려주는 `{ok:false, reason}`을 한국어 안내로 바꿔 보여 준다.
4. 운영자가 고친 것은 `admin_audit`에 한 줄 남긴다(함수는 스스로 남긴다. 표를 직접 고치는 동작은 서버 동작이 남긴다). 회원의 연락처·비밀번호·개인 글은 열지 않는다.
5. 삭제는 먼저 「숨김」으로 바꾸고, 숨긴 것에만 「삭제」가 눌린다. 삭제 전에 한 번 더 묻는다(명세 공통 규칙).
6. 킹덤 글을 지울 때 올린 사진·영상 파일(`kingdom-media` 보관함)은 SQL이 지우지 못한다. 서버 동작이 줄을 지우기 전에 파일 경로를 읽어 파일도 지워야 한다(`app/actions/kingdom.ts`의 글 지우기 방식 참고).
7. 새 화면은 `docs/screen-contract.md`에 줄을 먼저 더한 뒤 만든다. 시안(`docs/design/admin/`)과 랜딩 디자인 기준을 따른다. 화면(디자인) 작업은 사용자가 화면을 눈으로 보며 짚을 수 있는 환경(맥 로컬)에서 하는 것이 원칙이다(`CLAUDE.md`).
8. 만드는 순서는 `docs/admin-spec.md` 4장: 1 공통 틀 → 2 A8+A3 → 3 A2 → 4 A4 → 5 A7 → 6 A5+A6 → 7 A1.

## 5. 확인한 것과 한계

- 로컬 임시 Postgres 16(Supabase를 흉내 낸 빈 DB)에서 0046~0050을 두 번 돌려 오류 없음. 0006·0007처럼 Supabase 부품이 필요한 파일과 협업 표는 로컬에서 돌리지 못했다.
- 권한을 눌러 봄: 운영자 읽기·숨김·삭제, 일반 회원이 막힘, 글쓴이가 자기 글의 숨김을 못 바꿈(본문 수정은 됨), 알림 여섯 종류(회차 공개·댓글·좋아요·문의 답변·환불·이용권 만료) 생성과 꺼 둔 종류 건너뛰기, 좋아요 하루 한 번, 장르·시대 이름 바꾸기(중복 걸러짐, 이미 있는 이름이면 거절), 토큰 옮기기, 주소 검사(`//evil.com`·`/\evil.com`·공백·`javascript:` 거절, `/ok?x=1` 통과), 회원 목록·오늘 가입 수가 일반 회원에게는 막힘.
- 서울 DB에서는 실행하지 않았다. 실행 뒤 운영자 계정으로 화면에서 눌러 보는 시험이 필요하다.

## 6. 남은 위험·미정

- 첫 값이 비어 있다: 장르·시대 목록, 이용권 상품, 고정 문구, 약관, FAQ는 운영자가 화면에서 넣는다.
- 홈 배너 이미지·영상을 올릴 보관함(Storage)이 없다(명세 3장 목록에 없음). 경로 칸만 있다. A2를 만들 때 보관함을 만들지 정해야 한다(새 보관함은 SQL 한 파일이 더 필요하다).
- 약관(`legal_docs`)과 웹 `lib/consent.ts`의 `CONSENT_VERSION`을 어떻게 맞출지 정해지지 않았다. 표만 있고 서로 잇지 않았다.
- 이용권 만료 알림은 일정(`pg_cron`)을 실행해야 돈다. 알림의 이동 주소는 웹 주소 모양(`/stories/<작품 번호>`, `/kingdom`)이라 앱 쪽 이동 규칙이 다르면 0050의 함수 안에서 고쳐야 한다.
- 회차 공개 알림은 「공개 안 됨 → 공개」로 바뀔 때마다 나간다. 숨겼다 다시 공개하면 또 나간다.
- 예약 알림은 시각이 지나도 자동으로 나가지 않는다. 운영자가 보내기를 눌러야 한다.
- 이용권 회수는 만료로 처리해 줄은 남는다(되돌리기 기능은 없다). 환불·진영전 점수·비회원 구매 규칙은 앱 명세 9-3·9-11·9-2 확인 전이다.
- 운영자는 아키텍터 계정 하나다. 별도 운영자 계정은 미션 7 범위 밖이다.
- 이 세션은 운영자 계정 로그인이 없어 화면 확인을 하지 못했다(화면은 아직 없다).
