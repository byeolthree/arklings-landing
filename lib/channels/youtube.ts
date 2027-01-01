// YouTube Data API v3(서버 전용). developers.google.com/youtube (2027-01-01 확인)
// 영상 파일은 서버를 거치지 않는다(Vercel 요청 크기 한도). 서버가 올릴 자리를 만들고 브라우저가 그 주소로 바로 올린다.
import { ChannelError, count, request, type Account, type Insight } from "./error";

const API = "https://www.googleapis.com/youtube/v3";
// 올리기 / 내 채널과 영상 읽기 / 시청 비율·유입 경로·구독자(나중에 다시 허락받지 않도록 처음부터 받는다)
export const YOUTUBE_SCOPES = "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly";

export const authorizeUrl = (appId: string, redirect: string, state: string) =>
  `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: appId, redirect_uri: redirect, response_type: "code", scope: YOUTUBE_SCOPES, access_type: "offline", prompt: "consent select_account", state })}`;

export type Grant = { access_token: string; refresh_token?: string; expires_in: number };
async function token(params: Record<string, string>): Promise<Grant> {
  const r = await request("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams(params), kind: (status) => (status === 400 || status === 401 ? "token" : null) });
  return r.body as Grant;
}
export const exchangeCode = (app: { id: string; secret: string }, code: string, redirect: string) =>
  token({ client_id: app.id, client_secret: app.secret, code, grant_type: "authorization_code", redirect_uri: redirect });
export const refresh = (app: { id: string; secret: string }, refreshToken: string) =>
  token({ client_id: app.id, client_secret: app.secret, refresh_token: refreshToken, grant_type: "refresh_token" });

const kind = (status: number, body: Record<string, unknown>) => (status === 403 && /quota|limit/i.test(JSON.stringify(body.error ?? "")) ? ("limit" as const) : null);
const get = async <T>(path: string, t: string) => (await request(`${API}${path}`, { headers: { Authorization: `Bearer ${t}` }, kind })).body as T;

export async function readMe(t: string): Promise<{ id: string; username: string }> {
  const r = await get<{ items?: { id: string; snippet?: { title?: string } }[] }>("/channels?part=snippet&mine=true", t);
  return { id: r.items?.[0]?.id ?? "", username: r.items?.[0]?.snippet?.title ?? "" };
}

export type Upload = { title: string; description: string; size: number; type: string; synthetic: boolean; kids: boolean; origin: string; publishAt?: string };
export async function startUpload(a: Account, u: Upload): Promise<string> {
  const r = await request("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
    method: "POST",
    headers: { Authorization: `Bearer ${a.token}`, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Length": String(u.size), "X-Upload-Content-Type": u.type, Origin: u.origin },
    body: JSON.stringify({
      snippet: { title: u.title.replace(/[<>]/g, "").slice(0, 100), description: u.description.replace(/[<>]/g, "").slice(0, 4900) },
      status: { ...(u.publishAt ? { privacyStatus: "private", publishAt: u.publishAt } : { privacyStatus: "public" }), selfDeclaredMadeForKids: u.kids, containsSyntheticMedia: u.synthetic },
    }),
    kind,
  });
  const url = r.headers.get("location");
  if (!url?.startsWith("https://www.googleapis.com/")) throw new ChannelError("unknown");
  return url;
}
type Video = { id: string; snippet?: { channelId?: string; title?: string; publishedAt?: string }; status?: { privacyStatus?: string; publishAt?: string }; statistics?: Record<string, unknown> };
export const readVideo = async (a: Account, id: string) => (await get<{ items?: Video[] }>(`/videos?part=snippet,status,statistics&id=${encodeURIComponent(id)}`, a.token)).items?.[0] ?? null;
// 올리던 창이 닫혀 답을 못 받은 영상: 내 채널의 최근 영상에서 같은 제목을 찾는다
export async function findUploaded(a: Account, title: string, since: number): Promise<string | null> {
  const ch = await get<{ items?: { contentDetails?: { relatedPlaylists?: { uploads?: string } } }[] }>("/channels?part=contentDetails&mine=true", a.token);
  const list = ch.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!list) return null;
  const r = await get<{ items?: { snippet?: { title?: string; publishedAt?: string; resourceId?: { videoId?: string } } }[] }>(`/playlistItems?part=snippet&maxResults=10&playlistId=${encodeURIComponent(list)}`, a.token);
  return r.items?.find((x) => x.snippet?.title === title.replace(/[<>]/g, "").slice(0, 100) && new Date(x.snippet?.publishedAt ?? 0).getTime() >= since - 60_000)?.snippet?.resourceId?.videoId ?? null;
}
export async function readInsight(a: Account, id: string): Promise<Insight | null> {
  const s = (await readVideo(a, id))?.statistics;
  const views = count(s?.viewCount);
  return views === null ? null : { views, likes: count(s?.likeCount), replies: count(s?.commentCount), shares: null };
}

// YouTube Analytics API v2(reports.query): 영상 하나의 평균 시청 비율·늘어난 구독자·들어온 경로. developers.google.com/youtube/analytics (2027-01-01 확인)
// 며칠 늦게 들어온다. 아직 줄이 없으면 null(0이 아니다)
export type VideoReport = { percent: number | null; subscribers: number | null; sources: { type: string; views: number }[] };
export async function readReport(a: Account, videoId: string, from: string, to: string): Promise<VideoReport | null> {
  const ask = async (q: Record<string, string>) => {
    const url = `https://youtubeanalytics.googleapis.com/v2/reports?${new URLSearchParams({ ids: "channel==MINE", startDate: from, endDate: to, filters: `video==${videoId}`, ...q })}`;
    return ((await request(url, { headers: { Authorization: `Bearer ${a.token}` }, kind })).body as { rows?: unknown[][] }).rows ?? [];
  };
  const [total, by] = await Promise.all([ask({ metrics: "views,averageViewPercentage,subscribersGained" }), ask({ dimensions: "insightTrafficSourceType", metrics: "views", sort: "-views" })]);
  const row = total[0];
  if (!row || !count(row[0])) return null;
  return {
    percent: typeof row[1] === "number" ? Math.round(row[1] * 10) / 10 : null,
    subscribers: count(row[2]),
    sources: by.map((r) => ({ type: String(r[0]), views: count(r[1]) ?? 0 })).filter((r) => r.views > 0),
  };
}
