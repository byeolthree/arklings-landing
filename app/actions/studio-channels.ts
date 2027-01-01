"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { str, UUID, type AdminState } from "@/lib/admin/gate";
import { THREADS_CALLBACK, THREADS_STATE } from "@/lib/channels/connect";
import { openAccount, ownerOfPost, pullStats, resetDeleted, sendTrial } from "@/lib/channels/publish";
import { authorizeUrl, threadsApp } from "@/lib/channels/threads";
import { linkBase } from "@/lib/marketing/link";
import { CHANNEL_LABEL, isChannel, SEEN } from "@/lib/marketing/types";
import { cleanStyle, readStyleFile } from "@/lib/marketing/style-file";
import { studioDbError, studioGate } from "@/lib/studio";
import { createAdminClient } from "@/lib/supabase/admin";

// 배포함의 도구: 내 스타일 파일, 스레드 계정 연결·해제, 성적 바로 가져오기. 맨 위에서 studioGate()로 다시 확인한다.
const bad = (message: string): AdminState => ({ message });
const done = (message: string): AdminState => {
  revalidatePath("/studio", "layout");
  return { ok: true, message };
};

export async function saveStyle(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const ch = str(fd, "channel");
  if (ch) return saveChannelStyle(g.sb, g.userId, ch, fd);
  if (str(fd, "do") === "delete") {
    const r = await g.sb.from("mkt_styles").delete().eq("owner_id", g.userId);
    return r.error ? bad(studioDbError(r.error.message)) : done("스타일 파일을 지웠어요. 다음부터는 원본의 문체를 따라 각색해요.");
  }
  if (str(fd, "do") === "edit") {
    const s = cleanStyle(str(fd, "body"));
    if (!s.ok) return bad(s.error);
    const r = await g.sb.from("mkt_styles").update({ body: s.body, updated_at: new Date().toISOString() }).eq("owner_id", g.userId).select("name");
    if (r.error) return bad(studioDbError(r.error.message));
    return r.data?.length ? done("스타일을 저장했어요. 다음에 각색하는 글부터 따라요.") : bad("스타일 파일을 먼저 올려 주세요.");
  }
  const f = fd.get("file");
  if (!(f instanceof File) || !f.size) return bad("올릴 파일을 골라 주세요.");
  const s = f.size > 4_000_000 ? null : readStyleFile(f.name, new Uint8Array(await f.arrayBuffer()));
  if (!s) return bad("파일은 1MB까지 올릴 수 있어요.");
  if (!s.ok) return bad(s.error);
  const r = await g.sb.from("mkt_styles").upsert({ owner_id: g.userId, name: s.name, body: s.body, updated_at: new Date().toISOString() });
  return r.error ? bad(studioDbError(r.error.message)) : done("스타일 파일을 올렸어요. 다음에 각색하는 글부터 따라요.");
}

// 채널 하나의 스타일 파일(0064). 올리기와 지우기만 한다. 고치려면 파일을 다시 올린다
async function saveChannelStyle(sb: Extract<Awaited<ReturnType<typeof studioGate>>, { sb: unknown }>["sb"], owner: string, channel: string, fd: FormData): Promise<AdminState> {
  if (!isChannel(channel)) return bad("채널을 찾지 못했어요.");
  const fail = (m: string) => bad(/schema cache|does not exist|could not find/i.test(m) ? "채널별 파일은 아직 준비 중이에요." : studioDbError(m));
  if (str(fd, "do") === "delete") {
    const r = await sb.from("mkt_channel_styles").delete().eq("owner_id", owner).eq("channel", channel);
    return r.error ? fail(r.error.message) : done(`${CHANNEL_LABEL[channel]} 지침 파일을 지웠어요.`);
  }
  const f = fd.get("file");
  if (!(f instanceof File) || !f.size) return bad("올릴 파일을 골라 주세요.");
  const s = f.size > 4_000_000 ? null : readStyleFile(f.name, new Uint8Array(await f.arrayBuffer()));
  if (!s) return bad("파일은 1MB까지 올릴 수 있어요.");
  if (!s.ok) return bad(s.error);
  const r = await sb.from("mkt_channel_styles").upsert({ owner_id: owner, channel, name: s.name, body: s.body, updated_at: new Date().toISOString() });
  return r.error ? fail(r.error.message) : done(`${CHANNEL_LABEL[channel]} 지침 파일을 올렸어요. 다음에 각색하는 글부터 따라요.`);
}

