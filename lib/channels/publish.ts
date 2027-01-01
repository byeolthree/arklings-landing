// 채널에 실제로 올리기와 성적 가져오기(서버 전용 열쇠를 쓴다. 부르기 전에 주인을 확인한다).
// 같은 글이 두 번 올라가지 않게: ① 한 줄을 차지한 쪽만 올리고 ② 이어지는 글은 하나 올릴 때마다 번호를 적어 끊긴 곳부터 잇고
// ③ 공개하기 전에 넣어 둔 번호(pub_container)를 먼저 적어, 답을 못 받았으면 다음에 올라갔는지부터 확인한다.
import type { SupabaseClient } from "@supabase/supabase-js";
import { copyText, threadPosts, threadsCount, threadsHandle, threadsTopic, xCount } from "@/lib/marketing/editions";
import { EXPOSING_HOST, PREVIEW_BASE } from "@/lib/marketing/link";
import { CHANNELS, type Channel, type Post } from "@/lib/marketing/types";
import { appOf, markBroken, openAccount, LONG_MS, pack } from "./accounts";
import { cardUrls, dropCards } from "./cards";
import { ChannelError, type Account, type FailKind, type Insight } from "./error";
import * as instagram from "./instagram";
import * as api from "./threads";
import * as x from "./x";
import * as youtube from "./youtube";

export { openAccount };

