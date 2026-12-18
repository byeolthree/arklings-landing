# 인계 문서: 웹 운영자 화면 A1~A8 — 이어서 (2026-12-18, 구현 세션 1 → 2)

앞 세션이 컨텍스트 80%를 넘어 멈췄다. 기준 문서는 그대로다: `docs/handoff-web-admin-2026-12-18.md`(표·함수 이름과 서버 동작 규칙), `docs/admin-spec.md`(명세, 4장 순서), `docs/design/admin/`(시안 8장), `AGENTS.md`, `CLAUDE.md`. 0046~0050은 서울 DB에 이미 실행돼 있다. 일은 `dev` 가지에서만 한다. `main` 병합·푸시·강제 푸시·배포는 하지 않는다.

## 1. 끝난 단계

| 단계 | 내용 | 커밋 |
|---|---|---|
| 1 공통 틀 | 왼쪽 메뉴(`components/admin/shell.tsx`, `app/admin/layout.tsx`), 서버 동작 문지기 `gate()`·운영 기록 `audit()`(`lib/admin/gate.ts`), 표 정렬·쪽·검색 도구(`lib/admin/table.ts`), 화면 부품(`components/admin/ui.tsx`: `Page`·`PageHead`·`SortTh`·`Pager`·`FilterBar`), 저장 폼·줄 버튼(`components/admin/controls.tsx`: `AdminForm`·`ActionButton`) | `201bad5` |
| 2 A8 + A3 | A8 `/admin/filters`(장르·시대·나라 더하기·이름·순서·숨기기→삭제, `app/actions/admin-filters.ts`). A3: 작품 폼에 시대·주인공·티저 영상 경로·썸네일 위치·장르 고르기, 작품 목록에 검색·필터·정렬·「앱에서 미리보기」, 작품 저장·공개 켜고 끄기를 `admin_audit`에 남김 | `0dff241` (시험 파일 `tests/unit/story-work-fields.test.ts`는 이 문서와 같은 푸시) |

`docs/screen-contract.md`의 「운영자 화면 A1~A8」 구역에 공통 틀·A8·A3 줄이 있다. 화면을 만들기 전에 줄을 먼저 더한다.

새 화면을 만들 때 쓰는 방식: 화면(서버 컴포넌트)은 `requireUser` → `isAdminUser()` 아니면 `notFound()` 후 읽는다. 서버 동작은 `app/actions/admin-*.ts`에 `(prev, formData) => AdminState`로 두고 맨 위에서 `gate()`를 부른다. 표를 직접 고치면 `audit()`로 `admin_audit`에 한 줄 남기고, `admin_*` SQL 함수는 스스로 남긴다. 클라이언트 쪽은 `AdminForm`·`ActionButton`에 서버 동작을 넘긴다. 오류는 `dbError()`로 한국어로 바꾼다. 서버 전용 열쇠는 쓰지 않는다. 새 패키지는 설치 전에 보고한다.

## 2. 못 본 것 (운영자 계정이 필요해 계획 세션이 확인)

- 왼쪽 메뉴의 모양과 모바일에서 가로로 넘기는 줄(데스크톱·모바일 폭).
- `/admin/filters`: 장르·시대·나라 더하기, 이름 바꾸기(쓰인 작품 이름도 함께 바뀌는지), 순서 저장, 숨기기→삭제(작품이 쓰는 항목은 막히는지, 쓰이는 나라는 막히는지), `admin_audit`에 줄이 남는지.
- `/admin/stories`: 검색·연재·공개 필터, 머리글 정렬, 추천 크레딧 열. 작품 폼의 새 칸(시대·주인공·티저·썸네일 위치·장르 체크)이 저장되고 다시 열면 보이는지.
- 미리보기 확인은 로그인 화면(`/login?next=…`)까지만 봤다. 운영자 로그인 뒤 화면은 한 번도 보지 못했다.
- GitHub Actions `check`: `0dff241`에서 구글 글꼴 내려받기 오류(`Can't resolve '@vercel/turbopack-next/internal/font/google/font'`)로 한 번 실패했고 재실행을 걸었다. 결과는 이 문서 푸시 때 함께 보고한다. 내 쪽 `build`·`lint`·`test`는 통과했다.

