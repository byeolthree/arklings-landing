import { createHmac } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { lock, unlock } from "@/lib/channels/crypt";
import { publishPost, resetDeleted, sendTrial } from "@/lib/channels/publish";
import { readSignedRequest } from "@/lib/channels/threads";
import { postState, SEEN } from "@/lib/marketing/types";

const SECRET = "test-secret";
type Row = Record<string, unknown>;

// 필요한 만큼만 흉내 낸 DB: 게시물 한 줄과 그 주인
function fakeDb(post: Row, { open = true, certified = true } = {}) {
  const tables: Record<string, Row[]> = {
    mkt_posts: [post],
    story_works: [{ id: "w", author_id: "me", is_published: open }],
    admins: [],
    member_grades: certified ? [{ user_id: "me", grade: "certified_creator" }] : [],
    mkt_accounts: [{ owner_id: "me", channel: "threads", account_id: "77", token_enc: lock("TOKEN", "me:threads", SECRET), expires_at: new Date(Date.now() + 1e9).toISOString(), broken: false }],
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
      select: () => q, limit: () => q,
      update: (p: Row) => { patch = p; return q; },
      eq: (k: string, v: unknown) => { tests.push((r) => r[k] === v); return q; },
      is: (k: string, v: unknown) => { tests.push((r) => (r[k] ?? null) === v); return q; },
      then: (ok: (v: unknown) => unknown) => Promise.resolve(run()).then(ok),
    };
    return q;
  };
  return { sb: { from } as unknown as SupabaseClient, tables };
}
const newPost = (over: Row = {}): Row => ({ id: "p", channel: "threads", status: "ready", code: "abcdefg", kind: "work", work_id: "w", parts: ["하나", "둘"], caption: "이어서", hashtags: "#작품 #역사", pub_state: null, pub_ids: [], pub_container: null, ...over });

// 스레드 서버 흉내: 실제로 공개된 글을 live에 모은다
function fakeThreads(fail?: (step: string, n: number) => "lost-after" | "error" | "token" | undefined) {
  const boxes = new Map<string, { text: string; reply?: string; topic?: string; status: string }>();
  const live: { id: string; text: string; reply?: string; topic?: string }[] = [];
  let n = 0;
  const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });
  vi.stubGlobal("fetch", async (u: string, init?: { method?: string; body?: URLSearchParams }) => {
    const url = new URL(u);
    const step = url.pathname.endsWith("/threads_publish") ? "publish" : init?.method === "POST" ? "create" : "read";
    const f = fail?.(step, step === "publish" ? live.length : boxes.size);
    if (f === "token") return json({ error: { code: 190 } }, 401);
    if (f === "error") return json({ error: { code: 100 } }, 400);
    if (step === "create") {
      const id = `c${++n}`;
      boxes.set(id, { text: init!.body!.get("text")!, reply: init!.body!.get("reply_to_id") ?? undefined, topic: init!.body!.get("topic_tag") ?? undefined, status: "FINISHED" });
      return json({ id });
    }
    if (step === "publish") {
      const b = boxes.get(init!.body!.get("creation_id")!)!;
      const id = `m${live.length + 1}`;
      b.status = "PUBLISHED";
      live.push({ id, text: b.text, reply: b.reply, topic: b.topic });
      if (f === "lost-after") throw new Error("socket");
      return json({ id });
    }
    const last = url.pathname.split("/").pop()!;
    if (last === "threads" || last === "replies") return json({ data: live.filter((x) => !!x.reply === (last === "replies")) });
    if (last === "me") return json({ id: "77", username: "t" });
    if (url.searchParams.get("fields") === "id") return live.some((x) => x.id === last) ? json({ id: last }) : json({ error: { code: 100 } }, 400);
    return json(boxes.has(last) ? { status: boxes.get(last)!.status } : { permalink: `https://www.threads.com/@t/post/${last}` });
  });
  return live;
}
const go = (sb: SupabaseClient) => publishPost(sb, "p", "https://a.test", { pace: 1 });

