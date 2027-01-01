import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pack } from "@/lib/channels/accounts";
import { cardCount, cardDir, cardName } from "@/lib/channels/cards";
import { finishVideo, publishPost, settleVideos, startVideo } from "@/lib/channels/publish";
import { readReport } from "@/lib/channels/youtube";
import { authorizeUrl, connect, INSTAGRAM_CONFIG_ID } from "@/lib/channels/instagram";

// X·인스타그램·유튜브에 올리기. 채널은 모두 흉내 낸 것이고 진짜 계정에는 아무것도 보내지 않는다.
const SECRET = "test-secret";
type Row = Record<string, unknown>;
type Channel = "x" | "instagram" | "youtube";

function fakeDb(post: Row, channel: Channel, files: string[] = []) {
  const token = pack("me", channel, channel === "instagram" ? "TOKEN" : JSON.stringify({ a: "TOKEN", r: "REFRESH", e: Date.now() + 3600_000 }), { id: "1", secret: SECRET });
  const tables: Record<string, Row[]> = {
    mkt_posts: [post],
    story_works: [{ id: "w", author_id: "me", is_published: true }],
    admins: [],
    mkt_demands: [],
    member_grades: [{ user_id: "me", grade: "certified_creator" }],
    mkt_accounts: [{ owner_id: "me", channel, account_id: "77", token_enc: token, expires_at: new Date(Date.now() + 1e9).toISOString(), broken: false }],
  };
  const from = (t: string) => {
    let patch: Row | null = null;
    const tests: ((r: Row) => boolean)[] = [];
    const run = () => {
      const hit = tables[t].filter((r) => tests.every((f) => f(r)));
      if (patch) hit.forEach((r) => Object.assign(r, patch));
      return { data: hit.map((r) => ({ ...r })), error: null };
    };
    const q = {
      select: () => q, limit: () => q, or: () => q,
      update: (p: Row) => { patch = p; return q; },
      eq: (k: string, v: unknown) => { tests.push((r) => r[k] === v); return q; },
      is: (k: string, v: unknown) => { tests.push((r) => (r[k] ?? null) === v); return q; },
      then: (ok: (v: unknown) => unknown) => Promise.resolve(run()).then(ok),
    };
    return q;
  };
  const removed: string[] = [];
  const storage = {
    from: () => ({
      list: async () => ({ data: files.map((name) => ({ name })), error: null }),
      getPublicUrl: (path: string) => ({ data: { publicUrl: `https://files.test/${path}` } }),
      remove: async (paths: string[]) => { removed.push(...paths); return { data: null, error: null }; },
    }),
  };
  return { sb: { from, storage } as unknown as SupabaseClient, tables, removed };
}
const newPost = (channel: Channel, over: Row = {}): Row => ({ id: "p", channel, title: "첫 회", status: "ready", code: "abcdefg", kind: "work", work_id: "w", parts: ["하나", "둘"], caption: "이어서", hashtags: "#작품", pub_state: null, pub_at: null, pub_ids: [], pub_container: null, ...over });
const json = (b: unknown, status = 200, headers?: Record<string, string>) => new Response(JSON.stringify(b), { status, headers });

