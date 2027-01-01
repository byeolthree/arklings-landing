"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { intOr, kstToIso, str, UUID, type AdminState } from "@/lib/admin/gate";
import { ownerOfPost, publishMessage, publishPost } from "@/lib/channels/publish";
import { ADAPT_FAIL, distribute } from "@/lib/marketing/distribute";
import { defaultHashtags, POST_LIMIT, threadPosts } from "@/lib/marketing/editions";
import { publicBase } from "@/lib/marketing/link";
import { loadSource, POST_COLS } from "@/lib/marketing/load";
import { startMail } from "@/lib/marketing/mail";
import { dayTimeText, isQuietHour } from "@/lib/marketing/numbers";
import { signupToken, tokenHash } from "@/lib/marketing/token";
import { CHANNEL_LABEL, CHANNELS, DECISIONS, isChannel, isMetric, METRIC_LABEL, METRICS, type Channel, type DecisionKind, type Post } from "@/lib/marketing/types";
import { isMailConfigured, sendMail } from "@/lib/mail";
import { getOrigin } from "@/lib/origin";
import { bannerImageExt, DEMAND_IMAGE_BUCKET, MAX_BANNER_BYTES } from "@/lib/story-files";
import { studioDbError, studioGate, type StudioGate } from "@/lib/studio";
import { createAdminClient } from "@/lib/supabase/admin";

// 창작자 「내 작품」의 배포함·성적판·조정 기록·수요 알아보기·프로필 링크 서버 동작. 모든 동작이 맨 위에서 studioGate()로 로그인·이메일 확인을 다시 보고,
// 「내 작품인지·내가 만든 소개인지」는 DB 규칙(0060)이 막는다.
// 로그인한 본인 연결(RLS)로 저장한다. 서버 전용 열쇠는 시작 소식을 보낼 때(신청한 사람의 이메일 읽기)만 쓴다.
type G = StudioGate;
const BASE = "/studio";
const done = (message: string): AdminState => {
  revalidatePath(BASE, "layout");
  return { ok: true, message };
};
const bad = (message: string): AdminState => ({ message });
const badAt = (field: string, message: string): AdminState => ({ message: "빨간 글자가 있는 칸을 고쳐 주세요.", errors: { [field]: message } }); // 틀린 칸 바로 아래에 이유를 보여 준다
const db = (m: string) => bad(studioDbError(m));
const text = (fd: FormData, k: string) => str(fd, k).replace(/\r\n/g, "\n").trim();
const len = (s: string) => Array.from(s).length;

// 배포함: 고른 회차(또는 작품 소개·수요 소개)를 AI가 채널마다 각색해 저장한다. channel을 주면 그 채널만 한 번 더 만든다.
export async function makePosts(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const [episode, work, demand] = ["episode", "work", "demand"].map((k) => str(fd, k));
  if (!UUID.test(episode || work || demand)) return bad("올릴 것을 먼저 골라 주세요.");
  const only = str(fd, "channel");
  if (only && !isChannel(only)) return bad("채널을 찾지 못했어요.");
  const r = await distribute(g, episode ? { episode } : work ? { work } : { demand }, only ? [only as Channel] : CHANNELS, { upto: intOr(fd, "upto", 0) || 10, again: !!only });
  if ("db" in r) return db(r.db);
  if ("missing" in r) return bad(r.missing === "source" ? "원본을 찾지 못했어요." : r.missing === "text" ? "실을 글이 없어요. 본문이나 소개를 먼저 올려 주세요." : ADAPT_FAIL[r.missing]);
  const lost = r.failed.map((c) => CHANNEL_LABEL[c]).join(", ");
  if (!r.made) return bad(lost ? ADAPT_FAIL[r.why ?? "retry"] : "다시 각색할 글이 없어요. 이미 올렸거나 예약한 글이에요.");
  return done(lost ? `각색했어요. ${lost}는 하지 못했어요. 그 채널만 다시 각색해 주세요.` : only ? `${CHANNEL_LABEL[only as Channel]}에 맞게 각색했어요. 보고 고친 뒤 올려 주세요.` : "채널마다 맞게 각색했어요. 보고 고친 뒤 올려 주세요.");
}

