// 마케팅(운영자 「마케팅」 메뉴)에서 화면과 서버가 함께 쓰는 이름과 모양. DB(0058)의 허용 값과 같은 이름이어야 한다.
export const CHANNELS = ["instagram", "threads", "youtube", "naver", "tistory"] as const;
export type Channel = (typeof CHANNELS)[number];
export const CHANNEL_LABEL: Record<Channel, string> = { instagram: "인스타그램", threads: "스레드(Threads)", youtube: "유튜브", naver: "네이버 블로그", tistory: "티스토리" };
export const isChannel = (v: unknown): v is Channel => typeof v === "string" && (CHANNELS as readonly string[]).includes(v);

export const METRICS = ["inflow", "complete", "next", "fan", "revisit"] as const;
export type Metric = (typeof METRICS)[number];
export const METRIC_LABEL: Record<Metric, string> = { inflow: "유입률", complete: "감상 완료율", next: "이어보기율", fan: "팬 전환율", revisit: "재방문율" };
// 숫자가 무엇을 무엇으로 나눈 것인지. 화면에 그대로 보인다
export const METRIC_MEANING: Record<Metric, string> = {
  inflow: "채널에서 본 횟수 중 링크를 눌러 온 방문",
  complete: "감상을 시작한 방문 중 끝까지 본 방문",
  next: "끝까지 본 방문 중 다음 회차로 간 방문",
  fan: "찾아온 사람 중 가입한 사람",
  revisit: "찾아온 사람 중 7일 안에 다시 온 사람",
};
export const isMetric = (v: unknown): v is Metric => typeof v === "string" && (METRICS as readonly string[]).includes(v);

export type PostKind = "episode" | "work" | "demand";
export type Post = {
  id: string;
  code: string;
  kind: PostKind;
  work_id: string | null;
  episode_id: string | null;
  demand_id: string | null;
  angle_id: string | null;
  channel: Channel;
  title: string;
  parts: string[];
  caption: string;
  hashtags: string;
  status: "ready" | "posted";
  planned_at: string | null;
  posted_at: string | null;
  external_url: string | null;
  created_at: string;
};

export type ChannelRule = { channel: Channel; link_text: string; hashtags: string };

// DB 함수 mkt_report가 돌려주는 숫자
export type Report = {
  visits: number;
  visitors: number;
  opened: number;
  finished: number;
  finishedWithNext: number;
  wentNext: number;
  joined: number;
  again: number;
  views: number | null; // 적어 둔 조회수가 하나도 없으면 null(0이 아니다)
  viewVisits: number;
  channels: { channel: Channel | null; visits: number; finished: number; joined: number; views: number | null; viewVisits: number }[];
  posts: { id: string; visits: number; opened: number; finished: number; wentNext: number; joined: number }[];
};

export type Change = {
  id: string;
  work_id: string;
  item: string;
  channel: Channel | null;
  metric: Metric;
  before_text: string;
  after_text: string;
  expect: string;
  days: number;
  started_at: string;
  decision: "keep" | "revert" | "again" | null;
  decided_at: string | null;
};
export const CHANGE_DECISION: Record<"keep" | "revert" | "again", string> = { keep: "유지함", revert: "되돌림", again: "다시 수정함" };

export type Demand = {
  id: string;
  title: string;
  preview: string;
  question: string;
  starts_on: string | null;
  goal: number | null;
  goal_first: number | null;
  days: number;
  status: "draft" | "open" | "closed";
  opened_at: string | null;
  work_id: string | null;
  start_mail_at: string | null;
  created_at: string;
};
export type Angle = { id: string; demand_id: string; name: string; intro: string; audience: string; image_path: string | null; is_current: boolean; created_at: string };
export const DECISIONS = ["start", "start_new", "again", "hold"] as const;
export type DecisionKind = (typeof DECISIONS)[number];
export const DECISION_LABEL: Record<DecisionKind, { title: string; desc: string }> = {
  start: { title: "이대로 시작하기", desc: "지금 소개로 작품을 시작해요" },
  start_new: { title: "홍보 성격을 바꿔 시작하기", desc: "작품은 그대로, 소개만 바꿔요" },
  again: { title: "바꿔서 한 번 더 알아보기", desc: "새 소개로 반응을 다시 봐요" },
  hold: { title: "미뤄 두기", desc: "신청한 분들은 그대로 남아요" },
};
export type Decision = { id: string; demand_id: string; angle_id: string | null; decision: DecisionKind; reason: string; expect: string; visitors: number; signups: number; created_at: string };
export type DemandReport = {
  visitors: number;
  interests: number;
  signups: number;
  waiting: number;
  unsent: number;
  previewOpen: number;
  previewDone: number;
  channels: { channel: Channel; visitors: number; signups: number }[];
  unknownVisitors: number;
  unknownSignups: number;
  angles: { id: string; visitors: number; interests: number; signups: number }[];
  answers: { body: string; at: string }[];
};