const STALE_MS = 10 * 60_000; // 서버가 도중에 멈춘 것으로 보는 시간(함수 한 번은 5분을 넘지 못한다)
type Why = FailKind | "account" | "hidden" | "creator" | "long" | "text" | "slow" | "start" | "address" | "gone" | "cards" | "video";
// 이름 뒤에 붙는 조사까지 채널마다 적는다
const WORD: Record<Channel, { name: string; i: string }> = {
  threads: { name: "스레드", i: "가" },
  instagram: { name: "인스타그램", i: "이" },
  x: { name: "X", i: "가" },
  youtube: { name: "유튜브", i: "가" },
};
export function publishMessage(channel: Channel, why: Why): string {
  const { name, i } = WORD[channel];
  return {
    token: `${name} 연결이 끊겼어요. 계정을 다시 연결한 뒤 올려 주세요.`,
    limit: `${name}${i} 받는 한도를 넘었어요. 나중에 다시 올려 주세요.`,
    refused: `${name}${i} 이 글을 받지 않았어요. 글을 확인한 뒤 다시 올려 주세요.`,
    unknown: `${name}에서 답을 받지 못했어요. 다시 누르면 이미 올라간 글은 건너뛰고 이어서 올려요.`,
    account: `${name} 계정을 먼저 연결해 주세요.`,
    hidden: "아직 공개되지 않은 작품이에요. 승인을 받아 공개된 뒤에 올릴 수 있어요.",
    creator: "공인한 크리에이터만 올릴 수 있어요.",
    long: channel === "x" ? "한글 140자를 넘는 글이 있어요. 줄인 뒤 다시 올려 주세요." : "500자를 넘는 글이 있어요. 줄인 뒤 다시 올려 주세요.",
    text: "올릴 글이 비어 있어요.",
    start: "아클링스 서버에 문제가 생겨 올리기를 시작하지 못했어요. 새로 올라간 글은 없어요. 잠시 뒤 다시 눌러 주세요.",
    address: "글 속에 밖으로 내보내면 안 되는 미리보기 주소가 있어 올리지 않았어요. 실제 사이트의 배포함에서 올려 주세요.",
    gone: `${name}${i} 올렸다고 답했지만 다시 읽어 보니 글이 없어요. 다시 누르면 새 글을 만들지 않고 한 번 더 확인해요.`,
    slow: "시간이 오래 걸려 멈췄어요. 다시 누르면 이어서 올려요.",
    cards: "카드 그림이 준비되지 않았어요. 배포함에서 「한 번에 배포」나 「지금 올리기」를 다시 눌러 주세요.",
    video: "유튜브는 영상을 붙여야 올릴 수 있어요. 배포함에서 영상을 붙여 주세요.",
  }[why];
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Row = { id: string; channel: Channel; title: string; code: string; kind: string; work_id: string | null; episode_id: string | null; demand_id: string | null; parts: string[]; caption: string; hashtags: string; pub_ids: string[]; pub_container: string | null };
const COLS = "id, channel, title, code, kind, work_id, episode_id, demand_id, parts, caption, hashtags, pub_ids, pub_container";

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
  const read = await sb.from("mkt_posts").select("channel, pub_state, pub_at, planned_at").eq("id", id).eq("status", "ready").limit(1);
  if (read.error) {
    console.error("[channel] 게시물을 읽지 못했습니다.", read.error.message);
    return { ok: false, message: publishMessage("threads", "start") };
  }
  const cur = read.data?.[0] as Pick<Post, "channel" | "pub_state" | "pub_at" | "planned_at"> | undefined;
  if (!cur) return { busy: true };
  const channel = cur.channel;
  if (channel === "youtube") return { ok: false, message: publishMessage(channel, "video") };
  const stale = cur.pub_state === "sending" && new Date(cur.pub_at ?? 0).getTime() < start - STALE_MS;
  const free = due ? cur.pub_state === "queued" && !!cur.planned_at && new Date(cur.planned_at).getTime() <= start : cur.pub_state !== "sending";
  if (!stale && !free) return { busy: true };
  let q = sb.from("mkt_posts").update({ pub_state: "sending", pub_at: now, pub_error: "" }).eq("id", id).eq("status", "ready");
  q = cur.pub_state ? q.eq("pub_state", cur.pub_state) : q.is("pub_state", null);
  q = cur.pub_at ? q.eq("pub_at", cur.pub_at) : q.is("pub_at", null);
  const mine = await q.select(COLS);
  const p = mine.data?.[0] as Row | undefined;
  if (mine.error) {
    console.error("[channel] 게시물을 차지하지 못했습니다.", mine.error.message);
    return { ok: false, message: publishMessage(channel, "start") };
  }
  if (!p) return { busy: true };

  let owner = "";
  const save = async (v: Record<string, unknown>) => {
    const r = await sb.from("mkt_posts").update(v).eq("id", id).eq("pub_at", now).select("id"); // 다른 실행이 넘겨받았으면 적지 않고 멈춘다
    if (r.error || !r.data?.length) throw new ChannelError("unknown");
  };
  const stop = async (why: Why): Promise<Published> => {
    const message = publishMessage(channel, why);
    await sb.from("mkt_posts").update({ pub_state: "failed", pub_error: message }).eq("id", id).eq("pub_at", now);
    return { ok: false, message };
  };
  try {
    const who = await ownerOf(sb, p);
    if (!who?.open) return stop("hidden");
    owner = who.owner;
    if (!(await mayCreate(sb, owner))) return stop("creator");
    const acc = await openAccount(sb, owner, channel);
    if (!acc) return stop("account");
    if (!p.parts.some((t) => t.trim())) return stop("text");
    const done = (url: string | null) => save({ status: "posted", posted_at: new Date().toISOString(), pub_state: null, pub_container: null, external_url: url && /^https:\/\/[^\s"'<>]{4,490}$/.test(url) ? url : null });

    if (channel === "x") {
      const texts = threadPosts("x", p, `${base}/go/${p.code}`);
      if (texts.some((t) => EXPOSING_HOST.test(t))) return stop("address");
      if (texts.some((t) => xCount(t) > 280)) return stop("long");
      const ids = [...p.pub_ids];
      let asked = p.pub_container; // 보냈는데 답을 못 받은 글의 표시
      for (let i = ids.length; i < texts.length; i++) {
        if (Date.now() - start > budget) return stop("slow");
        let sent = asked === `n${i}` ? await x.findPublished(acc, texts[i]) : null;
        if (!sent) {
          await save({ pub_container: `n${i}` });
          try {
            sent = await x.createPost(acc, texts[i], ids[i - 1]);
          } catch (e) {
            if (e instanceof ChannelError && e.kind !== "unknown") await save({ pub_container: null });
            throw e;
          }
        }
        ids.push(sent);
        asked = null;
        await save({ pub_ids: ids, pub_container: null });
      }
      const me = await x.readMe(acc.token).catch(() => null);
      await done(me?.username ? `https://x.com/${me.username}/status/${ids[0]}` : null);
      return { ok: true };
    }

    if (channel === "instagram") {
      const caption = copyText("instagram", p, "").slice(0, 2200);
      if (EXPOSING_HOST.test(caption)) return stop("address");
      let box = p.pub_container;
      let media: string | null = null;
      if (box) {
        const st = await instagram.containerStatus(acc, box);
        if (st === "PUBLISHED") {
          media = await instagram.findPublished(acc, caption);
          if (!media) return stop("unknown");
        } else if (st !== "FINISHED") box = null;
      }
      if (!media) {
        if (!box) {
          const urls = await cardUrls(sb, p);
          if (!urls) return stop("cards");
          const children: string[] = [];
          for (const u of urls) children.push(await instagram.createCard(acc, u));
          box = await instagram.createCarousel(acc, children, caption);
          await save({ pub_container: box });
        }
        let st = await instagram.containerStatus(acc, box);
        for (let n = 0; st === "IN_PROGRESS" && n < 40 && Date.now() - start < budget; n++) {
          await wait(pace * 2);
          st = await instagram.containerStatus(acc, box);
        }
        if (st !== "FINISHED") {
          if (st !== "IN_PROGRESS") await save({ pub_container: null });
          return stop(st === "IN_PROGRESS" ? "slow" : "refused");
        }
        media = await instagram.publishContainer(acc, box);
      }
      await save({ pub_ids: [media] });
      await done(await instagram.readPermalink(acc, media).catch(() => null));
      await dropCards(sb, p);
      return { ok: true };
    }

    const texts = threadPosts("threads", p, `${base}/go/${p.code}`);
    if (texts.some((t) => EXPOSING_HOST.test(t))) return stop("address"); // 앞에서 못 걸러도 여기서 멈춘다
    if (texts.some((t) => threadsCount(t) > 500)) return stop("long");
    const topic = threadsTopic(p.hashtags);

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
    // 올렸다는 답을 그대로 믿지 않고, 글마다 스레드에서 다시 읽어 본다(막 올린 글은 늦게 읽힐 수 있어 몇 번 되풀이한다)
    for (const x of ids) {
      let there = await api.stillThere(acc, x);
      for (let n = 0; !there && n < 5; n++) {
        await wait(pace);
        there = await api.stillThere(acc, x);
      }
      if (!there) return stop("gone");
    }
    await done(await api.readPermalink(acc, ids[0]).catch(() => null));
    return { ok: true };
  } catch (e) {
    const kind = e instanceof ChannelError ? e.kind : "unknown";
    console.error("[channel] 올리지 못했습니다.", { channel, kind, code: e instanceof ChannelError ? e.code : 0 });
    if (kind === "token" && owner) await markBroken(sb, owner, channel);
    return stop(kind);
  }
}

// 유튜브: 한 줄을 차지하고 올릴 자리를 만들어 브라우저에 준다. 파일은 브라우저가 바로 올리고, 끝나면 finishVideo가 확인한다
export type VideoStart = { ok: true; uploadUrl: string } | { ok: true; uploadUrl: null } | { ok: false; message: string };
export async function startVideo(sb: SupabaseClient, id: string, base: string, file: { size: number; type: string; synthetic: boolean; kids: boolean; origin: string; publishAt?: string }): Promise<VideoStart> {
  const no = (why: Why) => ({ ok: false as const, message: publishMessage("youtube", why) });
  const read = await sb.from("mkt_posts").select(`${COLS}, pub_state, pub_at`).eq("id", id).eq("channel", "youtube").eq("status", "ready").limit(1);
  const p = read.data?.[0] as unknown as (Row & Pick<Post, "pub_state" | "pub_at">) | undefined;
  if (read.error || !p) return no("start");
  const at = new Date(p.pub_at ?? 0).getTime();
  if (p.pub_state === "sending" && at > Date.now() - STALE_MS) return { ok: false, message: "이미 올리고 있어요. 10분 뒤에도 그대로면 다시 눌러 주세요." };
  const who = await ownerOf(sb, p);
  if (!who?.open) return no("hidden");
  if (!(await mayCreate(sb, who.owner))) return no("creator");
  const description = copyText("youtube", p, `${base}/go/${p.code}`);
  if (EXPOSING_HOST.test(description)) return no("address");
  const title = p.title.trim();
  if (!title) return no("text");
  try {
    const acc = await openAccount(sb, who.owner, "youtube");
    if (!acc) return no("account");
    if (p.pub_container === "video" && p.pub_at) {
      const found = await youtube.findUploaded(acc, title, at); // 지난번에 답을 못 받은 영상이 올라가 있는지 먼저 본다
      const video = found ? await youtube.readVideo(acc, found) : null;
      if (video) {
        await sb.from("mkt_posts").update(recordVideo(video)).eq("id", id).eq("status", "ready");
        return { ok: true, uploadUrl: null };
      }
    }
    const now = new Date().toISOString();
    let q = sb.from("mkt_posts").update({ pub_state: "sending", pub_at: now, pub_error: "", pub_container: "video" }).eq("id", id).eq("status", "ready");
    q = p.pub_at ? q.eq("pub_at", p.pub_at) : q.is("pub_at", null);
    const mine = await q.select("id");
    if (mine.error || !mine.data?.length) return no("start");
    return { ok: true, uploadUrl: await youtube.startUpload(acc, { title, description, ...file }) };
  } catch (e) {
    const kind = e instanceof ChannelError ? e.kind : "unknown";
    if (kind === "token") await markBroken(sb, who.owner, "youtube");
    await sb.from("mkt_posts").update({ pub_state: "failed", pub_error: publishMessage("youtube", kind) }).eq("id", id).eq("pub_state", "sending");
    return no(kind);
  }
}
type Video = NonNullable<Awaited<ReturnType<typeof youtube.readVideo>>>;
const videoUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
// 아직 공개 시각이 오지 않은 영상은 「예약됨」으로 둔다. 유튜브가 그 시각에 스스로 공개한다
const waiting = (v: Video) => v.status?.privacyStatus === "private" && !!v.status.publishAt && new Date(v.status.publishAt).getTime() > Date.now();
const recordVideo = (v: Video) =>
  waiting(v)
    ? { pub_state: "queued", planned_at: v.status!.publishAt!, pub_error: "", pub_container: null, pub_ids: [v.id], external_url: videoUrl(v.id) }
    : { status: "posted", posted_at: new Date().toISOString(), pub_state: null, pub_container: null, pub_ids: [v.id], external_url: videoUrl(v.id) };

// 예약해 둔 영상을 유튜브에서 다시 읽어, 공개됐으면 「올림」으로 옮기고 유튜브 스튜디오에서 바꾸거나 지운 것을 따라간다
export async function settleVideos(sb: SupabaseClient, owner: string, acc: Account): Promise<void> {
  const ids = (((await sb.from("story_works").select("id").eq("author_id", owner).limit(100)).data ?? []) as { id: string }[]).map((w) => w.id);
  const demands = (((await sb.from("mkt_demands").select("id").eq("owner_id", owner).limit(100)).data ?? []) as { id: string }[]).map((d) => d.id);
  const mine = [ids.length && `work_id.in.(${ids.join(",")})`, demands.length && `demand_id.in.(${demands.join(",")})`].filter(Boolean).join(",");
  if (!mine) return;
  const rows = ((await sb.from("mkt_posts").select("id, planned_at, pub_ids").eq("channel", "youtube").eq("status", "ready").eq("pub_state", "queued").or(mine).limit(20)).data ?? []) as { id: string; planned_at: string | null; pub_ids: string[] }[];
  for (const p of rows) {
    if (!p.pub_ids[0]) continue;
    const v = await youtube.readVideo(acc, p.pub_ids[0]);
    const lost = (message: string) => ({ pub_state: "failed", pub_error: message, pub_ids: [], pub_container: null, external_url: null });
    const next = !v
      ? lost("유튜브에서 예약한 영상을 찾지 못했어요. 다시 올려 주세요.")
      : waiting(v)
        ? { planned_at: v.status!.publishAt! }
        : v.status?.privacyStatus === "private"
          ? lost("유튜브에서 예약이 풀려 영상이 비공개로 남아 있어요. 유튜브 스튜디오에서 지우거나 공개한 뒤 다시 확인해 주세요.")
          : { status: "posted", posted_at: p.planned_at && new Date(p.planned_at).getTime() <= Date.now() ? p.planned_at : new Date().toISOString(), pub_state: null };
    await sb.from("mkt_posts").update(next).eq("id", p.id).eq("status", "ready").eq("pub_state", "queued");
  }
}
export async function finishVideo(sb: SupabaseClient, id: string, owner: string, videoId: string): Promise<{ ok: boolean; message: string; url?: string; at?: string }> {
  const fail = async (message: string) => {
    await sb.from("mkt_posts").update({ pub_state: "failed", pub_error: message }).eq("id", id).eq("status", "ready").eq("pub_state", "sending");
    return { ok: false, message };
  };
  if (!videoId) return fail("영상을 끝까지 올리지 못했어요. 다시 눌러 주세요.");
  try {
    const acc = await openAccount(sb, owner, "youtube");
    const v = acc ? await youtube.readVideo(acc, videoId) : null;
    if (!acc || !v || v.snippet?.channelId !== acc.id) return fail("올린 영상을 유튜브에서 확인하지 못했어요. 유튜브를 먼저 확인해 주세요.");
    const url = videoUrl(v.id);
    const r = await sb.from("mkt_posts").update(recordVideo(v)).eq("id", id).eq("status", "ready").select("id");
    if (r.error || !r.data?.length) return { ok: false, message: "영상은 올라갔지만 적지 못했어요. 화면을 새로 열어 확인해 주세요.", url };
    if (waiting(v)) return { ok: true, message: "유튜브에 예약했어요. 정한 시각에 공개돼요.", url, at: v.status!.publishAt };
    return { ok: true, message: v.status?.privacyStatus === "public" ? "유튜브에 올렸어요." : "유튜브에 올렸지만 비공개 상태예요. 유튜브 스튜디오에서 공개로 바꿔 주세요.", url };
  } catch {
    return fail("유튜브에서 답을 받지 못했어요. 유튜브를 먼저 확인해 주세요.");
  }
}

// 시험: 마지막으로 보냈던 글을 원래 모양(작품 링크, 이어지는 글) 그대로 한 번 더 보낸다. 배포함 기록은 바꾸지 않는다.
// one이면 짧은 글 하나에 작품 링크만 붙여 보낸다(이어지는 글·주제 태그 없이 링크만 다를 때 보이는지 가리려고).
// 링크는 계정 이름이 들어 있지 않은 미리보기 주소로 붙인다(실제 사이트에는 아직 이 링크를 받는 화면이 없다)
export async function sendTrial(sb: SupabaseClient, owner: string, id: string, { one = false, pace = 1500 }: { one?: boolean; pace?: number } = {}): Promise<{ ok: boolean; message: string }> {
  const p = (await sb.from("mkt_posts").select(COLS).eq("id", id).eq("channel", "threads").eq("status", "posted").limit(1)).data?.[0] as Row | undefined;
  if (!p) return { ok: false, message: "보냈던 글을 찾지 못했어요." };
  const acc = await openAccount(sb, owner, "threads");
  if (!acc) return { ok: false, message: publishMessage("threads", "account") };
  const link = `${PREVIEW_BASE}/go/${p.code}`;
  const clock = new Date().toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul", hour: "numeric", minute: "2-digit" });
  const texts = one ? [`아클링스에서 보낸 비공개 시험 글이에요. (${clock})\n\n${link}`] : threadPosts("threads", p, link);
  if (texts.some((t) => EXPOSING_HOST.test(t))) return { ok: false, message: publishMessage("threads", "address") };
  const ids: string[] = [];
  const sent = async () => {
    const url = ids[0] ? await api.readPermalink(acc, ids[0]).catch(() => null) : null;
    return `글 ${texts.length}개 가운데 ${ids.length}개를 보냈어요.${url ? ` ${url}` : ""}`;
  };
  try {
    for (const text of texts) {
      const box = await api.createText(acc, { text, replyTo: ids.at(-1), topic: one || ids.length ? undefined : threadsTopic(p.hashtags) });
      let st = await api.containerStatus(acc, box);
      for (let n = 0; st === "IN_PROGRESS" && n < 20; n++) {
        await wait(pace);
        st = await api.containerStatus(acc, box);
      }
      if (st !== "FINISHED") return { ok: false, message: `${publishMessage("threads", "refused")} ${await sent()}` };
      ids.push(await api.publishContainer(acc, box));
    }
    return { ok: true, message: await sent() };
  } catch (e) {
    const kind = e instanceof ChannelError ? e.kind : "unknown";
    console.error("[threads] 시험 글을 보내지 못했습니다.", { kind, code: e instanceof ChannelError ? e.code : 0 });
    return { ok: false, message: `${kind === "unknown" ? "스레드에서 답을 받지 못했어요. 스레드를 먼저 확인해 주세요." : publishMessage("threads", kind)} ${await sent()}` };
  }
}

const READ: Record<Channel, { there: (a: Account, id: string) => Promise<boolean>; insight: (a: Account, id: string) => Promise<Insight | null> }> = {
  threads: { there: api.stillThere, insight: api.readInsight },
  instagram: { there: instagram.stillThere, insight: instagram.readInsight },
  x: { there: x.stillThere, insight: x.readInsight },
  youtube: { there: async (a, id) => !!(await youtube.readVideo(a, id)), insight: youtube.readInsight },
};

// 주인이 채널에서 직접 지운 글을 「올리기 전」으로 되돌린다. 올린 계정으로 연결돼 있고 글이 모두 없어진 것을 확인했을 때만 한다(남은 글이 있으면 같은 글이 두 번 올라간다)
export async function resetDeleted(sb: SupabaseClient, id: string, owner: string): Promise<{ ok: boolean; message: string }> {
  const p = (await sb.from("mkt_posts").select("channel, pub_ids, external_url, posted_at").eq("id", id).eq("status", "posted").limit(1)).data?.[0] as { channel: Channel; pub_ids: string[]; external_url: string | null; posted_at: string } | undefined;
  if (!p?.pub_ids.length) return { ok: false, message: "아클링스가 올린 글만 확인할 수 있어요." };
  const { name } = WORD[p.channel];
  try {
    const acc = await openAccount(sb, owner, p.channel);
    if (!acc) return { ok: false, message: `${name} 계정을 다시 연결한 뒤 눌러 주세요.` };
    if (p.channel === "threads") {
      const me = await api.readMe(acc.token);
      const by = threadsHandle(p.external_url);
      if (!by || by.toLowerCase() !== (me.username ?? "").toLowerCase()) return { ok: false, message: by ? `이 글을 올린 계정은 @${by}예요. 그 계정으로 연결해야 지워졌는지 확인할 수 있어요.` : "올린 글 주소가 없어 어느 계정의 글인지 확인할 수 없어요. 주소를 저장한 뒤 다시 눌러 주세요." };
    } else {
      // 다른 계정에서는 남의 글이 없는 것처럼 보인다. 글을 올린 뒤로 연결을 바꾸지 않았을 때만 확인한다
      const c = (await sb.from("mkt_accounts").select("connected_at").eq("owner_id", owner).eq("channel", p.channel).limit(1)).data?.[0] as { connected_at: string } | undefined;
      if (!c || c.connected_at > p.posted_at) return { ok: false, message: `글을 올린 뒤에 ${name} 계정을 다시 연결해, 지워졌는지 자동으로 확인할 수 없어요.` };
    }
    const left = (await Promise.all(p.pub_ids.map((t) => READ[p.channel].there(acc, t)))).filter(Boolean).length;
    if (left) return { ok: false, message: `글 ${p.pub_ids.length}개 가운데 ${left}개가 아직 ${name}에 있어요. 남은 글도 지운 뒤 다시 눌러 주세요.` };
  } catch (e) {
    if (e instanceof ChannelError && e.kind === "token") await markBroken(sb, owner, p.channel);
    return { ok: false, message: e instanceof ChannelError && e.kind === "token" ? publishMessage(p.channel, "token") : `${name}에서 답을 받지 못해 확인하지 못했어요. 잠시 뒤 다시 눌러 주세요.` };
  }
  const r = await sb.from("mkt_posts").update({ status: "ready", posted_at: null, external_url: null, pub_state: null, pub_at: null, pub_error: "", pub_ids: [], pub_container: null }).eq("id", id).eq("status", "posted").select("id");
  return r.error || !r.data?.length ? { ok: false, message: "저장하지 못했어요. 잠시 뒤 다시 눌러 주세요." } : { ok: true, message: `${name}에서 글이 지워진 것을 확인했어요. 고쳐서 다시 올릴 수 있어요.` };
}

// 올린 글 하나의 조회수·좋아요·댓글을 가져와 한 줄 쌓는다
export async function pullStats(sb: SupabaseClient, post: { id: string; root: string; channel: Channel }, owner: string, acc: Account): Promise<boolean> {
  try {
    const n = await READ[post.channel].insight(acc, post.root);
    if (!n) return false;
    return !(await sb.from("mkt_stats").insert({ post_id: post.id, source: "api", ...n })).error;
  } catch (e) {
    if (e instanceof ChannelError && e.kind === "token") await markBroken(sb, owner, post.channel);
    return false;
  }
}

const HOUR = 3600_000;
// 한 사람의 한 채널에서 때가 된 글의 성적을 가져온다(첫날은 1시간마다, 그 뒤 30일까지 6시간마다. X는 읽을 때 돈이 들어 하루 한 번)
async function statsFor(sb: SupabaseClient, owner: string, channel: Channel, acc: Account, now: number): Promise<number> {
  const iso = (t: number) => new Date(t).toISOString();
  const [works, demands] = await Promise.all([sb.from("story_works").select("id").eq("author_id", owner).limit(100), sb.from("mkt_demands").select("id").eq("owner_id", owner).limit(100)]);
  const list = (rows: { id: string }[] | null) => (rows ?? []).map((t) => t.id).join(",");
  const [w, d] = [list(works.data), list(demands.data)];
  if (!w && !d) return 0;
  const posts = ((await sb.from("mkt_posts").select("id, posted_at, pub_ids").eq("channel", channel).eq("status", "posted").neq("pub_ids", "{}").gt("posted_at", iso(now - 30 * 24 * HOUR)).or([w && `work_id.in.(${w})`, d && `demand_id.in.(${d})`].filter(Boolean).join(",")).order("posted_at", { ascending: false }).limit(60)).data ?? []) as { id: string; posted_at: string; pub_ids: string[] }[];
  if (!posts.length) return 0;
  const gap = channel === "x" ? 24 * HOUR : 6 * HOUR;
  const last = ((await sb.from("mkt_stats").select("post_id, measured_at").eq("source", "api").in("post_id", posts.map((p) => p.id)).gt("measured_at", iso(now - gap)).order("measured_at", { ascending: false }).limit(1000)).data ?? []) as { post_id: string; measured_at: string }[];
  let got = 0;
  for (const p of posts) {
    if (Date.now() - now > 200_000) break;
    const seen = last.find((t) => t.post_id === p.id);
    const every = channel !== "x" && now - new Date(p.posted_at).getTime() < 24 * HOUR ? HOUR : gap;
    if (seen && now - new Date(seen.measured_at).getTime() < every - 60_000) continue;
    if (await pullStats(sb, { id: p.id, root: p.pub_ids[0], channel }, owner, acc)) got += 1;
  }
  return got;
}
// 화면을 열 때: 내 성적 가운데 때가 지난 것만 새로 가져온다(정해진 때마다 깨우는 일정이 없어도 성적이 들어온다)
export async function refreshStats(sb: SupabaseClient, owner: string): Promise<void> {
  const rows = ((await sb.from("mkt_accounts").select("channel").eq("owner_id", owner).eq("broken", false)).data ?? []) as { channel: Channel }[];
  for (const { channel } of rows) {
    try {
      const acc = await openAccount(sb, owner, channel);
      if (!acc) continue;
      if (channel === "youtube") await settleVideos(sb, owner, acc);
      await statsFor(sb, owner, channel, acc, Date.now());
    } catch (e) {
      console.error("[channel] 성적을 가져오지 못했습니다.", { channel, why: e instanceof Error ? e.message.slice(0, 40) : "" });
    }
  }
}

// base가 null이면(미리보기 사이트) 글은 올리지 않고 성적만 가져온다.
// 5분마다: 때가 된 예약 글 올리기 → 성적 가져오기 → 오래된 출입증 새로 받기
export async function runTick(sb: SupabaseClient, base: string | null): Promise<{ sent: number; stats: number; renewed: number }> {
  const now = Date.now();
  const iso = (t: number) => new Date(t).toISOString();
  const out = { sent: 0, stats: 0, renewed: 0 };
  const due = await sb.from("mkt_posts").select("id").in("channel", CHANNELS.filter((c) => c !== "youtube")).eq("status", "ready").or(`and(pub_state.eq.queued,planned_at.lte.${iso(now)}),and(pub_state.eq.sending,pub_at.lt.${iso(now - STALE_MS)})`).order("planned_at").limit(4);
  for (const p of base ? (due.data ?? []) : []) {
    const r = await publishPost(sb, p.id, base!, { due: true, budget: 40_000 });
    if ("ok" in r && r.ok) out.sent += 1;
  }

  const accounts = ((await sb.from("mkt_accounts").select("owner_id, channel, refreshed_at").eq("broken", false).limit(200)).data ?? []) as { owner_id: string; channel: Channel; refreshed_at: string }[];
  for (const a of accounts) {
    if (Date.now() - now > 200_000) break;
    try {
      const app = appOf(a.channel);
      const acc = app && (await openAccount(sb, a.owner_id, a.channel));
      if (!app || !acc) continue;
      const stale = now - new Date(a.refreshed_at).getTime() > 7 * 24 * HOUR;
      // 인스타그램의 페이지 출입증은 끝나는 날이 없어 새로 받지 않고 쓰는 기한만 늘린다
      if (a.channel === "instagram" && stale) await sb.from("mkt_accounts").update({ expires_at: iso(now + LONG_MS), refreshed_at: iso(now) }).eq("owner_id", a.owner_id).eq("channel", a.channel);
      if (a.channel === "threads" && stale) {
        try {
          const t = await api.refreshToken(acc.token);
          await sb.from("mkt_accounts").update({ token_enc: pack(a.owner_id, a.channel, t.access_token, app), expires_at: iso(now + t.expires_in * 1000), refreshed_at: iso(now) }).eq("owner_id", a.owner_id).eq("channel", a.channel).eq("account_id", acc.id);
          out.renewed += 1;
        } catch (e) {
          if (e instanceof ChannelError && e.kind === "token") { await markBroken(sb, a.owner_id, a.channel); continue; }
        }
      }
      if (a.channel === "youtube") await settleVideos(sb, a.owner_id, acc);
      out.stats += await statsFor(sb, a.owner_id, a.channel, acc, now);
    } catch (e) {
      console.error("[channel] 계정 하나를 건너뜁니다.", { channel: a.channel, why: e instanceof Error ? e.message.slice(0, 40) : "" });
    }
  }
  return out;
}