beforeEach(() => {
  for (const name of ["X_CLIENT_ID", "INSTAGRAM_APP_ID", "YOUTUBE_CLIENT_ID"]) vi.stubEnv(name, "1");
  for (const name of ["X_CLIENT_SECRET", "INSTAGRAM_APP_SECRET", "YOUTUBE_CLIENT_SECRET"]) vi.stubEnv(name, SECRET);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

function fakeX(lose?: number) {
  const live: { id: string; text: string; reply?: string }[] = [];
  vi.stubGlobal("fetch", async (u: string, init?: { method?: string; body?: string }) => {
    const url = new URL(u);
    if (url.pathname === "/2/tweets" && init?.method === "POST") {
      const b = JSON.parse(init.body!) as { text: string; reply?: { in_reply_to_tweet_id: string } };
      live.push({ id: `t${live.length + 1}`, text: b.text, reply: b.reply?.in_reply_to_tweet_id });
      if (lose === live.length) { lose = undefined; throw new Error("socket"); }
      return json({ data: { id: live.at(-1)!.id } }, 201);
    }
    if (url.pathname === "/2/users/me") return json({ data: { id: "77", username: "t" } });
    if (url.pathname.endsWith("/tweets")) return json({ data: live });
    return json({}, 404);
  });
  return live;
}

describe("X에 올리기", () => {
  it("이어지는 글을 차례로 올리고 주소를 적는다", async () => {
    const live = fakeX();
    const { sb, tables } = fakeDb(newPost("x"), "x");
    expect(await publishPost(sb, "p", "https://a.test")).toEqual({ ok: true });
    expect(live.length).toBeGreaterThanOrEqual(2);
    expect(live[1].reply).toBe("t1");
    expect(tables.mkt_posts[0]).toMatchObject({ status: "posted", external_url: "https://x.com/t/status/t1" });
  });
  it("올라갔는데 답을 못 받았으면 다시 눌러도 같은 글을 또 올리지 않는다", async () => {
    const live = fakeX(1);
    const { sb } = fakeDb(newPost("x"), "x");
    expect(await publishPost(sb, "p", "https://a.test")).toMatchObject({ ok: false });
    expect(await publishPost(sb, "p", "https://a.test")).toEqual({ ok: true });
    expect(new Set(live.map((t) => t.text)).size).toBe(live.length);
  });
});

function fakeInstagram() {
  const live: { caption: string; children: string[] }[] = [];
  const cards: string[] = [];
  let caption = "";
  let children: string[] = [];
  vi.stubGlobal("fetch", async (u: string, init?: { method?: string; body?: URLSearchParams }) => {
    const url = new URL(u);
    if (init?.method === "POST" && url.pathname.endsWith("/media_publish")) {
      live.push({ caption, children });
      return json({ id: "m1" });
    }
    if (init?.method === "POST") {
      const b = init.body!;
      if (b.get("media_type") === "CAROUSEL") { caption = b.get("caption")!; children = b.get("children")!.split(","); return json({ id: "box" }); }
      cards.push(b.get("image_url")!);
      return json({ id: `c${cards.length}` });
    }
    if (url.searchParams.get("fields") === "status_code") return json({ status_code: "FINISHED" });
    return json({ permalink: "https://www.instagram.com/p/abc/" });
  });
  return { live, cards };
}

describe("인스타그램 연결", () => {
  const graph = (pages: unknown[]) => vi.stubGlobal("fetch", async (u: string) => {
    const url = new URL(u);
    if (url.pathname.endsWith("/oauth/access_token")) return json({ access_token: url.searchParams.get("grant_type") === "fb_exchange_token" ? "LONG" : "SHORT" });
    if (url.pathname.endsWith("/me/accounts")) return json({ data: url.searchParams.get("access_token") === "LONG" ? pages : [] });
    return json({ id: "555" });
  });
  it("페이스북 로그인 구성으로 허락을 받는다", () => {
    const url = new URL(authorizeUrl("1", "https://a.test/cb", "s"));
    expect([url.hostname, url.searchParams.get("config_id"), url.searchParams.get("response_type")]).toEqual(["www.facebook.com", INSTAGRAM_CONFIG_ID, "code"]);
  });
  it("인스타그램이 연결된 페이지를 골라 그 페이지 출입증을 받는다", async () => {
    graph([{ access_token: "P0" }, { access_token: "P1", instagram_business_account: { id: "990", username: "test_ig" } }]);
    expect(await connect({ id: "1", secret: SECRET }, "code", "https://a.test/cb")).toEqual({ id: "990", userId: "555", username: "test_ig", token: "P1" });
  });
  it("연결된 인스타그램이 없으면 null", async () => {
    graph([{ access_token: "P0" }]);
    expect(await connect({ id: "1", secret: SECRET }, "code", "https://a.test/cb")).toBeNull();
  });
});

describe("인스타그램에 올리기", () => {
  const post = newPost("instagram");
  const files = Array.from({ length: cardCount(post.parts as string[]) }, (_, i) => cardName(i));
  it("카드 그림을 순서대로 묶어 한 번 올리고, 올린 뒤 그림을 지운다", async () => {
    const ig = fakeInstagram();
    const { sb, tables, removed } = fakeDb({ ...post }, "instagram", files);
    expect(await publishPost(sb, "p", "https://a.test", { pace: 1 })).toEqual({ ok: true });
    const dir = cardDir(post as { id: string; parts: string[]; caption: string });
    expect(ig.cards).toEqual(files.map((f) => `https://files.test/${dir}/${f}`));
    expect(ig.live).toHaveLength(1);
    expect(removed).toHaveLength(files.length);
    expect(tables.mkt_posts[0]).toMatchObject({ status: "posted", pub_ids: ["m1"], external_url: "https://www.instagram.com/p/abc/" });
  });
  it("카드 그림이 덜 준비됐으면 올리지 않는다", async () => {
    const ig = fakeInstagram();
    const { sb } = fakeDb({ ...post }, "instagram", files.slice(1));
    expect(await publishPost(sb, "p", "https://a.test", { pace: 1 })).toMatchObject({ ok: false, message: expect.stringContaining("카드 그림") });
    expect(ig.live).toHaveLength(0);
  });
});

describe("유튜브에 올리기", () => {
  const file = { size: 10, type: "video/mp4", synthetic: true, kids: false, origin: "https://a.test" };
  function fakeYoutube(channelId = "77") {
    let sent: { snippet: { title: string }; status: Row } | undefined;
    vi.stubGlobal("fetch", async (u: string, init?: { method?: string; body?: string }) => {
      const url = new URL(u);
      if (url.pathname === "/upload/youtube/v3/videos") { sent = JSON.parse(init!.body!); return json({}, 200, { location: "https://www.googleapis.com/upload/session" }); }
      return json({ items: [{ id: "v1", snippet: { channelId }, status: { privacyStatus: "public" } }] });
    });
    return () => sent;
  }
  it("글만으로는 올리지 않는다", async () => {
    const { sb } = fakeDb(newPost("youtube"), "youtube");
    expect(await publishPost(sb, "p", "https://a.test")).toMatchObject({ ok: false, message: expect.stringContaining("영상") });
  });
  it("올릴 자리를 만들어 주고, 끝나면 내 채널의 영상인지 확인하고 적는다", async () => {
    const sent = fakeYoutube();
    const { sb, tables } = fakeDb(newPost("youtube"), "youtube");
    expect(await startVideo(sb, "p", "https://a.test", file)).toEqual({ ok: true, uploadUrl: "https://www.googleapis.com/upload/session" });
    expect(sent()!.status).toMatchObject({ privacyStatus: "public", containsSyntheticMedia: true, selfDeclaredMadeForKids: false });
    expect(await startVideo(sb, "p", "https://a.test", file)).toMatchObject({ ok: false });
    expect(await finishVideo(sb, "p", "me", "v1")).toMatchObject({ ok: true, url: "https://www.youtube.com/watch?v=v1" });
    expect(tables.mkt_posts[0]).toMatchObject({ status: "posted", pub_ids: ["v1"] });
  });
  it("남의 채널 영상 번호는 올린 것으로 적지 않는다", async () => {
    fakeYoutube("other");
    const { sb, tables } = fakeDb(newPost("youtube"), "youtube");
    await startVideo(sb, "p", "https://a.test", file);
    expect(await finishVideo(sb, "p", "me", "v1")).toMatchObject({ ok: false });
    expect(tables.mkt_posts[0]).toMatchObject({ status: "ready", pub_state: "failed" });
  });
});

describe("유튜브 예약과 분석", () => {
  const at = new Date(Date.now() + 86400_000).toISOString();
  const account = { id: "77", username: "t", token: "TOKEN" };
  it("예약하면 비공개로 올려 「예약됨」으로 두고, 공개된 뒤에 「올림」으로 옮긴다", async () => {
    let status: Row = { privacyStatus: "private", publishAt: at };
    let sent: Row | undefined;
    vi.stubGlobal("fetch", async (u: string, init?: { body?: string }) => {
      if (new URL(u).pathname === "/upload/youtube/v3/videos") { sent = (JSON.parse(init!.body!) as { status: Row }).status; return json({}, 200, { location: "https://www.googleapis.com/upload/session" }); }
      return json({ items: [{ id: "v1", snippet: { channelId: "77" }, status }] });
    });
    const { sb, tables } = fakeDb(newPost("youtube"), "youtube");
    await startVideo(sb, "p", "https://a.test", { size: 10, type: "video/mp4", synthetic: false, kids: false, origin: "https://a.test", publishAt: at });
    expect(sent).toMatchObject({ privacyStatus: "private", publishAt: at });
    expect(await finishVideo(sb, "p", "me", "v1")).toMatchObject({ ok: true, at });
    expect(tables.mkt_posts[0]).toMatchObject({ status: "ready", pub_state: "queued", planned_at: at, pub_ids: ["v1"] });
    await settleVideos(sb, "me", account);
    expect(tables.mkt_posts[0]).toMatchObject({ status: "ready", pub_state: "queued" });
    status = { privacyStatus: "public" };
    await settleVideos(sb, "me", account);
    expect(tables.mkt_posts[0]).toMatchObject({ status: "posted", pub_state: null });
  });
  it("평균 시청 비율·새 구독자·들어온 곳을 읽고, 집계 전이면 비운다", async () => {
    let rows: unknown[][] = [[12, 45.67, 3]];
    vi.stubGlobal("fetch", async (u: string) => json({ rows: new URL(u).searchParams.get("dimensions") ? [["YT_SEARCH", 8], ["SHORTS", 0]] : rows }));
    expect(await readReport(account, "v1", "2027-01-01", "2027-01-02")).toEqual({ percent: 45.7, subscribers: 3, sources: [{ type: "YT_SEARCH", views: 8 }] });
    rows = [];
    expect(await readReport(account, "v1", "2027-01-01", "2027-01-02")).toBeNull();
  });
});