// 배포함의 카드 하나: 저장 / 스레드에 올리기 / 예약·예약 거두기 / 직접 올렸다고 적기 / 다음에도 이렇게 / 올리기 전으로
export async function savePost(_p: AdminState, fd: FormData): Promise<AdminState & { url?: string }> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const id = str(fd, "id");
  if (!UUID.test(id)) return bad("게시물을 찾지 못했어요.");
  const cur = await g.sb.from("mkt_posts").select(POST_COLS).eq("id", id).limit(1);
  if (cur.error) return db(cur.error.message);
  const post = (cur.data as Post[])[0];
  if (!post) return bad("게시물을 찾지 못했어요.");
  const act = str(fd, "do");

  if (act === "undo") {
    const r = await g.sb.from("mkt_posts").update({ status: "ready", posted_at: null, updated_at: new Date().toISOString() }).eq("id", id);
    return r.error ? db(r.error.message) : done("올리기 전으로 되돌렸어요. 채널에 올린 글은 그대로 있어요.");
  }
  const url = text(fd, "external_url");
  if (url && !/^https:\/\/[^\s"'<>]{4,490}$/.test(url)) return badAt("external_url", "올린 글 주소는 https:// 로 시작해야 해요.");

  if (act === "url") {
    const r = await g.sb.from("mkt_posts").update({ external_url: url || null }).eq("id", id);
    return r.error ? db(r.error.message) : done("올린 글 주소를 저장했어요.");
  }

  if (act === "unqueue") {
    const r = await g.sb.from("mkt_posts").update({ pub_state: null }).eq("id", id).eq("pub_state", "queued").select("id");
    return r.error ? db(r.error.message) : r.data?.length ? done("예약을 거뒀어요.") : bad("이미 올리기 시작했어요. 화면을 새로 열어 확인해 주세요.");
  }
  const publish = async (site: { url: string }): Promise<AdminState & { url?: string }> => {
    const admin = createAdminClient();
    if ((await ownerOfPost(admin, id))?.owner !== g.userId) return bad("내 작품의 글만 올릴 수 있어요.");
    const r = await publishPost(admin, id, site.url);
    revalidatePath(BASE, "layout");
    if ("busy" in r) return bad("이미 올리고 있거나 올린 글이에요. 화면을 새로 열어 확인해 주세요.");
    if (!r.ok) return bad(r.message);
    const sent = (await admin.from("mkt_posts").select("external_url").eq("id", id).limit(1)).data?.[0] as { external_url: string | null } | undefined; // 팝업에서 바로 열 글 주소
    return { ...done(`${CHANNEL_LABEL[post.channel]}에 보냈어요. 내 휴대폰 앱에서 글이 보이는지 확인해 주세요.`), url: sent?.external_url ?? undefined };
  };
  if ((act === "publish" || act === "queue") && post.channel === "youtube") return bad("유튜브는 배포함에서 영상을 붙여 올려 주세요.");
  const site = await publicBase();
  if (act === "queue" && !site.live) return bad("여기는 미리보기 사이트라 예약은 되지 않아요. 지금 올리기는 할 수 있어요.");
  if (act === "publish" && !site.direct) return bad("지금 주소에서는 채널에 올리지 않아요. 실제 사이트의 배포함에서 올려 주세요.");
  if (act === "publish" && post.pub_state === "failed" && post.pub_ids.length) return publish(site); // 일부가 올라간 글은 그대로 이어서 올린다
  if (act === "posted" && post.pub_state === "failed") {
    const r = await g.sb.from("mkt_posts").update({ status: "posted", posted_at: new Date().toISOString(), external_url: url || null }).eq("id", id);
    return r.error ? db(r.error.message) : done("올린 것으로 적었어요.");
  }

  const n = Math.min(60, Math.max(0, intOr(fd, "parts", 0)));
  const parts = Array.from({ length: n }, (_, i) => text(fd, `part_${i}`)).filter(Boolean);
  const caption = text(fd, "caption");
  const hashtags = text(fd, "hashtags").replace(/\s+/g, " ");
  const title = text(fd, "title") || post.title;
  const planned = kstToIso(str(fd, "planned_at"));
  if (planned === undefined) return badAt("planned_at", "올릴 시각을 다시 확인해 주세요.");
  if (len(title) > 120) return bad("제목은 120자까지 쓸 수 있어요.");
  if (post.channel === "youtube" && len(title) > 100) return bad("유튜브 제목은 100자까지 쓸 수 있어요.");
  if (len(caption) > 5000 || len(hashtags) > 500) return bad("소개 문구나 해시태그가 너무 길어요.");
  const limit = POST_LIMIT[post.channel];
  const long = limit ? threadPosts(post.channel, { parts, caption }, `${site.url}/go/0000000`).findIndex((p) => limit.count(p) > limit.max) : -1;
  if (long >= 0) return badAt(`part_${long}`, post.channel === "x" ? `${long + 1}번째 글이 너무 길어요. X는 글 하나에 한글 140자까지 올릴 수 있어요.` : `${long + 1}번째 글이 500자를 넘어요. 스레드는 글 하나에 링크를 포함해 500자까지 올릴 수 있어요.`);

  const edit = { title, parts, caption, hashtags, planned_at: planned, updated_at: new Date().toISOString() };
  if (act === "queue") {
    if (!planned || new Date(planned).getTime() < Date.now() + 60_000) return badAt("planned_at", "올릴 시각을 지금보다 뒤로 적어 주세요.");
    if (!parts.length) return bad("올릴 글이 비어 있어요.");
    const acc = await g.sb.from("mkt_accounts").select("broken").eq("owner_id", g.userId).eq("channel", post.channel).limit(1);
    if (acc.error) return db(acc.error.message);
    if (!acc.data?.length || acc.data[0].broken) return bad(publishMessage(post.channel, "account"));
  }
  // 「직접 올렸다」고만 적힌 글을 여기서 올리거나 예약하면 올리기 전으로 되돌린 뒤에 한다(아클링스가 올린 글은 되돌리지 않는다)
  const again = (act === "publish" || act === "queue") && post.status === "posted" && !post.pub_ids.length;
  const extra = again ? { status: "ready", posted_at: null, external_url: null, ...(act === "queue" ? { pub_state: "queued" } : {}) } : act === "posted" ? { status: "posted", posted_at: new Date().toISOString(), external_url: url || null } : act === "queue" ? { pub_state: "queued" } : {};
  const r = await g.sb.from("mkt_posts").update({ ...edit, ...extra }).eq("id", id).select("id");
  if (r.error) return db(r.error.message);
  if (!r.data?.length) return bad("게시물을 찾지 못했어요.");
  if (act === "publish") return publish(site);
  if (act === "queue") return done(`${dayTimeText(planned!)}에 올리도록 예약했어요. 5분쯤 늦을 수 있어요.`);

  if (act === "rule") {
    const src = await loadSource(g.sb, post.episode_id ? { episode: post.episode_id } : post.work_id ? { work: post.work_id } : { demand: post.demand_id ?? "" }, g.userId).catch(() => null);
    const own = new Set(src ? defaultHashtags(src.src).split(" ") : []);
    const rule = { owner_id: g.userId, channel: post.channel, link_text: (caption.split("\n").filter((x) => x.trim()).pop() ?? "").slice(0, 200), hashtags: hashtags.split(" ").filter((t) => t && !own.has(t)).join(" "), updated_at: new Date().toISOString() };
    const up = await g.sb.from("mkt_channel_rules").upsert(rule);
    if (up.error) return db(up.error.message);
    return done(`${CHANNEL_LABEL[post.channel]} 규칙에 저장했어요. 다음에 각색하는 글부터 적용돼요.`);
  }
  return done(act === "posted" ? `${CHANNEL_LABEL[post.channel]}에 올린 것으로 적었어요. 이제 이 링크로 온 방문이 성적판에 모여요.` : "저장했어요.");
}

export async function deletePost(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const id = str(fd, "id");
  if (!UUID.test(id)) return bad("게시물을 찾지 못했어요.");
  const r = await g.sb.from("mkt_posts").delete().eq("id", id).eq("status", "ready").select("id");
  if (r.error) return db(r.error.message);
  if (!r.data?.length) return bad("이미 올린 게시물은 지울 수 없어요. 성적이 이 게시물에 모여 있어요.");
  return done("이 채널에는 올리지 않기로 했어요.");
}

export async function saveGoals(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const work = str(fd, "work_id");
  if (!UUID.test(work)) return bad("작품을 먼저 골라 주세요.");
  const set: { work_id: string; metric: string; target: number; updated_at: string }[] = [];
  const clear: string[] = [];
  for (const m of METRICS) {
    const v = text(fd, `goal_${m}`).replace("%", "");
    if (!v) { clear.push(m); continue; }
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0 || n > 100) return badAt(`goal_${m}`, "0보다 크고 100까지의 숫자로 적어 주세요.");
    set.push({ work_id: work, metric: m, target: Math.round(n * 10) / 10, updated_at: new Date().toISOString() });
  }
  if (set.length) {
    const r = await g.sb.from("mkt_goals").upsert(set);
    if (r.error) return db(r.error.message);
  }
  if (clear.length) {
    const r = await g.sb.from("mkt_goals").delete().eq("work_id", work).in("metric", clear);
    if (r.error) return db(r.error.message);
  }
  return done(set.length ? `목표를 저장했어요. ${set.map((x) => `${METRIC_LABEL[x.metric as keyof typeof METRIC_LABEL]} ${x.target}%`).join(", ")}` : "목표를 모두 비웠어요.");
}

