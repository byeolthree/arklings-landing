# 티켓 007 — 공통 설계 파일을 웹 `dev`로 가져오기

상태: 기획 승인 (2026-12-10, 앱 계획 세션의 지시를 아키텍터가 전달)

> **2026-12-12 개정:** 구현은 클로드 코드가 맡는다(그록 화면은 그대로 둔다). 화면 기준은 `docs/design/web-story-kingdom/새세션_시작_프롬프트.md`이고, 이 티켓과 다르면 그 문서를 따른다.

순서: 007 → 008 → 009. 앞 티켓이 끝나야 다음 티켓을 시작한다.
근거: 앱 계획 세션의 「웹과 앱은 같은 서울 Supabase(`xgtjgiiiygcapfbntfvn`)를 읽고 쓴다」 목표. 웹 `dev`에는 공통 설계 문서와 마이그레이션 `0038`~`0043`이 없다(2026-12-10 `dev` `50b088f` 기준, 직접 확인).

## 목적
웹 저장소가 앱과 같은 표 구조를 문서로 알고 있게 한다. 파일만 가져온다.

## 만들 것
| 번호 | 파일 | 내용 |
|---|---|---|
| 1 | `docs/shared-data-design.md` | 가지 `origin/feature/shared-data-design`(커밋 `feb14a3`)의 같은 파일을 그대로 가져온다 |
| 2 | `supabase/migrations/0038_app_nations_producers.sql` ~ `0043_app_story_events.sql` (6개) | 같은 가지의 같은 파일을 그대로 가져온다 |

가져오는 방법: `git checkout origin/feature/shared-data-design -- docs/shared-data-design.md supabase/migrations/0038_app_nations_producers.sql supabase/migrations/0039_app_story.sql supabase/migrations/0040_app_reading_credits.sql supabase/migrations/0041_app_kingdom.sql supabase/migrations/0042_app_share.sql supabase/migrations/0043_app_story_events.sql`

## 정한 것
- 서울 DB에는 이미 적용돼 있다. **DB에서 SQL을 실행하지 않는다.** 운영 DB 실행은 앱 계획 세션이 맡는다.
- 파일 내용을 고치지 않는다. 표 구조는 승인된 설계다.
- `0037` 다음 번호가 `0038`이라 번호가 이어진다(겹치는 번호 없음). 겹치면 멈추고 보고한다.
- 웹 코드(`app/`, `components/`, `lib/`, `public/`)는 건드리지 않는다.

## 완료 조건
| 번호 | 확인 | 기대 결과 |
|---|---|---|
| 1 | `git diff --stat origin/feature/shared-data-design -- docs/shared-data-design.md supabase/migrations/0038*.sql … 0043*.sql` | 차이 없음 |
| 2 | `git diff --name-only <작업 전 dev>..HEAD` | 위 7개 파일만 |
| 3 | `AGENTS.md` 「SQL 변경 규칙」과 겹침 확인 | `schema.sql`·`0001`~`0037`은 그대로 |

`dev`에 커밋하고 올린 뒤 보고한다(커밋 번호, 바뀐 파일 7개).
