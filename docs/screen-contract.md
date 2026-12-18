# 화면 계약표 (디자인 새로 만들기용)

작성: 2026-10-31, `design` 가지(`dev` 9653145 → e090abb 기준). 백엔드는 그대로 둔다.

## 지키는 규칙

- 새 화면은 아래 표의 **부르는 처리 함수 / 입력 칸 이름 / 화면에 받는 데이터 / 이동 주소**를 그대로 지킨다. 바꿔야 할 것이 생기면 먼저 보고한다. 표에 없는 화면은 줄을 더해 승인을 받은 뒤에 만든다.
- `/dev-preview`와 샘플 데이터는 실제 사이트 메뉴·이동 규칙에 연결하지 않는다. 자세한 경계는 `AGENTS.md` 「화면·기능을 덧붙일 때」.
- 건드리지 않는 곳: `app/actions`, `lib`, `supabase`, `proxy.ts`, `app/api`, `app/auth/callback`.
- 입력 칸의 `name`, 숨은 칸(`next`, `provider`, `plan_id`, `extra_note`), 처리 함수에 넘기는 모양(FormData 또는 draft)을 바꾸지 않는다.
- 화면에서 막았더라도 서버가 다시 확인한다. 디자인은 이 확인을 대신하거나 빼지 않는다.
- 이 표는 코드를 읽고 쓴 것이다. 화면을 직접 눌러 확인한 것이 아니다.

## 공통 부품 (모든 화면이 쓰는 것)

| 부품 | 파일 | 하는 일 | 계약 |
|---|---|---|---|
| 상단 메뉴 (2026-11-11 별뜨리님 지시로 고침) | `components/site-nav.tsx`(서버에서 `components/site-header.tsx`가 값을 읽어 넘김) | 로고(햄버거는 로고 왼쪽), 메뉴, 오른쪽 아이콘 ＋·사람·종. **마우스를 올리면 드롭다운이 열리고 벗어나면 닫힌다**(터치 화면은 누르면 열고 닫음). 로그인: ＋=크리에이터→`/portfolio/new`(「등록할 곳」 문구 없음), 사람=기본 정보 `/mypage`·프로필 등록 `/portfolio/new?step=profile`·포트폴리오 등록 `/portfolio/new`·협업 신청 `/mypage/collab`·**운영자 `/admin`(운영자 표시 계정에만)**·로그아웃 `signOut()`, 종=새 협업 신청(「접수」 상태) 개수(`countNewCollab`)와 최근 5건(`listNewCollab`, 한 줄을 누르면 `/collab/<id>`)·「받은 협업 신청 모두 보기」 `/collab`. **로그아웃: ＋는 보이지 않고** 사람만(로그인 `/login`·회원가입 `/signup`) | `loggedIn`(`getCurrentUser()`), `newCount`, `notices[]`(`id`,`text`,`when`), `isAdmin`(`isAdminUser()`) |
| 하단 | `components/site-footer.tsx` | 「개인정보처리방침」→`/privacy` | 없음 |
| 입력칸 틀 | `components/form-field.tsx` | `FormField`(id, label, hint, error), `authInputCls` | 없음 |
| 카드 틀 | `components/paper-card.tsx` | `PaperPage`, `PaperCard`, `CardHeading`, `primaryBtn`, `outlineBtn` | 없음 |
| 소셜 버튼 | `components/social-buttons.tsx` | 구글·카카오(동의 체크 뒤) | `startOAuth`, 칸 `next`, `consent`, `provider` |
| 상태 배지 | `components/status-badge.tsx` | 협업 신청 상태 표시 | `Status` 값 |

로그인 상태 읽기(서버): `getCurrentUser()` → `{ id, email, emailConfirmed, providers[] } | null`, `requireUser(returnPath)`(로그인 안 했으면 `/login?next=`로 이동, 이메일이 없거나 확인 전이면 `/auth/add-email?next=`로 이동). 표의 「로그인 필요: 예」 화면은 모두 이 규칙을 따른다.

## 처리 함수의 결과 모양

- `AuthFormState`(로그인·가입 계열): `errors`(칸별 `displayName`/`email`/`password`/`passwordConfirm`/`consent`), `message`, `nextStep`, `values`(`displayName`,`email`), `sentTo`, `resent`, `returnTo`, `needsConfirm`, `saved`
- `FormState`(협업 신청): `errors`(칸 이름별), `message`, `values`(칸 이름별 글자)
- `WithdrawState`: `error`
- 기획안 동작: `{ ok: true, ...값 } | { ok: false, error, needLogin? }`

## 인증·계정 화면

| 화면 | 주소 | 로그인 필요 | 지금 DB | 부르는 처리 함수 | 입력 칸 이름 | 화면에 받는 데이터 | 이동 |
|---|---|---|---|---|---|---|---|
| 로그인 | `/login?next=` | 아니요 (로그인돼 있으면 `next`로) | 열림 | `signIn`, 소셜은 `startOAuth` | `next`(숨김), `email`, `password` / 소셜: `next`(숨김), `consent`(체크), `provider`(버튼 값 google·kakao) | `returnTo`(= `safeNext(next)`), `AuthFormState`(`errors`,`message`,`values.email`,`returnTo`,`nextStep`=retry·resend·signup·later,`needsConfirm`). `needsConfirm`이 있으면 확인 메일 다시 받기 상자(`resendConfirmation`). 메시지가 있으면 「구글·카카오로 가입했거나…」 안내와 `/forgot-password?email=<입력한 이메일>` 링크 | 성공하면 `returnTo`로, 가입 `/signup?next=<returnTo>`, 비밀번호 `/forgot-password` |
| 가입 | `/signup?next=` | 아니요 (로그인돼 있으면 `next`로) | 열림(0002) | `signUp`, 소셜은 `startOAuth` | `next`(숨김), `displayName`, `email`, `password`, `passwordConfirm`, `consent` | `returnTo`, `AuthFormState`(`errors`(칸별),`message`,`nextStep`,`values`(`displayName`,`email`)). 성공하면 이동하지 않고 `sentTo`가 와서 「확인 메일을 보냈어요」 카드(`CheckEmailCard`: `email`,`returnTo`) | 카드의 「로그인하러 가기」 `/login?next=`, 「다른 이메일로 다시 가입하기」 `/signup?next=` |
| 확인 메일 다시 받기 | 로그인·링크 만료 화면 안 | 아니요 | 열림 | `resendConfirmation` | `next`(숨김), `email`(주소를 묻는 경우 입력, 아니면 숨김) | `AuthFormState`(`message`,`sentTo`,`resent`) | - |
| 비밀번호 설정·재설정 | `/forgot-password?email=` | 아니요 | 열림 | `requestPasswordReset` | `email` | `initialEmail`(주소의 `email`, 254자까지), `AuthFormState`(`errors.email`,`message`,`nextStep`,`values.email`,`sentTo`). 보냈으면 `sentTo`가 온다 | 로그인 `/login` |
| 새 비밀번호 | `/reset-password` | 메일 링크로 들어온 로그인 상태 (아니면 `/auth/link-expired?next=/reset-password`) | 열림 | `updatePassword` | `password`, `passwordConfirm` | `AuthFormState`(`errors.password`,`errors.passwordConfirm`,`message`,`nextStep`). `saved`는 없다 | 성공하면 `/mypage?msg=password_set` |
| 이메일 추가 | `/auth/add-email?next=` | 예 (로그인 안 했으면 `/login?next=`, 이미 확인된 계정이면 `next`로) | 이메일 입력·확인은 열림, **이미 쓰는 이메일**은 0006 필요 | `requestEmail` | `next`(숨김), `email` (한 번 더 보내기 폼은 `email`도 숨김) | `returnTo`, `providerLabel`(로그인에 쓴 소셜 이름, 없으면 「소셜」), `AuthFormState`(`errors.email`,`message`,`nextStep`,`values.email`,`sentTo`,`returnTo`). 이미 확인된 계정이 보내면 `returnTo`로 이동 | - |
| 계정 이어주기 | `/auth/link-social` | 예 (로그인 안 했으면 `/login?next=/auth/link-social`, 이메일 없는 계정·요청 없음은 `/mypage`로) | **안 됨**(0006 + 수동 연결 꺼짐) | `finishSocialLink`(이어 주기), `dismissSocialLink`(이어 주지 않기) | 입력 칸 없음(버튼 둘, 폼 둘) | `user.email`, `pending`(`provider`→`PROVIDER_LABEL`로 소셜 이름, `createdAt`→`formatKst`로 요청 시각, `sourceUserId`→`profiles.display_name`으로 요청한 계정 이름, 없으면 「(이름 없음)」) | 「나중에 하기」 `/mypage` |
| 소셜 로그인 실패 | `/auth/social-failed?reason=&next=` | 아니요 | 열림 | 없음 | 없음 | `reason`(안내 문구 고르기: `cancelled`·`linked_elsewhere`·`expired`·`failed`, 모르는 값은 `failed`), `next` | 로그인 `/login?next=`, 가입 `/signup?next=` |
| 확인 링크 만료 | `/auth/link-expired?next=` | 아니요 | 열림 | `resendConfirmation`(상자 안) | `next`(숨김), `email` | `next` | 로그인 `/login?next=` |

## 마이페이지·탈퇴

| 화면 | 주소 | 로그인 필요 | 지금 DB | 부르는 처리 함수 | 입력 칸 이름 | 화면에 받는 데이터 | 이동 |
|---|---|---|---|---|---|---|---|
| 마이페이지 | `/mypage?msg=` | 예 | 위쪽 열림(0002), **내 기획안 목록은 안 됨**(0004) | `updateDisplayName`, `signOut`, `startLinkIdentity`, `unlinkProvider` | 공개 이름: `displayName` / 연결·해제: `provider`(숨김 값) / 로그아웃: 칸 없음 | `user`(`email`,`providers`), 로그인 방법 이름 `PROVIDER_LABEL`, 더할 수 있는 방법 `OAUTH_PROVIDERS`(없는 것만), `profiles.display_name`(`profileLoadFailed`면 오류 안내), `plans`(`id`,`title`,`is_public`,`updated_at` 최근 30건, `formatKst`. 못 읽으면 `plansLoadFailed` 안내, 없으면 「아직 저장한 기획안이 없어요」), `msg` 안내 키(`linked`,`unlinked`,`password_set`,`link_failed`,`link_disabled`,`link_none`,`unlink_failed`,`unlink_last`, 문구는 `app/mypage/page.tsx`의 `MESSAGES`). `updateDisplayName` 결과는 `errors.displayName`,`message`,`values.displayName`,`saved` | 기획안 `/planner?plan=<id>`, 새 기획안 `/planner`, 이메일 로그인 추가 `/forgot-password?email=`(이메일 방법이 없을 때), 탈퇴 `/mypage/withdraw`. 연결/해제는 안 됨(수동 연결 꺼짐) |
| 회원 탈퇴 | `/mypage/withdraw` | 예 | 화면 열림, **탈퇴 실행은 안 됨**(0003) | `withdrawAccount` | `agree`(체크), `phrase`(「탈퇴합니다」 입력) | `WithdrawState.error` | 그만두기 `/mypage`, 성공하면 `/withdrawn` |
| 탈퇴 완료 | `/withdrawn` | 아니요 | 열림 | 없음 | 없음 | 없음 | 「홈으로」`/` |

## 기획안

