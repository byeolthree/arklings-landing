import type { Metadata } from "next";
import Link from "next/link";
import { saveGoals } from "@/app/actions/studio-marketing";
import { Bar, ChannelIcon, Empty, LoadFail, MK, MkPage } from "@/components/marketing/bits";
import { FlowChart } from "@/components/marketing/flow-chart";
import { MkForm, Picker } from "@/components/marketing/form";
import { requireUser } from "@/lib/auth";
import { loadChanges, loadGoals, loadPosts, loadReport, loadWorkDecisions, loadMyWorks } from "@/lib/marketing/load";
import { dayText, farthestGoal, goalText, lastDays, metricRate, monthRange, num, pctText, prevMonth, rangeText, rateText } from "@/lib/marketing/numbers";
import { CHANNEL_LABEL, METRIC_LABEL, METRIC_MEANING, METRICS, isUp } from "@/lib/marketing/types";
import { one } from "@/lib/utils";

export const metadata: Metadata = { title: "내 작품 · 성적판", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ReportPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser("/studio/scores");
  const sp = await searchParams;
  const head = { tab: "scores", title: "성적판", desc: "어디서 왔고, 어디까지 봤는지 보여 드려요" } as const;
  const works = await loadMyWorks();
  if (!works.ok) return <MkPage {...head}><LoadFail message={works.message} /></MkPage>;
  const work = works.data.find((w) => w.id === one(sp.work)) ?? works.data[0];
  if (!work) return <MkPage {...head}><Empty text="작품을 올리면 성적이 여기에 모여요" href="/studio/works/new" label="작품 올리기" /></MkPage>;

  const month = one(sp.m) ? monthRange(one(sp.m)!) : null;
  const days = [7, 28].find((d) => String(d) === one(sp.days)) ?? 28;
  const range = month ?? lastDays(days);
  const [rep, goalsR, posts, changes, decisions] = await Promise.all([loadReport(work.id, range), loadGoals(work.id), loadPosts({ work: work.id }), loadChanges(work.id), month ? loadWorkDecisions(work.id) : null]);
  const bad = [rep, goalsR, posts, changes].find((x) => !x.ok);
  if (!rep.ok || !goalsR.ok || !posts.ok || !changes.ok) return <MkPage {...head} work={work.id}><LoadFail message={bad && !bad.ok ? bad.message : ""} /></MkPage>;
  const r = rep.data;
  const goals = goalsR.data;
  const weak = farthestGoal(r, goals);
  const q = (x: Record<string, string>) => `${MK}/scores?${new URLSearchParams({ work: work.id, ...x })}`;
  const byId = new Map(posts.data.map((p) => [p.id, p]));
  const maxVisit = Math.max(1, ...r.channels.map((c) => c.visits));
  const pm = prevMonth();
  const steps = [
    { name: "작품 방문", n: r.visits, sub: `${rangeText(range)} 동안 찾아온 방문` },
    { name: "감상 시작", n: r.opened, sub: r.visits ? `방문 ${num(r.visits)} 중` : "회차를 연 방문" },
    { name: "끝까지 봄", n: r.finished, sub: r.opened ? `시작한 방문 ${num(r.opened)} 중` : "끝까지 본 방문" },
    { name: "다음 회차", n: r.wentNext, sub: r.finishedWithNext ? `다음 회차가 있는 회차를 끝까지 본 ${num(r.finishedWithNext)} 중` : "이어서 본 방문" },
  ];

  const controls = (
    <div className="f w ac jb" style={{ gap: 12, marginBottom: 20 }}>
      <Picker label="작품" value={work.id} options={works.data.map((w) => ({ id: w.id, name: w.is_published ? w.title : `${w.title} (비공개)` }))} base={month ? `${MK}/scores?m=${one(sp.m)}` : `${MK}/scores?days=${days}`} param="work" />
      <nav className="f w" style={{ gap: 8 }} aria-label="기간">
        {[7, 28].map((d) => <Link key={d} className={!month && d === days ? "btnp" : "btnq"} aria-current={!month && d === days ? "true" : undefined} href={q({ days: String(d) })}>최근 {d}일</Link>)}
        <Link className={month ? "btnp" : "btnq"} aria-current={month ? "true" : undefined} href={q({ m: pm })}>월간 결산</Link>
      </nav>
    </div>
  );

  if (month) {
    const ym = one(sp.m)!;
    const label = `${Number(ym.slice(5))}월`;
    const set = METRICS.filter((m) => goals[m]);
    const judged = set.filter((m) => metricRate(r, m)?.enough);
    const met = judged.filter((m) => metricRate(r, m)!.pct! >= goals[m]!).length;
    const made = changes.data.filter((c) => c.started_at >= range.from.toISOString() && c.started_at < range.to.toISOString());
    const nextRate = metricRate(r, "next");
    const nav = (d: number) => new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5)) - 1 + d, 1)).toISOString().slice(0, 7);
    return (
      <MkPage {...head} work={work.id}>
        {controls}
        <section className="panel pad" style={{ maxWidth: 960, margin: "0 auto" }}>
          <div className="f jb ac w"><p className="k">{rangeText(range)}</p><div className="f" style={{ gap: 16 }}><Link className="lk" href={q({ m: nav(-1) })}>‹ 앞 달</Link>{nav(1) <= prevMonth(new Date(range.to.getTime() + 40 * 864e5)) && range.to.getTime() < lastDays(1).to.getTime() && <Link className="lk" href={q({ m: nav(1) })}>다음 달 ›</Link>}</div></div>
          <h2 style={{ fontSize: 24, lineHeight: 1.4, margin: "6px 0 22px" }}>
            {!r.visits ? `${label}에는 기록된 방문이 없어요` : !set.length ? `${label}에 ${num(r.visits)}번 찾아왔어요` : !judged.length ? `${label}은 목표와 견주기엔 아직 일러요` : `${label}은 견줄 수 있는 목표 ${judged.length}개 중 ${met}개를 넘었어요`}
          </h2>
          <div className="g" style={{ gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 230px), 1fr))" }}>
            {METRICS.map((m) => {
              const v = metricRate(r, m);
              const over = !!goals[m] && !!v?.enough && v.pct! >= goals[m]!;
              const under = !!goals[m] && !!v?.enough && v.pct! < goals[m]!;
              return <div key={m} className="tile" style={{ background: over ? "#e3edef" : under ? "#fbf1de" : "var(--bg)" }}><span className="xs t">{METRIC_LABEL[m]}</span><div className="num">{rateText(v)}</div><span className="sm">{goalText(v, goals[m])}</span></div>;
            })}
          </div>
          <div className="half" style={{ marginTop: 28 }}>
            <div><h3 className="h3">바꾼 것과 남긴 것</h3><p style={{ margin: "8px 0 4px" }}>{made.length ? `${made.length}가지를 바꾸고 ${made.filter((c) => c.decision === "keep").length}가지를 유지했어요.` : "이 달에 바꾼 기록이 없어요."}</p><Link className="lk" href={`${MK}/changes?work=${work.id}`}>조정 기록 보기 ›</Link></div>
            <div><h3 className="h3">결정 돌아보기</h3>
              {decisions?.ok && decisions.data.length ? decisions.data.map((d) => <p key={d.id} style={{ marginTop: 8 }}>{dayText(d.created_at)}에 적은 기대는 <b className="t">“{d.expect}”</b>였어요. {label}에 다음 회차로 간 비율은 {rateText(nextRate)}, 끝까지 본 비율은 {rateText(metricRate(r, "complete"))}예요.</p>) : <p style={{ marginTop: 8 }}>수요를 알아볼 때 기대를 적어 두면 실제 숫자와 나란히 보여 드려요.</p>}
            </div>
          </div>
          <p className="xs" style={{ marginTop: 22 }}>목표는 지금 정해 둔 값으로 견줘요. 목표를 고치면 지난달 결과도 새 목표로 다시 견줘요.</p>
        </section>
      </MkPage>
    );
  }

  return (
    <MkPage {...head} desc={r.visits ? `${num(r.visits)}번 찾아왔고, ${num(r.wentNext)}번은 다음 회차까지 이어졌어요` : head.desc} work={work.id}>
      {controls}
      {!r.visits && <div style={{ marginBottom: 24 }}><Empty text={posts.data.some((p) => p.status === "posted") ? `${rangeText(range)}에는 아직 찾아온 방문이 없어요` : "배포하고 첫 방문이 들어오면 성적이 나와요"} href={`${MK}/outbox?work=${work.id}`} label="배포함 보기" /></div>}
      <div className="two">
        <div className="c" style={{ gap: 24, minWidth: 0 }}>
          {r.visits > 0 && (
            <>
              <section className="panel" style={{ overflow: "hidden" }}>
                <div className="pad f jb ac w" style={{ gap: 8, paddingBottom: 16 }}><h2 className="h2">어디까지 봤나요</h2><span className="xs"><b className="t">{work.title}</b> {rangeText(range)}</span></div>
                <div className="mk-steps">{steps.map((s) => <div key={s.name}><p className="xs">{s.name}</p><p className="num">{num(s.n)}</p><p className="xs">{s.sub}</p></div>)}</div>
                <FlowChart values={steps.map((s) => s.n)} />
                <p className="xs" style={{ padding: "12px 30px 20px" }}>단위는 방문이에요. 같은 사람이 다시 오면 한 번 더 세요. 내가 들어간 것은 빼고 세요.</p>
              </section>
              <section className="panel pad">
                <h2 className="h2" style={{ marginBottom: 8 }}>어디서 왔나요</h2>
                <div className="mk-src-row hd"><span /><span /><span className="barcell" /><span className="n">방문</span><span className="n">끝까지 봄</span><span className="n">가입</span></div>
                {r.channels.map((c) => (
                  <div className="mk-src-row" key={c.channel ?? "none"}>
                    <ChannelIcon channel={c.channel} />
                    <div style={{ minWidth: 0 }}><b className="t">{c.channel ? CHANNEL_LABEL[c.channel] : "알 수 없음"}</b><p className="xs">{!c.channel ? "주소를 직접 열었거나 다른 곳에서 온 방문" : c.views === null ? "조회수를 아직 적지 않았어요" : `적어 둔 조회 ${num(c.views)}번 중 ${num(c.viewVisits)}번`}</p></div>
                    <span className="barcell"><Bar value={c.visits} max={maxVisit} /></span>
                    <span className="n num" style={{ fontSize: 16 }}>{num(c.visits)}</span><span className="n">{num(c.finished)}</span><b className="n t">{num(c.joined)}</b>
                  </div>
                ))}
              </section>
            </>
          )}
        </div>
        <aside className="c" style={{ gap: 24, minWidth: 0 }}>
          <section className="dark pad">
            <div className="f jb ac"><h2 className="h3">내가 정한 목표</h2><span className="xs">흰 눈금이 목표예요</span></div>
            <div style={{ margin: "10px 0" }}>
              {METRICS.map((m) => {
                const v = metricRate(r, m);
                return (
                  <div className="mk-goal" key={m} title={METRIC_MEANING[m]}>
                    <span className="f jb ac"><span className="sm">{METRIC_LABEL[m]}</span><span><b style={{ fontSize: 16 }}>{rateText(v)}</b>{goals[m] && <b className="sm" style={{ marginLeft: 8, color: "#ffd98a" }}>목표 {goals[m]}%</b>}</span></span>
                    <span className="bar"><i style={{ width: `${v?.enough ? v.pct : 0}%`, background: goals[m] && v?.enough && v.pct! < goals[m]! ? "var(--gold)" : "#d2528a" }} />{goals[m] && <em style={{ left: `calc(${Math.min(100, goals[m]!)}% - 1px)` }} />}</span>
                    <span className="xs">{METRIC_MEANING[m]}</span>
                  </div>
                );
              })}
            </div>
            {weak && <p className="sm" style={{ borderTop: "1px solid #4a3c42", padding: "14px 0" }}><b>{METRIC_LABEL[weak]}</b>이 목표와 가장 멀어요. {goalText(metricRate(r, weak), goals[weak])}.</p>}
            <Link className="btnp" style={{ width: "100%" }} href={`${MK}/changes?${new URLSearchParams({ work: work.id, new: "1", ...(weak ? { metric: weak } : {}) })}`}>이 부분 바꿔 보기</Link>
            <details><summary className="lk" style={{ color: "#fff" }}>목표 정하기</summary>
              <MkForm action={saveGoals} hidden={{ work_id: work.id }} className="c">
                {METRICS.map((m) => <label key={m} className="f ac jb" style={{ gap: 10, marginBottom: 8 }}><span className="sm">{METRIC_LABEL[m]} (%)</span><input className="in" style={{ width: 96, minHeight: 44 }} name={`goal_${m}`} inputMode="decimal" defaultValue={goals[m] ?? ""} placeholder="비움" /></label>)}
                <button className="btng">목표 저장하기</button>
              </MkForm>
            </details>
          </section>
          {r.posts.length > 0 && (
            <section className="panel pad">
              <h2 className="h3" style={{ marginBottom: 12 }}>사람을 많이 데려온 게시물</h2>
              {r.posts.slice(0, 5).map((x) => {
                const p = byId.get(x.id);
                return <div key={x.id} className="f ac" style={{ gap: 12, padding: "14px 0", borderTop: "1px solid var(--line)" }}><ChannelIcon channel={p?.channel ?? null} size={40} /><div style={{ flex: 1, minWidth: 0 }}><b className="t sm" style={{ display: "block" }}>{p?.title || "작품 소개 페이지의 게시물"}</b><p className="xs">{p?.posted_at ? `${dayText(p.posted_at)}${isUp(p) ? "에 올림" : "에 보냄"} · ` : ""}끝까지 {num(x.finished)}</p></div><div style={{ textAlign: "right" }}><b className="num" style={{ fontSize: 18 }}>{num(x.visits)}</b><p className="xs">방문</p></div></div>;
              })}
            </section>
          )}
          {goals.fan && r.joined > 0 ? <p className="xs">가입 {num(r.joined)}명 · 목표 {pctText(goals.fan)}</p> : null}
        </aside>
      </div>
    </MkPage>
  );
}
