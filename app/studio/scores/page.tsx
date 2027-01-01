import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { Suspense } from "react";
import { saveBoard } from "@/app/actions/studio-marketing";
import { Bar, Empty, LoadFail, MK, MkPage } from "@/components/marketing/bits";
import { MkForm, Picker } from "@/components/marketing/form";
import { YouTubeReport } from "@/components/marketing/youtube-report";
import { requireUser } from "@/lib/auth";
import { refreshStats } from "@/lib/channels/publish";
import { loadBoard, loadChanges, loadGoals, loadNorthStar, loadPosts, loadReport, loadShares, loadWorkDecisions, loadMyWorks } from "@/lib/marketing/load";
import { dayText, goalText, lastDays, metricRate, monthRange, num, prevMonth, rangeText, rate, rateText, type Rate } from "@/lib/marketing/numbers";
import { CHANNEL_LABEL, METRIC_LABEL, METRICS, isMetric, type Metric } from "@/lib/marketing/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { one } from "@/lib/utils";

export const metadata: Metadata = { title: "내 작품 · 성적판", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ReportPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser("/studio/scores");
  // 채널 성적은 화면을 보여 준 뒤에 가져온다
  after(() => refreshStats(createAdminClient(), user.id).catch(() => {}));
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
  const q = (x: Record<string, string>) => `${MK}/scores?${new URLSearchParams({ work: work.id, ...x })}`;
  const byId = new Map(posts.data.map((p) => [p.id, p]));
  if (month) {
    const ym = one(sp.m)!;
    const label = `${Number(ym.slice(5))}월`;
    const set = METRICS.filter((m) => goals[m]);
    const judged = set.filter((m) => metricRate(r, m)?.enough);
    const met = judged.filter((m) => metricRate(r, m)!.pct! >= goals[m]!).length;
    const made = changes.data.filter((c) => c.started_at >= range.from.toISOString() && c.started_at < range.to.toISOString());
    const nextRate = metricRate(r, "next");
    const nav = (d: number) => new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5)) - 1 + d, 1)).toISOString().slice(0, 7);
    const hasNext = nav(1) <= prevMonth(new Date(range.to.getTime() + 40 * 864e5)) && range.to.getTime() < lastDays(1).to.getTime();
    return (
      <MkPage {...head} work={work.id} bare>
        <div className="k-title">
          <h1>{label} 결산</h1>
          <div className="f w ac" style={{ gap: 8 }}>
            <Link className="btng" href={q({ m: nav(-1) })}>‹ 앞 달</Link>
            {hasNext && <Link className="btng" href={q({ m: nav(1) })}>다음 달 ›</Link>}
            <Link className="btng" href={`${MK}/scores?work=${work.id}`}>성적판으로</Link>
          </div>
        </div>
        <section className="k-star" style={{ minHeight: 0, flexDirection: "column", gap: 8 }}>
          <p style={{ fontWeight: 700 }}>{work.title} · {rangeText(range)}</p>
          <h2 style={{ margin: 0 }}>
            {!r.visits ? `${label}에는 기록된 방문이 없어요` : !set.length ? `${label}에 ${num(r.visits)}번 찾아왔어요` : !judged.length ? `${label}은 목표와 견주기엔 아직 일러요` : `${label}은 견줄 수 있는 목표 ${judged.length}개 중 ${met}개를 넘었어요`}
          </h2>
        </section>
        <div className="k-two">
          <div className="l">
            <div style={{ minHeight: 44, display: "flex", alignItems: "center" }}><b className="t" style={{ fontSize: 18 }}>이 달의 숫자</b></div>
            <div className="k-kpi"><span>방문</span><b>{num(r.visits)}번</b><span className="g" /></div>
            {METRICS.map((m) => {
              const v = metricRate(r, m);
              return <div className="k-kpi" key={m}><span>{METRIC_LABEL[m]}</span><b>{rateText(v)}</b><span className="g sm">{goalText(v, goals[m])}</span></div>;
            })}
            <p className="xs" style={{ marginTop: 16 }}>목표는 지금 정해 둔 값으로 견줘요. 목표를 고치면 지난달 결과도 새 목표로 다시 견줘요.</p>
          </div>
          <div className="r">
            <div style={{ minHeight: 44, display: "flex", alignItems: "center" }}><b className="t" style={{ fontSize: 18 }}>바꾼 것과 남긴 것</b></div>
            <div className="k-art">
              <p>{made.length ? `${made.length}가지를 바꾸고 ${made.filter((c) => c.decision === "keep").length}가지를 유지했어요.` : "이 달에 바꾼 기록이 없어요."}</p>
              <Link className="lk" href={`${MK}/changes?work=${work.id}`}>조정 기록 보기 ›</Link>
            </div>
            <div style={{ minHeight: 44, display: "flex", alignItems: "center", marginTop: 24 }}><b className="t" style={{ fontSize: 18 }}>결정 돌아보기</b></div>
            {decisions?.ok && decisions.data.length ? decisions.data.map((d) => <div className="k-art" key={d.id}><p>{dayText(d.created_at)}에 적은 기대는 <b className="t">“{d.expect}”</b>였어요. {label}에 다음 회차로 간 비율은 {rateText(nextRate)}, 끝까지 본 비율은 {rateText(metricRate(r, "complete"))}예요.</p></div>) : <div className="k-art"><p>수요를 알아볼 때 기대를 적어 두면 실제 숫자와 나란히 보여 드려요.</p></div>}
          </div>
        </div>
      </MkPage>
    );
  }

  const [board, north, shares] = await Promise.all([loadBoard(work.id), loadNorthStar(work.id, range), loadShares(work.id, range)]);
  const edit = one(sp.edit) === "1";
  const asked = one(sp.focus);
  const focus: Metric = edit && isMetric(asked) ? asked : board.focus;
  const t = board.targets;
  const goalCell = (name: string, value: number | undefined, unit: string) =>
    edit ? (
      <label className="k-goal"><input name={name} defaultValue={value ?? ""} inputMode="decimal" aria-label={`목표 (${unit})`} />{unit}</label>
    ) : (
      <span style={{ fontSize: 16 }}>{value ? <>목표 <b className="t">{num(value)}{unit}</b></> : "목표 없음"}</span>
    );
  const pctOf = (value: number | null, target: number | undefined) => (value === null || !target ? 0 : Math.min(100, (value / target) * 100));
  const rateValue = (m: Metric) => metricRate(r, m);
  const rateNow = (v: Rate | null) => (v?.enough ? v.pct : null);
  const f = rateValue(focus);
  // 「계속 챙기는 숫자」: 방문과 두 비율은 늘, 나머지는 목표를 정했을 때(고칠 때는 모두)
  const kpis = (["complete", "inflow", "fan", "revisit", "next"] as Metric[]).filter((m) => m !== focus && (edit || m === "complete" || m === "inflow" || goals[m]));
  const opened = rate(r.opened, r.visits);
  const steps: { name: string; desc: string; value: string | null; now: number | null; key: string; unit: string; none?: string }[] = [
    { name: "찾아옴", desc: "작품에 온 사람", value: `${num(r.visitors)}명`, now: r.visitors, key: "visitors", unit: "명" },
    { name: "처음 감상함", desc: "감상을 시작한 비율", value: rateText(opened), now: rateNow(opened), key: "opened", unit: "%" },
    { name: "다시 옴", desc: "7일 안에 또 온 사람", value: `${num(r.again)}명`, now: r.again, key: "again", unit: "명" },
    { name: "돈을 냄", desc: "결제한 사람", value: null, now: null, key: "paid", unit: "명", none: "아직 결제 기능이 없어요" },
    { name: "남에게 알림", desc: "공유한 횟수", value: shares === null ? null : `${num(shares)}번`, now: shares, key: "shares", unit: "번", none: shares === null ? "지금은 셀 수 없어요" : undefined },
  ];
  const maxVisit = Math.max(1, ...r.channels.map((c) => c.visits));
  const title = (
    <div className="k-title">
      <h1>{edit ? "목표 정하기" : "성적판"}</h1>
      <div className="f w" style={{ gap: 8 }}>
        {edit ? <><Link className="btng" href={`${MK}/scores?work=${work.id}`} scroll={false}>취소</Link><button className="btnp">목표 저장</button></> : <Link className="btng" href={`${MK}/scores?work=${work.id}&edit=1`} scroll={false}>목표 고치기</Link>}
      </div>
    </div>
  );
  const body = (
    <>
      {title}
      <section className="k-star">
        <div>
          <p style={{ fontWeight: 700 }}>모두가 함께 가는 곳</p>
          <h2>한국 고대사와 신화가 주류 장르가 되는 것</h2>
          <p style={{ marginTop: 32 }}>{north ? <>아클링스 전체에서 최근 28일 동안 작품을 끝까지 본 사람 <b>{num(north.all)}명</b></> : "아클링스 전체 합계는 아직 세기 전이에요"}</p>
        </div>
        <div>
          <p>그중 내 작품을 끝까지 본 사람</p>
          <p className="num">{north ? <>{num(north.mine)}<small style={{ fontSize: 22 }}>명</small></> : "–"}</p>
          <span className="bar" style={{ marginTop: 8 }}><i style={{ width: `${pctOf(north?.mine ?? null, t.star)}%` }} /></span>
          <div className="f ac" style={{ gap: 12, marginTop: 8, minHeight: 44 }}><span>내 목표</span>{edit ? goalCell("n_star", t.star, "명") : t.star ? <b style={{ fontSize: 22 }}>{num(t.star)}명</b> : <span>없음</span>}</div>
        </div>
      </section>

      <div className="k-two">
        <div className="l">
          <p className="sm" style={{ fontWeight: 700, color: "var(--jaju)" }}>지금 하나만 집중할 숫자</p>
          <div style={{ marginTop: 8, minHeight: 44, display: "flex", alignItems: "center" }}>
            {edit ? <Picker bare className="k-sel" label="집중할 숫자" value={focus} options={METRICS.map((m) => ({ id: m, name: METRIC_LABEL[m] }))} base={`${MK}/scores?work=${work.id}&edit=1`} param="focus" /> : <b className="t" style={{ fontSize: 22 }}>{METRIC_LABEL[focus]}</b>}
          </div>
          <div className="f jb" style={{ alignItems: "flex-end", marginTop: 12, gap: 12 }}>
            {f?.enough && f.pct !== null ? <p className="k-huge">{f.pct}<small>%</small></p> : <p className="k-huge sub">{rateText(f)}</p>}
            <div style={{ minHeight: 44, display: "flex", alignItems: "center" }}>{goalCell(`goal_${focus}`, goals[focus], "%")}</div>
          </div>
          <div style={{ marginTop: 12 }}><Bar value={rateNow(f) ?? 0} max={goals[focus] ?? 0} /></div>

          <div style={{ marginTop: 24, minHeight: 44, display: "flex", alignItems: "center" }}><b className="t" style={{ fontSize: 18 }}>계속 챙기는 숫자</b></div>
          <div className="k-kpi"><span>방문</span><b>{num(r.visits)}번</b><span className="g">{goalCell("n_visits", t.visits, "번")}</span></div>
          {kpis.map((m) => <div className="k-kpi" key={m}><span>{METRIC_LABEL[m]}</span><b>{rateText(rateValue(m))}</b><span className="g">{goalCell(`goal_${m}`, goals[m], "%")}</span></div>)}
        </div>

        <div className="r">
          <div className="f ac jb w" style={{ minHeight: 44, gap: 8 }}>
            <b className="t" style={{ fontSize: 18 }}>독자가 거치는 다섯 걸음</b>
            <span className="f ac w sm" style={{ gap: 6 }}>
              {works.data.length > 1 && !edit ? <Picker bare label="작품" value={work.id} options={works.data.map((w) => ({ id: w.id, name: w.title }))} base={`${MK}/scores`} param="work" /> : work.title}
              {" · 최근 28일"}
              {!edit && <Link className="lk" href={q({ m: prevMonth() })}>월간 결산 ›</Link>}
            </span>
          </div>
          <div style={{ marginTop: 8 }}>
            {steps.map((s, i) => (
              <div className="k-step" key={s.key}>
                <span className="n">{i + 1}</span>
                <div className="w"><b>{s.name}</b><p className="sm">{s.desc}</p></div>
                <span className={`v${s.value === null ? " none" : ""}`}>{s.value ?? "–"}</span>
                <span className="m">{s.none ?? <Bar value={s.now ?? 0} max={t[s.key] ?? 0} />}</span>
                <span className="g">{goalCell(`n_${s.key}`, t[s.key], s.unit)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );

  return (
    <MkPage {...head} work={work.id} bare>
      {edit ? <MkForm key={focus} action={saveBoard} hidden={{ work_id: work.id, focus }}>{body}</MkForm> : body}

      {!edit && (
        <Suspense fallback={null}>
          <YouTubeReport owner={user.id} posts={posts.data} title={work.title} />
        </Suspense>
      )}

      {!edit && r.visits > 0 && (
        <div className="k-two">
          <div className="l">
            {r.posts.length > 0 && (
              <>
                <b className="t" style={{ fontSize: 18 }}>많이 데려온 글</b>
                <div style={{ marginTop: 8 }}>
                  {r.posts.slice(0, 5).map((x) => {
                    const p = byId.get(x.id);
                    return <div key={x.id} className="k-kpi"><span>{p ? `${CHANNEL_LABEL[p.channel]} · ${p.title || work.title}` : "작품 소개 페이지의 게시물"}</span><b>{num(x.visits)}</b><span className="sm">방문</span></div>;
                  })}
                </div>
              </>
            )}
          </div>
          <div className="r">
            <div className="k-src" style={{ borderTop: 0 }}><b style={{ fontSize: 18, width: "auto", flex: 1 }}>어디서 왔나</b><span className="r1 xs">방문</span><span className="r2 xs">끝까지 봄</span><span className="r3 xs">가입</span></div>
            {r.channels.map((c) => <div className="k-src" key={c.channel ?? "none"}><b>{c.channel ? CHANNEL_LABEL[c.channel] : "알 수 없음"}</b><Bar value={c.visits} max={maxVisit} /><b className="r1 t">{num(c.visits)}</b><span className="r2">{num(c.finished)}</span><span className="r3">{num(c.joined)}</span></div>)}
          </div>
        </div>
      )}
    </MkPage>
  );
}
