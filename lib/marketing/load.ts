// 창작자 「내 작품」(/studio) 화면이 읽는 함수 모음. 로그인한 본인 연결과 DB 규칙(RLS)으로 읽는다. 읽기만 한다.
// 공개된 작품은 누구에게나 읽히므로, 작품을 읽을 때는 반드시 author_id = 본인으로 한 번 더 거른다.
import { getCurrentUser, readDisplayName } from "@/lib/auth";
import { fail, must, type Loaded } from "@/lib/stories";
import { createAuthClient } from "@/lib/supabase/server";
import type { Source } from "./editions";
import { CHANNELS, type Angle, type Channel, type Change, type Decision, type Demand, type DemandReport, type Metric, type Post, type Report } from "./types";

export const POST_COLS = "id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, external_url, created_at";
const DEMAND_COLS = "id, title, preview, question, starts_on, goal, goal_first, days, status, opened_at, work_id, start_mail_at, created_at";
const ANGLE_COLS = "id, demand_id, name, intro, audience, image_path, is_current, created_at";
const CHANGE_COLS = "id, work_id, item, channel, metric, before_text, after_text, expect, days, started_at, decision, decided_at";

// 필요한 SQL(0058·0060)을 아직 실행하지 않았을 때의 오류인지. 화면이 「할 일」을 알려 주려고 가린다.
export const needsSql = (message: string) => /schema cache|does not exist|could not find/i.test(message);

export type WorkLite = {
  id: string; title: string; tagline: string; synopsis: string; genres: string[]; cover_path: string | null; is_published: boolean;
  status: "serializing" | "completed"; serial_day: string | null; open_approved_at: string | null; review_requested_at: string | null; review_note: string; created_at: string;
};
const WORK_LITE = "id, title, tagline, synopsis, genres, cover_path, is_published, status, serial_day, open_approved_at, review_requested_at, review_note, created_at";
export type EpisodeLite = { id: string; episode_no: number; title: string; intro: string; access: "free" | "pass"; is_published: boolean; published_at: string | null; paragraph_count: number };

type Sb = Awaited<ReturnType<typeof createAuthClient>>;
const attempt = async <T>(f: (sb: Sb) => Promise<T>): Promise<Loaded<T>> => {
  try {
    return { ok: true, data: await f(await createAuthClient()) };
  } catch (e) {
    return fail(e);
  }
};

const me = async () => (await getCurrentUser())?.id ?? "00000000-0000-0000-0000-000000000000";

// 내가 만든 작품(열려 있는 것 먼저, 그다음 최근 것)
export const loadMyWorks = () =>
  attempt(async (sb) => must(await sb.from("story_works").select(WORK_LITE).eq("author_id", await me()).order("is_published", { ascending: false }).order("created_at", { ascending: false }).limit(100)) as WorkLite[]);

export type EpisodeStat = { episode_id: string; opened: number; finished: number; went_next: number };
export const loadEpisodeStats = (workId: string) => attempt(async (sb) => must(await sb.rpc("mkt_episode_report", { p_work: workId })) as EpisodeStat[]);

// 회차 올리기 화면: 내 작품과, 고칠 회차(있으면)의 본문
export type EpisodeEdit = { id: string; episode_no: number; title: string; access: "free" | "pass"; is_published: boolean; body: string };
export const loadEpisodeEdit = (workId: string, epId: string) =>
  attempt(async (sb) => {
    const work = (must(await sb.from("story_works").select(WORK_LITE).eq("id", workId).eq("author_id", await me()).limit(1)) as WorkLite[])[0];
    if (!work) return null;
    const nos = must(await sb.from("story_episodes").select("episode_no").eq("work_id", workId).order("episode_no", { ascending: false }).limit(1)) as { episode_no: number }[];
    const next = (nos[0]?.episode_no ?? 0) + 1;
    if (!epId) return { work, ep: null, next };
    const e = (must(await sb.from("story_episodes").select("id, episode_no, title, access, is_published").eq("id", epId).eq("work_id", workId).limit(1)) as Omit<EpisodeEdit, "body">[])[0];
    if (!e) return null;
    const body: string[] = [];
    for (let from = 0; ; from += 1000) {
      const part = must(await sb.from("story_paragraphs").select("body").eq("episode_id", epId).order("paragraph_no").range(from, from + 999)) as { body: string }[];
      body.push(...part.map((p) => p.body));
      if (part.length < 1000) break;
    }
    return { work, ep: { ...e, body: body.join("\n\n") }, next };
  });

