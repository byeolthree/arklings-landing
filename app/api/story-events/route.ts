import { isUuid } from "@/lib/stories";
import { isSameOrigin } from "@/lib/same-origin";
import { anonFrom, mayRecord } from "@/lib/marketing/visit";
import { createAuthClient } from "@/lib/supabase/server";
import { isObj } from "@/lib/utils";

// 작품·회차·소개 페이지를 본 것을 받는 곳(POST만). 허용한 종류만 받고, 나머지 검사(공개된 회차인지, 너무 잦지 않은지)는 DB 함수가 한다.
// 기록하지 못해도 화면에는 알리지 않는다(204).
export const dynamic = "force-dynamic";
const EMPTY = { status: 204, headers: { "Cache-Control": "no-store" } } as const;

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return new Response(null, { status: 403 });
  if (!mayRecord(req.headers)) return new Response(null, EMPTY);
  const text = await req.text().catch(() => "");
  if (!text || text.length > 500) return new Response(null, { status: 400 });
  let b: unknown;
  try {
    b = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!isObj(b)) return new Response(null, { status: 400 });
  const anon = anonFrom(typeof b.anonId === "string" ? b.anonId : undefined);
  const id = (v: unknown) => (typeof v === "string" && isUuid(v) ? v : null);
  const [work, episode, demand] = [id(b.workId), id(b.episodeId), id(b.demandId)];
  if (!anon) return new Response(null, { status: 400 });
  try {
    const sb = await createAuthClient();
    if ((b.event === "episode_open" || b.event === "episode_exit") && work && episode) {
      const paragraph = b.event === "episode_exit" && Number.isInteger(b.paragraph) ? (b.paragraph as number) : null;
      await sb.rpc("record_story_event", { p_anon_id: anon, p_platform: "web", p_event: b.event, p_work_id: work, p_episode_id: episode, p_paragraph: paragraph });
    } else if (b.event === "work" && work) {
      await sb.rpc("mkt_record_work", { p_work: work, p_anon: anon });
    } else if ((b.event === "view" || b.event === "preview_open" || b.event === "preview_done") && demand) {
      await sb.rpc("mkt_record_demand", { p_id: demand, p_anon: anon, p_kind: b.event });
    } else {
      return new Response(null, { status: 400 });
    }
  } catch {
    // 연결 설정이 없거나 DB가 준비되지 않았어도 화면에는 영향이 없다
  }
  return new Response(null, EMPTY);
}
