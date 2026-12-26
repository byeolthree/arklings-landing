import { NextResponse, type NextRequest } from "next/server";
import { runTick } from "@/lib/channels/publish";
import { publicBase } from "@/lib/marketing/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { UUID_RE } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// 데이터베이스의 일정(0062)이 5분마다 부른다. 데이터베이스가 방금 만든 한 번짜리 번호를 가져온 요청만 일한다.
export async function POST(req: NextRequest) {
  const nonce = ((await req.json().catch(() => null)) as { nonce?: unknown } | null)?.nonce;
  if (typeof nonce !== "string" || !UUID_RE.test(nonce)) return NextResponse.json({ ok: false }, { status: 401 });
  const sb = createAdminClient();
  const used = await sb.from("mkt_ticks").delete().eq("nonce", nonce).gt("created_at", new Date(Date.now() - 5 * 60_000).toISOString()).select("nonce");
  if (used.error || !used.data?.length) return NextResponse.json({ ok: false }, { status: 401 });
  const site = await publicBase();
  return NextResponse.json({ ok: true, ...(await runTick(sb, site.live ? site.url : null)) });
}
