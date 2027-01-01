// 성적판의 유튜브 칸: 유튜브 분석에서 그때그때 읽어 숫자만 보여 준다.
import { openAccount } from "@/lib/channels/accounts";
import { readReport, type VideoReport } from "@/lib/channels/youtube";
import { num } from "@/lib/marketing/numbers";
import type { Post } from "@/lib/marketing/types";
import { createAdminClient } from "@/lib/supabase/admin";

const SOURCE: Record<string, string> = {
  ADVERTISING: "광고", ANNOTATION: "영상 안 안내 문구", CAMPAIGN_CARD: "홍보 카드", END_SCREEN: "다른 영상의 끝 화면", EXT_URL: "다른 사이트의 링크", HASHTAGS: "해시태그", LIVE_REDIRECT: "라이브 넘겨주기",
  NO_LINK_EMBEDDED: "다른 사이트에 붙인 영상", NO_LINK_OTHER: "직접 들어옴·앱", NOTIFICATION: "알림과 메일", PLAYLIST: "재생목록", PRODUCT_PAGE: "상품 화면", PROMOTED: "유튜브의 추천 화면", RELATED_VIDEO: "관련 영상",
  SHORTS: "쇼츠에서 넘겨 봄", SHORTS_CONTENT_LINKS: "쇼츠의 관련 영상 링크", SOUND_PAGE: "쇼츠 음원 화면", SUBSCRIBER: "홈과 구독 목록", YT_CHANNEL: "채널 화면", YT_OTHER_PAGE: "유튜브의 다른 화면", YT_SEARCH: "유튜브 검색",
  YT_PLAYLIST_PAGE: "재생목록 화면", VIDEO_REMIXES: "쇼츠 리믹스", WATCH_WITH: "함께 보기",
};
const day = (d: Date) => d.toISOString().slice(0, 10);

export async function YouTubeReport({ owner, posts, title }: { owner: string; posts: Post[]; title: string }) {
  const videos = posts.filter((p) => p.channel === "youtube" && p.status === "posted" && p.pub_ids.length).sort((a, b) => (b.posted_at ?? "").localeCompare(a.posted_at ?? "")).slice(0, 5);
  if (!videos.length) return null;
  const acc = await openAccount(createAdminClient(), owner, "youtube").catch(() => null);
  if (!acc) return null;
  const today = day(new Date());
  const rows = await Promise.all(videos.map(async (p) => ({ p, r: await readReport(acc, p.pub_ids[0], day(new Date(p.posted_at!)) < today ? day(new Date(p.posted_at!)) : today, today).catch((): VideoReport | null | "failed" => "failed") })));
  return rows.map(({ p, r }) => (
    <div className="k-two" key={p.id}>
      <div className="l">
        <b className="t" style={{ fontSize: 18 }}>유튜브 영상</b>
        <p className="sm" style={{ margin: "4px 0 8px" }}>{p.title || title}</p>
        {r === "failed" ? <p className="sm">지금은 유튜브에서 받지 못했어요.</p> : !r ? <p className="sm">아직 유튜브에 집계된 숫자가 없어요. 며칠 걸려요.</p> : (
          <>
            <div className="k-kpi"><span>평균 시청 비율</span><b>{r.percent === null ? "–" : `${r.percent}%`}</b><span className="g" /></div>
            <div className="k-kpi"><span>새 구독자</span><b>{r.subscribers === null ? "–" : `${num(r.subscribers)}명`}</b><span className="g" /></div>
          </>
        )}
      </div>
      <div className="r">
        {r && r !== "failed" && r.sources.length > 0 && (
          <>
            <b className="t" style={{ fontSize: 18 }}>이 영상에 들어온 곳</b>
            <div style={{ marginTop: 8 }}>
              {r.sources.slice(0, 5).map((s) => <div className="k-kpi" key={s.type}><span>{SOURCE[s.type] ?? "그 밖"}</span><b>{num(s.views)}번</b><span className="g" /></div>)}
            </div>
          </>
        )}
      </div>
    </div>
  ));
}