## 3. 남은 단계 (docs/admin-spec.md 4장 순서)

3. **A2 홈 화면 관리** `/admin/home` — 탭: 공지·이벤트 / 하이라이트 / 크리에이터 인터뷰 / 이어보기 문구. `home_banners`(0046) 한 표로 넷을 다룬다. 칸은 0046 SQL 주석과 `docs/admin-spec.md` A2 참고(인터뷰 칸은 `interview = {"role","nation","qa":[{"q","a"}]}`). 순서는 끌어서 바꾸기, 노출 기간 밖·숨김이면 앱에 안 나옴, 오른쪽 앱 모양 미리보기. 이동 주소는 `https://…` 또는 `/…`만(DB 검사).
4. **A4 킹덤 관리** `/admin/kingdom` — 글 목록(검색·나라·상태·기간 필터), 신고(`kingdom_reports`), 진영전(`faction_weeks`, 점수는 운영자가 넣음), 많이 이야기하는 스토리 고정(`story_pins`). 글 숨기기는 `kingdom_posts.hidden_at`, 삭제는 숨긴 뒤에만. 글을 지울 때 `kingdom-media` 보관함 파일도 지운다(`app/actions/kingdom.ts`의 글 지우기 방식 참고).
5. **A7 앱 설정·고객센터** `/admin/settings` — `pass_products`, `app_texts`, `legal_docs`(새 버전 줄만 더함), `support_tickets`(답변), `faq_items`, `app_flags`. 약관과 `lib/consent.ts`의 `CONSENT_VERSION`을 어떻게 맞출지는 만들기 전에 보고한다.
6. **A5 회원·크레딧 + A6 알림** `/admin/members`, `/admin/notify` — 회원 목록은 `admin_list_members`·`admin_count_signups_today`, 지급·회수는 `admin_adjust_credit`·`admin_grant_pass`·`admin_revoke_pass`, 환불 요청은 `refund_requests`, 알림은 `app_notifications` + `admin_send_notification`. 이메일·연락처는 열지 않는다. 비회원 구매 칸은 만들지 않는다(보류).
7. **A1 대시보드** `/admin/dashboard` — 오늘 가입·읽은 회차·추천 크레딧·답하지 않은 문의, 할 일 표, 화면별 마지막 고친 때(`admin_audit`), 운영 규칙 네 줄(시안 Main). 나머지가 있어야 건수를 센다.

화면마다: `screen-contract.md` 줄 추가 → `npm run build`·`lint`·`test` 통과 → `dev` 커밋·푸시 → 배포 상태 확인 → 미리보기 결과를 짧게 보고 → 다음 화면.

## 4. 미정·남은 위험

- **A2 배너 이미지·영상 보관함이 없다**(앞 인계 문서 6장). `home_banners`에는 `image_path`·`video_path` 경로 칸만 있다. 새 보관함을 만들면 SQL 한 파일(`0051_…`)이 더 필요하고 실행은 아키텍터가 한다. 정하기 전에는 A2를 경로 글자 입력으로 만들지, 보관함을 만들지 계획 세션에 먼저 묻는다. 표지(`story-covers`, 0044)·킹덤 사진(`kingdom-media`, 0045) 보관함 방식이 참고가 된다(`app/actions/story-cover.ts`).
- 장르·시대 목록이 비어 있다. 운영자가 A8에서 장르 13개·시대 6개를 넣기 전에는 작품 폼이 글자 입력으로 대신한다.
- A3 작품 목록은 최근 200개 안에서만 거르고 정렬한다(`loadAdminWorks`가 200개까지 읽음).
- 약관과 `CONSENT_VERSION` 연결, 진영전 점수 규칙(앱 명세 9-11), 환불 규칙(9-3), 이용권 만료 알림 일정(`pg_cron`)은 아직 정해지지 않았다.
- 이 세션은 운영자 로그인이 없다. 화면 확인은 계획 세션이 한다.
- 이 세션 환경에서는 훅이 파일을 만들거나 고치기 전에 「범위 블록(```scope)」을 답변에 적고 사용자의 「해」를 받도록 요구했다. 새 세션도 화면마다 범위 블록을 먼저 보고해야 할 수 있다.