// 스레드의 허용 화면으로 보낸다. 돌아올 때 같은 브라우저, 같은 회원인지 쿠키로 확인한다
export async function connectThreads(): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const app = threadsApp();
  if (!app) return bad("스레드 앱 등록이 아직 끝나지 않아 연결할 수 없어요.");
  const base = await linkBase();
  const state = randomUUID();
  (await cookies()).set(THREADS_STATE, `${state}.${g.userId}`, { httpOnly: true, secure: base.startsWith("https"), sameSite: "lax", path: "/api/channels", maxAge: 600 });
  redirect(authorizeUrl(app.id, base + THREADS_CALLBACK, state));
}

export async function disconnectThreads(): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const r = await createAdminClient().from("mkt_accounts").delete().eq("owner_id", g.userId).eq("channel", "threads");
  return r.error ? bad(studioDbError(r.error.message)) : done("스레드 연결을 끊었어요. 이미 올린 글은 스레드에 그대로 있어요.");
}

export async function pullNow(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const id = str(fd, "id");
  if (!UUID.test(id)) return bad("게시물을 찾지 못했어요.");
  const admin = createAdminClient();
  if ((await ownerOfPost(admin, id))?.owner !== g.userId) return bad("내 작품의 글만 볼 수 있어요.");
  const p = (await admin.from("mkt_posts").select("pub_ids").eq("id", id).eq("status", "posted").limit(1)).data?.[0] as { pub_ids: string[] } | undefined;
  if (!p?.pub_ids.length) return bad("아클링스가 올린 글만 성적을 가져올 수 있어요.");
  const acc = await openAccount(admin, g.userId);
  if (!acc) return bad("스레드 계정을 다시 연결해 주세요.");
  return (await pullStats(admin, { id, root: p.pub_ids[0] }, g.userId, acc)) ? done("성적을 가져왔어요.") : bad("스레드에서 성적을 받지 못했어요. 잠시 뒤 다시 눌러 주세요.");
}

// 미리보기 사이트에서만: 스레드 계정을 비공개로 바꾼 뒤 보냈던 글을 원래 모양 그대로 한 번 더 보낸다
export async function tryThreads(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  if (process.env.VERCEL_ENV === "production") return bad("시험 글은 미리보기 사이트에서만 보낼 수 있어요.");
  if (str(fd, "private") !== "on") return bad("스레드 계정을 비공개로 바꾼 뒤 표시해 주세요.");
  const id = str(fd, "id");
  const admin = createAdminClient();
  if (!UUID.test(id) || (await ownerOfPost(admin, id))?.owner !== g.userId) return bad("내 작품의 글만 보낼 수 있어요.");
  const r = await sendTrial(admin, g.userId, id, { one: str(fd, "do") === "one" });
  return r.ok ? { ok: true, message: r.message } : bad(r.message);
}

// 보낸 글이 내 휴대폰에서 보이는지 주인이 적는다. 이 답이 있어야 「올림 확인」이 된다
export async function markSeen(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const [id, seen] = [str(fd, "id"), str(fd, "do")];
  if (!UUID.test(id) || (seen !== "yes" && seen !== "no")) return bad("게시물을 찾지 못했어요.");
  const admin = createAdminClient();
  if ((await ownerOfPost(admin, id))?.owner !== g.userId) return bad("내 작품의 글만 적을 수 있어요.");
  const r = await admin.from("mkt_posts").update({ pub_error: SEEN[seen] }).eq("id", id).eq("status", "posted").neq("pub_ids", "{}").select("id");
  if (r.error || !r.data?.length) return bad("저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.");
  return done(seen === "yes" ? "올라간 것으로 적었어요." : "안 보이는 것으로 적었어요.");
}

// 스레드에서 직접 지운 글: 정말 없어졌는지 스레드에 물어보고 「올리기 전」으로 되돌린다. 아클링스가 글을 지우지는 않는다
export async function confirmDeleted(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const id = str(fd, "id");
  if (!UUID.test(id)) return bad("게시물을 찾지 못했어요.");
  const admin = createAdminClient();
  if ((await ownerOfPost(admin, id))?.owner !== g.userId) return bad("내 작품의 글만 되돌릴 수 있어요.");
  const r = await resetDeleted(admin, id, g.userId);
  return r.ok ? done(r.message) : bad(r.message);
}