// 성적판의 목표. 폼에 실린 칸만 고친다(실리지 않은 목표는 그대로). 비율은 mkt_goals, 사람 수·횟수와 「지금 하나」는 mkt_boards(0064)
const COUNT_KEYS = ["star", "visits", "visitors", "opened", "again", "paid", "shares"] as const;
export async function saveBoard(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const work = str(fd, "work_id");
  if (!UUID.test(work)) return bad("작품을 먼저 골라 주세요.");
  const value = (k: string) => text(fd, k).replace(/[%,\s명번]/g, "");
  const set: { work_id: string; metric: string; target: number; updated_at: string }[] = [];
  const clear: string[] = [];
  for (const m of METRICS) {
    if (!fd.has(`goal_${m}`)) continue;
    const v = value(`goal_${m}`);
    if (!v) { clear.push(m); continue; }
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0 || n > 100) return badAt(`goal_${m}`, "0보다 크고 100까지의 숫자로 적어 주세요.");
    set.push({ work_id: work, metric: m, target: Math.round(n * 10) / 10, updated_at: new Date().toISOString() });
  }
  const counts: Record<string, number | null> = {};
  for (const k of COUNT_KEYS) {
    if (!fd.has(`n_${k}`)) continue;
    const v = value(`n_${k}`);
    const n = Number(v);
    if (v && (!Number.isInteger(n) || n <= 0 || n > (k === "opened" ? 100 : 100_000_000))) return badAt(`n_${k}`, k === "opened" ? "1부터 100까지의 숫자로 적어 주세요." : "1 이상의 숫자로 적어 주세요.");
    counts[k] = v ? n : null;
  }
  if (set.length) {
    const r = await g.sb.from("mkt_goals").upsert(set);
    if (r.error) return db(r.error.message);
  }
  if (clear.length) {
    const r = await g.sb.from("mkt_goals").delete().eq("work_id", work).in("metric", clear);
    if (r.error) return db(r.error.message);
  }
  const focus = str(fd, "focus");
  const cur = await g.sb.from("mkt_boards").select("targets").eq("work_id", work).limit(1);
  if (!cur.error) {
    const targets: Record<string, number> = { ...((cur.data?.[0]?.targets ?? {}) as Record<string, number>) };
    for (const [k, v] of Object.entries(counts)) if (v === null) delete targets[k]; else targets[k] = v;
    const r = await g.sb.from("mkt_boards").upsert({ work_id: work, targets, ...(isMetric(focus) ? { focus } : {}), updated_at: new Date().toISOString() });
    if (r.error) return db(r.error.message);
  }
  revalidatePath(BASE, "layout");
  if (cur.error && Object.values(counts).some((v) => v !== null)) return bad("비율 목표는 저장했어요. 사람 수·횟수 목표와 「지금 하나」는 아직 저장할 준비가 안 됐어요.");
  redirect(`${BASE}/scores?work=${work}`);
}

