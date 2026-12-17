# 인계: 웹 계획 세션 (2026-12-18)

앱 계획 세션(claude.ai 프로젝트 「미션」의 이전 대화)이 웹 계획을 새 세션에 넘긴다. 이전 세션은 앞으로 앱(arklings-app)만 맡는다.

> 이 문서의 원본은 claude.ai 프로젝트 「미션」의 `claude/인계_2026-12-18_웹계획.md`다. 저장소 사본은 `docs/handoff-web-planning-2026-12-18.md`다.
> 아래에서 `claude/…`로 적힌 문서는 프로젝트 문서다. 저장소 사본 위치는 이렇다:
> `claude/운영자화면_명세_앱콘텐츠_2026-12-14.md` → `docs/admin-spec.md` · `claude/앱_기능명세서.md` → `docs/app-spec.md` · `claude/대응표_화면_명세_표_2026-12-14.md` → `docs/screen-spec-map-2026-12-14.md` · `claude/운영자화면_계획.md` → `docs/admin-plan-2026-11-10.md`

## 1. 역할

| 세션 | 맡는 일 |
|---|---|
| 웹 계획 세션 (새로 여는 이 세션) | 웹 `byeolthree/arklings-landing` 계획·지시·검수. 운영자 화면 A1~A8이 지금 가장 중요하다 |
| 웹 구현 세션 「웹 스토리·킹덤·프로듀서 화면」 | `claude.ai/code/session_01SCW1hw34rZztKkVjh4ADKg`, 가지 `dev`, Sonnet 5.5 중간. 2026-12-18 기준 컨텍스트 58%. 80%를 넘으면 인계 문서를 쓰고 멈추라고 지시해 두었다 |
| 앱 계획 세션 (이전 대화) | 앱 `byeolthree/arklings-app` |
| 앱 구현 세션 「앱 계획 세션 묶음 A」 | `claude.ai/code/session_01SCW1hxNBaMTXSRSL97qsMN`, 가지 `feature/app-foundation` |

웹과 앱은 같은 서울 Supabase(`arklings-landing`, ref `xgtjgiiiygcapfbntfvn`)를 쓴다. 표·SQL은 웹 저장소에서만 만들고 아키텍터가 실행한다. 표를 바꾸면 앱 계획 세션에 알린다.

## 2. 읽을 문서

| 문서 | 내용 |
|---|---|
| `claude/운영자화면_명세_앱콘텐츠_2026-12-14.md` (웹 저장소 `docs/admin-spec.md`) | 운영자 화면 A1~A8 명세, 새 표 16개, 만드는 순서. 2026-12-18 앱 명세와 맞춤 |
| 운영자 시안 [아클링스 운영자 화면 시안](https://claude.ai/artifact/8QBte4FA3TVAcxmGu8MtFD) (웹 저장소 `docs/design/admin/`) | 8장. Main=A1, Home=A2, Story=A3, Kingdom=A4, Members=A5, Notify=A6, Settings=A7, Filters=A8 |
| `claude/앱_기능명세서.md` (웹 저장소 `docs/app-spec.md`) | 앱 명세 2026-12-18판. 9장 제안 값 17개(아키텍터 확인 전), 10장 만드는 묶음 |
| `claude/대응표_화면_명세_표_2026-12-14.md` | 화면 ↔ 명세 ↔ 표 ↔ 운영자 화면 |
| 웹 저장소 `docs/handoff-web-story-2026-12-13.md` | 웹 스토리·킹덤·프로듀서 화면의 완료 상태, 시험 자료 번호 |
| 웹 저장소 `AGENTS.md`, `CLAUDE.md` | 웹 작업 규칙(SQL 규칙, main 승인, 디자인 기준) |

## 3. 지금 상태 (2026-12-18)

- 웹 `dev` 최신: `48e614a`(운영자 시안·명세 문서). 그 앞 `39e7458`(상단 메뉴 「지금 시작하기」 제거, ＋ 메뉴 운영자 다섯 줄, 프로젝트 「공고 올리기」 버튼 제거).
- 웹 운영자 화면은 `/admin`(협업 신청), `/admin/stories`(작품·회차·문단·나라·공개·표지), `/admin/usage`만 있다. A1~A8은 아직 없다.
- 웹 구현 세션은 운영자 화면 0단계(새 표 SQL 파일)를 계획해 보고했고 「해」를 기다린다. 계획: `0046_admin_content.sql`(admin_audit, home_banners, taxonomy_items, story_pins, nations 색 칸, story_works 4칸), `0047_admin_kingdom.sql`(kingdom_reports, faction_weeks), `0048_admin_app_settings.sql`(pass_products, app_texts, legal_docs, app_flags, support_tickets), `0049_admin_members_notify.sql`(refund_requests, app_notifications와 읽음 기록, push_tokens, member_settings, 운영자 지급 함수 둘). 장르는 기존 `story_works.genres` 이름 목록을 그대로 쓰고, 운영자 지급은 서비스 열쇠 대신 `is_admin()`을 확인하는 DB 함수로 한다는 판단을 냈다. 앱 계획 세션은 두 판단 모두 맞다고 본다.
- 「해」는 아키텍터가 직접 보낸다. 계획 세션이 대신 보내지 않는다.

## 4. 다음에 할 일

1. 웹 구현 세션이 SQL 파일 네 개를 올리면 검수한다(지난 지시 위반, 시키지 않은 변경, 기존 데이터 삭제 여부, 여러 번 실행해도 안전한지, 권한이 명세 3장대로인지).
2. 아키텍터가 SQL을 0046→0049 순서로 실행하도록 안내한다. 실행 뒤 표가 생겼는지 읽기 전용으로 확인한다. 앱 계획 세션에 표가 생겼다고 알린다(앱 묶음 B가 이 표를 기다린다).
3. 운영자 명세 4장 순서로 화면을 맡긴다: 공통 틀 → A8+A3 → A2 → A4 → A7 → A5+A6 → A1. 화면마다 시안과 대조해 검수한다.
4. ＋ 메뉴 다섯 줄을 운영자 계정(구글)으로 데스크톱·모바일 폭에서 눌러 보고 결과를 웹 구현 세션에 보낸다. 아직 하지 않았다.
5. 웹 W4(이용권 팝업·잠긴 회차)는 이용권으로 정해졌다(2026-12-14). 값은 `pass_products`에서 읽는다. A7이 생긴 뒤에 만든다.

## 5. 아키텍터 확인이 필요한 것

- 앱 명세 9장 제안 17개. 특히 9-2 비회원 구매(2026-12-05에 정한 「사고 나서 가입 권유」와 부딪힘), 9-3 환불, 9-4 탈퇴, 9-11 진영전 점수(웹 W5는 지금 글+댓글+좋아요 합).
- 운영자를 아키텍터 계정 하나로 둘지.

## 6. 서울 DB의 시험 자료

`docs/handoff-web-story-2026-12-13.md` 5장. 시험 작품 `f8a9ef97-af67-4b8a-874c-c9f8502fd2e7`, 킹덤 글 `eae931c3-1ee2-4529-8729-647d4d10fc52`, 프로듀서 프로필(운영자 계정 `1928e21d-e3f7-48af-86b0-47fa620a29f7`). 지우는 일은 앱 계획 세션이 맡는다.

## 7. 주소

- 웹 미리보기(dev): https://arklings-main-deploy-git-dev-chongaaa19-7825s-projects.vercel.app (아키텍터에게 알려 주는 미리보기 주소는 이것 하나)
- 웹 운영: https://arklings-main-deploy.vercel.app (main, 승인 없이 올리지 않음)
- 앱 운영: https://arklings-app.vercel.app
