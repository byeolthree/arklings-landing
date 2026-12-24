// 마케팅 화면(운영자)이 읽는 함수 모음. 로그인한 운영자 본인 연결과 DB 규칙(RLS)으로 읽는다. 읽기만 한다.
import { fail, must, type Loaded } from "@/lib/stories";
import { createAuthClient } from "@/lib/supabase/server";
import type { Source } from "./editions";
import type { Angle, Change, ChannelRule, Decision, Demand, DemandReport, Metric, Post, Report } from "./types";

export const POST_COLS = "id, code, kind, work_id, episode_id, demand_id, angle_id, channel, title, parts, caption, hashtags, status, planned_at, posted_at, external_url, created_at";
const DEMAND_COLS = "id, title, preview, question, starts_on, goal, goal_first, days, status, opened_at, work_id, start_mail_at, created_at";
const ANGLE_COLS = "id, demand_id, name, intro, audience, image_path, is_current, created_at";
const CHANGE_COLS = "id, work_id, item, channel, metric, before_text, after_text, expect, days, started_at, decision, decided_at";

// 0058 SQL을 아직 실행하지 않았을 때의 오류인지. 화면이 「할 일」을 알려 주려고 가린다.
export const needsSql = (message: string) => /schema cache|does not exist|could not find/i.test(message);

export type WorkLite = { id: string; title: string; synopsis: string; genres: string[]; cover_path: string | null; is_published: boolean };
export type EpisodeLite = { id: string; episode_no: number; title: string; intro: string; access: "free" | "pass"; is_published: boolean; published_at: string | null; paragraph_count: number };

type Sb = Awaited<ReturnType<typeof createAuthClient>>;
const attempt = async <T>(f: (sb: Sb) => Promise<T>): Promise<Loaded<T>> => {
  try {
    return { ok: true, data: await f(await createAuthClient()) };
  } catch (e) {
    return fail(e);
  }
};

export const loadWorksLite = () =>
  attempt(async (sb) => must(await sb.from("story_works").select("id, title, synopsis, genres, cover_path, is_published").order("is_published", { ascending: false }).order("created_at", { ascending: false }).limit(300)) as WorkLite[]);

export const loadEpisodesLite = (workId: string) =>
  attempt(async (sb) => must(await sb.from("story_episodes").select("id, episode_no, title, intro, access, is_published, published_at, paragraph_count").eq("work_id", workId).order("episode_no", { ascending: false }).limit(500)) as EpisodeLite[]);

export type PostFilter = { work?: string; demand?: string };
export const loadPosts = (f: PostFilter) =>
  attempt(async (sb) => {
    let q = sb.from("mkt_posts").select(POST_COLS).order("created_at", { ascending: false }).limit(500);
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

export const loadRules = () => attempt(async (sb) => must(await sb.from("mkt_channel_rules").select("channel, link_text, hashtags")) as ChannelRule[]);

export const loadReport = (workId: string, range: { from: Date; to: Date }, channel: string | null = null) =>
  attempt(async (sb) => must(await sb.rpc("mkt_report", { p_work: workId, p_from: range.from.toISOString(), p_to: range.to.toISOString(), p_channel: channel })) as Report);

export const loadGoals = (workId: string) =>
  attempt(async (sb) => Object.fromEntries((must(await sb.from("mkt_goals").select("metric, target").eq("work_id", workId)) as { metric: Metric; target: number | string }[]).map((g) => [g.metric, Number(g.target)])) as Partial<Record<Metric, number>>);

export const loadChanges = (workId: string) =>
  attempt(async (sb) => must(await sb.from("mkt_changes").select(CHANGE_COLS).eq("work_id", workId).order("started_at", { ascending: false }).limit(100)) as Change[]);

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
      sb.from("mkt_posts").select(POST_COLS).eq("demand_id", id).order("created_at", { ascending: false }),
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
export async function loadSource(sb: Sb, from: { episode?: string; work?: string; demand?: string }): Promise<{ src: Source; row: { kind: Post["kind"]; work_id: string | null; episode_id: string | null; demand_id: string | null; angle_id: string | null } } | null> {
  if (from.episode) {
    const e = (must(await sb.from("story_episodes").select("id, work_id, episode_no, title, intro").eq("id", from.episode).limit(1)) as { id: string; work_id: string; episode_no: number; title: string; intro: string }[])[0];
    if (!e) return null;
    const [w, p] = await Promise.all([
      sb.from("story_works").select("title, genres").eq("id", e.work_id).limit(1),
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
    const w = (must(await sb.from("story_works").select("id, title, synopsis, genres").eq("id", from.work).limit(1)) as { id: string; title: string; synopsis: string; genres: string[] }[])[0];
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