export async function addChange(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const work = str(fd, "work_id");
  const item = text(fd, "item");
  const metric = str(fd, "metric");
  const channel = str(fd, "channel");
  const days = intOr(fd, "days", 14);
  if (!UUID.test(work)) return bad("작품을 먼저 골라 주세요.");
  if (!item || len(item) > 60) return badAt("item", "무엇을 바꾸는지 60자 안으로 적어 주세요.");
  if (!isMetric(metric) || (channel && !isChannel(channel)) || ![7, 14, 28].includes(days)) return bad("고른 값을 다시 확인해 주세요.");
  const [before, after, expect] = [text(fd, "before_text"), text(fd, "after_text"), text(fd, "expect")];
  if (len(before) > 300 || len(after) > 300 || len(expect) > 200) return bad("적은 글이 너무 길어요.");
  const prev = str(fd, "prev_id");
  const r = await g.sb.from("mkt_changes").insert({ work_id: work, item, metric, channel: channel || null, days, before_text: before, after_text: after, expect, prev_id: UUID.test(prev) ? prev : null }).select("id").single();
  if (r.error) return db(r.error.message);
  revalidatePath(BASE, "layout");
  redirect(`${BASE}/changes?work=${work}&added=${r.data.id}`);
}

export async function decideChange(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const id = str(fd, "id");
  const d = str(fd, "do");
  if (!UUID.test(id) || !["keep", "revert", "again"].includes(d)) return bad("조정 기록을 찾지 못했어요.");
  const r = await g.sb.from("mkt_changes").update({ decision: d, decided_at: new Date().toISOString() }).eq("id", id).is("decision", null).select("work_id, item, channel, metric, before_text, after_text");
  if (r.error) return db(r.error.message);
  const c = r.data?.[0] as { work_id: string; item: string; channel: Channel | null; metric: string; before_text: string; after_text: string } | undefined;
  if (!c) return bad("이미 결정한 기록이에요.");
  if (d === "again") {
    revalidatePath(BASE, "layout");
    redirect(`${BASE}/changes?${new URLSearchParams({ work: c.work_id, new: "1", item: c.item, metric: c.metric, before: c.after_text, prev: id, ...(c.channel ? { channel: c.channel } : {}) })}`);
  }
  // 링크 문구를 바꾼 기록이면 채널 규칙도 바꾸기 전으로 돌려놓는다
  if (d === "revert" && c.channel && c.before_text && c.item === "링크 문구") {
    const up = await g.sb.from("mkt_channel_rules").update({ link_text: c.before_text.slice(0, 200), updated_at: new Date().toISOString() }).eq("owner_id", g.userId).eq("channel", c.channel);
    if (!up.error) return done("되돌렸어요. 다음에 만드는 판부터 전의 문구를 써요. 이미 올린 게시물은 바뀌지 않아요.");
  }
  return done(d === "keep" ? "유지하기로 적었어요." : "되돌리기로 적었어요. 바꾼 것은 직접 되돌려 주세요. 이미 올린 게시물은 바뀌지 않아요.");
}

