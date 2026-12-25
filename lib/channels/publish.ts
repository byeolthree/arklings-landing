// 스레드에 실제로 올리기와 성적 가져오기(서버 전용 열쇠를 쓴다. 부르기 전에 주인을 확인한다).
// 같은 글이 두 번 올라가지 않게: ① 한 줄을 차지한 쪽만 올리고 ② 이어지는 글은 하나 올릴 때마다 번호를 적어 끊긴 곳부터 잇고
// ③ 공개하기 전에 넣어 둔 번호(pub_container)를 먼저 적어, 답을 못 받았으면 다음에 올라갔는지부터 확인한다.
import type { SupabaseClient } from "@supabase/supabase-js";
import { threadPosts, threadsCount } from "@/lib/marketing/editions";
import type { Post } from "@/lib/marketing/types";
import { lock, unlock } from "./crypt";
import * as api from "./threads";
import { threadsApp, ThreadsError, type Account, type FailKind } from "./threads";

const STALE_MS = 10 * 60_000; // 서버가 도중에 멈춘 것으로 보는 시간(함수 한 번은 5분을 넘지 못한다)
export const PUBLISH_MESSAGE: Record<FailKind | "account" | "hidden" | "creator" | "long" | "text" | "slow", string> = {
  token: "스레드 연결이 끊겼어요. 계정을 다시 연결한 뒤 올려 주세요.",
  limit: "스레드가 하루에 받는 글 수를 넘었어요. 내일 다시 올려 주세요.",
  refused: "스레드가 이 글을 받지 않았어요. 글을 확인한 뒤 다시 올려 주세요.",
  unknown: "스레드에서 답을 받지 못했어요. 다시 누르면 이미 올라간 글은 건너뛰고 이어서 올려요.",
  account: "스레드 계정을 먼저 연결해 주세요.",
  hidden: "아직 공개되지 않은 작품이에요. 승인을 받아 공개된 뒤에 올릴 수 있어요.",
  creator: "공인한 크리에이터만 올릴 수 있어요.",
  long: "500자를 넘는 글이 있어요. 줄인 뒤 다시 올려 주세요.",
  text: "올릴 글이 비어 있어요.",
  slow: "시간이 오래 걸려 멈췄어요. 다시 누르면 이어서 올려요.",
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function openAccount(sb: SupabaseClient, owner: string): Promise<Account | null> {
  const app = threadsApp();
  if (!app) return null;
  const { data } = await sb.from("mkt_accounts").select("account_id, token_enc, expires_at, broken").eq("owner_id", owner).eq("channel", "threads").limit(1);
  const a = data?.[0] as { account_id: string; token_enc: string; expires_at: string; broken: boolean } | undefined;
  if (!a || a.broken || new Date(a.expires_at).getTime() <= Date.now()) return null;
  const token = unlock(a.token_enc, `${owner}:threads`, app.secret);
  return token ? { id: a.account_id, token } : null;
}
const markBroken = (sb: SupabaseClient, owner: string) => sb.from("mkt_accounts").update({ broken: true }).eq("owner_id", owner).eq("channel", "threads");

type Row = { id: string; code: string; kind: string; work_id: string | null; episode_id: string | null; demand_id: string | null; parts: string[]; caption: string; hashtags: string; pub_ids: string[]; pub_container: string | null };
const COLS = "id, code, kind, work_id, episode_id, demand_id, parts, caption, hashtags, pub_ids, pub_container";

// 주인과, 독자에게 열려 있는지
async function ownerOf(sb: SupabaseClient, p: Pick<Row, "kind" | "work_id" | "episode_id" | "demand_id">): Promise<{ owner: string; open: boolean } | null> {
  if (p.demand_id) {
    const d = (await sb.from("mkt_demands").select("owner_id, status").eq("id", p.demand_id).limit(1)).data?.[0];
    return d?.owner_id ? { owner: d.owner_id, open: d.status === "open" } : null;
  }
  if (!p.work_id) return null;
  const w = (await sb.from("story_works").select("author_id, is_published").eq("id", p.work_id).limit(1)).data?.[0];
  if (!w?.author_id) return null;
  if (p.kind !== "episode") return { owner: w.author_id, open: w.is_published };
  const e = p.episode_id ? (await sb.from("story_episodes").select("is_published").eq("id", p.episode_id).limit(1)).data?.[0] : null;
  return { owner: w.author_id, open: w.is_published && !!e?.is_published };
}
export async function ownerOfPost(sb: SupabaseClient, id: string) {
  const p = (await sb.from("mkt_posts").select("kind, work_id, episode_id, demand_id").eq("id", id).limit(1)).data?.[0];
  return p ? ownerOf(sb, p) : null;
}
async function mayCreate(sb: SupabaseClient, user: string): Promise<boolean> {
  const [a, g] = await Promise.all([sb.from("admins").select("user_id").eq("user_id", user).limit(1), sb.from("member_grades").select("user_id").eq("user_id", user).eq("grade", "certified_creator").limit(1)]);
  return !!(a.data?.length || g.data?.length);
}

export type Published = { ok: true } | { ok: false; message: string } | { busy: true };
export async function publishPost(sb: SupabaseClient, id: string, base: string, { due = false, pace = 1500, budget = 200_000 }: { due?: boolean; pace?: number; budget?: number } = {}): Promise<Published> {
  const start = Date.now();
  const now = new Date(start).toISOString();
  // 지금 상태를 읽고, 그 상태가 그대로일 때만 바꾼다. 동시에 눌러도 한쪽만 차지한다
  const cur = (await sb.from("mkt_posts").select("pub_state, pub_at, planned_at").eq("id", id).eq("channel", "threads").eq("status", "ready").limit(1)).data?.[0] as Pick<Post, "pub_state" | "pub_at" | "planned_at"> | undefined;
  if (!cur) return { busy: true };
  const stale = cur.pub_state === "sending" && new Date(cur.pub_at ?? 0).getTime() < start - STALE_MS;
  const free = due ? cur.pub_state === "queued" && !!cur.planned_at && new Date(cur.planned_at).getTime() <= start : cur.pub_state !== "sending";
  if (!stale && !free) return { busy: true };
  let q = sb.from("mkt_posts").update({ pub_state: "sending", pub_at: now, pub_error: "" }).eq("id", id).eq("status", "ready");
  q = cur.pub_state ? q.eq("pub_state", cur.pub_state) : q.is("pub_state", null);
  q = cur.pub_at ? q.eq("pub_at", cur.pub_at) : q.is("pub_at", null);
  const mine = await q.select(COLS);
  const p = mine.data?.[0] as Row | undefined;
  if (mine.error) console.error("[threads] 게시물을 차지하지 못했습니다.", mine.error.message);
  if (mine.error || !p) return { busy: true };

  let owner = "";
  const save = async (v: Record<string, unknown>) => {
    const r = await sb.from("mkt_posts").update(v).eq("id", id).eq("pub_at", now).select("id"); // 다른 실행이 넘겨받았으면 적지 않고 멈춘다
    if (r.error || !r.data?.length) throw new ThreadsError("unknown");
  };
  const stop = async (why: keyof typeof PUBLISH_MESSAGE): Promise<Published> => {
    await sb.from("mkt_posts").update({ pub_state: "failed", pub_error: PUBLISH_MESSAGE[why] }).eq("id", id).eq("pub_at", now);
    return { ok: false, message: PUBLISH_MESSAGE[why] };
  };
  try {
    const who = await ownerOf(sb, p);
    if (!who?.open) return stop("hidden");
    owner = who.owner;
    if (!(await mayCreate(sb, owner))) return stop("creator");
    const acc = await openAccount(sb, owner);
    if (!acc) return stop("account");
    if (!p.parts.some((x) => x.trim())) return stop("text");
    const texts = threadPosts(p, `${base}/go/${p.code}`);
    if (texts.some((t) => threadsCount(t) > 500)) return stop("long");
    const topic = (p.hashtags.split(/\s+/)[0] ?? "").replace(/[#.&]/g, "").slice(0, 50);

    const ids = [...p.pub_ids];
    let box = p.pub_container;
    for (let i = ids.length; i < texts.length; i++) {
      if (Date.now() - start > budget) return stop("slow");
      let done: string | null = null;
      if (box) {
        const st = await api.containerStatus(acc, box); // 지난번에 답을 못 받은 글: 올라갔는지부터 본다
        if (st === "PUBLISHED") {
          done = await api.findPublished(acc, texts[i], i > 0);
          if (!done) return stop("unknown");
        } else if (st !== "FINISHED" && st !== "IN_PROGRESS") box = null;
      }
      if (!done) {
        if (!box) {
          box = await api.createText(acc, { text: texts[i], replyTo: ids[i - 1], topic: i === 0 ? topic : undefined });
          await save({ pub_container: box });
        }
        let st = await api.containerStatus(acc, box);
        for (let n = 0; st === "IN_PROGRESS" && n < 20; n++) {
          await wait(pace);
          st = await api.containerStatus(acc, box);
        }
        if (st !== "FINISHED") {
          await save({ pub_container: null });
          return stop(st === "IN_PROGRESS" ? "slow" : "refused");
        }
        done = await api.publishContainer(acc, box);
      }
      ids.push(done);
      box = null;
      await save({ pub_ids: ids, pub_container: null });
    }
    const url = await api.readPermalink(acc, ids[0]).catch(() => null);
    await save({ status: "posted", posted_at: new Date().toISOString(), pub_state: null, external_url: url && /^https:\/\/[^\s"'<>]{4,490}$/.test(url) ? url : null });
    return { ok: true };
  } catch (e) {
    const kind = e instanceof ThreadsError ? e.kind : "unknown";
    console.error("[threads] 올리지 못했습니다.", { kind, code: e instanceof ThreadsError ? e.code : 0 });
    if (kind === "token" && owner) await markBroken(sb, owner);
    return stop(kind);
  }
}

// 올린 글 하나의 조회수·좋아요·댓글을 가져와 한 줄 쌓는다
export async function pullStats(sb: SupabaseClient, post: { id: string; root: string }, owner: string, acc: Account): Promise<boolean> {
  try {
    const n = await api.readInsight(acc, post.root);
    if (!n) return false;
    return !(await sb.from("mkt_stats").insert({ post_id: post.id, source: "api", ...n })).error;
  } catch (e) {
    if (e instanceof ThreadsError && e.kind === "token") await markBroken(sb, owner);
    return false;
  }
}

const HOUR = 3600_000;
// 5분마다: 때가 된 예약 글 올리기 → 성적 가져오기(첫날은 1시간마다, 그 뒤 30일까지 6시간마다) → 오래된 출입증 새로 받기
export async function runTick(sb: SupabaseClient, base: string): Promise<{ sent: number; stats: number; renewed: number }> {
  const now = Date.now();
  const iso = (t: number) => new Date(t).toISOString();
  const out = { sent: 0, stats: 0, renewed: 0 };
  const due = await sb.from("mkt_posts").select("id").eq("channel", "threads").eq("status", "ready").or(`and(pub_state.eq.queued,planned_at.lte.${iso(now)}),and(pub_state.eq.sending,pub_at.lt.${iso(now - STALE_MS)})`).order("planned_at").limit(4);
  for (const p of due.data ?? []) {
    const r = await publishPost(sb, p.id, base, { due: true, budget: 40_000 });
    if ("ok" in r && r.ok) out.sent += 1;
  }

  const accounts = ((await sb.from("mkt_accounts").select("owner_id, refreshed_at").eq("channel", "threads").eq("broken", false).limit(200)).data ?? []) as { owner_id: string; refreshed_at: string }[];
  const app = threadsApp();
  for (const a of accounts) {
    if (Date.now() - now > 200_000 || !app) break;
    const acc = await openAccount(sb, a.owner_id);
    if (!acc) continue;
    if (now - new Date(a.refreshed_at).getTime() > 7 * 24 * HOUR) {
      try {
        const t = await api.refreshToken(acc.token);
        await sb.from("mkt_accounts").update({ token_enc: lock(t.access_token, `${a.owner_id}:threads`, app.secret), expires_at: iso(now + t.expires_in * 1000), refreshed_at: iso(now) }).eq("owner_id", a.owner_id).eq("channel", "threads").eq("account_id", acc.id);
        out.renewed += 1;
      } catch (e) {
        if (e instanceof ThreadsError && e.kind === "token") { await markBroken(sb, a.owner_id); continue; }
      }
    }
    const [works, demands] = await Promise.all([sb.from("story_works").select("id").eq("author_id", a.owner_id).limit(100), sb.from("mkt_demands").select("id").eq("owner_id", a.owner_id).limit(100)]);
    const list = (rows: { id: string }[] | null) => (rows ?? []).map((x) => x.id).join(",");
    const [w, d] = [list(works.data), list(demands.data)];
    if (!w && !d) continue;
    const posts = ((await sb.from("mkt_posts").select("id, posted_at, pub_ids").eq("channel", "threads").eq("status", "posted").neq("pub_ids", "{}").gt("posted_at", iso(now - 30 * 24 * HOUR)).or([w && `work_id.in.(${w})`, d && `demand_id.in.(${d})`].filter(Boolean).join(",")).order("posted_at", { ascending: false }).limit(60)).data ?? []) as { id: string; posted_at: string; pub_ids: string[] }[];
    if (!posts.length) continue;
    const last = ((await sb.from("mkt_stats").select("post_id, measured_at").eq("source", "api").in("post_id", posts.map((p) => p.id)).gt("measured_at", iso(now - 6 * HOUR)).order("measured_at", { ascending: false }).limit(1000)).data ?? []) as { post_id: string; measured_at: string }[];
    for (const p of posts) {
      const seen = last.find((x) => x.post_id === p.id);
      const every = now - new Date(p.posted_at).getTime() < 24 * HOUR ? HOUR : 6 * HOUR;
      if (seen && now - new Date(seen.measured_at).getTime() < every - 60_000) continue;
      if (await pullStats(sb, { id: p.id, root: p.pub_ids[0] }, a.owner_id, acc)) out.stats += 1;
    }
  }
  return out;
}
