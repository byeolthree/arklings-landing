// A7 앱 설정·고객센터의 칸 검사(화면·서버 공통, 화면 없이 시험 가능).
export const STABS = [
  { id: "products", label: "이용권 상품" },
  { id: "texts", label: "고정 문구" },
  { id: "legal", label: "약관" },
  { id: "tickets", label: "고객 문의" },
  { id: "faq", label: "자주 묻는 질문" },
  { id: "flags", label: "앱 동작 스위치" },
  { id: "reward", label: "공유 보상" },
] as const;
export type STabId = (typeof STABS)[number]["id"];

export const FLAGS: { key: string; label: string; hint: string }[] = [
  { key: "maintenance", label: "점검 안내", hint: "켜면 앱이 점검 안내를 보여 줍니다." },
  { key: "capture_warning", label: "캡처 경고 사용", hint: "읽기 화면의 캡처 경고를 쓸지 정합니다." },
  { key: "social_login_buttons", label: "간편 로그인 버튼 보이기", hint: "구글·카카오 로그인 버튼을 보일지 정합니다." },
  { key: "signup_open", label: "새 회원 가입 받기", hint: "끄면 새 가입을 받지 않습니다." },
];
export const FLAG_KEYS = FLAGS.map((f) => f.key);

export const LEGAL_KINDS: Record<string, string> = { terms: "이용약관", privacy: "개인정보 수집·이용", marketing: "마케팅 수신" };
export const TICKET_KIND: Record<string, string> = { bug: "오류", payment: "결제", account: "계정", suggestion: "제안", other: "기타" };
// 이어보기 문구는 A2(홈 화면 관리)에서 다룬다. 고정 문구 탭에서는 건드리지 않는다.
export const A2_TEXT_KEYS = ["home_resume_prompt"];

const BAD = /[\u0001-\u001f\u007f<>]/;
const BAD_BODY = /[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f<>]/;
export type Get = (k: string) => string;
const int = (v: string) => (v.trim() === "" ? NaN : Number(v));
const order = (get: Get) => {
  const o = int(get("sort_order") || "0");
  return Number.isInteger(o) && o >= 0 && o <= 9999 ? o : null;
};

export type ProductValue = { name: string; price_won: number; duration_days: number | null; credits: number; sort_order: number };
export function parseProduct(get: Get): { value?: ProductValue; error?: string; field?: string } {
  const name = get("name").trim();
  if (name.length < 1 || name.length > 40 || BAD.test(name)) return { field: "name", error: "상품 이름은 1~40자이고 < > 를 쓸 수 없어요." };
  const price = int(get("price_won"));
  if (!Number.isInteger(price) || price < 0 || price > 10000000) return { field: "price_won", error: "가격은 0~10,000,000원 사이 정수로 적어 주세요." };
  const dRaw = get("duration_days").trim();
  let days: number | null = null;
  if (dRaw) {
    days = Number(dRaw);
    if (!Number.isInteger(days) || days < 1 || days > 3650) return { field: "duration_days", error: "이용 기간은 1~3650일 사이 정수로 적거나 비워 두세요(기간 제한 없음)." };
  }
  const credits = int(get("credits") || "0");
  if (!Number.isInteger(credits) || credits < 0 || credits > 1000000) return { field: "credits", error: "받는 크레딧은 0 이상의 정수로 적어 주세요." };
  const o = order(get);
  if (o === null) return { field: "sort_order", error: "순서는 0~9999 사이 정수로 적어 주세요." };
  return { value: { name, price_won: price, duration_days: days, credits, sort_order: o } };
}

