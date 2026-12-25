import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { lock } from "@/lib/channels/crypt";
import { exchangeCode, readMe, threadsApp } from "@/lib/channels/threads";
import { linkBase } from "@/lib/marketing/link";
import { studioGate } from "@/lib/studio";
import { createAdminClient } from "@/lib/supabase/admin";
import { THREADS_CALLBACK, THREADS_STATE } from "@/lib/channels/connect";

export const dynamic = "force-dynamic";

// 스레드에서 허락을 마치고 돌아오는 곳. 시작할 때 심어 둔 쿠키(무작위 값과 회원 번호)가 맞을 때만 연결한다.
export async function GET(req: NextRequest) {
  const base = await linkBase();
  const back = (r: "ok" | "no" | "fail") => {
    const res = NextResponse.redirect(`${base}/studio/outbox?connect=${r}`, 303);
    res.cookies.delete({ name: THREADS_STATE, path: "/api/channels" });
    return res;
  };
  const q = req.nextUrl.searchParams;
  const [want, who] = ((await cookies()).get(THREADS_STATE)?.value ?? "").split(".");
  const app = threadsApp();
  const g = await studioGate();
  if (!want || q.get("state") !== want || "error" in g || g.userId !== who || !app) return back("fail");
  const code = q.get("code");
  if (!code) return back("no");
  try {
    const t = await exchangeCode(app, code, base + THREADS_CALLBACK);
    const me = await readMe(t.access_token);
    const now = new Date();
    const { error } = await createAdminClient().from("mkt_accounts").upsert({
      owner_id: g.userId, channel: "threads", account_id: me.id, username: (me.username ?? "").slice(0, 100), token_enc: lock(t.access_token, `${g.userId}:threads`, app.secret),
      expires_at: new Date(now.getTime() + t.expires_in * 1000).toISOString(), broken: false, refreshed_at: now.toISOString(), connected_at: now.toISOString(),
    });
    return back(error ? "fail" : "ok");
  } catch (e) {
    console.error("[threads] 계정을 연결하지 못했습니다.", { why: e instanceof Error ? e.message.slice(0, 40) : "" });
    return back("fail");
  }
}
