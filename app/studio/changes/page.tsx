import type { Metadata } from "next";
import Link from "next/link";
import { decideChange } from "@/app/actions/studio-marketing";
import { Empty, LoadFail, MK, MkPage } from "@/components/marketing/bits";
import { FlashParent } from "@/components/feedback";
import { ChangeForm } from "@/components/marketing/change-form";
import { MkForm, Picker } from "@/components/marketing/form";
import { requireUser } from "@/lib/auth";
import { loadChanges, loadReport, loadMyWorks } from "@/lib/marketing/load";
import { compareText, dayText, metricRate, num, rangeText, rateText, type Rate } from "@/lib/marketing/numbers";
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
  const side = (r: Row, which: "before" | "after") => {
    const v = r[which];
    const text = which === "before" ? r.c.before_text : r.c.after_text;
    return (
      <div className="c" style={{ gap: 8 }}>
        <p className="sm"><b className="t">{which === "before" ? "전" : "후"}</b> · {rangeText(r[which === "before" ? "b" : "a"])}</p>
        <p className={`num big ${which === "after" ? "after" : ""}`}>{v?.pct == null ? "-" : v.enough ? rateText(v) : <span style={{ fontSize: 28 }}>{rateText(v)}</span>}</p>
        <p className="sm">{v?.pct == null ? (r.c.metric === "inflow" ? "조회수를 적어 두지 않아 견줄 수 없어요" : "이 기간에는 기록이 없어요") : `${num(v.base)} 중 ${num(v.part)}`}</p>
        {text && <p className={`said ${which === "after" ? "new" : ""}`}>{text}</p>}
      </div>
    );
  };

  const restList = rest.length > 0 && (
          <section>
            <h2 className="h2" style={{ marginBottom: 14 }}>{fresh || !ripe.length ? "기록" : "다른 기록"}</h2>
            <div className="c" style={{ gap: 10 }}>
              {rest.map((r) => {
                const d = r.c.decision;
                return (
                  <details className="mk-rec" key={r.c.id} open={r === fresh}>
                  <summary className="mk-row">
                    <div><b className="t">{name(r.c)}</b><p className="sm">{METRIC_LABEL[r.c.metric]}{r.c.expect && ` · “${r.c.expect}”`}</p></div>
                    <div><p className="sm t" style={{ marginBottom: 6 }}>{d || (r.after?.enough && r.before?.enough) ? compareText(r.before, r.after) : r.after?.base ? `${num(r.after.base)} 중 ${num(r.after.part)}. 비교하기엔 아직 일러요` : "아직 들어온 숫자가 없어요"}</p><span className="bar" style={{ height: 6 }}><i style={{ width: `${d ? (r.after?.pct ?? 0) : ((r.c.days - r.left) / r.c.days) * 100}%`, background: d === "keep" ? "var(--teal)" : d ? "#b9a7ae" : "var(--gold)" }} /></span></div>
                    <span className={`chip ${d === "keep" ? "cf" : d ? "" : "cg"}`} style={{ justifySelf: "start" }}>{d ? CHANGE_DECISION[d] : `${r.left}일 남음`} · 자세히</span>
                  </summary>
                  <div className="open">
                    {!d && <p className="t"><b>{dayText(r.a.to)}부터 결정할 수 있어요.</b> 그날부터 유지할지 되돌릴지 이 화면에서 고르면 돼요.</p>}
                    <p className="sm">{dayText(r.c.started_at)}에 적었어요 · {r.c.channel ? CHANNEL_LABEL[r.c.channel] : "모든 채널"} · {r.c.days}일 동안 견줘요</p>
                    {(r.c.before_text || r.c.after_text) && <p className="sm" style={{ whiteSpace: "pre-wrap" }}>{r.c.before_text && <>바꾸기 전: {r.c.before_text}<br /></>}{r.c.after_text && <>바꾼 뒤: {r.c.after_text}</>}</p>}
                  </div>
                  {r === fresh && <FlashParent />}
                  </details>
                );
              })}
            </div>
          </section>
  );

  return (
    <MkPage {...head} work={work.id}>
      <div className="f w ac jb" style={{ gap: 12, marginBottom: 20 }}>
        <Picker label="작품" value={work.id} options={works.data.map((w) => ({ id: w.id, name: w.title }))} base={`${MK}/changes`} param="work" />
        {rows.length > 0 && <Link className={making ? "btnq" : "btnp"} href={`${MK}/changes?work=${work.id}${making ? "" : "&new=1"}`}>{making ? "닫기" : "새로 바꾸기"}</Link>}
      </div>
      <div className="c" style={{ gap: 24 }}>
        {fresh && <p role="status" className="note mk-done"><b>「{name(fresh.c)}」 기록을 남겼어요.</b> {dayText(fresh.a.to)}부터 전과 후를 보고 결정할 수 있어요.</p>}
        {fresh && restList}
        {making && (
          <section className="panel pad">
            <h2 className="h2" style={{ marginBottom: 6 }}>무엇을 바꿔 볼까요?</h2>
            <p className="sm" style={{ marginBottom: 20 }}>{rows.length ? "여기에는 바꾼 것을 적어요. 실제로 바꾸는 일은 배포함이나 작품에서 해요." : "바꾼 것이 아직 없어요. 적어 두면 전과 후를 비교해 드려요."}</p>
            <ChangeForm key={JSON.stringify(sp)} work={work.id} running={rows.filter((r) => !r.c.decision && r.left > 0).map((r) => ({ metric: r.c.metric, item: name(r.c) }))} init={{ item: (one(sp.item) ?? "").slice(0, 60), metric: isMetric(metric) ? metric : "next", channel: isChannel(ch) ? ch : "", before: (one(sp.before) ?? "").slice(0, 300), after: (one(sp.after) ?? "").slice(0, 300), prev: one(sp.prev) ?? "" }} />
          </section>
        )}
        {ripe.map((r) => (
          <section key={r.c.id} className="panel pad">
            <div className="f jb ac w" style={{ gap: 8, marginBottom: 22 }}><div><p className="k">비교할 수 있어요</p><h2 style={{ fontSize: 22, lineHeight: 1.4 }}>{name(r.c)} 바꾼 지 {r.c.days}일이 지났어요</h2></div><span className="chip">{METRIC_LABEL[r.c.metric]}로 비교</span></div>
            <div className="half mk-cmp" style={{ gap: 28 }}>{side(r, "before")}{side(r, "after")}</div>
            <div className="f jb ac w" style={{ gap: 16, marginTop: 24, background: "var(--bg)", borderRadius: 18, padding: "18px 20px" }}>
              <div style={{ minWidth: 0, flex: "1 1 260px" }}><p className="sm">{compareText(r.before, r.after)}</p>{r.c.expect && <p className="serif t" style={{ fontSize: 17, margin: "4px 0" }}>“{r.c.expect}”</p>}<p className="xs">같은 기간에 다른 일이 영향을 줬을 수도 있어요.</p></div>
              <MkForm action={decideChange} hidden={{ id: r.c.id }} className="f w"><div className="f w" style={{ gap: 8 }}><button className="btnp" name="do" value="keep">유지하기</button><button className="btnq" name="do" value="revert">되돌리기</button><button className="btnq" name="do" value="again">다시 수정하기</button></div></MkForm>
            </div>
          </section>
        ))}
        {!fresh && restList}
      </div>
    </MkPage>
  );
}
