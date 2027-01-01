"use server";

import { cookies, headers } from "next/headers";
import { ANON_COOKIE_DAYS } from "@/lib/measure/anon";
import { ANON_COOKIE, anonFrom, mayRecord, newAnon } from "@/lib/marketing/visit";
import { isUuid } from "@/lib/stories";
import { createAdminClient } from "@/lib/supabase/admin";
import { createAuthClient } from "@/lib/supabase/server";

// 독자가 「공유」로 작품 주소를 복사한 것을 센다(성적판 「남에게 알림」). 로그인 없이 누르는 입구라 값을 모두 다시 확인한다.
// 한 브라우저는 작품마다 하루 한 번(DB의 기본 키가 막는다), 만든 사람이 누른 것은 세지 않는다. 세지 못해도 공유에는 영향이 없다.
export async function recordShare(workId: string): Promise<void> {
  try {
    if (typeof workId !== "string" || !isUuid(workId) || !mayRecord(await headers())) return;
    const sb = await createAuthClient();
    if ((await sb.rpc("story_is_author", { p_work: workId })).data === true) return;
    const admin = createAdminClient();
    const work = await admin.from("story_works").select("id").eq("id", workId).eq("is_published", true).maybeSingle();
    if (!work.data) return;
    const jar = await cookies();
    let anon = anonFrom(jar.get(ANON_COOKIE)?.value);
    if (!anon) {
      anon = newAnon();
      jar.set(ANON_COOKIE, anon, { path: "/", maxAge: ANON_COOKIE_DAYS * 86400, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
    }
    await admin.from("mkt_shares").insert({ work_id: workId, anon_id: anon });
  } catch {
    // 세는 것은 덤이다
  }
}