// 프로필 링크 페이지의 주소 끝 글자. 처음 열 때 무작위로 하나 만들어 둔다(나중에 바꿀 수 있다)
export const ensureLinkSlug = () =>
  attempt(async (sb) => {
    // 한 화면 안에서 똑같은 조회는 Next.js가 첫 답을 다시 쓴다. 넣은 뒤에는 다른 모양으로 읽는다
    const read = async (cols: string) => (must(await sb.from("mkt_link_pages").select(cols).eq("owner_id", await me()).limit(1)) as unknown as { slug: string }[])[0]?.slug;
    const have = await read("slug");
    if (have) return have;
    const slug = `my-${crypto.randomUUID().slice(0, 6)}`;
    const ins = await sb.from("mkt_link_pages").insert({ owner_id: await me(), slug });
    const now = await read("slug,owner_id"); // 창 두 개에서 함께 열었어도 먼저 만든 것을 쓴다
    if (now) return now;
    throw new Error(ins.error?.message ?? "slug");
  });

export type LinkItem = { code: string; channel: string; kind: Post["kind"]; title: string; episode_no: number | null; episode_title: string | null; cover_path: string | null; image_path: string | null };
export const loadLinkItems = (slug: string, channel: Channel | null) =>
  attempt(async (sb) => {
    const r = await sb.rpc("mkt_link_page", { p_slug: slug, p_channel: channel });
    if (r.error) throw new Error(r.error.message);
    return r.data as { name: string; items: LinkItem[] } | null;
  });

// 한 줄 소개(0060)는 작품 화면이 따로 읽는다. 못 읽으면 비워 두고, 작품 화면은 그대로 보인다
export async function loadTagline(workId: string): Promise<string> {
  const r = await attempt(async (sb) => (must(await sb.from("story_works").select("tagline").eq("id", workId).limit(1)) as { tagline: string }[])[0]?.tagline ?? "");
  return r.ok ? r.data : "";
}

// 운영자: 처음 여는 확인을 기다리는 작품들(0060 실행 전이거나 못 읽으면 빈 목록)
export type ReviewWork = WorkLite & { author: string; first: { no: number; title: string; paragraphs: string[] } | null };
export async function loadReviewWorks(): Promise<ReviewWork[]> {
  const r = await attempt(async (sb) => {
    const works = must(await sb.from("story_works").select(`${WORK_LITE}, author_id`).not("review_requested_at", "is", null).order("review_requested_at").limit(20)) as (WorkLite & { author_id: string | null })[];
    return Promise.all(
      works.map(async (w) => {
        const [name, eps] = await Promise.all([
          sb.from("profiles").select("display_name").eq("id", w.author_id ?? "").maybeSingle(),
          sb.from("story_episodes").select("id, episode_no, title").eq("work_id", w.id).eq("is_published", true).order("episode_no").limit(1),
        ]);
        const e = eps.data?.[0] as { id: string; episode_no: number; title: string } | undefined;
        const ps = e ? await sb.from("story_paragraphs").select("body").eq("episode_id", e.id).order("paragraph_no").limit(1000) : null;
        return { ...w, author: (name.data as { display_name: string } | null)?.display_name ?? "이름 없음", first: e ? { no: e.episode_no, title: e.title, paragraphs: ((ps?.data ?? []) as { body: string }[]).map((p) => p.body) } : null };
      }),
    );
  });
  return r.ok ? r.data : [];
}
export async function countReviewWorks(): Promise<number> {
  try {
    const { count } = await (await createAuthClient()).from("story_works").select("id", { count: "exact", head: true }).not("review_requested_at", "is", null);
    return count ?? 0;
  } catch {
    return 0;
  }
}

