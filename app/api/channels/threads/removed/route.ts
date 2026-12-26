import { NextResponse, type NextRequest } from "next/server";
import { readSignedRequest, threadsApp } from "@/lib/channels/threads";
import { publicBase } from "@/lib/marketing/link";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

// 스레드 설정에서 아클링스 연결을 끊거나 자료 삭제를 요청하면 Meta가 부른다(앱 설정의 제거·삭제 콜백 주소 두 칸에 같은 주소를 넣는다).
// 서명이 맞을 때만 그 계정의 출입증과 이름을 지운다.
export async function POST(req: NextRequest) {
  const app = threadsApp();
  const signed = String((await req.formData().catch(() => null))?.get("signed_request") ?? "");
  const id = app && signed.length < 5000 ? readSignedRequest(signed, app.secret) : null;
  if (!id) return NextResponse.json({ ok: false }, { status: 400 });
  const { error } = await createAdminClient().from("mkt_accounts").delete().eq("channel", "threads").eq("account_id", id);
  if (error) return NextResponse.json({ ok: false }, { status: 500 });
  return NextResponse.json({ url: `${(await publicBase()).url}/privacy`, confirmation_code: crypto.randomUUID() });
}