| 화면 | 주소 | 로그인 필요 | 지금 DB | 부르는 처리 함수 | 입력 칸 이름 | 화면에 받는 데이터 | 이동 |
|---|---|---|---|---|---|---|---|
| 기획안 | `/planner`, `/planner?plan=<id>` | 쓰기는 아니요(이 기기 브라우저 `localStorage`에 자동 보관), 서버 저장·PDF·메일은 예. 로그인 안 하고 `?plan=`이면 `/login?next=`로 이동 | 쓰기·PDF 열림, **저장·이력·공개·메일은 안 됨**(0004) | `savePlan(planId, draft)`, `getRevision(planId, revisionId)`, `updateRevision(planId, revisionId, draft)`, `deleteRevision(planId, revisionId)`, `deletePlan(planId)`, `setPlanPublic(planId, makePublic, draft)`, `downloadPlanPdf(draft)`, `mailPlanPdf(draft)` | 폼이 아니라 `draft` 객체(`PlanDraft`: `title`, `slots[]`, `checks`, `edited`). 질문·검사 문구는 `components/planner/questions.ts` | `PlannerEditor` props: `loggedIn`, `displayName`(`profiles.display_name`, 못 읽으면 빈 글자), `panel`(`PlanPanel`: `plan{id,isPublic,publishedAt}`, `revisions[{id,createdAt,preview,edited}]`, `latest`). 로그인 안 하면 `loggedIn=false`, `panel=null`. 내 기획안이 아니거나 없는 번호는 404. 처리 함수는 `{ok:true,…}`/`{ok:false,error,needLogin?}`를 돌려줌 | 로그인 `/login?next=/planner`, 가입 `/signup?next=/planner`, 기획안 삭제 뒤 `/mypage`. 이메일이 없거나 확인 전이면 `/auth/add-email?next=`로 이동 |

**기획안 화면 구조 변경 (2026-11-07, 별뜨리님 지시)** — 처리 함수 이름·인자·반환 모양은 그대로이고, 화면 쪽만 이렇게 바뀐다.
- 「임시저장」이라는 말을 없애고 단추·안내·이력 이름을 「저장」으로 쓴다(`savePlan` 이름은 그대로). 서버 오류 문구(`app/actions/plans.ts`의 「임시저장은 … 100건까지」)는 서버 파일이라 별뜨리님 승인 전에는 그대로 둔다.
- 세 단계: **01 로그라인**(쓰기·「저장」·「저장 이력」은 이 단계 위쪽), **02 모아 보기**(저장한 내용 보기, 「PDF 내려받기」「메일로 받기」, 「포트폴리오 작성하기」), **03 편집**(내용이 정해지기 전까지 탭만 있고 눌리지 않음). 「저장」을 누르면 02로 넘어간다. PDF·메일·올리기는 01에서 없앤다.
- 로그인 여부는 화면이 열릴 때의 `loggedIn` 값으로 먼저 막지 않는다. 저장·PDF·메일은 항상 처리 함수를 부르고, 결과가 `needLogin`일 때만 안내를 띄운다. 성공하면 화면의 로그인 상태를 맞춘다. 로그인하지 않은 채로 「저장」을 누르면 이 브라우저(`localStorage`)에만 저장하고 「로그인하지 않아 이 브라우저에만 임시로 저장돼요」를 띄운 뒤 02로 넘어간다.
- `PlannerEditor` props 추가: `initialStep`(1 또는 2, 주소 `?step=`; 기획안 번호가 없거나 내 기획안이 아니면 1). 02 주소는 `/planner?plan=<id>&step=2`.
- 7번(제안 문장): 「아클링스 제안 문장으로 되돌리기」「제안 문장을 가져와서 고치기」 두 단추를 없애고, 글칸 아래에 「제안 문장」 카드와 「이 문장으로 바꾸기」(바꾸기 전 글은 되돌리기·「바꾸기 전 내 글 되살리기」로 남음)를 둔다. 평가(LLM 호출) 자리는 코드에 주석으로만 비워 두고 화면에는 단추를 두지 않는다.

기획안 화면은 한 부품(`planner-editor.tsx`)이 처리 함수를 직접 부른다. 디자인을 새로 만들 때도 이 호출 모양(인자 순서, 반환값)을 그대로 쓴다. `useUndo`(`use-undo.ts`)와 `localStorage` 키(`arklings-planner-draft…`)도 유지한다.

## 포트폴리오

| 화면 | 주소 | 로그인 필요 | 지금 DB | 부르는 처리 함수 | 입력 칸 이름 | 화면에 받는 데이터 | 이동 |
|---|---|---|---|---|---|---|---|
| 포트폴리오 목록 | `/portfolio?page=` | 아니요 | **안 됨**(0007, 서버 오류) | 없음(읽기만: `listPortfolio(page)`) | 없음 | `cards[]`(`PortfolioCard`: `id`, `title`, `logline`, `authorName`, `publishedAt`), `total`, 쪽 수(`PORTFOLIO_PAGE_SIZE`=10으로 계산). 시각은 `formatKstDate`(「게시일」). 세 가지 상태: 하나도 없음(`total=0`), 쪽 번호가 너무 큼(`cards`가 비고 `total>0`: 「이 쪽에는 기획안이 없어요」), 목록 | 카드 `/portfolio/<id>`, 비었을 때 「기획안 만들기」 `/planner`, 너무 큰 쪽 「첫 쪽으로」 `/portfolio`, 이전·다음 `/portfolio?page=<n>`(1쪽은 `/portfolio`) |
| 포트폴리오 상세 | `/portfolio/<id>` | 아니요 | **안 됨**(0007) | 없음(읽기만: `getPortfolio(id)`) | 없음 | `PortfolioDetail`(위 카드 값 + `content`: `sections[{id,label,text}]`, `answers[{label,text}]`). 없는 번호·비공개·UUID가 아닌 값은 404(`app/portfolio/not-found.tsx`) | 「← 포트폴리오」`/portfolio`, 「이 기획안에 협업 신청」 `/collab/new?plan=<id>`, 링크 복사(`CopyLinkButton`) |

작성자 주인 번호는 화면·주소·화면 소스 어디에도 내지 않는다.

## 협업 신청

| 화면 | 주소 | 로그인 필요 | 지금 DB | 부르는 처리 함수 | 입력 칸 이름 | 화면에 받는 데이터 | 이동 |
|---|---|---|---|---|---|---|---|
| 협업 신청 | `/collab/new` | 아니요 | 폼 열림, **보내기는 안 됨**(0003) | `createCollab` | `extra_note`(숨은 봇 방지 칸, 비워 둠), `applicant_name`, `contact`, `sns_handle`, `source_work_id`(선택), `roles`(체크, 여러 개: video·script·art_director·history_advisor·producer·other), `idea`, `portfolio_url`, `attachment`(파일 pdf/jpg/png 4MB), `consent`(체크) | `CollabForm` props: `action=createCollab`, `works[]`(`source_works`의 `id`,`title`), `cancelHref="/"`. `FormState`(`errors`(칸 이름별),`message`,`values`(칸 이름별 글자, `roles`는 쉼표로 이은 한 글자)) | 성공하면 `/collab/done`(`extra_note`에 글자가 있어도 `/collab/done`), 취소 `/` |
| 기획안으로 협업 신청 | `/collab/new?plan=<id>` | 아니요 | **안 됨**(0007) | `createCollab` | 위와 같음 + `plan_id`(숨김). **작품 고르는 칸(`source_work_id`) 대신** 기획안 제목과 「○○님께 전달됩니다」 | `CollabForm` props: `action=createCollab`, `works=[]`, `cancelHref="/portfolio/<id>"`, `plan={id,title,recipientName}`(`getPortfolio(id)`의 `id`,`title`,`authorName`). `?plan=`이 있는데 UUID가 아니거나 공개가 아니면 「신청할 수 없는 기획안이에요」 | 취소 `/portfolio/<id>`, 안내 화면의 「포트폴리오 둘러보기」 `/portfolio` |
| 접수 안내 | `/collab/done` | 아니요 | 열림 | 없음 | 없음 | 없음 | 「홈으로」`/` |
| 받은 협업 신청 목록 | `/collab?status=&page=&deleted=` | 예 | **안 됨**(0003) | 없음(읽기만) | 없음(상태 필터는 주소 값) | `collab_requests`(`CollabRequest` 전체 + `source_works.title`, `plans.title`)의 `rows`, `total`, 쪽 수(`PAGE_SIZE`=10). 항목에 보이는 것: `applicant_name`, 기획안 제목 또는 작품 제목(없으면 「전체 협업 제안」), `roles`, `status`(`StatusBadge`). `deleted`가 있으면 「삭제되었습니다.」 | 항목 `/collab/<id>`, 필터 `/collab?status=<상태>`, 이전·다음 `/collab?…page=<n>` |
| 받은 신청 상세 | `/collab/<id>?saved=updated` | 예 | **안 됨**(0003) | `deleteCollab(id)`(삭제 버튼) | 칸 없음(삭제 확인) | `CollabRequest` 전체, 첨부 5분짜리 임시 주소(서버가 만든 `fileUrl`), `ROLES`, `STATUSES`, `saved`(`updated`면 「수정 내용이 저장되었습니다.」). 받는 사람이 아니면 404 | 「← 목록으로」`/collab`, 「수정」`/collab/<id>/edit`, 삭제하면 `/collab?deleted=1` |
| 받은 신청 수정 | `/collab/<id>/edit` | 예 | **안 됨**(0003) | `updateCollab(id, …)` | 신청 폼과 같음 + `status`(선택), `remove_attachment`(체크). `plan_id`·`extra_note`는 없음 | `CollabForm` props: `action=updateCollab.bind(null, id)`, `works[]`, `initial`(`CollabRequest`), `cancelHref="/collab/<id>"`, `FormState`. 받는 사람이 아니거나 없는 번호는 404 | 취소 `/collab/<id>`, 성공하면 `/collab/<id>?saved=updated` |

## 그 밖의 화면·길

| 화면 | 주소 | 로그인 필요 | 부르는 처리 함수 | 받는 데이터 / 비고 |
|---|---|---|---|---|
| 개인정보처리방침 | `/privacy` | 아니요 | 없음 | `CONSENT_ITEMS`, `CONSENT_NOTES`, `CONSENT_PLACEHOLDERS`(`lib/consent.ts`). 가입·협업 신청의 동의 문구와 같은 글 |
| 옛 주소 | `/planner.html`, `/apply`, `/collab/gate` | - | 없음 | `next.config.ts`·`app/collab/gate`가 이동시킴 |
| 로그인 상태 확인 | `/api/session` | - | 없음(읽기만) | 랜딩(`public/landing.html`)만 부른다. 로그인한 본인에게만 `loggedIn`, `isAdmin`, `newCount`, `notices[]`(`id`,`text`,`when`; 글은 `lib/nav-notices.ts` 한 곳)를 주고, 로그아웃이면 `{loggedIn:false}`만 준다 |
| 홈 상단 아이콘 (2026-11-11 별뜨리님 지시) | `public/landing.html` | 로그인: ＋·사람·종 모두 마우스를 올리면 드롭다운(＋=크리에이터, 사람=상단 메뉴와 같은 항목+로그아웃, 종=알림 목록). 상단 「기획안 만들기」 버튼은 숨김. 로그아웃: ＋·종·알림 없음, 사람=로그인·회원가입, 「기획안 만들기」 보임 | 없음 | 로그아웃은 `POST /auth/signout`(`app/auth/signout/route.ts`, 같은 사이트에서 온 요청만 처리하고 이 기기만 로그아웃한 뒤 `/`로) | 위 상태 확인 값 | `/api/session` |
| 정리 작업 | `/api/cron/cleanup` | 비밀값 | 없음 | 화면 없음 |
| 인증 돌아오는 길 | `/auth/callback`, `/auth/confirm` | - | 없음 | 화면 없음. 만지지 않는다 |

## 크리에이터 (2026-11-07 줄 추가·5·6단계 반영, `dev` ebde7b4 기준 · DB는 0009 실행 완료)