// ---- 수요 알아보기 ----
async function uploadImage(g: G, demand: string, fd: FormData): Promise<{ path: string | null } | { error: string }> {
  const f = fd.get("image");
  if (!(f instanceof File) || f.size === 0) return { path: null };
  if (f.size > MAX_BANNER_BYTES) return { error: "그림은 2MB까지 올릴 수 있어요. 크기를 줄여 다시 올려 주세요." };
  const bytes = new Uint8Array(await f.arrayBuffer());
  const ext = bannerImageExt(bytes);
  if (!ext) return { error: "이 파일은 올릴 수 없어요. JPG, PNG, WebP로 바꿔 주세요." };
  const path = `${demand}/${crypto.randomUUID()}.${ext}`;
  const up = await g.sb.storage.from(DEMAND_IMAGE_BUCKET).upload(path, bytes, { contentType: ext === "jpg" ? "image/jpeg" : `image/${ext}`, upsert: false });
  return up.error ? { error: "그림을 올리지 못했어요. 잠시 뒤 다시 시도해 주세요." } : { path };
}

function demandFields(fd: FormData): { value: Record<string, unknown> } | { error: string; field: string } {
  const title = text(fd, "title");
  const [preview, question] = [text(fd, "preview"), text(fd, "question")];
  const goal = text(fd, "goal").replace(/[,\s명]/g, "");
  const starts = str(fd, "starts_on");
  const days = intOr(fd, "days", 14);
  if (!title || len(title) > 60 || /[<>]/.test(title)) return { field: "title", error: "작품 제목을 60자 안으로 적어 주세요. < > 기호는 쓸 수 없어요." };
  if (len(preview) > 5000) return { field: "preview", error: "미리보기는 5000자까지 실을 수 있어요." };
  if (len(question) > 100) return { field: "question", error: "질문은 100자까지 쓸 수 있어요." };
  if (goal && !/^[1-9]\d{0,5}$/.test(goal)) return { field: "goal", error: "1명 이상으로 적어 주세요. 모르겠으면 비워 둬도 돼요." };
  if (starts && !/^\d{4}-\d{2}-\d{2}$/.test(starts)) return { field: "starts_on", error: "시작 예정일을 다시 확인해 주세요." };
  if (days < 1 || days > 90) return { field: "days", error: "알아볼 기간은 1일부터 90일까지예요." };
  return { value: { title, preview, question, goal: goal ? Number(goal) : null, starts_on: starts || null, days } };
}

