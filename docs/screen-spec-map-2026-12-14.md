# 대응표: 화면 ↔ 명세서 ↔ DB 표·함수 ↔ 운영자 화면 (2026-12-14)

> **2027-01-02: 이 표의 「상태」 칸은 2026-12-14 기록이다.** 지금 상태는 `docs/app-spec.md`의 「지금」 칸, 순서는 `docs/app-plan.md`를 본다.

> 원본: claude.ai 프로젝트 「미션」의 `claude/대응표_화면_명세_표_2026-12-14.md`. 저장소 사본. 2026-12-18 앱 명세(`docs/app-spec.md`)에서 「미정」 항목 대부분이 9장 제안 값으로 채워졌고, 새 표 목록은 `docs/admin-spec.md` 3장이 최신이다.

쓰는 법: 화면 이름은 앱 시안 이름이다. 「명세서」 칸은 앱 기능명세서(`docs/app-spec.md`)의 번호다. 「표·함수」 칸은 `docs/shared-data-design.md` 3장(표)과 5장(함수)에 있는 이름이다. 「(새)」는 아직 없는 표다.

근거: 명세서 전문, 데이터 설계 3장·5장·7장, 운영자 화면 명세 A1~A8, 앱 시안 보강 30장. 「상태」는 2026-12-14에 코드를 읽은 결과이며 화면에서 하나씩 눌러 본 것이 아니다.

## 1. 홈과 영상

| 화면 | 명세서 | 표·함수 | 상태 | 운영자 |
|---|---|---|---|---|
| 홈: 이어보기 | 3 | `reading_progress`, `story_episodes` | 샘플. 회차 번호 없이 이동 | — |
| 홈: 공지·이벤트, 하이라이트, 인터뷰 | 3, C-8, C-11 | `home_banners`(새) | 샘플 | A2 |
| 공지 상세, 하이라이트 전체, 인터뷰 전체·상세 | S-1~S-3 | `home_banners`(새) | 화면 없음 | A2 |
| 영상 재생(티저·하이라이트) | C-8, 5, S-4 | 작품 티저 칸(`story_works`에 더할 것), `home_banners`(새) | 화면 없음 | A3, A2 |
| 공유 시트 | C-6, S-5 | `create_share_link`, `resolve_share_link`, `share_links` | 표·함수는 있음 | — |

## 2. 스토리

| 화면 | 명세서 | 표·함수 | 상태 | 운영자 |
|---|---|---|---|---|
| 스토리 목록 | 4, 2-1 | `story_works`, `story_work_nations`, `nations` | 읽기 연결 | A3 |
| 필터 4-1 | 4-1 | `taxonomy_items`(새: 장르 13·시대 6), 나라는 `nations` | 샘플 목록 | A8 |
| 스토리 홈 | 5, 2-2 | `story_works`, `story_episodes`, `story_work_relations` | 읽기 연결 | A3 |
| 작가's Pick, TOP | 2-1 | `story_pins`(새) | 샘플 | A4 |
| 회차 목록 전체 | S-7 | `story_episodes` | — | A3 |
| 같은 세계의 스토리 | S-8 | `story_work_relations` | — | A3 |
| 회차 읽기 | 6, C-4 | `open_episode`, `save_reading_progress`, `story_paragraphs`, `record_story_event` | 연결 | A3 |
| 추천 | C-5, 5-2 | `recommend_work`, `credit_balances`, `credit_ledger` | 연결 | A5 |
| 캡처 경고 | C-4 | `record_story_event`(`screenshot_detected`) | 앱 기능 | A7 문구 |

## 3. 킹덤