읽기는 `lib/creators.ts` 한 곳이고 DB의 공개용 보기 4개(`creators_public`, `creator_channels_public`, `creator_works_public`, `creator_blocks_public`)에서만 읽는다. 주인 번호·이메일은 화면·주소·화면 소스 어디에도 내지 않는다. 파일(이미지·PDF)은 비공개 보관함 `creator-works`에 있고 보여 줄 때만 짧은 임시 주소(10분)를 만든다. 쓰기는 모두 `app/actions/creators.ts`의 Server Action이며 맨 위에서 로그인·이메일 확인을 다시 하고, 로그인한 본인 연결(`createAuthClient`)과 RLS로 실행한다. 글자 수·개수 규칙은 `lib/creator-rules.ts` 한 곳.

| 화면 | 주소 | 로그인 필요 | 부르는 처리 함수 | 입력 칸 / 인자 | 화면에 받는 데이터 | 이동 |
|---|---|---|---|---|---|---|
| 크리에이터 목록 | `/creators?q=&role=&genre=&form=&open=&page=` | 아니요 | 없음(읽기만: `listCreators(filter, page)`) | 주소 값 `q`(30자), `role`(역할 하나), `genre`(장르 하나), `form`(long·short), `open`(1), `page` | `cards[]`(`CreatorCard`와 같은 값: `handle`, `name`, `roles`, `bio`(앞부분), `planCount`(공개 작품 수), `openToCollab`, `genres`, `forms`, `latest`(없을 수 있음), `hero`, `heroSrc`(임시 주소)), `total`, 쪽 수(`CREATOR_PAGE_SIZE`). 공개 프로필만, 공개한 작품이 1건 이상인 크리에이터만 나온다(별뜨리님 결정 2026-11-07, 프로필만으로는 등록되지 않음) | 카드 `/creators/<handle>`, 협업 신청 `/collab/new?creator=<handle>`(0010 뒤에 열림), 비었을 때 「기획안 만들기」 `/planner`·「크리에이터 프로필 만들기」 `/mypage` |
| 크리에이터 프로필 | `/creators/<handle>` (작품 창: `?work=<작품 번호>`) | 아니요 (본인은 비공개도 봄) | 없음(읽기만: `getCreator(handle)`, `listCreatorWorks(handle)`, `getWork(id)`) | 없음 | 프로필(`handle`, `name`, `roles`, `bio`, `channels[]`, `openToCollab`, `hero`·`heroSrc`), 작품 카드 `WorkCard[]`(`id`, `title`, `logline`, `roles`, `genres`, `kind`, `form`, `publishedAt`), 작품 상세(`WorkDetailData`: 위 값 + 순서대로 `blocks[]` 글·이미지·영상·문서, 파일은 임시 주소). 공개가 아니고 본인도 아니면 404. 본인이 비공개 프로필을 열면 「비공개 상태입니다」 표시와 협업 신청 버튼 숨김(D13) | 작품 창 닫기 `/creators/<handle>`, 「이 작품에 협업 신청」·「이 크리에이터에게 협업 신청」은 0010 뒤에 `/collab/new?…` |
| 작품 공유 주소 | `/portfolio/<작품 번호>` | 아니요 | 없음(읽기만: `getWork(id)`) | 없음 | 위 작품 상세. 공개가 아니면 404 | 「프로필 보기」 `/creators/<handle>` (D29) |
| 마이페이지 · 크리에이터 등록 구역 | `/mypage` 안 | 예 | `saveCreatorProfile`, `setProfilePublic`, `checkHandle` | `handle`, `roles`(여러 개), `bio`(소개 글 500자, 선택), `channels`(이름 20자·https 주소, 5개까지), `openToCollab`, `isPublic` | 내 프로필·채널(로그인한 본인 연결로 읽음). 결과 `{ok:true, created, handle}` / `{ok:false, error, fieldErrors?}` | 내 프로필 주소 `/creators/<handle>` |
| 마이페이지 · 포트폴리오 등록 구역 | `/mypage` 안 | 예 | `createWork`, `updateWork`, `deleteWork`, `setWorkPublic`, `addTextBlock`, `updateTextBlock`, `addVideoBlock`, `prepareFileUpload`→(브라우저가 보관함에 직접 올림)→`finishFileUpload`, `moveBlock`, `reorderBlocks`, `deleteBlock` | 작품: `title`(60자), `roles`, `genres`, `kind`, `form`, `logline`(띄어쓰기 뺀 200자), `planId`. 요소: 글 5000자, 유튜브 주소, 이미지 JPG·PNG·WEBP 5MB, PDF 10MB, 사람당 합계 20MB, 작품 12개, 작품당 요소 20개 | 내 작품·요소(본인 연결로 읽음), 용량·개수 | 작품 창은 위와 같음 |
| 기획안 화면 · 포트폴리오 작성하기 | `/planner?plan=<id>&step=2` | 예 | `startWorkFromPlan(planId, draft)`(2026-11-07 별뜨리님 지시: 기획안 화면에서 바로 올리지 않는다. 그 기획안이 붙은 작품을 비공개로 만들고(제목·로그라인은 기획안에서, 역할은 「대본」을 먼저 골라 둠) 마이페이지 포트폴리오 등록으로 넘어가 마저 쓴 뒤 거기서 올린다. 이미 있으면 그 작품 번호만 돌려줌. 프로필이 없으면 `needProfile`) | 없음(입력은 마이페이지에서) | `PlannerEditor` props `workId`, `workPublic`(이전의 `creatorProfile`은 없앰) | 「포트폴리오 작성하기」→`/mypage?work=<작품 번호>#mp-portfolio`(그 작품 편집 칸이 열림), 프로필이 없으면 `/mypage?msg=need_profile#mp-creator`, 올라가 있으면 「포트폴리오에서 보기」 `/portfolio/<작품 번호>`. 이전의 `publishPlanAsWork`·`unpublishPlanWork`는 없앰(내리기는 마이페이지 작품에서) |
| 옛 포트폴리오 목록 | `/portfolio` | 아니요 | 없음 | 없음 | 없음 | `/creators`로 이동(D29로 작품 단위가 됨) |

| 독립 포트폴리오 등록(시안 01) | `/portfolio/new?work=<작품 번호>` | 예 (이메일 확인까지) | `saveCreatorProfile`·`checkHandle`(프로필이 없을 때만 「프로필 등록」 단계), `createWork`·`updateWork`·`deleteWork`·`setWorkPublic`, 요소 동작은 마이페이지와 같음 | 마이페이지 「포트폴리오 등록」과 같은 칸 | 내 프로필·작품·용량(`loadMyCreator`), 닉네임. 오른쪽 「포트폴리오 화면에 보일 카드」는 편집 칸 값(제목·로그라인·장르·역할·맨 위 이미지/영상)으로 바로 바뀐다 | 단계 칩 「프로필 등록」→`/mypage#mp-creator` |
| 마이페이지 = 기본 정보 화면(시안 12, D39·D42) | `/mypage` | 예 | 기존 처리 그대로: `updateDisplayName`(`displayName`)·`startLinkIdentity`·`unlinkProvider`·`signOut` | 닉네임, 로그인 방법, 이메일 | 맨 위 띠의 제목은 「마이페이지」, 칩 네 개(기본 정보·프로필 등록·포트폴리오 등록·협업 신청)가 각각 `/mypage`·`/portfolio/new?step=profile`·`/portfolio/new`·`/mypage/collab`으로 이어진다. 이 화면에는 기본 정보 카드만 있다 |
| 협업 신청 화면(시안 13, D39) | `/mypage/collab` | 예 | 새 처리 함수 없음. 로그인한 본인 권한(RLS)으로 `collab_requests`를 읽는다(받은 신청 최근 10건, 보낸 신청 20건) | 신청자 이름, 대상(`collabTargetOf`), 역할, 접수일, 상태, 답장 | 받은 줄의 「열기」→`/collab/<번호>`, 「전체 보기」→`/collab`. 상태 태그는 `components/status-badge.tsx` 한 곳의 색(D40·D41). 상단 메뉴 사람 아이콘에 「협업 신청」 항목(→이 화면) |
| 보낸 협업 신청 상세(별뜨리님 추가 지시, 2026-11-10) | `/mypage/collab/<신청 번호>` | 예 (이메일 확인까지) | 새 처리 함수 없음. 보기만(수정·삭제·상태 바꾸기·답장 칸 없음). 로그인한 본인 연결(`createAuthClient`)로 `collab_requests`를 `applicant_id = 내 번호`로 읽는다(RLS가 한 번 더 막음). 남의 신청·없는 번호·번호 모양이 아님 → 404 | 신청 대상(`collabTargetOf`), 역할, 아이디어, 작업 링크, 첨부 **파일 이름만**(내려받기 링크 없음), 신청일, 상태 태그, 받은 답장(`collab_replies`: 날짜·수락/거절·글) | 협업 신청 화면 「보낸 협업 신청」 줄의 「열기」로 온다. 「← 협업 신청」은 `/mypage/collab` |
| 등록 단계 칩 연결 + 프로필 등록 화면(시안 01 B, 2026-11-09 별뜨리님 지시) | `/portfolio/new?step=profile` (이미 프로필이 있어도 열린다) | 예 (이메일 확인까지) | 새 처리 함수 없음. 기존 `saveCreatorProfile`·`checkHandle`·대표 파일 올리기(`prepareHeroUpload`·`finishHeroUpload`·`removeHero`)를 그대로 쓴다 | 위와 같음(프로필 칸 이름 그대로) | 단계 칩은 모두 누를 수 있다: 로그인·가입·이메일 확인 → `/mypage#mp-basic`, 프로필 등록 → `/portfolio/new?step=profile`, 포트폴리오 등록 → `/portfolio/new`(프로필이 있을 때만). 상단 메뉴 사람 아이콘의 「프로필 등록」도 `/portfolio/new?step=profile`로 간다 |
| 마이페이지 이동 줄 연결(2026-11-09 별뜨리님 지시: 옛 화면에 구역만 덧붙이지 않는다) | `/mypage` | 예 | 새 처리 함수 없음 | 없음 | 이동 줄 탭 「크리에이터」→`/portfolio/new?step=profile`, 「포트폴리오」→`/portfolio/new`로 간다. `/mypage`에는 옛 「크리에이터 등록」·「포트폴리오 등록」 구역을 그리지 않고 「기본 정보」·「협업 신청」만 남는다(이 둘은 맞출 시안이 아직 없다) |
| 마이페이지 · 포트폴리오 등록 구역(접은 목록, 시안 02·07) | `/mypage` 안 | 예 | `setWorkPublic`(스위치), `deleteWork`(삭제 확인 창), **`reorderWorks(orderedIds)`**(손잡이, 2026-11-09 추가: 내 작품 번호 전체를 원하는 순서로 받아 `sort_order` 저장, 번호가 모자라거나 남의 것이면 거절), 맨 윗줄 「새 포트폴리오 등록」과 「수정」은 편집 칸(`createWork`·`updateWork`…)을 펼침 | 없음 | 내 작품(`MyWork`에 `updatedAt` 추가), 「대표」 칸은 작품 안 맨 위 이미지·영상(없으면 로그라인, `representativeOf`). 「내 기획안」 목록은 이 구역 화면에서 뺐다(코드는 남김) | 작품 편집 `?work=` |
| 크리에이터 프로필(작품별 섹션, 시안 03·08) | `/creators/<handle>` | 아니요 | 본인에게만: `setWorkPublic`(스위치), `reorderWorks`(손잡이) | 없음 | 작품 카드에 `media`(작품 안 이미지·영상, 공개 작품은 `loadWorkMedia`, 본인은 내 요소)와 `isPublic`. 본인이 열면 비공개 작품도 흐리게 보이고 「프로필 편집」 `/mypage#mp-creator`·「포트폴리오 등록」 `/portfolio/new` 버튼이 붙는다 | 작품 `/portfolio/<작품 번호>` |

