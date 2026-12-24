// 방문자 쪽 서버 코드가 함께 쓰는 확인: 이 요청을 방문으로 남겨도 되는지, 이 브라우저의 무작위 값은 무엇인지.
import { ANON_COOKIE, ANON_ID_RE } from "@/lib/measure/events";
import { MEASURE_ENABLED } from "@/lib/measure/config";

// 미리보기를 만들러 오는 로봇(카카오톡·페이스북·검색엔진 등). 사람의 방문이 아니라 세지 않는다.
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|facebookcatalog|meta-external|kakaotalk-scrap|kakaostory-og|yeti|daum|whatsapp|telegram|preview|curl|wget|python|headless|lighthouse/i;

export function mayRecord(h: Headers): boolean {
  if (!MEASURE_ENABLED || h.get("dnt") === "1" || h.get("sec-gpc") === "1") return false;
  if (/prefetch|prerender/i.test(`${h.get("sec-purpose") ?? ""}${h.get("purpose") ?? ""}`)) return false;
  const ua = h.get("user-agent") ?? "";
  return ua !== "" && !BOT.test(ua);
}

export function anonFrom(value: string | undefined): string | null {
  return value && ANON_ID_RE.test(value) ? value : null;
}
export const newAnon = () => crypto.randomUUID().replace(/-/g, "");
export { ANON_COOKIE };
