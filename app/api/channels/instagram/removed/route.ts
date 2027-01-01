import { NextResponse, type NextRequest } from "next/server";
import { appOf } from "@/lib/channels/accounts";
import { readSignedRequest } from "@/lib/channels/threads";
import { publicBase } from "@/lib/marketing/link";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

// 인스타그램에서 아클링스 연결을 끊거나 자료 삭제를 요청하면 Meta가 부른다. 서명이 맞을 때만 그 계정의 출입증과 이름을 지운다.
export async function POST(req: NextRequest) {
  const app = appOf("instagram");
  const signed = String((await req.formData().catch(() => null))?.get("signed_request") ?? "");
  const id = app && signed.length < 5000 ? readSignedRequest(signed, app.secret) : null;
  if (!id || !/^\d+$/.test(id)) return NextResponse.json({ ok: false }, { status: 400 });
  const { error } = await createAdminClient().from("mkt_accounts").delete().eq("channel", "instagram").like("account_id", `%-${id}`);
  if (error) return NextResponse.json({ ok: false }, { status: 500 });
  return NextResponse.json({ url: `${(await publicBase()).url}/privacy`, confirmation_code: crypto.randomUUID() });
}