export const loadEpisodesLite = (workId: string) =>
  attempt(async (sb) => must(await sb.from("story_episodes").select("id, episode_no, title, intro, access, is_published, published_at, paragraph_count").eq("work_id", workId).order("episode_no", { ascending: false }).limit(500)) as EpisodeLite[]);

export type PostFilter = { work?: string; demand?: string };
export const loadPosts = (f: PostFilter) =>
  attempt(async (sb) => {
    let q = sb.from("mkt_posts").select(POST_COLS).in("channel", CHANNELS).order("created_at", { ascending: false }).limit(500);
    if (f.work) q = q.eq("work_id", f.work);
    if (f.demand) q = q.eq("demand_id", f.demand);
    return must(await q) as Post[];
  });

// 게시물마다 마지막으로 적은 조회수
export const loadLastViews = (postIds: string[]) =>
  attempt(async (sb) => {
    const out: Record<string, { views: number; at: string }> = {};
    for (let i = 0; i < postIds.length; i += 100) {
      const rows = must(await sb.from("mkt_stats").select("post_id, views, measured_at").in("post_id", postIds.slice(i, i + 100)).order("measured_at", { ascending: false }).limit(1000)) as { post_id: string; views: number; measured_at: string }[];
      for (const r of rows) out[r.post_id] ??= { views: r.views, at: r.measured_at };
    }
    return out;
  });

export const loadReport = (workId: string, range: { from: Date; to: Date }, channel: string | null = null) =>
  attempt(async (sb) => must(await sb.rpc("mkt_report", { p_work: workId, p_from: range.from.toISOString(), p_to: range.to.toISOString(), p_channel: channel })) as Report);

export const loadGoals = (workId: string) =>
  attempt(async (sb) => Object.fromEntries((must(await sb.from("mkt_goals").select("metric, target").eq("work_id", workId)) as { metric: Metric; target: number | string }[]).map((g) => [g.metric, Number(g.target)])) as Partial<Record<Metric, number>>);

export const loadChanges = (workId: string) =>
  attempt(async (sb) => must(await sb.from("mkt_changes").select(CHANGE_COLS).eq("work_id", workId).or(`channel.is.null,channel.in.(${CHANNELS.join(",")})`).order("started_at", { ascending: false }).limit(100)) as Change[]);

export const loadDemands = () => attempt(async (sb) => must(await sb.from("mkt_demands").select(DEMAND_COLS).order("created_at", { ascending: false }).limit(100)) as Demand[]);

export type DemandDetail = { demand: Demand; angles: Angle[]; decisions: Decision[]; report: DemandReport; posts: Post[] };
export const loadDemand = (id: string) =>
  attempt(async (sb): Promise<DemandDetail | null> => {
    const rows = must(await sb.from("mkt_demands").select(DEMAND_COLS).eq("id", id).limit(1)) as Demand[];
    if (!rows.length) return null;
    const [a, d, r, p] = await Promise.all([
      sb.from("mkt_angles").select(ANGLE_COLS).eq("demand_id", id).order("created_at"),
      sb.from("mkt_decisions").select("id, demand_id, angle_id, decision, reason, expect, visitors, signups, created_at").eq("demand_id", id).order("created_at", { ascending: false }),
      sb.rpc("mkt_demand_report", { p_id: id }),
      sb.from("mkt_posts").select(POST_COLS).eq("demand_id", id).in("channel", CHANNELS).order("created_at", { ascending: false }),
    ]);
    return { demand: rows[0], angles: must(a) as Angle[], decisions: must(d) as Decision[], report: must(r) as DemandReport, posts: must(p) as Post[] };
  });

