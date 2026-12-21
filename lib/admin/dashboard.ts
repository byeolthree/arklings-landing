// A1 대시보드의 날짜 계산과 「화면별 마지막 고친 때」 정리(화면 없이 시험 가능).
const KST = 9 * 3600 * 1000;

// 한국 시간 오늘 0시(UTC 시각 문자열)
export function kstDayStartIso(now = new Date()): string {
  const k = new Date(now.getTime() + KST);
  return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - KST).toISOString();
}
export const staleCutoffIso = (now = new Date(), days = 3) => new Date(now.getTime() - days * 86400000).toISOString();
export const recentCutoffIso = (now = new Date(), days = 7) => new Date(now.getTime() - days * 86400000).toISOString();

// 앱이 읽는 화면 ↔ 운영 기록(admin_audit)의 표 이름
export const SCREENS: { label: string; tables: string[]; href: string; published?: string[] }[] = [
  { label: "홈 · 공지·이벤트·하이라이트·인터뷰", tables: ["home_banners"], href: "/admin/home", published: ["home_banners"] },
  { label: "홈 · 이어보기 문구·고정 문구", tables: ["app_texts"], href: "/admin/settings?tab=texts" },
  { label: "스토리 · 작품·회차", tables: ["story_works", "story_episodes"], href: "/admin/stories", published: ["story_works", "story_episodes"] },
  { label: "필터 · 장르·시대·나라", tables: ["taxonomy_items", "nations"], href: "/admin/filters" },
  { label: "킹덤 · 글·신고", tables: ["kingdom_posts", "kingdom_reports"], href: "/admin/kingdom" },
  { label: "킹덤 · 진영전·인기 고정", tables: ["faction_weeks", "story_pins"], href: "/admin/kingdom?tab=factions" },
  { label: "이용권 상품", tables: ["pass_products"], href: "/admin/settings", published: ["pass_products"] },
  { label: "약관", tables: ["legal_docs"], href: "/admin/settings?tab=legal" },
  { label: "자주 묻는 질문·고객 문의", tables: ["faq_items", "support_tickets"], href: "/admin/settings?tab=faq", published: ["faq_items"] },
  { label: "앱 동작 스위치", tables: ["app_flags"], href: "/admin/settings?tab=flags" },
  { label: "알림", tables: ["app_notifications"], href: "/admin/notify" },
];

export type AuditLine = { target_table: string; at: string; action: string; admin_id?: string | null };
// 화면마다 해당 표의 가장 최근 기록 한 줄을 고른다(없으면 null). 입력은 상관없는 순서여도 된다.
export function latestByScreen(lines: AuditLine[]): { label: string; href: string; published?: string[]; last: AuditLine | null }[] {
  return SCREENS.map((s) => {
    const mine = lines.filter((l) => s.tables.includes(l.target_table));
    const last = mine.reduce<AuditLine | null>((a, l) => (!a || l.at > a.at ? l : a), null);
    return { label: s.label, href: s.href, published: s.published, last };
  });
}
export type Published = { on: number; off: number };
// 화면의 게시 표 몇 개를 합쳐 「게시 n · 숨김 m」 글자로 만든다. 게시 칸이 없는 화면(published 없음)은 null.
export function publishState(s: { published?: string[] }, counts: Record<string, Published>): string | null {
  if (!s.published?.length) return null;
  let on = 0;
  let off = 0;
  for (const t of s.published) {
    on += counts[t]?.on ?? 0;
    off += counts[t]?.off ?? 0;
  }
  return `게시 ${on} · 숨김 ${off}`;
}

export const ACTION_KO: Record<string, string> = { create: "더함", update: "고침", delete: "지움", hide: "숨김", publish: "게시", grant: "지급", revoke: "회수", reply: "답변", send: "보냄", process: "처리" };

export const RULES = [
  "운영자 표시가 있는 계정만 이 화면을 연다. 표시가 없으면 이 주소는 404로 보인다.",
  "고친 내용은 저장하면 바로 앱과 웹에 반영된다.",
  "회원의 개인 글과 연락처는 열지 않는다. 숫자와 상태만 본다.",
  "삭제는 먼저 숨기고, 한 번 더 확인해야 지운다.",
];
