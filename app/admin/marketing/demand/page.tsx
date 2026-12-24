import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { sendStartNews, setDemand } from "@/app/actions/admin-marketing";
import { Bar, ChannelIcon, LoadFail, MK, MkPage } from "@/components/marketing/bits";
import { DecideForm, DemandCreate, DemandEdit } from "@/components/marketing/demand-forms";
import { CopyButton, MkForm } from "@/components/marketing/form";
import { isAdminUser } from "@/lib/admin-collab";
import { requireUser } from "@/lib/auth";
import { linkBase } from "@/lib/marketing/link";
import { loadDemand, loadDemands, loadWorksLite } from "@/lib/marketing/load";
import { dayText, daysBetween, MIN_BASE, num, rate, rateText } from "@/lib/marketing/numbers";
import { CHANNEL_LABEL, DECISION_LABEL, type Demand } from "@/lib/marketing/types";
import { isUuid } from "@/lib/stories";
import { homeBannerUrl } from "@/lib/story-files";
import { one } from "@/lib/utils";

export const metadata: Metadata = { title: "마케팅 · 수요 알아보기", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
const STATUS: Record<Demand["status"], string> = { draft: "열기 전", open: "열려 있어요", closed: "닫혀 있어요" };

export default async function DemandPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser("/admin/marketing/demand");
  if (!(await isAdminUser())) notFound();
  const sp = await searchParams;
  const head = { tab: "demand", title: "수요 알아보기", desc: "작품을 시작하기 전에 사람들의 반응을 먼저 볼 수 있어요" } as const;
  const list = await loadDemands();
  if (!list.ok) return <MkPage {...head}><LoadFail message={list.message} /></MkPage>;
  const id = one(sp.id) ?? "";

  if (!isUuid(id) && (one(sp.new) === "1" || !list.data.length))
    return <MkPage {...head}>{list.data.length > 0 && <p style={{ marginBottom: 14 }}><Link className="lk" href={`${MK}/demand`}>‹ 목록으로 돌아가기</Link></p>}<DemandCreate /></MkPage>;

  if (!isUuid(id))
    return (
      <MkPage {...head}>
        <div className="f" style={{ justifyContent: "flex-end", marginBottom: 16 }}><Link className="btnp" href={`${MK}/demand?new=1`}>새로 알아보기</Link></div>
        <div className="c" style={{ gap: 10 }}>
          {list.data.map((d) => <Link key={d.id} href={`${MK}/demand?id=${d.id}`} className="mk-row" style={{ textDecoration: "none", color: "inherit" }}><b className="serif t" style={{ fontSize: 17 }}>{d.title}</b><span className="sm">{d.opened_at ? `${dayText(d.opened_at)}에 열었어요` : `${dayText(d.created_at)}에 만들었어요`}{d.goal_first ? ` · 목표 ${num(d.goal_first)}명` : ""}</span><span className={`chip ${d.status === "open" ? "ct" : ""}`} style={{ justifySelf: "start" }}>{STATUS[d.status]}</span></Link>)}
        </div>
      </MkPage>
    );

  const [res, works, base] = await Promise.all([loadDemand(id), loadWorksLite(), linkBase()]);
  if (!res.ok) return <MkPage {...head}><LoadFail message={res.message} /></MkPage>;
  if (!res.data) notFound();
  const { demand: d, angles, decisions, report: r } = res.data;
  const angle = angles.find((a) => a.is_current) ?? angles[angles.length - 1];
  const page = `${base}/soon/${d.id}`;
  const goal = d.goal ?? 0;
  const early = r.visitors < MIN_BASE;
  // eslint-disable-next-line react-hooks/purity -- 서버에서 요청마다 한 번 그린다
  const gone = d.opened_at ? daysBetween(d.opened_at, new Date(Date.now())) : 0;
  const work = works.ok ? works.data.find((w) => w.id === d.work_id) : undefined;
  const maxSign = Math.max(1, ...r.channels.map((c) => c.signups));
  const tiles = [
    { bg: "#f5ecf0", name: "방문자", v: `${num(r.visitors)}명`, sub: "소개 페이지를 본 사람" },
    { bg: "#e3edef", name: "관심률", v: rateText(rate(r.interests, r.visitors)), sub: `${num(r.interests)}명이 관심 있어요를 눌렀어요` },
    { bg: "#fbf1de", name: "알림 신청률", v: rateText(rate(r.signups, r.visitors)), sub: `${num(r.signups)}명이 신청을 마쳤어요` },
    { bg: "#e8edf3", name: "미리보기 완료율", v: rateText(rate(r.previewDone, r.previewOpen)), sub: d.preview ? `연 ${num(r.previewOpen)}명 중 ${num(r.previewDone)}명` : "미리보기가 없어요" },
  ];

  return (
    <MkPage {...head}>
      <div className="f jb ac w" style={{ gap: 10, marginBottom: 14 }}>
        <Link className="lk" href={`${MK}/demand`}>‹ 목록으로 돌아가기</Link>
        <div className="f w" style={{ gap: 8 }}><Link className="btnt" href={`/soon/${d.id}`} target="_blank">소개 페이지 보기</Link>{d.status === "open" && <Link className="btnp" href={`${MK}/outbox?demand=${d.id}`}>배포함에서 알리기</Link>}</div>
      </div>

      <section className="mk-hero" style={{ marginBottom: 18 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {angle?.image_path && <img src={homeBannerUrl(angle.image_path)} alt="" />}
        <div>
          <div><p className="xs">{d.opened_at ? `${dayText(d.opened_at)}부터 ${d.days}일 동안 알아봐요${d.status === "open" ? (gone < d.days ? ` · ${Math.max(1, Math.ceil(d.days - gone))}일 남음` : " · 기간이 지났어요") : ""}` : "아직 열지 않았어요"}</p><h2 className="serif">{d.title}</h2>{d.starts_on && <p className="sm">{dayText(`${d.starts_on}T00:00:00+09:00`)} 시작 예정</p>}</div>
          <div className="f" style={{ gap: 28 }}><div><p className="xs">알림 신청</p><p className="num">{num(r.signups)}명</p></div>{d.goal_first && <div><p className="xs">처음 적은 목표</p><p className="num">{num(d.goal_first)}명</p></div>}</div>
        </div>
      </section>

      <div className="f w ac jb" style={{ gap: 10, marginBottom: 18 }}>
        <div className="f w" style={{ gap: 6 }}><span className="chip cj">{angle?.name}</span><span className="chip">{STATUS[d.status]}</span></div>
        <div className="f w" style={{ gap: 8 }}>
          <CopyButton text={page} label="소개 페이지 링크 복사하기" />
          {d.status === "open"
            ? <MkForm action={setDemand} hidden={{ id: d.id }} confirmText={{ close: "소개 페이지를 닫을까요? 새 신청을 받지 않아요. 언제든 다시 열 수 있어요." }}><button className="btnq" name="do" value="close">닫기</button></MkForm>
            : <MkForm action={setDemand} hidden={{ id: d.id }}><button className="btnp" name="do" value="open">소개 페이지 {d.opened_at ? "다시 " : ""}열기</button></MkForm>}
          {d.status === "draft" && <MkForm action={setDemand} hidden={{ id: d.id }} confirmText={{ delete: "지우면 되돌릴 수 없어요. 지울까요?" }}><button className="btnq" name="do" value="delete">지우기</button></MkForm>}
        </div>
      </div>

      {d.opened_at && (
        <section className="panel pad half" style={{ gap: 36, marginBottom: 36 }}>
          <div>
            <h2 style={{ fontSize: 22, lineHeight: 1.4 }}>{num(r.signups)}명이 시작을 기다리고 있어요</h2>
            <p style={{ margin: "6px 0 16px" }}>{early ? `아직 판단하기 일러요. 지금까지 ${num(r.visitors)}명이 봤어요. 홍보가 덜 닿은 것일 수 있어요.` : !goal ? `${num(r.visitors)}명이 봤어요.` : r.signups >= goal ? "신청이 적어 둔 목표를 넘었어요." : "방문은 있었지만 신청은 목표보다 적어요. 소개가 덜 와닿았거나 관심이 약한 것일 수 있어요."}</p>
            {goal > 0 && <div style={{ marginBottom: 18 }} title={`목표 ${goal}명`}><Bar value={r.signups} max={goal} /></div>}
            <div className="tiles">{tiles.map((t) => <div className="tile" key={t.name} style={{ background: t.bg }}><span className="xs t">{t.name}</span><p className="num">{t.v}</p><p className="xs">{t.sub}</p></div>)}</div>
            {r.waiting > 0 && <p className="xs" style={{ marginTop: 12 }}>확인 메일의 링크를 아직 누르지 않은 신청이 {num(r.waiting)}건 있어요. 눌러야 신청으로 세요.</p>}
          </div>
          <div>
            <h3 className="h3">관심 있는 사람은 여기서 왔어요</h3><p className="xs" style={{ marginBottom: 10 }}>알림 신청 / 방문자</p>
            {r.channels.length === 0 && <p className="sm" style={{ padding: "12px 0" }}>배포함에서 만든 링크로 온 사람이 아직 없어요.</p>}
            {r.channels.map((c) => <div key={c.channel} className="f ac" style={{ gap: 14, padding: "9px 0" }}><ChannelIcon channel={c.channel} size={40} /><b className="t sm" style={{ width: 100, flex: "none" }}>{CHANNEL_LABEL[c.channel]}</b><span style={{ flex: 1 }}><Bar value={c.signups} max={maxSign} /></span><span className="sm"><b className="t">{num(c.signups)}명</b> / {num(c.visitors)}명</span></div>)}
            {(r.unknownVisitors > 0 || r.unknownSignups > 0) && <p className="xs" style={{ marginTop: 10 }}>어디서 왔는지 알 수 없는 방문자는 {num(r.unknownVisitors)}명이고, 신청은 {num(r.unknownSignups)}명이에요.</p>}
            {angles.length > 1 && <><h3 className="h3" style={{ margin: "24px 0 6px" }}>소개마다 견주기</h3>{angles.map((a) => { const x = r.angles.find((y) => y.id === a.id); return <div key={a.id} className="f jb" style={{ gap: 12, padding: "10px 0", borderTop: "1px solid var(--line)" }}><div style={{ minWidth: 0 }}><b className="t sm">{a.name}</b>{a.audience && <p className="xs">{a.audience}</p>}</div><span className="sm" style={{ textAlign: "right", flex: "none" }}>방문 {num(x?.visitors ?? 0)}<br />신청 <b className="t">{num(x?.signups ?? 0)}</b></span></div>; })}</>}
          </div>
        </section>
      )}

      {r.answers.length > 0 && <section className="card pad" style={{ marginBottom: 36 }}><h2 className="h3">“{d.question || "질문"}”에 남긴 답 {r.answers.length === 50 ? "(최근 50개)" : ""}</h2><ul style={{ maxHeight: 320, overflow: "auto", marginTop: 8 }}>{r.answers.map((a, i) => <li key={i} style={{ padding: "10px 0", borderTop: "1px solid var(--line)", whiteSpace: "pre-wrap" }}><span className="t">{a.body}</span> <span className="xs">{dayText(a.at)}</span></li>)}</ul></section>}

      {d.opened_at && (
        <section style={{ marginBottom: 36 }}>
          <div style={{ textAlign: "center", marginBottom: 18 }}><h2 style={{ fontSize: 22 }}>이제 어떻게 할까요?</h2><p style={{ marginTop: 4 }}>숫자는 참고예요. 결과와 상관없이 네 가지 모두 고를 수 있어요.</p></div>
          <DecideForm key={angle?.id} id={d.id} intro={angle?.intro ?? ""} />
          {decisions.length > 0 && <div className="c" style={{ gap: 10, marginTop: 18 }}>{decisions.map((x) => <div key={x.id} className="mk-row"><div><b className="t">{DECISION_LABEL[x.decision].title}</b><p className="xs">{dayText(x.created_at)} · 방문자 {num(x.visitors)}명, 신청 {num(x.signups)}명일 때</p></div><p className="sm">{[x.reason && `이유: ${x.reason}`, x.expect && `기대: ${x.expect}`].filter(Boolean).join(" / ") || "이유를 적지 않았어요"}</p><span /></div>)}</div>}
        </section>
      )}

      {d.opened_at && (
        <section className="panel pad" style={{ marginBottom: 24 }}>
          <h2 className="h2">작품을 시작했나요?</h2>
          <p style={{ margin: "6px 0 14px" }}>작품을 이어 두면, 공개된 뒤에는 소개 페이지로 온 분들이 바로 작품으로 가요. 기다린 분들께 시작 소식도 보낼 수 있어요.</p>
          <MkForm action={setDemand} hidden={{ id: d.id }} className="f w"><div className="f w" style={{ gap: 8, width: "100%" }}><select className="in" name="work_id" defaultValue={d.work_id ?? ""} aria-label="이을 작품" style={{ flex: "1 1 220px", width: "auto" }}><option value="">아직 없어요</option>{works.ok && works.data.map((w) => <option key={w.id} value={w.id}>{w.title}{w.is_published ? "" : " (비공개)"}</option>)}</select><button className="btng" name="do" value="link">작품과 잇기</button></div></MkForm>
          {work && (
            <div style={{ marginTop: 22, paddingTop: 20, borderTop: "1px solid var(--line)" }}>
              {!work.is_published ? <p>「{work.title}」을 공개하면 시작 소식을 보낼 수 있어요. <Link className="lk" style={{ minHeight: 0 }} href={`/admin/stories/${work.id}`}>작품 열기</Link></p> : r.unsent === 0 ? <p>{d.start_mail_at ? "신청한 분들께 시작 소식을 모두 보냈어요." : "시작 소식을 보낼 분이 아직 없어요."}</p> : (
                <MkForm action={sendStartNews} hidden={{ id: d.id }} className="c" confirmText={{ default: `보낸 메일은 취소할 수 없어요. ${num(r.unsent)}명에게 보낼까요?` }}>
                  <label className="lb" htmlFor="s-n">함께 전할 말 (선택)</label><textarea className="in" id="s-n" name="note" rows={3} maxLength={1000} />
                  <p className="hint" style={{ marginBottom: 12 }}>제목 앞에 (광고)가 붙고 수신거부 링크가 들어가요. 밤 9시부터 아침 8시까지는 보낼 수 없어요. 한 번에 40명까지 나눠 보내요.</p>
                  <button className="btnp" style={{ alignSelf: "flex-start" }}>{num(r.unsent)}명에게 보내기</button>
                </MkForm>
              )}
            </div>
          )}
        </section>
      )}

      <section className="card pad"><details open={d.status === "draft"}><summary className="lk">소개 페이지 내용 고치기</summary><div style={{ paddingTop: 10 }}><DemandEdit d={d} intro={angle?.intro ?? ""} /></div></details></section>
    </MkPage>
  );
}