// 이 작품으로 이어진 수요 알아보기의 결정들(월간 결산의 「결정 돌아보기」)
export const loadWorkDecisions = (workId: string) =>
  attempt(async (sb) => {
    const ds = must(await sb.from("mkt_demands").select("id").eq("work_id", workId)) as { id: string }[];
    if (!ds.length) return [] as Decision[];
    return must(await sb.from("mkt_decisions").select("id, demand_id, angle_id, decision, reason, expect, visitors, signups, created_at").in("demand_id", ds.map((d) => d.id)).neq("expect", "").order("created_at", { ascending: false }).limit(3)) as Decision[];
  });

// 채널별 판의 재료(원문). 회차 / 작품 소개 / 수요 소개
export async function loadSource(sb: Sb, from: { episode?: string; work?: string; demand?: string }, author: string): Promise<{ src: Source; row: { kind: Post["kind"]; work_id: string | null; episode_id: string | null; demand_id: string | null; angle_id: string | null } } | null> {
  if (from.episode) {
    const e = (must(await sb.from("story_episodes").select("id, work_id, episode_no, title, intro").eq("id", from.episode).limit(1)) as { id: string; work_id: string; episode_no: number; title: string; intro: string }[])[0];
    if (!e) return null;
    const [w, p] = await Promise.all([
      sb.from("story_works").select("title, genres").eq("id", e.work_id).eq("author_id", author).limit(1),
      sb.from("story_paragraphs").select("body").eq("episode_id", e.id).order("paragraph_no").limit(1000),
    ]);
    const work = (must(w) as { title: string; genres: string[] }[])[0];
    if (!work) return null;
    const heading = `${work.title} ${e.episode_no}화${e.title && e.title !== `${e.episode_no}화` ? ` · ${e.title}` : ""}`;
    return {
      src: { heading, workTitle: work.title, subtitle: `${e.episode_no}화`, intro: e.intro ?? "", paragraphs: (must(p) as { body: string }[]).map((x) => x.body), genres: work.genres ?? [] },
      row: { kind: "episode", work_id: e.work_id, episode_id: e.id, demand_id: null, angle_id: null },
    };
  }
  if (from.work) {
    const w = (must(await sb.from("story_works").select("id, title, synopsis, genres").eq("id", from.work).eq("author_id", author).limit(1)) as { id: string; title: string; synopsis: string; genres: string[] }[])[0];
    if (!w) return null;
    return {
      src: { heading: w.title, workTitle: w.title, subtitle: "작품 소개", intro: w.synopsis ?? "", paragraphs: (w.synopsis ?? "").split(/\n{2,}/).filter((x) => x.trim()), genres: w.genres ?? [] },
      row: { kind: "work", work_id: w.id, episode_id: null, demand_id: null, angle_id: null },
    };
  }
  if (from.demand) {
    const [d, a] = await Promise.all([
      sb.from("mkt_demands").select("id, title").eq("id", from.demand).limit(1),
      sb.from("mkt_angles").select("id, intro").eq("demand_id", from.demand).eq("is_current", true).limit(1),
    ]);
    const demand = (must(d) as { id: string; title: string }[])[0];
    const angle = (must(a) as { id: string; intro: string }[])[0];
    if (!demand || !angle) return null;
    return {
      src: { heading: demand.title, workTitle: demand.title, subtitle: "작품 소개", intro: angle.intro, paragraphs: angle.intro.split(/\n{2,}/).filter((x) => x.trim()), genres: [] },
      row: { kind: "demand", work_id: null, episode_id: null, demand_id: demand.id, angle_id: angle.id },
    };
  }
  return null;
}

export const loadMyName = async () => (await readDisplayName(await me())) || "내 이름";