| 협업 신청 · 크리에이터·작품으로 (2026-11-09, 0010 연결) | `/collab/new?creator=<공개 주소>` / `/collab/new?work=<작품 번호>` (둘 중 하나만, `plan`과 함께 쓰지 않음) | 아니요 | `createCollab`(**기존 함수 그대로, 숨은 칸만 둘 더함**: `creator_handle`, `work_id`. 받는 사람 번호는 화면이 보내지 않는다) | 기존 칸 + 숨은 칸 `creator_handle` 또는 `work_id` | 대상 이름(`getCreator`·`getWork`)과 「○○님께 전달됩니다」. 공개가 아니거나 협업 신청을 안 받는 중이거나 지워진 대상은 「신청할 수 없는 …」 안내. 서버가 대상의 주인을 찾아 받는 사람(`recipient_kind=user`, `recipient_id`)을 정하고, DB(0010 `collab_requests_apply_creator`)가 저장 순간에 한 번 더 정한다 | 접수 `/collab/done`, 취소 `/creators/<공개 주소>`·`/portfolio/<작품 번호>` |
| 협업 신청 버튼 3곳 | 크리에이터 목록 카드 「협업 신청」→`/collab/new?creator=<공개 주소>`, 프로필 「이 크리에이터에게 협업 신청」→`/collab/new?creator=<공개 주소>`, 작품 창 「이 작품에 협업 신청」→`/collab/new?work=<작품 번호>` | 아니요 | 없음 | 없음 | 협업 신청을 받는 중인 크리에이터에게만 보인다. 본인 프로필·비공개 미리 보기에서는 숨김 | 위 협업 신청 화면 |
| 마이페이지·등록 화면의 요소 세부 종류 (0012) | `/mypage`, `/portfolio/new` 안 | 예 | `addTextBlock(workId, body, subKind?)`, `addVideoBlock(workId, url, subKind?)`, `finishFileUpload(workId, {path, kind, name, subKind?})`(**끝에 선택 인자만 더함**), **`setBlockSubKind(blockId, subKind\|null)`**(새 함수) | 영상 칩: 티저·예고편·선공개·파일럿·피치 영상. 글·문서 칩: 시놉시스·트리트먼트·아웃라인·시리즈 바이블·파일럿·피치 문서(시안 01의 글자 그대로, `lib/creator-rules.ts`의 `VIDEO_SUBKINDS`·`DOC_SUBKINDS`). 이미지는 없음 | 요소의 `sub`. 접은 목록 「대표」 칸: 영상은 「티저 영상」처럼, 이미지는 「컨셉 이미지」, 없으면 「로그라인」 | `supabase/migrations/0012_block_sub_kind.sql`을 실행한 뒤 저장된다. 실행 전에는 칩 없이 저장은 되고 칩을 고르면 안내가 나온다 |

| 로그라인을 옮기는 작품 편집 (D35-2, 0013) | `/mypage`·`/portfolio/new` 안, 공개 작품 창 `/portfolio/<작품 번호>` | 예(편집), 아니요(작품 창) | **`reorderWorkItems(workId, items)`**(새 함수. `items`는 이 작품의 요소 번호 전부와 글자 「logline」 하나를 원하는 순서대로 담은 목록. 서버가 요소 순서(`position`)와 로그라인 위치(`logline_position` = 로그라인 앞 요소 개수)를 함께 저장, 번호가 모자라거나 남의 것이면 거절). 기존 `moveBlock`·`reorderBlocks`는 그대로 두되 화면은 이제 쓰지 않는다 | 요소 칸 + 로그라인 블록(손잡이 ⠿·(＋)·↑↓, 지울 수 없음) | `MyWork.loglinePosition`, 공개 작품 `WorkDetail.loglinePosition`. 맨 위에 놓인 것이 「대표」(접은 목록 「대표」 칸: 로그라인이면 「로그라인」, 영상이면 「티저 영상」처럼, 이미지면 「컨셉 이미지」, 글·문서면 고른 종류 또는 「문서」) | `supabase/migrations/0013_logline_position.sql` 실행 뒤 저장된다. 실행 전에는 로그라인 위치가 0(맨 위)으로 읽히고 옮기기를 저장하면 안내가 나온다 |

| 마이페이지 · 크리에이터 등록 · 대표 이미지·영상 올리기 (2026-11-09) | `/mypage` 안 | 예(이메일 확인까지, 프로필이 있어야 올릴 수 있음. 프로필을 만들 때 골라 두면 저장 직후 올린다) | **`prepareHeroUpload({kind, type, size})`**(서버가 로그인·이메일 확인·프로필·형식·크기·합계 20MB를 먼저 보고 보관함에 직접 올릴 1회용 자리 `{path, token}`를 준다) → 브라우저가 `creator-works`에 직접 올림 → **`finishHeroUpload({path, kind, name})`**(서버가 올라온 실제 파일의 크기·형식을 다시 보고 프로필에 걸고, 맞지 않으면 파일을 지운다. 이전 대표 파일은 지움), **`removeHero()`**(지우기) | 파일 하나: 이미지 JPG·PNG·WEBP 5MB 이하 / 영상 MP4(H.264) 10MB 이하(가로 1280×720·15~30초·AAC는 안내만, 서버는 형식·크기만 확인). 영상을 고르면 「영상 변환 프롬프트 복사」 | `MyProfile.hero`(`kind`, `bytes`, 임시 주소 `src`). 파일 합계 20MB에 **대표 파일도 센다**(마이페이지 「파일 n / 20MB」). 공개 프로필의 대표는 공개 화면에서 `lib/creators.ts`가 임시 주소(10분)로 보여 준다 | `supabase/migrations/0014_hero_quota.sql`을 실행하면 DB도 같은 한도를 막는다(실행하지 않아도 서버 동작이 먼저 막는다) |

| 작품 영상 요소의 MP4 파일 첨부 (2026-11-09 아키텍터 결정, D18 개정) | `/mypage`·`/portfolio/new` 안의 작품 편집 칸, 공개 작품 창·프로필 섹션에서 재생 | 예(편집) | 기존 `prepareFileUpload(workId, {kind, type, size})` → 브라우저가 `creator-works`에 직접 올림 → 기존 `finishFileUpload(workId, {path, kind, name, subKind?})`. **`kind`에 「video」가 늘어난 것뿐이고 함수 이름·인자 모양은 그대로다.** 서버가 맨 위에서 로그인·이메일 확인을 다시 하고 작품 주인·요소 20개·합계 20MB·형식(MP4)·크기(10MB)를 먼저 본 뒤에만 올리기 자리를 주고, 올라온 실제 파일을 다시 검사해 영상 요소로 만들며 안 맞으면 파일을 지운다 | 영상 요소 칸에 유튜브 주소 입력과 함께 「영상 파일 첨부 · MP4(H.264) · 10MB 이하 · 가로 1280×720(16:9) · 15~30초 · 소리는 AAC」, 「영상 변환 프롬프트 복사」(글은 `components/mypage/hero-guide.ts` 한 곳), 「파일 고르기」. 유튜브 주소와 파일은 한 요소에 하나만 | 영상 요소(`kind=video`)는 `youtubeId` 또는 파일(`src`·`fileName`·`fileBytes`)을 가진다. 파일 영상은 재생 화면(`<video controls>`)으로 보이고 크리에이터당 파일 합계 20MB에 센다. 목록 카드의 그림(유튜브 대표 그림)은 파일 영상이 맨 위일 때 걸지 않는다 | `supabase/migrations/0015_work_video_file.sql`을 실행해야 저장된다(실행 전에는 올리면 「데이터베이스 준비(0015)가 필요해요」 안내) |

처리 함수 결과 모양: `{ ok: true, …값 } | { ok: false, error, needLogin?, fieldErrors? }` (기획안 동작과 같은 모양).

**코드 전에 보고한 것 (2026-11-07):**

1. 파일 올리기는 Server Action으로 받지 않는다. `next.config.ts`의 요청 크기 한도가 4.5MB이고 Vercel도 4.5MB라서 5MB 이미지·10MB PDF가 통과하지 못한다. 그래서 `prepareFileUpload`가 올릴 자리(1회용 주소)를 주고, 브라우저가 보관함에 직접 올리고, `finishFileUpload`가 서버에서 크기·파일 앞 글자·용량을 다시 검사한 뒤에 요소를 만든다. 통과하지 못하면 올린 파일을 지운다.
2. 기획안 화면의 「포트폴리오에 올리기」(`setPlanPublic`)와 `/portfolio`·`/portfolio/<id>`(`listPortfolio`·`getPortfolio`)는 기획안 단위로 만들어져 있어서 D29(작품 단위)로 바꾸려면 호출 모양이 바뀐다. 별뜨리님 확인 전에는 고치지 않는다.
3. D36은 확정(안 3): 접기는 편집 화면 정리일 뿐이라 저장한 요소는 접어도 남에게 보이고, 요소마다 공개 칸은 없다. 정해지지 않은 것은 하나: 대표 이미지·영상이 사람당 20MB에 드는지. DB의 20MB 검사(0009)는 지금 작품 요소의 이미지·PDF만 센다. 프로필 대표 파일 올리기는 정해질 때까지 만들지 않는다.

## 지난 판: 새 디자인 참고 시안 (위 「크리에이터」 줄이 대신한다)

별뜨리님이 보여 주신 Figma 시안 「크리에이터 포트폴리오 탐색」(Desktop 1440 / Mobile 375)과 「크리에이터 프로필」은 **지금 코드에 없는 화면**이다. 코드에 있는 비슷한 화면은 `/portfolio`(기획안 목록)뿐이고, 크리에이터·프로필 화면의 처리 함수·데이터는 아직 없다. 이 화면들을 만들려면 먼저 어떤 데이터를 쓸지 정하고 이 표에 줄을 더해 승인받는다. 랜딩과 시안이 다르면 랜딩을 따른다.


채널 링크 저장(`saveCreatorProfile`·`saveChannels`)은 DB 함수 `replace_creator_channels`(`0011_creator_channels_replace.sql`, 사용자가 실행)를 한 번 불러 한 트랜잭션으로 바꾼다. 0011을 실행하기 전에는 채널 링크 저장이 실패한다.
| 운영자 · 협업 신청 현황 (2026-11-11 별뜨리님 지시) | `/admin` | 예 (이메일 확인 + 운영자 표시 `admins`가 있는 계정만. 아니면 404) | **`adminDeleteLog(requestId)`**(새 함수. 맨 위에서 로그인·이메일 확인·운영자 표시를 다시 확인. 아클링스 앞 신청은 실제 신청·첨부까지 지우고 목록에서도 치움, 남에게 온 신청은 운영자 목록에서만 치움). 조건·정렬은 처리 함수 없이 주소 값(GET)으로 | 필터 칸: `kind`, `recipient`, `status`, `role`, `target`, `period`, `reply`, `stale`, `q` / 숨김 `sort`, `dir` / 쪽 `page` | `collab_log`(0016)만 읽는다: 접수 시각·받는 사람·대상·역할·상태·상태 바뀐 시각·답장 수·신청자 이름. 내용·연락처·첨부는 없다. 지표(신청 수·상태 비율·수락률·첫 응답 시간·3일 넘게 접수·주별·받는 사람별 처리율)는 목록에서 치운 줄도 센다. 표 머리글(접수 시각·받는 사람·대상·상태·상태 바뀐 시각·답장·신청자)을 누르면 오름차순·내림차순 정렬 | 신청자 이름(아클링스 앞·미삭제)→`/collab/<번호>`. `supabase/migrations/0016_admin_collab_log.sql`을 실행해야 보인다(실행 전에는 안내만) |

## 미션7-2 AI 기능 (2026-11-11, 계획 `docs/mission7-2-llm-plan.md`, 화면은 계획 세션의 시안 일곱 장)

