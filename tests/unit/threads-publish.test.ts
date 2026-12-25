import { createHmac } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { lock, unlock } from "@/lib/channels/crypt";
import { publishPost } from "@/lib/channels/publish";
import { readSignedRequest } from "@/lib/channels/threads";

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