export async function createDemand(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const f = demandFields(fd);
  if ("error" in f) return badAt(f.field, f.error);
  const intro = text(fd, "intro");
  if (!intro || len(intro) > 1000) return badAt("intro", "소개 문구를 1000자 안으로 적어 주세요.");
  const ins = await g.sb.from("mkt_demands").insert(f.value).select("id").single();
  if (ins.error) return db(ins.error.message);
  const id = String(ins.data.id);
  const img = await uploadImage(g, id, fd); // 그림은 소개의 번호 아래에 두므로 만든 다음에 올린다
  if ("error" in img) {
    await g.sb.from("mkt_demands").delete().eq("id", id);
    return bad(img.error);
  }
  const a = await g.sb.rpc("mkt_new_angle", { p_demand: id, p_name: "첫 번째 소개", p_intro: intro, p_audience: "", p_image: img.path ?? "" });
  if (a.error) {
    await g.sb.from("mkt_demands").delete().eq("id", id);
    return db(a.error.message);
  }
  if (str(fd, "do") === "open") {
    const o = await g.sb.from("mkt_demands").update({ status: "open" }).eq("id", id);
    if (o.error) return db(o.error.message);
  }
  revalidatePath(BASE, "layout");
  redirect(`${BASE}/demand?id=${id}`);
}

// 제목·소개·미리보기·질문·목표·기간 고치기. 처음 적은 목표는 DB가 지킨다
export async function updateDemand(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const id = str(fd, "id");
  if (!UUID.test(id)) return bad("소개 페이지를 찾지 못했어요.");
  const f = demandFields(fd);
  if ("error" in f) return badAt(f.field, f.error);
  const intro = text(fd, "intro");
  if (!intro || len(intro) > 1000) return badAt("intro", "소개 문구를 1000자 안으로 적어 주세요.");
  const r = await g.sb.from("mkt_demands").update(f.value).eq("id", id).select("opened_at");
  if (r.error) return db(r.error.message);
  if (!r.data?.length) return bad("소개 페이지를 찾지 못했어요.");
  const img = r.data[0].opened_at ? { path: null } : await uploadImage(g, id, fd); // 연 뒤의 그림은 새 소개를 세울 때 바꾼다
  if ("error" in img) return bad(img.error);
  const a = await g.sb.from("mkt_angles").update({ intro, ...(img.path ? { image_path: img.path } : {}) }).eq("demand_id", id).eq("is_current", true);
  return a.error ? db(a.error.message) : done("저장했어요.");
}