두 화면을 실제 서버에 연결했다. 실제 주소는 `/library`와 `/planner`(로그라인 단계 안)이고, `/dev-preview/ai-evaluation`·`/dev-preview/library`는 같은 화면 부품(`components/ai/`)을 가짜 데이터로 보는 디자인 확인용 그대로다. 모델은 `AI_FAKE_MODEL=1`이면 가짜 모델(실제 사이트에서는 무시), 키와 모델 이름이 있으면 OpenAI다(아직 진짜 호출은 하지 않았다). **글자 수 상한(칸마다 200자·질문 300자)과 하루 횟수(임시 5번)의 숫자는 확정 전이고, 횟수와 크레딧 중 무엇으로 할지도 정해지지 않았다.** 그래서 횟수에 관한 화면 문구는 `components/ai/usage-text.ts` 한 곳에만 두었다. 값의 모양은 `components/ai/types.ts` 한 곳이다.

| 화면 | 주소 | 로그인 필요 | 지금 DB | 부르는 처리 함수 | 입력 칸 이름 | 화면에 받는 데이터 | 이동 |
|---|---|---|---|---|---|---|---|
| AI 평가 패널(기획안 로그라인 화면 안, 직접 고친 글 아래) | `/planner`(로그라인 단계). 가짜 데이터로 보는 곳은 `/dev-preview/ai-evaluation` | 평가를 누를 때 서버가 로그인·이메일 확인을 다시 한다. 로그아웃이면 「로그인 안 함」 카드가 나오고 화면 자체는 로그인 없이 열린다 | 0017·0018은 실행됨. 「오늘 남은 ○번」은 **0020**(`ai_use_remaining`)이 필요하고, 실행 전에는 그 줄이 보이지 않는다 | **`evaluateLogline(draft)`**(Server Action, `app/actions/ai.ts`). 인자는 기획안 화면이 들고 있는 `PlanDraft`(`title`, `slots[]`, `checks[]`, `edited`) 그대로. 결과 `{ok:true, slots[]} \| {ok:false, code, error, needLogin?}`. 평가 뒤 숫자는 **`getAiRemaining("evaluate_logline")`**로 새로 읽는다. 결과는 `plan_evaluations`에 본인 것으로 저장한다(`plan_id` 없이) | 폼이 아니라 `draft` 객체. 「평가 받기」 단추는 다섯 칸이 모두 채워져야 켜진다 | `PlannerEditor` props에 `evalRemaining`(서버가 읽은 오늘 남은 수, 없으면 null)이 늘었다. 연결 부품 `EvaluationSection`(props `draft`, `initialRemaining`)이 `EvaluationPanel`(props `view`(`EvalView`: `idle`·`loading`·`result`(`slots[]`: `label`, `status`(충족·보완 필요), `reason`, `fix`)·`error`(`reason`: `login`·`input`·`limit`·`auth`·`busy`·`retry`·`schema`)), `filled[]`, `answers[]`, `remaining`, `onRun`)을 그린다 | 오류 카드의 「로그인하기」→`/login?next=/planner`. 평가는 제안이며 글·저장·공개를 바꾸지 않는다. 「다시 평가 받기」는 결과 맨 아래와 일시 오류 카드에 있다 |
| 라이브러리(질의응답) | `/library`. 가짜 데이터로 보는 곳은 `/dev-preview/library` | 목록은 아니요. 질문 칸은 예(이메일 확인까지, 로그인 전에는 잠긴 질문칸) | 0019(`library_wiki`)는 실행됨. 위키 예시 3개는 비공개라 공개로 켜기 전에는 목록이 비어 있다. 「오늘 남은 ○번」은 **0020** 필요 | 목록: 읽기만(`readPublicWiki`, `lib/wiki.ts`). 질문: **`POST /api/library/ask`**(Route Handler, `useChat`이 부른다. 몸체는 `messages`(사용자·도우미 글 조각만. `role: "system"`·다른 조각은 400)). 답이 끝나거나 실패하면 `getAiRemaining("library_ask")`로 숫자를 새로 읽는다 | 질문 글 하나(`question`, 300자 이내는 임시값) | `/library` 서버 화면이 `LibraryChat`(props `items[]`(`WikiItem`), `listError`, `loggedIn`, `loginHref`, `initialRemaining`)에 넘기고, 그것이 `LibraryQa`를 그린다. 서버가 메시지에 붙이는 부가 정보: `sources[]`(근거 자료 이름, 서버가 고른 항목에서 읽음), `noMatch`(자료 없음). 답을 쓰는 도중의 오류 글은 `answer_failed:종류`(auth·busy·retry·schema), 요청 단계 오류는 `{code, message}` 글이다. 위키를 읽지 못하면 「자료를 불러오지 못했어요」(시안에 없는 상태. 없다고 거짓 안내하지 않으려고 둠) | 「로그인하고 물어보기」→`/login?next=/library`(이메일 확인 전이면 `/auth/add-email?next=/library`). 끊기거나 실패하면 질문은 입력칸에 남고 「다시 묻기」가 같은 질문을 다시 보낸다. 「생성 중지」·「새 대화」 단추는 시안에 없어서 두지 않았다. 상단 메뉴 「라이브러리」→`/library`(앱 화면 `site-nav.tsx`의 가운데 메뉴·＋ 드롭다운·모바일 메뉴, 홈 `public/landing.html`의 같은 세 곳. 「라이브러리」 글자만 있던 곳은 모두 링크로 바꿨고 다른 메뉴 항목은 그대로) |

## 프로젝트 모집 (2026-11-23 아키텍터 지시 → 2026-11-26 DB 연결, 가지 `feature/projects-data`)

외주 매칭 「프로젝트」 화면이다. 0029~0033(2026-11-23 Supabase 실행 완료)을 그대로 쓴다. 표·함수·SQL 파일은 바꾸지 않는다.
- 공고 읽기는 DB 보기 `projects_public`(공고 + 모집 상태 + 지원자 수, 올린 운영자 번호·삭제 표시 없음)에서만 한다. 상태(모집 중·예정·마감)는 DB가 날짜와 `closed_at`으로 계산한다.
- 쓰기는 로그인한 본인의 권한(`createAuthClient`, RLS)으로만 한다. 서버 전용 열쇠는 쓰지 않는다. 새 Server Action은 맨 위에서 로그인·이메일 확인을 다시 확인하고, 운영자 동작은 `isAdminUser()`도 다시 확인한다(DB 함수·RLS가 한 번 더 막는다).
- 실제 사이트(`VERCEL_ENV === "production"`)에서는 `/projects` 아래 모든 화면(신규·지원·관리 포함)이 404다(`AGENTS.md` 「화면·기능을 덧붙일 때」 1·3번). `/mypage/applications`·`/mypage/bookmarks`·`/notifications`는 예시가 아니라 실제 표를 읽으므로 production에서도 열린다. `main`에 합칠 때 메뉴의 「프로젝트」를 어떻게 할지는 아키텍터가 정한다.
- DB에 칸이 없는 것은 화면에서 뺐다: 상세의 「작업 범위」·「일정 4단계」, 연결 작품의 소개·로그라인(제목만 보임, 「작품 보기」 없음), 대표 이미지(어두운 바탕만).
- 오류는 함수가 돌려주는 글자 코드(`not_logged_in`, `email_not_confirmed`, `no_creator_profile`, `project_not_found`, `project_closed`, `project_not_open`, `already_applied`, `motive_invalid`, `offer_invalid`, `period_invalid`, `portfolio_required`, `portfolio_invalid`, `not_admin`, `application_not_found`, `already_decided`, `already_closed`)를 한국어 안내로 바꿔 보인다.

