import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { ANON_COOKIE_DAYS } from "@/lib/measure/anon";
import { ANON_COOKIE, anonFrom, mayRecord, newAnon } from "@/lib/marketing/visit";
import { createAuthClient } from "@/lib/supabase/server";

// 추적 링크: 채널에 올린 글마다 다른 주소(/go/<7글자>). 누른 것을 한 번 적고 회차·작품·소개 페이지로 보낸다.
// 기록이 안 되거나 DB가 응답하지 않아도 방문자는 막히지 않고 스토리 목록으로 간다.
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  let path = "/stories";
  if (/^[a-z0-9]{7}$/.test(code)) {
    const jar = await cookies();
    let anon: string | null = null;
    if (req.method === "GET" && mayRecord(req.headers)) {
      anon = anonFrom(jar.get(ANON_COOKIE)?.value);
      if (!anon) {
        anon = newAnon();
        // 브라우저 쪽 측정(lib/measure/anon.ts)이 읽고 쓰는 것과 같은 쿠키라 httpOnly로 두지 않는다
        jar.set(ANON_COOKIE, anon, { path: "/", maxAge: ANON_COOKIE_DAYS * 86400, sameSite: "lax", secure: req.nextUrl.protocol === "https:" });
      }
    }
    try {
      const sb = await createAuthClient();
      const r = await sb.rpc("mkt_open_link", { p_code: code, p_anon: anon });
      const to = (r.data as { path?: unknown } | null)?.path;
      if (typeof to === "string" && /^\/[a-z0-9/-]+$/.test(to)) path = to;
    } catch {
      // 아래의 스토리 목록으로 보낸다
    }
  }
  return new Response(null, { status: 307, headers: { Location: path, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
