import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { appOf, LONG_MS, pack } from "@/lib/channels/accounts";
import { callbackPath, stateCookie } from "@/lib/channels/connect";
import * as instagram from "@/lib/channels/instagram";
import * as x from "@/lib/channels/x";
import * as youtube from "@/lib/channels/youtube";
import { linkBase } from "@/lib/marketing/link";
import { studioGate } from "@/lib/studio";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

// 인스타그램·X·유튜브에서 허락을 마치고 돌아오는 곳(스레드는 threads/callback). 시작할 때 심어 둔 쿠키가 맞을 때만 연결한다.
export async function GET(req: NextRequest, { params }: { params: Promise<{ channel: string }> }) {
  const { channel } = await params;
  if (channel !== "instagram" && channel !== "x" && channel !== "youtube") return NextResponse.json({ ok: false }, { status: 404 });
  const base = await linkBase();
  const back = (r: "ok" | "no" | "fail" | "type") => {
    const res = NextResponse.redirect(`${base}/studio/outbox?connect=${r}&ch=${channel}`, 303);
    res.cookies.delete({ name: stateCookie(channel), path: "/api/channels" });
    return res;
  };
  const q = req.nextUrl.searchParams;
  const [want, who, verifier] = ((await cookies()).get(stateCookie(channel))?.value ?? "").split(".");
  const app = appOf(channel);
  const g = await studioGate();
  if (!want || q.get("state") !== want || "error" in g || g.userId !== who || !app) return back("fail");
  const code = q.get("code")?.replace(/#_$/, "");
  if (!code) return back("no");
  const redirect = base + callbackPath(channel);
  try {
    let id: string, username: string, token: string, expires: number;
    if (channel === "instagram") {
      const t = await instagram.connect(app, code, redirect);
      if (!t) return back("type"); // 페이스북 페이지에 연결된 인스타그램 프로페셔널 계정이 없다
      id = `${t.id}-${t.userId}`; // 앞은 인스타그램 계정, 뒤는 연결을 끊었다는 알림에 오는 페이스북 사용자 번호
      username = t.username;
      token = pack(g.userId, channel, t.token, app);
      expires = Date.now() + LONG_MS;
    } else {
      const t = channel === "x" ? await x.exchangeCode(app, code, redirect, verifier ?? "") : await youtube.exchangeCode(app, code, redirect);
      if (!t.refresh_token) return back("fail");
      ({ id, username } = await (channel === "x" ? x : youtube).readMe(t.access_token));
      if (!id) return back("type"); // 유튜브 채널이 없는 구글 계정
      token = pack(g.userId, channel, { a: t.access_token, r: t.refresh_token, e: Date.now() + t.expires_in * 1000 }, app);
      expires = Date.now() + LONG_MS;
    }
    const now = new Date().toISOString();
    const { error } = await createAdminClient().from("mkt_accounts").upsert({
      owner_id: g.userId, channel, account_id: id, username: username.slice(0, 100), token_enc: token,
      expires_at: new Date(expires).toISOString(), broken: false, refreshed_at: now, connected_at: now,
    });
    if (error) console.error("[channel] 연결을 저장하지 못했습니다.", { channel, why: error.message.slice(0, 120) });
    return back(error ? "fail" : "ok");
  } catch (e) {
    console.error("[channel] 계정을 연결하지 못했습니다.", { channel, why: e instanceof Error ? e.message.slice(0, 40) : "" });
    return back("fail");
  }
}