| 화면 | 주소 | 로그인 필요 | 부르는 처리 함수 | 입력 칸 / 인자 | 화면에 받는 데이터 | 이동 |
|---|---|---|---|---|---|---|
| 프로젝트 목록 | `/projects?q=&role=&status=&reward=&sort=&page=` | 아니요 | 없음(읽기만: `listPublicProjects()` → `projects_public`. 검색 폼은 `GET`) | 주소 값 `q`(30자), `role`(역할 하나), `status`(open·soon·closed), `reward`(low·mid·high), `sort`(latest·deadline·reward), `page`(한 쪽 10개) | `Project[]`(`id`, `title`, `summary`, `status`, `source`(arklings·request), `roles`, `genres`, `rewardMin`·`rewardMax`(만 원, 둘 다 비면 「협의」), `deadline`, `opensAt`, `applicants`), `isAdmin`(`isAdminUser()`, 운영자에게만 「공고 올리기 ＋」), 내 북마크 번호들(로그인했을 때) | 카드 `/projects/<id>`, 운영자 「공고 올리기 ＋」 `/projects/new`. 읽지 못하면 오류 안내 |
| 프로젝트 지원 | `/projects/<id>/apply` | 예(이메일 확인까지, 아니면 `/login?next=`·`/auth/add-email?next=`) | **`applyToProject(prev, formData)`**(`app/actions/projects.ts`, 맨 위에서 로그인·이메일 확인을 다시 확인하고 DB 함수 `apply_to_project(p_project, p_work, p_motive, p_offer, p_period)`를 부른다) | `project_id`(숨김), `portfolio`(내 작품 하나, 필수), `motive`(지원 동기, 10~500자), `offer`(제안 보상 만 원, 선택), `period`(가능한 기간, 60자까지, 선택) | 프로젝트 한 건(모집 중이 아니면 안내), 내 작품 목록, 이미 지원했는지, 크리에이터 프로필 유무. 없는 번호는 404 | 성공 → `/mypage/applications`, 「취소」 `/projects/<id>`. 프로필이 없으면 `/portfolio/new?step=profile`, 작품이 없으면 `/portfolio/new` 안내 |
| 공고 올리기 | `/projects/new` | 예(운영자만: `isAdminUser()`, 아니면 404) | **`createProject(prev, formData)`**(맨 위에서 로그인·이메일 확인·운영자 확인, 표 `projects`에 로그인한 본인 권한으로 저장. DB 규칙(RLS)·검사가 한 번 더 막는다) | `title`(2~60자), `summary`(10~120자), `description`(3000자까지), `roles`(체크 여러 개, 1~6개), `genres`(체크, 선택), `reward_min`·`reward_max`(만 원, 둘 다 비우면 협의), `opens_on`·`deadline_on`(날짜), `work_starts_on`·`work_ends_on`(날짜, 선택), `source`(arklings·request), `source_work_id`(선택) | `source_works` 목록 | 성공 → `/projects/<새 공고 번호>`, 「취소」 `/projects` |
| 지원자 관리 | `/projects/<id>/manage` | 예(운영자만, 아니면 404) | **`acceptApplication`·`rejectApplication`·`closeProject`**(각각 DB 함수 `accept_application`·`reject_application`·`close_project`, 운영자 확인을 맨 위에서 다시 한다) | `application_id`(숨김)·`project_id`(숨김). 모든 처리는 확인 팝업 뒤에 한다 | 공고 한 건(상태·지원자 수), 지원 목록(지원자 공개 이름, 상태, 지원 동기, 제안 보상, 가능한 기간, 포트폴리오 작품: 공개 작품이면 제목·링크, 아니면 「비공개 작품」) | 처리 뒤 같은 화면(알림은 DB 함수가 만든다), 「← 공고로 돌아가기」 `/projects/<id>` |
| 내 지원 현황 | `/mypage/applications` | 예 | 없음(읽기만: 내 `project_applications`, RLS가 내 것만 돌려준다) | 없음 | 지원 목록(공고 제목, 상태 접수·수락·거절, 지원한 시각, 결정한 시각) | 공고 `/projects/<id>`. 비면 「아직 지원한 공고가 없어요」 + `/projects` |
| 내 북마크 | `/mypage/bookmarks` | 예 | **`toggleBookmark(projectId, on)`**(`project_bookmarks`에 로그인한 본인 권한으로 넣거나 지운다. 상세·목록의 북마크 버튼도 이것을 쓴다) | 없음 | 내 북마크 공고 카드들 | 공고 `/projects/<id>`. 비면 「북마크한 공고가 없어요」 |
| 알림 | `/notifications` | 예 | **`openNotification(formData)`**(그 알림을 읽음 처리 `mark_notifications_read([id])` 하고 이동), **`markAllNotificationsRead()`**(「모두 읽음」) | `notification_id`(숨김) | 내 알림 최근 50건(문구, 시각, 읽음 여부). RLS가 내 것만 돌려준다 | 누르면 알림의 이동 주소(같은 사이트 안 경로만). 「새 지원」 알림은 지원자 관리 `/projects/<id>/manage`로 간다 |
| 상단 종 아이콘 개수 | 상단 메뉴(`SiteHeader`)와 `/api/session` | 로그인했을 때 | 없음(읽기만) | 없음 | 개수 = 접수 상태 협업 신청 수(`countNewCollab`) + 읽지 않은 알림 수(`countUnreadNotifications`). 한쪽을 못 세면 0으로 보고, 둘 다 못 세면 개수를 숨긴다 | 종 아이콘 `/mypage/collab`, 펼침 목록의 「알림 보기」 `/notifications` |
| 작품(예시, 연결 끊김) | `/projects/works/<예시 작품 번호>` | 아니요 | 없음(읽기만: 예시 데이터 `sample-data.ts`) | 없음 | 예시 작품 소개와 예시 공고 목록 | 어느 화면에서도 이어지지 않는다(2026-11-26 DB 연결 때 끊음). 작품 화면이 정해지면 바꿔 잇는다. production에서는 404 |
| 프로젝트 상세 | `/projects/<id>` | 아니요 | 없음(읽기만: `getPublicProject(id)` → `projects_public`, 내 지원 상태). 북마크 버튼은 `toggleBookmark`를 부르고, 로그인하지 않았으면 `/login?next=`로 보낸다 | 없음 | `Project` 한 건(제목·요약·소개·모집 상태·출처·역할·장르·보상·마감·작업 기간·지원자·선정 수·연결 작품 제목), 내 지원 상태(접수·수락·거절·없음), 내 북마크 여부, `isAdmin`, 「비슷한 프로젝트」 최대 3건(`pickSimilarProjects(project, all)`: `projects_public`의 모집 중 공고만, 지금 공고 제외, 찾는 역할·장르가 하나라도 겹치는 것을 먼저, 겹치는 개수가 많은 순서, 같으면 최신순. 3건이 안 되면 최신 모집 중 공고로 채우고, 한 건도 없으면 구역을 숨긴다) | 「← 프로젝트 목록」 `/projects`, 「지원하기」 `/projects/<id>/apply`(모집 중이고 아직 지원하지 않았을 때만. 지원했으면 「지원 완료」·「수락됨」·「거절됨」 표시), 운영자 「지원자 관리」 `/projects/<id>/manage`, 「비슷한 프로젝트」 카드(프로젝트 목록의 카드 부품 `ProjectCard` 그대로) `/projects/<id>`. 없는 번호는 404 |
| 공고 수정 | `/projects/<id>/edit` | 예(운영자만: `isAdminUser()`, 아니면 404). 마감된 공고는 수정할 수 없다는 안내만 보인다 | **`updateProject(prev, formData)`**(맨 위에서 로그인·이메일 확인·운영자 확인, 표 `projects`를 로그인한 본인 권한으로 고친다. 마감된 공고는 서버가 다시 막는다. 지원자가 1명 이상이면 보상·모집 마감일은 저장된 값을 그대로 쓰고, 다른 값이 오면 막는다) | 공고 올리기와 같은 칸(`title`, `summary`, `description`, `roles`, `genres`, `reward_min`·`reward_max`, `opens_on`·`deadline_on`, `work_starts_on`·`work_ends_on`, `source`, `source_work_id`) + `project_id`(숨김). 지원자가 있으면 `reward_min`·`reward_max`·`deadline_on` 칸은 잠겨서(disabled) 보내지지 않는다 | 공고 한 건(`getPublicProject`), `source_works` 목록 | 성공 → `/projects/<id>`, 「취소」 `/projects/<id>` |
| 공고 삭제 | 「내 프로젝트」(`/projects/mine`)의 각 공고 「삭제」 | 예(운영자만) | **`deleteProject(prev, formData)`**(맨 위에서 로그인·이메일 확인·운영자 확인. 접수 상태 지원이 남아 있으면 「먼저 모집 마감을 해 주세요」로 막고, 아니면 `deleted_at`만 찍는다(소프트 삭제). 행은 지우지 않는다) | `project_id`(숨김). 확인 팝업 뒤에 한다 | 없음 | 처리 뒤 같은 화면에서 목록이 새로 그려진다(삭제된 공고는 목록·상세·북마크에서 사라진다) |
| 내 프로젝트 | `/projects/mine` | 예(운영자만: `isAdminUser()`, 아니면 404) | 없음(읽기만: `listMyPostedProjects(userId)` → 내가 올린 공고 번호(`projects.posted_by`)를 읽고 `projects_public`에서 상태·지원자 수를 읽는다). 삭제는 위 `deleteProject` | 없음 | 공고 목록(제목, 모집 상태, 지원자 수, 올린 날, 마감일). 읽지 못하면 오류 안내, 비면 「올린 공고가 없어요」 | 각 공고에서 「지원자 관리」 `/projects/<id>/manage`, 「수정」 `/projects/<id>/edit`(마감된 공고는 숨김), 「삭제」(팝업), 제목 `/projects/<id>`. 목록 화면(`/projects`)의 「공고 올리기 ＋」 옆 「내 프로젝트」, 상세의 운영자 「수정」 |
| AI 단가 분석 | 공고 올리기(`/projects/new`)·수정(`/projects/<id>/edit`) 화면 안의 「AI 단가 분석」 칸(`components/projects/estimate-panel.tsx`) | 예(운영자만). 맨 위에서 로그인·이메일 확인·`isAdminUser()`를 다시 확인한다 | **`estimateProject(input)`**(Server Action, `app/actions/ai-estimate.ts`. 인자 `{ title, summary, description, roles[] }`는 공고 폼의 같은 칸 값을 화면이 읽어 넘긴다. 서버가 올리기와 같은 검사를 하고, 하루 자리를 잡은 뒤 OpenAI(`lib/ai/model.ts`)를 부른다. 결과 검사에 실패하면 한 번만 다시 요청하고 또 실패하면 결과를 돌려주지 않는다). 결과 `{ ok:true, items[], total } \| { ok:false, code, error }`. 저장하지 않는다 | 폼이 아니라 `input` 객체. 단가표 근거는 `docs/estimate-rates.md`(내용은 `lib/prompts/estimate-project.ts`에 같은 글로 둔다) | `items[]`(`name` 기능명, `description` 설명, `unitPrice` 원 단위 정수, `basis` 산정 근거, `strength` 근거 강도 `strong`·`medium`·`weak`·`none`), `total`(원, 단가 합과 같다). 하루 한도 기능 이름은 `estimate_project`(0034) | 「예산 반영」은 폼의 `reward_min`·`reward_max` 칸에 총액(만 원, 올림)을 채울 뿐 저장하지 않는다. 저장은 기존 「공고 올리기」·「수정 저장」 버튼이 한다. 보상 칸이 잠긴(지원자가 있는) 공고에서는 「예산 반영」이 눌리지 않는다. 화면에 「참고 견적이며 계약 금액이 아닙니다」를 적는다. 모든 금액은 원 단위 정수, 기능은 1~12개 |

## 계약·결제 (2026-11-27 아키텍터 지시, 가지 `feature/contracts-payments`)

팀미션 공고 3.6.1~3.6.3. 0035(2026-11-27 Supabase 실행 완료)를 그대로 쓴다. 표·함수·SQL 파일은 바꾸지 않는다. 금액 단위는 **원**이다(공고의 보상 칸은 만 원).
- 역할: 운영자(`isAdminUser()`) = 의뢰인이자 결제하는 사람, 크리에이터(지원자) = 작업하는 사람.
- 계약 상태: `offered`(금액 제시)·`declined`(거부)·`signing`(서명 대기)·`active`(체결)·`cancelled`(취소)·`completed`(완료). 결제 상태: `ready`(주문 저장)·`paid`(승인)·`paid_out`(정산 기록)·`failed`. 수수료 = 금액 ÷ 10 몫, 정산액 = 금액 − 수수료(실제 이체 없음).
- 쓰기는 모두 서버 동작이 맨 위에서 로그인·이메일 확인을 다시 하고(운영자 동작은 `isAdminUser()`도), 로그인한 본인의 권한(`createAuthClient`)으로 0035 함수만 부른다. 표에는 쓰지 않는다.
- 이 화면들은 `/projects`처럼 실제 사이트(`VERCEL_ENV === "production"`)에서 404다. 마이페이지의 「결제 내역」 링크와 내 지원의 「계약 보기」 링크도 production에서는 보이지 않는다.
- 토스 결제: 새 패키지 없이 `https://js.tosspayments.com/v2/standard`를 불러온다. 클라이언트 키 `NEXT_TOSS_CLIENT_KEY`는 서버 화면이 읽어 넘기고, 비밀 키 `TOSS_SECRET_KEY`는 서버에서만 쓰며 `test_`로 시작할 때만 승인 API를 부른다. 고객 식별은 익명 값이라 이메일·사용자 번호를 토스에 보내지 않는다. 웹훅은 없다.
- 오류는 함수가 돌려주는 글자 코드(`amount_invalid`, `days_invalid`, `contract_not_found`, `contract_not_offered`, `contract_not_signing`, `already_signed`, `contract_not_cancellable`, `contract_not_active`, `already_paid`, `order_not_found`, `order_not_ready`, `amount_mismatch`, `payment_key_invalid`, `delivery_not_allowed`, `completion_not_allowed`, `not_admin` 등)를 한국어 안내로 바꿔 보인다.

