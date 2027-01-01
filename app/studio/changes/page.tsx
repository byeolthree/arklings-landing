import type { Metadata } from "next";
import Link from "next/link";
import { decideChange } from "@/app/actions/studio-marketing";
import { Empty, LoadFail, MK, MkPage } from "@/components/marketing/bits";
import { FlashParent } from "@/components/feedback";
import { ChangeForm } from "@/components/marketing/change-form";
import { MkForm } from "@/components/marketing/form";
import { Kv, Sec } from "@/components/marketing/side";
import { requireUser } from "@/lib/auth";
import { loadChanges, loadReport, loadMyWorks } from "@/lib/marketing/load";
import { dayText, metricRate, num, rangeText, rateText, type Rate } from "@/lib/marketing/numbers";
import { CHANGE_DECISION, CHANNEL_LABEL, isChannel, isMetric, METRIC_LABEL, type Change } from "@/lib/marketing/types";
import { one } from "@/lib/utils";

export const metadata: Metadata = { title: "내 작품 · 조정 기록", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
const DAY = 864e5;
type Row = { c: Change; before: Rate | null; after: Rate | null; b: { from: Date; to: Date }; a: { from: Date; to: Date }; left: number };

export default async function ChangesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser("/studio/changes");
  const sp = await searchParams;
  const head = { tab: "changes", title: "조정 기록", desc: "바꾼 것마다 전과 후를 견줘 봐요" } as const;
  const works = await loadMyWorks();
  if (!works.ok) return <MkPage {...head}><LoadFail message={works.message} /></MkPage>;
  const work = works.data.find((w) => w.id === one(sp.work)) ?? works.data[0];
  if (!work) return <MkPage {...head}><Empty text="작품을 올리면 바꾼 것을 기록할 수 있어요" href="/studio/works/new" label="작품 올리기" /></MkPage>;
  const list = await loadChanges(work.id);
  if (!list.ok) return <MkPage {...head} work={work.id}><LoadFail message={list.message} /></MkPage>;

  // eslint-disable-next-line react-hooks/purity -- 서버에서 요청마다 한 번 그린다
  const now = Date.now();
  // 숫자는 최근 20건만 계산한다. 앞뒤 같은 길이의 기간을 견준다
  const rows: Row[] = await Promise.all(
    list.data.slice(0, 20).map(async (c) => {
      const t = new Date(c.started_at).getTime();
      const b = { from: new Date(t - c.days * DAY), to: new Date(t) };
      const a = { from: new Date(t), to: new Date(t + c.days * DAY) };
      const [x, y] = await Promise.all([loadReport(work.id, b, c.channel), loadReport(work.id, a, c.channel)]);
      return { c, b, a, before: x.ok ? metricRate(x.data, c.metric) : null, after: y.ok ? metricRate(y.data, c.metric) : null, left: Math.ceil((a.to.getTime() - now) / DAY) };
    }),
  );
  const ripe = rows.filter((r) => !r.c.decision && r.left <= 0);
  const added = one(sp.added) ?? "";
  const rest = rows.filter((r) => !ripe.includes(r)).sort((a, b) => Number(b.c.id === added) - Number(a.c.id === added)); // 방금 적은 것을 맨 위에
  const fresh = rest.find((r) => r.c.id === added);
  const making = one(sp.new) === "1" || !rows.length;
  const metric = one(sp.metric);
  const ch = one(sp.channel);
  const name = (c: Change) => `${c.channel ? `${CHANNEL_LABEL[c.channel]} ` : ""}${c.item}`;
  const view = one(sp.view) === "running" || one(sp.view) === "done" ? one(sp.view)! : "";
  const href = (q: Record<string, string>) => `${MK}/changes?${new URLSearchParams({ work: work.id, ...q })}`;
  const half = (r: Row, which: "before" | "after") => {
    const v = r[which];
    const text = which === "before" ? r.c.before_text : r.c.after_text;
    return (
      <div className="c" style={{ gap: 6 }}>
        <p className="sm" style={{ fontWeight: 700, color: which === "after" ? "var(--teal)" : undefined }}>{which === "before" ? "전" : "후"} · {rangeText(r[which === "before" ? "b" : "a"])}</p>
        {text && <p className="t" style={{ whiteSpace: "pre-wrap" }}>{text}</p>}
        <p className={`k-huge${v?.pct == null || !v.enough ? " sub" : ""}`} style={{ marginTop: 16, color: which === "after" ? "var(--jaju)" : "var(--body)" }}>{v?.pct == null ? "–" : rateText(v)}</p>
        <p className="xs">{v?.pct == null ? (r.c.metric === "inflow" ? "가져온 조회수가 없어 견줄 수 없어요" : "이 기간에는 기록이 없어요") : `${num(v.base)} 중 ${num(v.part)}`}</p>
      </div>
    );
  };
  const short = (v: Rate | null) => (v?.pct == null ? "–" : rateText(v));
  const isRunning = (r: Row) => !r.c.decision;
  const shownRipe = view === "done" ? [] : ripe;
  const shownRest = rest.filter((r) => !view || (view === "running" ? isRunning(r) : !!r.c.decision));
  const places = new Map<string, number>();
  rows.forEach((r) => { const k = r.c.channel ? CHANNEL_LABEL[r.c.channel] : "모든 채널"; places.set(k, (places.get(k) ?? 0) + 1); });

  const chips = (
    <>
      {([["", "전체"], ["running", "견주는 중"], ["done", "결정함"]] as const).map(([k, t]) => <Link key={t} className="k-chip" href={href(k ? { view: k } : {})} aria-current={!making && view === k ? "page" : undefined} scroll={false}>{t}</Link>)}
      {rows.length > 0 && <Link className="btnp k-go gap" href={href(making ? {} : { new: "1" })} scroll={false}>{making ? "닫기" : "새로 바꾸기"}</Link>}
    </>
  );
  const side = (
    <>
      <Sec title={work.title} closed>
        {works.data.length > 1 ? works.data.map((w) => <Link key={w.id} className="row" href={`${MK}/changes?work=${w.id}`} aria-current={w.id === work.id ? "page" : undefined}>{w.title}</Link>) : <p className="sm">작품이 하나예요</p>}
      </Sec>
      <Sec title="기록">
        <Kv k="비교할 수 있어요" v={ripe.length} />
        <Kv k="견주는 중" v={rows.filter((r) => isRunning(r) && r.left > 0).length} />
        <Kv k="결정함" v={rows.filter((r) => r.c.decision).length} />
      </Sec>
      {places.size > 0 && <Sec title="바꾼 곳">{[...places].map(([k, v]) => <Kv key={k} k={k} v={v} />)}</Sec>}
    </>
  );

  const record = (r: Row) => {
    const d = r.c.decision;
    return (
      <details className="k-art k-rec" key={r.c.id} open={r === fresh}>
        <summary>
          <div className="nm"><b className="t">{name(r.c)}</b><p className="xs">{METRIC_LABEL[r.c.metric]} · {dayText(r.c.started_at)}부터</p></div>
          <div className="cmp">{short(r.before)}<span aria-hidden="true">→</span><b>{short(r.after)}</b></div>
          <span className="sm">{d ? CHANGE_DECISION[d] : `${r.left}일 남음`}</span>
          <svg className="sv" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
        </summary>
        <div className="c" style={{ gap: 12, paddingTop: 16 }}>
          {!d && <p className="t"><b>{dayText(r.a.to)}부터 결정할 수 있어요.</b> 그날부터 유지할지 되돌릴지 이 화면에서 고르면 돼요.</p>}
          <p className="sm">{r.c.channel ? CHANNEL_LABEL[r.c.channel] : "모든 채널"} · {r.c.days}일 동안 견줘요{r.c.expect && ` · “${r.c.expect}”`}</p>
          <div className="half" style={{ gap: 28 }}>{half(r, "before")}{half(r, "after")}</div>
        </div>
        {r === fresh && <FlashParent />}
      </details>
    );
  };

  return (
    <MkPage tab="changes" work={work.id} title="조정 기록" desc={work.title} bar={chips} side={side}>
      <div style={{ flex: 1, minWidth: 0 }} className="c">
        {fresh && <p role="status" className="note mk-done" style={{ marginBottom: 16 }}><b>「{name(fresh.c)}」 기록을 남겼어요.</b> {dayText(fresh.a.to)}부터 전과 후를 보고 결정할 수 있어요.</p>}
        {making && (
          <section className="panel pad" style={{ marginBottom: 24 }}>
            <h2 className="h2" style={{ marginBottom: 6 }}>무엇을 바꿔 볼까요?</h2>
            <p className="sm" style={{ marginBottom: 20 }}>{rows.length ? "여기에는 바꾼 것을 적어요. 실제로 바꾸는 일은 배포함이나 작품에서 해요." : "바꾼 것이 아직 없어요. 적어 두면 전과 후를 비교해 드려요."}</p>
            <ChangeForm key={JSON.stringify(sp)} work={work.id} running={rows.filter((r) => !r.c.decision && r.left > 0).map((r) => ({ metric: r.c.metric, item: name(r.c) }))} init={{ item: (one(sp.item) ?? "").slice(0, 60), metric: isMetric(metric) ? metric : "next", channel: isChannel(ch) ? ch : "", before: (one(sp.before) ?? "").slice(0, 300), after: (one(sp.after) ?? "").slice(0, 300), prev: one(sp.prev) ?? "" }} />
          </section>
        )}
        {(shownRipe.length > 0 || shownRest.length > 0) && (
          <section className="panel k-panel">
            {shownRipe.map((r) => (
              <div key={r.c.id} className="k-art" style={{ padding: "24px 4px 28px" }}>
                <div className="f jb ac w" style={{ gap: 8, marginBottom: 16 }}><h2 className="h2">{name(r.c)}</h2><span className="xs">{METRIC_LABEL[r.c.metric]} · {r.c.days}일</span></div>
                <div className="half" style={{ gap: 28 }}>{half(r, "before")}{half(r, "after")}</div>
                {r.c.expect && <p className="sm" style={{ marginTop: 12 }}>“{r.c.expect}”</p>}
                <MkForm action={decideChange} hidden={{ id: r.c.id }} className="f w"><div className="f w" style={{ gap: 12, marginTop: 24 }}><button className="btnp" name="do" value="keep">유지하기</button><button className="btng" name="do" value="revert">되돌리기</button><button className="btng" name="do" value="again">다시 수정하기</button></div></MkForm>
              </div>
            ))}
            {shownRest.map(record)}
          </section>
        )}
        {rows.length > 0 && !shownRipe.length && !shownRest.length && <p className="panel k-panel sm" style={{ padding: 28 }}>해당하는 기록이 없어요</p>}
      </div>
    </MkPage>
  );
}