export type FaqValue = { question: string; answer: string; sort_order: number };
export function parseFaq(get: Get): { value?: FaqValue; error?: string; field?: string } {
  const question = get("question").trim();
  const answer = get("answer").trim();
  if (question.length < 1 || question.length > 200 || BAD.test(question)) return { field: "question", error: "질문은 1~200자이고 < > 를 쓸 수 없어요." };
  if (answer.length < 1 || answer.length > 3000 || BAD_BODY.test(answer)) return { field: "answer", error: "답은 1~3000자이고 < > 를 쓸 수 없어요." };
  const o = order(get);
  if (o === null) return { field: "sort_order", error: "순서는 0~9999 사이 정수로 적어 주세요." };
  return { value: { question, answer, sort_order: o } };
}

export function parseText(get: Get): { value?: { key: string; body: string }; error?: string; field?: string } {
  const key = get("key").trim();
  const body = get("body").trim();
  if (!/^[a-z][a-z0-9_]{1,59}$/.test(key)) return { field: "key", error: "자리 이름은 영문 소문자로 시작하는 2~60자(영문·숫자·_)예요." };
  if (A2_TEXT_KEYS.includes(key)) return { field: "key", error: "이어보기 문구는 「홈 화면 관리」의 이어보기 문구 탭에서 고쳐 주세요." };
  if (body.length < 1 || body.length > 2000 || BAD_BODY.test(body)) return { field: "body", error: "문구는 1~2000자이고 < > 를 쓸 수 없어요." };
  return { value: { key, body } };
}

export function parseLegal(get: Get): { value?: { kind: string; body: string }; error?: string; field?: string } {
  const kind = get("kind");
  const body = get("body").trim();
  if (!(kind in LEGAL_KINDS)) return { field: "kind", error: "약관 종류를 골라 주세요." };
  if (body.length < 1 || body.length > 50000) return { field: "body", error: "본문은 1~50000자로 적어 주세요." };
  return { value: { kind, body } };
}

export function parseAnswer(get: Get): { value?: string; error?: string; field?: string } {
  const a = get("answer").trim();
  if (a.length < 1 || a.length > 3000 || BAD_BODY.test(a)) return { field: "answer", error: "답변은 1~3000자이고 < > 를 쓸 수 없어요." };
  return { value: a };
}

// 공유 보상 두 값(app_settings). 보상 크레딧: 0 이상 정수(0이면 지급 안 함). 하루 상한: 1 이상 정수, 비우면 제한 없음(null).
export const SHARE_REWARD_MAX = 1000000;
export type ShareRewardValue = { credits: number; daily_cap: number | null };
export function parseShareReward(get: Get): { value?: ShareRewardValue; errors?: { credits?: string; daily_cap?: string } } {
  const errors: { credits?: string; daily_cap?: string } = {};
  const cRaw = get("credits").trim();
  const dRaw = get("daily_cap").trim();
  let credits = 0;
  let cap: number | null = null;
  if (cRaw === "") errors.credits = "금액을 적어 주세요. 지급하지 않으려면 0을 적어요.";
  else if (!/^\d+$/.test(cRaw)) errors.credits = "0 이상의 정수(소수·음수 없이)로 적어 주세요.";
  else if ((credits = Number(cRaw)) > SHARE_REWARD_MAX) errors.credits = `${SHARE_REWARD_MAX.toLocaleString("ko-KR")} 이하로 적어 주세요.`;
  if (dRaw !== "") {
    if (!/^\d+$/.test(dRaw)) errors.daily_cap = "1 이상의 정수(소수·음수 없이)로 적거나, 제한이 없으면 비워 두세요.";
    else if ((cap = Number(dRaw)) < 1) errors.daily_cap = "1 이상으로 적거나, 제한이 없으면 비워 두세요.";
    else if (cap > SHARE_REWARD_MAX) errors.daily_cap = `${SHARE_REWARD_MAX.toLocaleString("ko-KR")} 이하로 적어 주세요.`;
  }
  if (errors.credits || errors.daily_cap) return { errors };
  return { value: { credits, daily_cap: cap } };
}

// 3일 넘게 답하지 않은 문의인지(대시보드·목록 표시용)
export const isStale = (createdIso: string, now = new Date()) => now.getTime() - new Date(createdIso).getTime() > 3 * 86400000;