| 화면 | 주소 | 로그인 필요 | 부르는 처리 함수 | 입력 칸 / 인자 | 화면에 받는 데이터 | 이동 |
|---|---|---|---|---|---|---|
| 지원자 관리의 「수락」(바뀜) | `/projects/<id>/manage` | 예(운영자만) | **`acceptWithOffer(prev, formData)`**(`app/actions/contracts.ts`, DB 함수 `accept_with_offer(p_application, p_amount_won, p_days)`. 예전 `acceptApplication`은 없앴다) | `application_id`(숨김), `project_id`(숨김), `amount_won`(원, 1만~10억 정수), `days`(일, 1~365 정수). 지원서에 제안 보상(만 원)이 있으면 ×10000을 `amount_won` 기본값으로 채운다. 확인 팝업 뒤에 한다 | 기존 지원 목록 + 지원서의 제안 보상(원 환산) | 성공 → 같은 화면에 「계약 보기」(`/contracts/<계약 번호>`) 링크 |
| 계약 | `/contracts/<id>` | 예(계약 당사자: 크리에이터 본인 또는 운영자. 아니면 404) | **`respondOffer(contractId, agree)`**(`respond_offer`), **`signContract(contractId)`**(`sign_contract`), **`cancelContract(contractId)`**(`cancel_contract`), **`requestDelivery(contractId)`**(`request_delivery`), **`approveCompletion(contractId)`**(`approve_completion`), **`createPaymentOrder(contractId)`**(`app/actions/payments.ts`, `create_payment_order`) | 모두 계약 번호 하나(+동의 여부). 서명은 크리에이터가 「내용을 확인했고 동의합니다」 체크 뒤에만 누를 수 있고, 모든 처리는 확인 팝업 뒤에 한다 | 계약 한 건(공고 제목, 양측 공개 이름, 금액(원), 기간(일), 시작·종료일, 상태, 양측 서명 시각), 수수료(10%)와 정산액 안내, 결제 상태(`payments`), 운영자에게만 토스 클라이언트 키 | 크리에이터: 금액 제시 때 「동의」·「거부」·「취소」, 서명 대기 때 체크+「서명」·「취소」, 결제 뒤 「납품하기」. 운영자: 서명 대기 때 「서명」·「취소」, 체결 뒤 결제 전 「결제하기」, 납품 뒤 「정산하기」. 처리 뒤 같은 화면 |
| 결제 성공(토스가 돌려보냄) | `/payments/success?paymentKey=&orderId=&amount=` | 예(운영자만, 아니면 404) | `mark_payment_paid(p_order, p_payment_key, p_amount_won)`·`mark_payment_failed(p_order, p_code)`(서버가 화면을 그리며 부른다) + 토스 승인 API(`lib/toss.ts`) | 주소 값 `paymentKey`, `orderId`, `amount`(원). 저장해 둔 주문 금액과 같을 때만 승인 API를 부른다. 이미 승인된 주문은 다시 부르지 않는다 | 저장된 주문 한 건 | 「계약 보기」 `/contracts/<계약 번호>`, 실패 안내에서 「계약으로 돌아가기」 |
| 결제 실패(토스가 돌려보냄) | `/payments/fail?code=&message=&orderId=` | 예(운영자만) | `mark_payment_failed(p_order, p_code)` | 주소 값 `code`, `orderId`(글자·길이를 검사한 것만 쓴다) | 없음(코드를 한국어 안내로 바꿔 보인다) | 「내 결제 내역」 `/mypage/payments`, 「프로젝트로 돌아가기」 `/projects/mine` |
| 결제 내역 | `/mypage/payments` | 예 | 없음(읽기만: `payments`·`contracts`, RLS가 본인 것만 돌려준다) | 없음 | 운영자: 결제한 것(`paid`·`paid_out`). 크리에이터: 자기 계약의 결제·정산(`ready`·`paid`·`paid_out`). 공고 제목, 금액, 수수료, 정산액, 상태, 결제·납품·완료 시각 | 각 줄 「계약 보기」 `/contracts/<id>`. 마이페이지 「결제 내역」 링크로 온다 |
| 내 지원 현황의 계약 링크(바뀜) | `/mypage/applications` | 예 | 없음(읽기만: 내 `contracts`) | 없음 | 지원 줄에 계약이 있으면 계약 상태와 「계약 보기」 | `/contracts/<id>` |
| 알림(바뀜) | `/notifications` | 예 | 기존 `openNotification` | 없음 | 새 알림 종류 8개(`contract_offered`·`contract_agreed`·`contract_declined`·`contract_signed`·`contract_cancelled`·`payment_paid`·`delivery_requested`·`work_completed`)도 DB가 만든 글 그대로 보인다 | 누르면 알림의 이동 주소(`/contracts/<id>` 또는 `/projects/<id>`) |

## 스토리 목록 시안 (샘플, 2026-12-09)

> **2026-12-12:** 아래 표는 그록이 만든 옛 미리보기 화면(샘플 자료)이다. 화면은 그대로 두지만 새로 만드는 화면의 기준이 아니다. 새 화면은 `docs/design/web-story-kingdom/새세션_시작_프롬프트.md`를 따르고, 읽는 표·열을 적은 새 줄을 이 문서에 더한다.

실제 사이트 메뉴에는 연결하지 않는다. `VERCEL_ENV=production`이면 `/dev-preview` 레이아웃이 404다. 데이터는 `components/story-kingdom/sample.ts` 한 파일. 로그인·DB·서버 동작 없음. 공통 상단 메뉴(`components/site-nav.tsx`)는 그대로 두고, 이 주소에서만 시안 상단(`TopNav`)을 쓴다.

| 화면 | 주소 | 로그인 필요 | 부르는 처리 함수 | 입력 칸 / 주소 값 | 화면에 받는 데이터 | 이동 |
|---|---|---|---|---|---|---|
| 스토리 목록 (W1, 작품 수 1~4·5편 이상) | `/dev-preview/stories?count=&q=&genre=&nation=&sort=` | 아니요 | 없음 | `count`(1 이상이면 앞에서 그만큼, 없으면 6편), `q`(제목·작가), `genre`(장르 하나, 없으면 전체), `nation`(나라, 쉼표), `sort`(인기순·최신순·완결, 없으면 인기순) | `WORKS`(`sample.ts`)를 `count`로 자른 뒤 검색·장르·나라·완결로 거른 목록. 칸 수는 `list-layout.ts` | 카드·TOP `/dev-preview/stories/<id>`. 킹덤 `/dev-preview/kingdom` |
| 스토리 홈 (W2) | `/dev-preview/stories/<id>` | 아니요 | 없음 | 없음 | 샘플의 제목·`[작가 이름]`·연재 줄(악의 꽃은 「연재 중 · 최신 [N]화 · 매주 금요일」), 장르·나라, 추천 `[숫자]`, 줄거리 자리 표시, 회차 100화(10개씩, 최신순·오래된순, 쪽 1~10, 1화만 무료), 작가's Pick 3장. 같은 세계는 악의 꽃에서만 사다함의 꿈·단 하나의 꿈. 없는 id는 404 | 「스토리 목록」 `/dev-preview/stories`. 같은 세계·`#작품`은 `/dev-preview/stories/<id>`. **1화만** `/dev-preview/stories/<id>/read/1?at=start`. 2화 이후는 로그인 안내, 「크레딧으로 추천」은 크레딧 안내(W4, 주소 없이 이 화면). 공유는 시안 href가 `#`이라 팝업 없음 |
| 회차 (W3) | `/dev-preview/stories/<작품 id>/read/<회차>?at=` | 아니요 | 없음 | 없음. `at`은 주소 값만(`start` 읽기 시작, `mid` 읽는 중, `done` 다 읽음). 없으면 스크롤 위치로 5%→40%→100% | 작품 제목, 회차 번호, `[회차 제목]` `[작가 이름]` `[공개일]`, 예시 본문(시작 3단락·중간 7단락), 읽은 위치, 다 읽으면 다음 회차 3화부터. 없는 작품 id, 회차가 1~100 밖, `at`이 start·mid·done이 아니면 404 | 스토리 홈 `/dev-preview/stories/<작품 id>`. 이전 화·다음 화는 `/read/<앞·뒤 번호>`(1 미만·100 초과는 이동 없음. 시안의 다음 화 href는 팝업이지만 통과한 W3에서 회차 이동으로 정함). 추천은 크레딧 안내, 다음 회차 이용권 줄은 이용권 안내(W4). 공유는 시안 href가 `#` |
| 안내 팝업 (W4) | 여는 곳은 주소 없음(스토리 홈·읽기 화면 안). 시안 세 장을 나란히 보는 배치만 `/dev-preview/popups` | 아니요 | 없음 | 없음 | 로그인 안내 「로그인하여 이어서 보기」, 이용권 안내 「이용권으로 2화를 이어서 볼 수 있어요.」, 크레딧 안내 「크레딧을 모두 소진했어요 / 크레딧이 들어오면 또 추천할 수 있어요.」 | 닫기·확인·바탕·Esc는 그 화면에서 닫고 눌렀던 자리로 포커스. 로그인 단추는 `/login`. 이용권 사기는 시안 href가 `#`이라 이동 없음 |
| 킹덤 (W5) | `/dev-preview/kingdom` | 아니요 | 없음 | `filter=1`이면 필터를 연 상태(로맨스·사로국). 찾기 칸 이름 「킹덤 찾기」, 자리 글자 「글이나 닉네임으로 찾기」. 글쓰기 칸 이름은 쓰기 화면 | 진영전 [점수], 글 [수], [닉네임], [글 내용], [이미지·영상]. 조건에 탐라·읍루가 있으면 빈 목록 | 태그 `#` → `/dev-preview/kingdom/search`. 스토리 → `/dev-preview/stories/<id>`. 내 프로필 → `/dev-preview/producers`. 빈 목록의 글쓰기 → `/dev-preview/kingdom/write`. 오른쪽 「글쓰기」는 시안 href가 `#`이라 이동 없음. 검색은 `/dev-preview/kingdom/search` |
| 킹덤 검색 (W5) | `/dev-preview/kingdom/search` · 빈 결과는 `?empty=1` | 아니요 | 없음 | 없음. `empty=1`은 0건 화면 | 「[검색어]」, #[태그], [고른 조건], [수], [닉네임], [글 내용] | 뒤로 `/dev-preview/kingdom`. 빈 결과의 첫 글 쓰기 → `/dev-preview/kingdom/write` |
| 킹덤 글쓰기 (W5) | `/dev-preview/kingdom/write` | 아니요 | 없음 | 칸 이름 「글 내용」(자리 글자 「[적고 있는 글]」). 종류·스토리·함께 올리기는 단추 | [내 닉네임], [첨부한 영상 · 0:15], [최대], [현재], [채널 이름], [계정] | 취소·올리기·뒤로 모두 `/dev-preview/kingdom`. 저장 처리 함수는 없음 |
| 프로듀서 (W6) | `/dev-preview/producers` | 아니요 | 없음 | 없음 | [닉네임], 사로국, [가입일], [한 줄 소개], [채널 이름], [계정], [수] | 글쓰기 `/dev-preview/kingdom/write`. 프로필 꾸미기·SNS 연결 관리 `/dev-preview/producers/edit`. 스토리 `/dev-preview/stories/akui-kkot` |
| 프로듀서 꾸미기 (W6) | `/dev-preview/producers/edit` | 아니요 | 없음 | 칸 이름 「닉네임」「한 줄 소개」. 소속 나라·복식·SNS는 단추 | [닉네임], [한 줄 소개], [아바타], [캐릭터], [항목], [채널 이름], [계정]. 나라 목록은 시안 그대로(백제국 포함) | 취소·저장·뒤로 `/dev-preview/producers`. 저장 처리 함수는 없음 |

## 스토리·킹덤·프로듀서 (서울 DB 읽기, 2026-12-12 아키텍터 지시, 티켓 008·009)

위 「스토리 목록 시안 (샘플)」과 별개로 새로 만든 실제 화면이다. 처음부터 서울 DB(마이그레이션 0038~0043)를 읽고, 샘플로 채우지 않는다. 비어 있거나 못 읽으면 빈 상태·오류 안내를 보인다. 표·열은 바꾸지 않았다. 읽기 함수는 `lib/stories.ts`(스토리), `lib/kingdom.ts`(킹덤·프로듀서) 두 파일에만 있고, 서버 전용 열쇠(`SUPABASE_SERVICE_ROLE_KEY`)는 쓰지 않는다. 읽는 연결은 로그인한 본인 연결(`createAuthClient`)이라 DB 규칙(RLS)이 그대로 적용된다(공개된 작품만, 유료 회차 본문은 연 사람만).

잠긴 회차를 여는 흐름(안내 팝업 W4·이용권 구매)과 그림·영상 올리기는 결제 방식·파일 저장소가 정해지는 대로 따로 만든다. 이번 화면에는 「잠긴 회차」 표시만 있다.