// 열기 / 닫기 / 작품과 잇기 / 지우기(열기 전만)
export async function setDemand(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const id = str(fd, "id");
  const act = str(fd, "do");
  if (!UUID.test(id)) return bad("소개 페이지를 찾지 못했어요.");
  if (act === "delete") {
    const r = await g.sb.from("mkt_demands").delete().eq("id", id).eq("status", "draft").select("id");
    if (r.error) return db(r.error.message);
    if (!r.data?.length) return bad("한 번 연 소개 페이지는 지우지 않고 닫을 수 있어요.");
      revalidatePath(BASE, "layout");
    redirect(`${BASE}/demand`);
  }
  if (act === "link") {
    const work = str(fd, "work_id");
    if (work && !UUID.test(work)) return bad("작품을 다시 골라 주세요.");
    const r = await g.sb.from("mkt_demands").update({ work_id: work || null }).eq("id", id);
    if (r.error) return db(r.error.message);
    return done(work ? "작품과 이었어요. 작품이 공개되면 소개 페이지로 온 분들이 바로 작품으로 가요." : "작품과의 연결을 풀었어요.");
  }
  if (act !== "open" && act !== "close") return bad("다시 시도해 주세요.");
  const r = await g.sb.from("mkt_demands").update({ status: act === "open" ? "open" : "closed" }).eq("id", id);
  if (r.error) return db(r.error.message);
  return done(act === "open" ? "소개 페이지를 열었어요." : "소개 페이지를 닫았어요. 새 신청은 받지 않아요.");
}

// 네 가지 결정. 소개를 바꾸는 결정이면 새 소개를 함께 세운다
export async function decideDemand(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const id = str(fd, "id");
  const d = str(fd, "decision") as DecisionKind;
  if (!UUID.test(id) || !DECISIONS.includes(d)) return bad("네 가지 중 하나를 골라 주세요.");
  const [reason, expect] = [text(fd, "reason"), text(fd, "expect")];
  if (len(reason) > 300 || len(expect) > 300) return bad("이유와 기대는 300자까지 쓸 수 있어요.");
  const change = d === "start_new" || d === "again";
  const [name, intro, audience] = [text(fd, "name"), text(fd, "intro"), text(fd, "audience")];
  if (change && (!name || len(name) > 40)) return badAt("name", "새 소개의 이름을 40자 안으로 적어 주세요. 나중에 비교할 때 보여요.");
  if (change && (!intro || len(intro) > 1000)) return badAt("intro", "새 소개 문구를 1000자 안으로 적어 주세요.");
  if (len(audience) > 100) return badAt("audience", "누구에게 알릴지는 100자까지 쓸 수 있어요.");
  const [rep, cur] = await Promise.all([g.sb.rpc("mkt_demand_report", { p_id: id }), g.sb.from("mkt_angles").select("id, image_path").eq("demand_id", id).eq("is_current", true).limit(1)]);
  if (rep.error || cur.error) return db((rep.error ?? cur.error)!.message);
  const now = rep.data as { visitors: number; signups: number };
  const angle = (cur.data as { id: string; image_path: string | null }[])[0];
  if (!angle) return bad("소개 페이지를 찾지 못했어요.");
  const img = change ? await uploadImage(g, id, fd) : { path: null };
  if ("error" in img) return bad(img.error);
  const ins = await g.sb.from("mkt_decisions").insert({ demand_id: id, angle_id: angle.id, decision: d, reason, expect, visitors: now.visitors, signups: now.signups });
  if (ins.error) return db(ins.error.message);
  if (change) {
    const a = await g.sb.rpc("mkt_new_angle", { p_demand: id, p_name: name, p_intro: intro, p_audience: audience, p_image: img.path ?? angle.image_path ?? "" });
    if (a.error) return db(a.error.message);
  }
  const st = await g.sb.from("mkt_demands").update({ status: d === "hold" ? "closed" : "open" }).eq("id", id);
  if (st.error) return db(st.error.message);
  return done(
    d === "hold" ? "미뤄 두었어요. 신청한 분들은 그대로 남아요."
      : d === "again" ? "새 소개로 바꿨어요. 배포함에서 새 소개로 다시 알려 보세요."
        : "시작하기로 적었어요. 작품을 올린 뒤 아래에서 이어 주세요.",
  );
}