beforeEach(() => {
  vi.stubEnv("THREADS_APP_ID", "1");
  vi.stubEnv("THREADS_APP_SECRET", SECRET);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("스레드에 올리기", () => {
  it("글이나 링크에 미리보기 주소가 있으면 하나도 올리지 않는다", async () => {
    const live = fakeThreads();
    const a = fakeDb(newPost());
    expect(await publishPost(a.sb, "p", "https://site-git-dev-someone-projects.vercel.app", { pace: 1 })).toMatchObject({ ok: false });
    const b = fakeDb(newPost({ parts: ["보기 https://x-someone-projects.vercel.app/a"] }));
    expect(await go(b.sb)).toMatchObject({ ok: false });
    expect(live).toHaveLength(0);
    expect(a.tables.mkt_posts[0]).toMatchObject({ pub_state: "failed", pub_ids: [] });
  });
  it("이어지는 글을 차례로 올리고 첫 글과 마지막 글에 추적 링크를 붙인다", async () => {
    const live = fakeThreads();
    const { sb, tables } = fakeDb(newPost());
    expect(await go(sb)).toEqual({ ok: true });
    expect(live.map((x) => [x.text, x.reply, x.topic])).toEqual([["하나\n\nhttps://a.test/go/abcdefg", undefined, "작품"], ["둘", "m1", undefined], ["이어서\nhttps://a.test/go/abcdefg", "m2", undefined]]);
    expect(tables.mkt_posts[0]).toMatchObject({ status: "posted", pub_state: null, pub_ids: ["m1", "m2", "m3"], external_url: "https://www.threads.com/@t/post/m1" });
  });
  it("두 번 동시에 눌러도 한 번만 올라간다", async () => {
    const live = fakeThreads();
    const { sb } = fakeDb(newPost());
    const r = await Promise.all([go(sb), go(sb)]);
    expect(r).toContainEqual({ busy: true });
    expect(live).toHaveLength(3);
  });
  it("공개됐는데 답을 못 받았으면 다시 눌렀을 때 같은 글을 또 올리지 않는다", async () => {
    let lost = true;
    const live = fakeThreads((s, n) => (s === "publish" && n === 1 && lost ? ((lost = false), "lost-after") : undefined));
    const { sb, tables } = fakeDb(newPost());
    expect(await go(sb)).toMatchObject({ ok: false });
    expect(tables.mkt_posts[0]).toMatchObject({ pub_state: "failed", pub_ids: ["m1"] });
    expect(await go(sb)).toEqual({ ok: true });
    expect(live.map((x) => x.text)).toEqual(["하나\n\nhttps://a.test/go/abcdefg", "둘", "이어서\nhttps://a.test/go/abcdefg"]);
  });
  it("연결이 끊겼으면 계정에 표시하고, 다시 연결할 때까지 올리지 않는다", async () => {
    const live = fakeThreads(() => "token");
    const { sb, tables } = fakeDb(newPost());
    expect(await go(sb)).toMatchObject({ ok: false, message: expect.stringContaining("다시 연결") });
    expect(tables.mkt_accounts[0].broken).toBe(true);
    expect(live).toHaveLength(0);
  });
  it("공개 전 작품, 공인이 풀린 사람, 너무 긴 글은 올리지 않는다", async () => {
    const live = fakeThreads();
    for (const { sb } of [fakeDb(newPost(), { open: false }), fakeDb(newPost(), { certified: false }), fakeDb(newPost({ parts: ["가".repeat(501)] }))]) expect(await go(sb)).toMatchObject({ ok: false });
    expect(live).toHaveLength(0);
  });
});

describe("올렸다는 답을 그대로 믿지 않기", () => {
  it("다시 읽어 글이 없으면 올린 것으로 적지 않고, 다시 눌러도 새 글을 만들지 않는다", async () => {
    const live = fakeThreads();
    const real = globalThis.fetch;
    let hide = true;
    vi.stubGlobal("fetch", async (u: string, init?: RequestInit) => (hide && new URL(u).searchParams.get("fields") === "id" ? new Response(JSON.stringify({ error: { code: 100 } }), { status: 400 }) : real(u, init)));
    const { sb, tables } = fakeDb(newPost());
    expect(await go(sb)).toMatchObject({ ok: false, message: expect.stringContaining("다시 읽어 보니") });
    expect(tables.mkt_posts[0]).toMatchObject({ status: "ready", pub_state: "failed" });
    hide = false;
    expect(await go(sb)).toEqual({ ok: true });
    expect(live).toHaveLength(3);
  });
  it("채널의 답만 있으면 「확인 전」이고, 주인이 봤을 때만 「올림 확인」이다", () => {
    const p = { status: "posted" as const, pub_state: null, pub_ids: ["1"], pub_error: "" };
    expect([postState(p), postState({ ...p, pub_error: SEEN.yes }), postState({ ...p, pub_error: SEEN.no }), postState({ ...p, pub_ids: [] })]).toEqual(["확인 전", "올림 확인", "안 보임", "직접 올림"]);
  });
});

describe("시험으로 다시 보내기", () => {
  it("보냈던 글을 링크까지 그대로 보내고 배포함의 기록은 그대로 둔다", async () => {
    const live = fakeThreads();
    const { sb, tables } = fakeDb(newPost({ status: "posted", pub_ids: ["old"] }));
    const before = JSON.stringify(tables.mkt_posts);
    expect((await sendTrial(sb, "me", "p", { pace: 1 })).ok).toBe(true);
    expect(live.map((x) => x.reply)).toEqual([undefined, "m1", "m2"]);
    expect(live[0].text).toContain("https://arklings-main-deploy-dev.vercel.app/go/abcdefg");
    expect(JSON.stringify(tables.mkt_posts)).toBe(before);
  });
  it("하나만 보낼 때는 이어지는 글 없이 링크만 붙인다", async () => {
    const live = fakeThreads();
    const { sb } = fakeDb(newPost({ status: "posted", pub_ids: ["old"] }));
    expect((await sendTrial(sb, "me", "p", { one: true, pace: 1 })).ok).toBe(true);
    expect(live).toHaveLength(1);
    expect(live[0].text).toMatch(/시험 글이에요.*\n\nhttps:\/\/arklings-main-deploy-dev\.vercel\.app\/go\/abcdefg$/);
  });
});

describe("출입증과 서명", () => {
  it("잠근 출입증은 같은 사람의 같은 채널에서만 풀린다", () => {
    const v = lock("TOKEN", "me:threads", SECRET);
    expect(v).not.toContain("TOKEN");
    expect(unlock(v, "me:threads", SECRET)).toBe("TOKEN");
    expect(unlock(v, "you:threads", SECRET)).toBeNull();
    expect(unlock(v, "me:threads", "other")).toBeNull();
  });
  it("서명이 맞는 삭제 요청만 받는다", () => {
    const body = Buffer.from(JSON.stringify({ user_id: "123" })).toString("base64url");
    const sig = createHmac("sha256", SECRET).update(body).digest("base64url");
    expect(readSignedRequest(`${sig}.${body}`, SECRET)).toBe("123");
    expect(readSignedRequest(`${sig}.${body}x`, SECRET)).toBeNull();
    expect(readSignedRequest("x", SECRET)).toBeNull();
  });
});

describe("스레드에서 직접 지운 글 되돌리기", () => {
  const put = async () => {
    const live = fakeThreads();
    const db = fakeDb(newPost());
    await go(db.sb);
    return { live, ...db };
  };
  it("글이 하나라도 남아 있으면 되돌리지 않는다", async () => {
    const { live, sb, tables } = await put();
    live.splice(0, 1);
    const r = await resetDeleted(sb, "p", "me");
    expect(r.ok).toBe(false);
    expect(r.message).toContain("3개 가운데 2개");
    expect(tables.mkt_posts[0].status).toBe("posted");
  });
  it("모두 지워졌으면 올리기 전으로 되돌리고 다시 올릴 수 있다", async () => {
    const { live, sb, tables } = await put();
    live.splice(0);
    expect((await resetDeleted(sb, "p", "me")).ok).toBe(true);
    expect(tables.mkt_posts[0]).toMatchObject({ status: "ready", pub_ids: [], external_url: null });
    expect(await go(sb)).toEqual({ ok: true });
    expect(live).toHaveLength(3);
  });
  it("다른 계정으로 바뀌었거나 답을 못 받으면 지워진 것으로 보지 않는다", async () => {
    const { live, sb, tables } = await put();
    live.splice(0);
    tables.mkt_posts[0].external_url = "https://www.threads.com/@other/post/m1";
    expect((await resetDeleted(sb, "p", "me")).message).toContain("@other");
    tables.mkt_posts[0].external_url = "https://www.threads.com/@t/post/m1";
    vi.stubGlobal("fetch", async () => { throw new Error("socket"); });
    expect((await resetDeleted(sb, "p", "me")).ok).toBe(false);
    expect(tables.mkt_posts[0].status).toBe("posted");
  });
});