| 화면 | 주소 | 로그인 필요 | 부르는 처리 함수 | 입력 칸 / 주소 값 | 화면에 받는 데이터(표.열) | 이동 |
|---|---|---|---|---|---|---|
| 스토리 목록 (W1) | `/stories?q=&genre=&nation=&sort=` | 아니요 | 없음(읽기 `loadStoryList`) | `q`(제목·작가 이름), `genre`(하나), `nation`(나라 번호, 여러 개 가능), `sort`(popular·latest·completed) | `story_works`(id, author_id, title, synopsis, status, serial_day, genres, teaser_youtube_id, first_published_at), `story_episodes`(work_id, episode_no, is_published), `story_work_nations`, `nations`(id, code, name, lineage), `work_popularity`(credit_total, recommender_count), `profiles`(display_name = 작가 이름) | 카드·TOP → `/stories/<작품 id>`. 순위 변화 표시는 DB에 지난 순위가 없어 없다 |
| 스토리 홈 (W2) | `/stories/<작품 id>?sort=old\|new&page=` | 아니요(공개 작품) | 없음(읽기 `loadStoryHome`·`loadEpisodePage`) | `sort`(old·new), `page`(회차 10개씩) | 위 작품 열 + `story_episodes`(id, episode_no, title, intro, access, published_at), `episode_unlocks`(episode_id; 로그인한 본인 것만 보임), `story_work_relations`(related_work_id, kind), `kingdom_posts`·`kingdom_post_works`·`kingdom_post_media`·`producer_profiles`(밈 글) | 무료·이미 연 회차 → `/stories/<id>/read/<번호>`. 잠긴 회차는 이동 없이 「잠긴 회차」 표시. `#작품`·같은 세계 → `/stories/<id>`. 없거나 비공개인 작품은 404 |
| 스토리 읽기 (W3) | `/stories/<작품 id>/read/<회차 번호>` | 아니요(읽기). 읽은 위치 저장은 로그인+이메일 확인 | **`saveReadingProgress(episodeId, maxParagraph, lastParagraph, addSeconds)`**(`app/actions/story-read.ts`, DB 함수 `save_reading_progress`) | 숨은 값 없음. 화면이 10초마다(바뀐 것이 있을 때)·화면을 떠날 때 부른다. 로그인 안 했으면 부르지 않는다 | `story_works`(title)·`profiles`(display_name)·`story_episodes`(id, episode_no, title, published_at, access, paragraph_count)·`story_paragraphs`(paragraph_no, body; RLS `story_can_read_episode`)·`episode_unlocks`·`reading_progress`(max_paragraph, last_paragraph) | 스토리 홈, 이전·다음 화(열린 것만), 추천은 스토리 홈으로. 안 연 유료 회차는 본문 대신 「잠긴 회차예요」 |
| 킹덤 (W5) | `/kingdom?q=&nation=&genre=&work=` | 아니요 | 없음(읽기 `loadKingdom`) | `q`(글·닉네임), `nation`(나라 번호, 여러 개 가능), `genre`(장르 이름, 여러 개 가능), `work`(작품 UUID, 여러 개 가능). 같은 종류 안에서는 하나라도 맞으면, 종류끼리는 모두 맞아야 통과. 「필터」 창에서 고른다 | `kingdom_posts`(id, author_id, nation_id, kind, body, like_count, comment_count, hidden_at, created_at), `kingdom_post_media`, `kingdom_post_works`(post_id, work_id; 작품·장르 거름), `producer_profiles`(nickname, nation_id), `kingdom_nation_week`(post_count, comment_count, like_count), `nations`, `story_works`(id, title, genres, is_published; 필터 창의 장르·작품 목록과 거름) | 태그 `#작품` → `/stories/<id>`. 내 프로필 → `/producers`. 글쓰기·좋아요·댓글은 이번에 만들지 않는다(읽기만). 시안의 「퀸 앤 프린세스 / 킹 앤 프린스」 토글과 「시대 배경」은 DB에 칸이 없어 필터 창에 넣지 않았다 |
| 킹덤 검색 결과 (W5) | `/kingdom/search?q=&nation=&genre=&work=&tab=&sort=` | 아니요 | 없음(읽기 `loadKingdomSearch`) | `q`(글·닉네임·작품 제목, 40자), `nation`(나라 번호, 여러 개), `genre`(장르, 여러 개), `work`(작품 UUID, 여러 개), `tab`(all·post·story·producer, 기본 all), `sort`(rel 관련순·new 최신순·pop 인기순, 기본 rel). 찾기 칸·필터 창은 `/kingdom`과 같은 것이며 검색은 이 주소로 온다 | `kingdom_posts`·`kingdom_post_media`·`kingdom_post_works`(글), `story_works`(title, genres, cover_path, teaser_youtube_id, is_published; 스토리 카드), `story_work_nations`(나라 거름), `producer_profiles`(nickname, nation_id; 프로듀서 카드), `nations` | 뒤로 `/kingdom`. 스토리 카드 → `/stories/<id>`. 프로듀서 카드·닉네임 → `/producers?u=<사용자 번호>`. 글의 #태그 → `/stories/<id>`. 탭·정렬은 같은 주소에 값만 바꾼다. 「관련순」은 DB에 관련도 점수가 없어 「검색어가 본문에 있는 글 먼저, 그다음 최신순」으로 정했다. 글은 최대 30개까지 읽는다. 시안의 퀸·킹 토글과 시대 배경은 DB에 칸이 없어 필터 창에 없다 |
| 프로듀서 (W6) | `/producers` · `/producers?u=<사용자 번호>&kind=meme\|post` | 아니요(공개 프로필). 주소 값 없이 로그인하면 내 프로필 | 없음(읽기 `loadProducer`·`loadProducerList`) | `u`(프로듀서 사용자 번호, UUID만), `kind`(meme·post, 없으면 전체) | `producer_profiles`(user_id, nickname, nation_id, created_at), `producer_public_stats`(recommended_work_count, recommended_credit_total, share_count, meme_count), `producer_recommended_works`(work_id, credits), `kingdom_posts`(like_count 합), `kingdom_post_works`, `story_works`(title) | 추천한 스토리 → `/stories/<id>`. 프로필 꾸미기·한 줄 소개·SNS는 DB에 칸이 없어 이번 화면에 없다 |
| 킹덤 글쓰기 | `/kingdom/write` | 예(로그인·이메일 확인. 프로듀서 프로필이 없으면 `/producers/edit`로 안내) | `createPost`(`app/actions/kingdom.ts`) | `kind`(meme·post), `body`(1~2000자), `youtube`(유튜브 링크 하나), `full_0~3`·`thumb_0~3`(브라우저에서 줄인 WebP), `works`(작품 UUID 최대 3) | `kingdom_posts`, `kingdom_post_media`, `kingdom_post_works`, 저장소 `kingdom-media`(0045) | 올리기 성공 → `/kingdom`. 취소 → `/kingdom`. 시안의 감상·자문·2차 창작 종류는 DB에 없어 밈·글만 둔다 |
| 킹덤 좋아요·댓글·글 지우기 | `/kingdom`의 글 아래 | 예(로그인·이메일 확인) | `toggleLike`·`loadComments`·`addComment`·`deleteComment`·`deletePost` | 글·댓글 UUID, 댓글 1~500자 | `kingdom_likes`, `kingdom_comments`, `kingdom_posts` | 로그인 안 했으면 `/login?next=/kingdom` |
| 프로듀서 꾸미기 | `/producers/edit` | 예(로그인·이메일 확인) | `saveProducerProfile`(`app/actions/producer.ts`) | `nickname`(2~12자, 중복 불가), `nation_id` | `producer_profiles`(nickname, nation_id) | 저장 → `/producers`. 한 줄 소개·SNS·아바타는 DB에 칸이 없어 이번 화면에 없다 |
| 작품 표지 올리기 | `/admin/stories/<id>`의 「표지」 | 예(운영자 또는 그 작품의 작가) | `uploadStoryCover`·`removeStoryCover`(`app/actions/story-cover.ts`) | `work_id`, `full`·`thumb`(브라우저에서 줄인 WebP) | `story_works.cover_path`(함수 `set_story_cover`), 저장소 `story-covers`(0044) | 표지는 `/stories` 카드와 `/stories/<id>` 상단에 보인다 |
| 운영자: 작품 목록 | `/admin/stories` | 예(운영자만, 아니면 404) | 없음(읽기 `loadAdminWorks`) | 없음 | `story_works`(공개 여부와 상관없이), `story_episodes`(work_id) | 「작품 올리기」 `/admin/stories/new`, 줄 → `/admin/stories/<id>` |
| 운영자: 작품 올리기 | `/admin/stories/new` | 예(운영자만) | **`createWork(prev, formData)`**(`app/actions/admin-stories.ts`) | `title`(1~60자), `synopsis`(3000자 이하), `status`(serializing·completed), `serial_day`(mon~sun 또는 비움), `genres`(쉼표로 나눈 글, 13개 이하), `teaser_youtube_id`(11자 또는 비움), `nation_ids`(여러 개) | `nations`(고르는 목록) | 성공 → `/admin/stories/<새 id>`. 공개는 켜지 않은 채로 만들어진다 |
| 운영자: 작품·회차·문단 고치기 | `/admin/stories/<작품 id>` | 예(운영자만) | **`updateWork`**, **`setWorkPublished(workId, publish)`**, **`saveEpisode(prev, formData)`**, **`setEpisodePublished(episodeId, publish)`**, **`saveParagraphs(prev, formData)`**(모두 `app/actions/admin-stories.ts`) | 작품: 위 칸 + `work_id`. 회차: `work_id`, `episode_id`(고칠 때), `episode_no`(1 이상), `title`(1~80), `intro`(300 이하), `access`(free·pass). 문단: `episode_id`, `body`(빈 줄로 문단을 나눔, 문단 하나 5000자 이하) | `story_works`·`story_work_nations`·`story_episodes`·`story_paragraphs` | 처리 뒤 같은 화면. 표지(`cover_path`) 올리기는 파일 저장소가 정해진 뒤 따로 만든다(칸 비움). 문단은 늘리거나 고치기만 되고 줄이는 것(삭제)은 이번 범위 밖 |

운영자 동작은 모두 맨 위에서 로그인 → 이메일 확인 → `app_is_admin()`을 다시 확인한다. 회차 번호가 이미 있으면 DB의 「작품 안에서 번호 하나씩」 규칙이 막고 한국어 안내로 바꿔 보인다. `paragraph_count`·`published_at`·`first_published_at`은 DB 트리거가 채우므로 앱이 보내지 않는다.

## 운영자 화면 A1~A8 (2026-12-18, 기준 `docs/admin-spec.md`, 인계 `docs/handoff-web-admin-2026-12-18.md`)

모든 운영자 서버 동작은 `lib/admin/gate.ts`의 `gate()`로 맨 위에서 로그인 → 이메일 확인 → `app_is_admin()`을 다시 확인하고, 로그인한 본인 연결(RLS)로 실행한다. 서버 전용 열쇠는 쓰지 않는다. 표를 직접 고치는 동작은 `audit()`로 `admin_audit`에 한 줄 남긴다(SQL 함수 `admin_*`는 스스로 남긴다).

| 화면 | 주소 | 로그인 필요 | 지금 DB | 부르는 처리 함수 | 입력 칸 이름 | 화면에 받는 데이터 | 이동 |
|---|---|---|---|---|---|---|---|
| 운영자 공통 틀 | `/admin/*` 전체 (`app/admin/layout.tsx`) | 운영자 계정에만 왼쪽 메뉴가 붙는다(아니면 틀 없이 각 화면이 404·로그인으로 처리) | `is_admin()` | 없음(공통 부품 `AdminForm`·`ActionButton`은 각 화면의 서버 동작을 부른다) | 없음 | 표 정렬·필터·쪽은 처리 함수 없이 주소 값(GET): `sort`, `dir`, `page`, `q` + 화면별 필터 칸(`lib/admin/table.ts`) | 대시보드 `/admin/dashboard`, 홈 화면 `/admin/home`, 스토리 `/admin/stories`, 킹덤 `/admin/kingdom`, 회원·크레딧 `/admin/members`, 알림 `/admin/notify`, 앱 설정 `/admin/settings`, 필터 `/admin/filters`, 협업 신청 `/admin`, 사용 기록 `/admin/usage` |