| 화면 | 명세서 | 표·함수 | 상태 | 운영자 |
|---|---|---|---|---|
| 킹덤 목록·진영전 | 8 | `kingdom_posts`, `kingdom_post_media`, `kingdom_post_works`, 보기 `kingdom_nation_week` | 글 읽기 연결. 진영전은 샘플 | A4 |
| 진영전 점수 | 8, 9-11 | `faction_weeks`(새) | 규칙 제안(확인 전) | A4 |
| 글 상세·댓글 | S-11 | `kingdom_comments`, `kingdom_likes` | — | A4 |
| 글쓰기, 글 메뉴 | S-12, S-12-1 | `kingdom_posts` 쓰기 | — | A4 |
| 글 신고 | S-12-1 | `kingdom_reports`(새) | 표 없음 | A4, A1 |
| 검색·필터 | S-9, S-10 | `kingdom_posts`, `taxonomy_items`(새) | — | A8 |

## 4. 회원·프로필

| 화면 | 명세서 | 표·함수 | 상태 | 운영자 |
|---|---|---|---|---|
| 로그인·가입(이메일) | C-9, 14, 15 | Supabase 로그인, `app_is_member()` | 연결 | A5 |
| 소셜 로그인 | C-9 | Supabase 설정 | 「준비 중」 안내 | A7 스위치 |
| 비밀번호 찾기, 새 비밀번호 | 14-1, S-20 | Supabase 재설정 메일 | — | — |
| 이메일 인증 안내, 이메일 등록(카카오 뒤) | S-21, S-22 | Supabase 로그인 | — | — |
| 프로듀서 프로필 작성 | 9 | `producer_profiles`, `nations` | — | A5 |
| 마이 프로필 | 10 | `producer_profiles`, `credit_ledger`, 「올린 밈」은 그림 있는 킹덤 글(9-6) | 샘플 | — |
| 다른 프로듀서 프로필 | S-13 | `producer_profiles`, `kingdom_posts` | — | — |
| 내 정보: 크레딧·이용권 | 11 | `credit_balances`, `passes` | 읽기 연결 | A5 |
| 보관함 | 16 | `reading_progress`, `episode_unlocks` | — | — |

## 5. 결제 (이용권으로 결정, 2026-12-14)

| 화면 | 명세서 | 표·함수 | 상태 | 운영자 |
|---|---|---|---|---|
| 이용권 안내 7-2, 이용권 사기 7-5 | 7-2, 7-5, C-14 | `pass_products`(새), `pass_orders`, `passes`, `grant_passes` | 결제 없음 | A7 |
| 결제 완료·실패 | S-17, S-18 | `pass_orders` | 화면 없음 | A1 |
| 결제 내역 11-1 | 11-1 | `pass_orders` | 샘플 | A5 |
| 환불 | S-19, 9-3 | `refund_requests`(새) | 없음 | A1, A5 |
| 비회원 구매 7-3·7-4 | C-12, 9-2 | 표 없음 | 보류(9-2 제안은 없애기) | A5 |

## 6. 설정·고객센터·알림

| 화면 | 명세서 | 표·함수 | 상태 | 운영자 |
|---|---|---|---|---|
| 설정(알림·소식 스위치) | 11-2, 9-9 | `member_settings`(새). `app_flags`는 앱 전체 스위치 | 저장 안 됨 | A7 |
| 약관·방침 | S-14 | `legal_docs`(새), 동의 기록 | — | A7 |
| 회원 탈퇴 | S-15, 9-4 | 웹 탈퇴 동작 재사용 제안 | 확인 전 | A5 |
| 고객센터·문의 | 11-3, S-16 | `support_tickets`(새) | 샘플 | A7 |
| 알림 목록 | 17, 9-8 | `app_notifications`(새). 웹 `notifications`는 따로 둠 | 샘플 | A6 |
| 푸시 알림 권한 안내 | S-26 | `push_tokens`(새) | 화면 없음 | A6 |
| 빈 상태·오류·오프라인 | C-13, S-23~S-25 | 표 없음(앱 코드) | — | — |

## 7. 이 표의 한계

- 표·함수 이름은 데이터 설계 문서에서 가져왔다. 운영 DB를 직접 열어 확인하지는 않았다.
- 「상태」는 2026-12-14 코드 조사다. 2026-12-18 앱 묶음 A 이후 상태는 앱 저장소의 구현 보고를 본다.