const SEND_AT_ONCE = 40;
// 시작 소식: 확인을 마친 신청자에게 한 번만. 한 번 누를 때 40명까지 보내고 남은 수를 알려 준다
export async function sendStartNews(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const id = str(fd, "id");
  if (!UUID.test(id)) return bad("소개 페이지를 찾지 못했어요.");
  if (!(await publicBase()).live) return bad("여기는 미리보기 사이트라 소식을 보내지 않아요. 실제 사이트에서 보낼 수 있어요.");
  if (isQuietHour()) return bad("홍보성 소식은 밤 9시부터 아침 8시까지 보낼 수 없어요. 아침 8시 뒤에 다시 눌러 주세요.");
  if (!isMailConfigured()) return bad("메일 설정이 아직 없어 보내지 못했어요.");
  const note = text(fd, "note");
  if (len(note) > 1000) return badAt("note", "전할 말은 1000자까지 쓸 수 있어요.");
  const d = await g.sb.from("mkt_demands").select("title, work_id").eq("id", id).limit(1);
  if (d.error) return db(d.error.message);
  const row = d.data?.[0] as { title: string; work_id: string | null } | undefined;
  if (!row?.work_id) return bad("시작한 작품과 먼저 이어 주세요.");
  const w = await g.sb.from("story_works").select("title, is_published").eq("id", row.work_id).limit(1);
  const work = w.data?.[0] as { title: string; is_published: boolean } | undefined;
  if (!work?.is_published) return bad("작품이 아직 공개되지 않았어요. 공개한 뒤에 보낼 수 있어요.");

  const admin = createAdminClient();
  const q = await admin.from("mkt_signups").select("id, email").eq("demand_id", id).not("confirmed_at", "is", null).is("start_mail_at", null).order("created_at").limit(SEND_AT_ONCE);
  if (q.error) return db(q.error.message);
  const people = (q.data ?? []) as { id: string; email: string }[];
  if (!people.length) return bad("보낼 분이 없어요. 신청한 분에게 이미 모두 보냈거나 아직 신청이 없어요.");
  const origin = await getOrigin();
  let sent = 0;
  let failed = 0;
  const one = async (s: { id: string; email: string }) => {
    const token = signupToken(id, s.email);
    // 두 번 누르거나 창 두 개에서 눌러도 한 사람에게 한 번만 가도록, 보내기 전에 먼저 차지한다
    const mine = await admin.from("mkt_signups").update({ start_mail_at: new Date().toISOString(), token_hash: tokenHash(token) }).eq("id", s.id).is("start_mail_at", null).select("id");
    if (mine.error || !mine.data?.length) return;
    const m = await sendMail({ to: s.email, ...startMail({ title: work.title, note, link: `${origin}/stories/${row.work_id}`, stop: `${origin}/soon/stop?t=${token}` }) });
    if (m.ok) sent += 1;
    else {
      failed += 1;
      await admin.from("mkt_signups").update({ start_mail_at: null }).eq("id", s.id);
    }
  };
  for (let i = 0; i < people.length; i += 4) {
    await Promise.all(people.slice(i, i + 4).map(one));
    if (failed >= 4 && sent === 0) break; // 메일 서버가 받지 않으면 계속 두드리지 않는다
  }
  if (sent) await g.sb.from("mkt_demands").update({ start_mail_at: new Date().toISOString() }).eq("id", id);
  if (!sent) return bad("메일을 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.");
  return done(`${sent}명에게 보냈어요.${failed ? ` ${failed}명에게는 보내지 못했어요. 다시 누르면 남은 분에게 보내요.` : people.length === SEND_AT_ONCE ? " 남은 분이 있으면 한 번 더 눌러 주세요." : ""}`);
}

// 프로필 링크 페이지의 주소 끝 글자
export async function saveSlug(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await studioGate();
  if ("error" in g) return bad(g.error);
  const slug = str(fd, "slug").trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{2,29}$/.test(slug)) return badAt("slug", "영어 소문자와 숫자, - 로 3자에서 30자까지 적어 주세요.");
  const r = await g.sb.from("mkt_link_pages").update({ slug, updated_at: new Date().toISOString() }).eq("owner_id", g.userId).select("slug");
  if (r.error) return r.error.message.includes("duplicate key") ? badAt("slug", "이미 누가 쓰고 있는 글자예요. 다른 글자로 적어 주세요.") : db(r.error.message);
  if (!r.data?.length) return bad("화면을 새로 연 뒤 다시 바꿔 주세요.");
  return done("바꿨어요. 채널 프로필에 걸어 둔 주소도 새 주소로 바꿔 주세요.");
}
