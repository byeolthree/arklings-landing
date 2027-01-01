import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { sendStartNews, setDemand } from "@/app/actions/studio-marketing";
import { Bar, LoadFail, MK, MkPage } from "@/components/marketing/bits";
import { DecideForm, DemandCreate, DemandEdit } from "@/components/marketing/demand-forms";
import { CopyButton, MkForm } from "@/components/marketing/form";
import { Pop } from "@/components/marketing/pop";
import { Kv, Sec } from "@/components/marketing/side";
import { requireUser } from "@/lib/auth";
import { publicBase } from "@/lib/marketing/link";
import { loadDemand, loadDemands, loadMyWorks } from "@/lib/marketing/load";
import { dayText, daysBetween, num, rate, rateText } from "@/lib/marketing/numbers";
import { CHANNEL_LABEL, DECISION_LABEL, type Demand } from "@/lib/marketing/types";
import { isUuid } from "@/lib/stories";
import { demandImageUrl } from "@/lib/story-files";
import { one } from "@/lib/utils";

export const metadata: Metadata = { title: "내 작품 · 수요 알아보기", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
const STATUS: Record<Demand["status"], string> = { draft: "열기 전", open: "열려 있어요", closed: "닫혀 있어요" };

export default async function DemandPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser("/studio/demand");
  const sp = await searchParams;
  const head = { tab: "demand", title: "수요 알아보기", desc: "작품을 시작하기 전에 반응을 먼저 봐요" } as const;
  const list = await loadDemands();
  if (!list.ok) return <MkPage {...head}><LoadFail message={list.message} /></MkPage>;
  const asked = one(sp.id) ?? "";

  if (!isUuid(asked) && (one(sp.new) === "1" || !list.data.length))
    return <MkPage {...head}>{list.data.length > 0 && <p style={{ marginBottom: 14 }}><Link className="lk" href={`${MK}/demand`}>‹ 돌아가기</Link></p>}<DemandCreate /></MkPage>;
  const id = isUuid(asked) ? asked : list.data[0].id;

  const [res, works, site] = await Promise.all([loadDemand(id), loadMyWorks(), publicBase()]);
  if (!res.ok) return <MkPage {...head}><LoadFail message={res.message} /></MkPage>;
  if (!res.data) notFound();
  const { demand: d, angles, decisions, report: r } = res.data;
  const angle = angles.find((a) => a.is_current) ?? angles[angles.length - 1];
  const page = `${site.url}/soon/${d.id}`;
  // eslint-disable-next-line react-hooks/purity -- 서버에서 요청마다 한 번 그린다
  const gone = d.opened_at ? daysBetween(d.opened_at, new Date(Date.now())) : 0;
  const work = works.ok ? works.data.find((w) => w.id === d.work_id) : undefined;
  const maxSign = Math.max(1, ...r.channels.map((c) => c.signups));
  const nums = [
    { name: "방문자", v: num(r.visitors), sub: "소개 페이지를 본 사람" },
    { name: "관심 있어요", v: rateText(rate(r.interests, r.visitors)), sub: `${num(r.interests)}명` },
    { name: "알림 신청", v: `${num(r.signups)}명`, sub: d.goal_first ? `처음 적은 목표 ${num(d.goal_first)}명` : `방문자의 ${rateText(rate(r.signups, r.visitors))}` },
    { name: "미리보기 끝까지", v: rateText(rate(r.previewDone, r.previewOpen)), sub: d.preview ? `연 ${num(r.previewOpen)}명 중 ${num(r.previewDone)}명` : "미리보기가 없어요" },
  ];

  const chips = (
    <>
      {list.data.map((x) => <Link key={x.id} className="k-chip" href={`${MK}/demand?id=${x.id}`} aria-current={x.id === d.id ? "page" : undefined} scroll={false}>{x.title}</Link>)}
      <Link className="btnp k-go gap" href={`${MK}/demand?new=1`}>새로 알아보기</Link>
    </>
  );
  const side = (
    <>
      <Sec title="소개 페이지">
        <Kv k="상태" v={STATUS[d.status]} />
        {d.opened_at && <Kv k="기간" v={`${dayText(d.opened_at)}부터 ${d.days}일 동안`} />}
        {d.opened_at && d.status === "open" && <Kv k="남은 날" v={gone < d.days ? `${Math.max(1, Math.ceil(d.days - gone))}일` : "기간이 지났어요"} />}
        <div className="c" style={{ alignItems: "flex-start" }}>
          <Link className="lk" href={`/soon/${d.id}`} target="_blank">소개 페이지 보기</Link>
          <CopyButton text={page} label="링크 복사하기" className="lk" />
          {d.status === "open"
            ? <MkForm action={setDemand} hidden={{ id: d.id }} confirmText={{ close: "소개 페이지를 닫을까요? 새 신청을 받지 않아요. 언제든 다시 열 수 있어요." }}><button className="lk" name="do" value="close">닫기</button></MkForm>
            : <MkForm action={setDemand} hidden={{ id: d.id }}><button className="btnp" name="do" value="open">소개 페이지 {d.opened_at ? "다시 " : ""}열기</button></MkForm>}
          {d.status === "draft" && <MkForm action={setDemand} hidden={{ id: d.id }} confirmText={{ delete: "지우면 되돌릴 수 없어요. 지울까요?" }}><button className="lk" name="do" value="delete">지우기</button></MkForm>}
        </div>
      </Sec>
      <Sec title="내용 고치기" closed={d.status !== "draft"}>
        <Pop label="고치는 창 열기" name="소개 페이지 내용 고치기" className="lk" wide><div className="card pad"><DemandEdit d={d} intro={angle?.intro ?? ""} /></div></Pop>
      </Sec>
      {d.opened_at && (
        <Sec title="작품과 잇기" closed={!d.work_id}>
          <p className="xs">이어 두면 작품이 공개된 뒤에는 소개 페이지로 온 분들이 바로 작품으로 가요.</p>
          <MkForm action={setDemand} hidden={{ id: d.id }} className="c"><select className="in" name="work_id" defaultValue={d.work_id ?? ""} aria-label="이을 작품" style={{ margin: "8px 0" }}><option value="">아직 없어요</option>{works.ok && works.data.map((w) => <option key={w.id} value={w.id}>{w.title}{w.is_published ? "" : " (비공개)"}</option>)}</select><button className="btng" name="do" value="link">작품과 잇기</button></MkForm>
        </Sec>
      )}
    </>
  );

  return (
    <MkPage tab="demand" title="수요 알아보기" desc={head.desc} bar={chips} side={side}>
      <div style={{ flex: 1, minWidth: 0 }} className="c">
        <section className="panel k-panel" style={{ marginBottom: 24 }}>
          <div className="k-art">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {angle?.image_path ? <img className="k-cover" src={demandImageUrl(angle.image_path)} alt="" /> : <span className="k-cover" aria-hidden="true" />}
            <div className="f ac jb w" style={{ gap: 12, marginTop: 24 }}>
              <div style={{ minWidth: 0 }}><h2 style={{ fontSize: 22 }}>{d.title}</h2>{d.starts_on && <p className="sm">{dayText(`${d.starts_on}T00:00:00+09:00`)} 시작 예정</p>}</div>
              {d.status === "open" && <Link className="btnp" href={`${MK}/outbox?demand=${d.id}`}>배포함에서 알리기</Link>}
            </div>
            {d.opened_at && <div className="k-nums" style={{ marginTop: 24 }}>{nums.map((t) => <div key={t.name}><p className="sm">{t.name}</p><p className="k-big">{t.v}</p><p className="xs">{t.sub}</p></div>)}</div>}
            {r.waiting > 0 && <p className="xs" style={{ marginTop: 12 }}>확인 메일의 링크를 아직 누르지 않은 신청이 {num(r.waiting)}건 있어요. 눌러야 신청으로 세요.</p>}
          </div>
          {d.opened_at && (
            <div className="k-art">
              <div className="k-src" style={{ borderTop: 0 }}><b style={{ width: "auto", flex: 1, fontSize: 16 }}>어디서 왔나</b><span className="r2 xs">알림 신청</span><span className="r1 xs">방문자</span></div>
              {r.channels.length === 0 && <p className="sm" style={{ padding: "12px 0" }}>배포함에서 만든 링크로 온 사람이 아직 없어요.</p>}
              {r.channels.map((c) => <div key={c.channel} className="k-src"><b>{CHANNEL_LABEL[c.channel]}</b><Bar value={c.signups} max={maxSign} /><b className="r2 t">{num(c.signups)}명</b><span className="r1">{num(c.visitors)}</span></div>)}
              {(r.unknownVisitors > 0 || r.unknownSignups > 0) && <p className="xs" style={{ marginTop: 10 }}>어디서 왔는지 알 수 없는 방문자는 {num(r.unknownVisitors)}명이고, 신청은 {num(r.unknownSignups)}명이에요.</p>}
            </div>
          )}
          {angles.length > 1 && (
            <div className="k-art">
              <h3 className="h3" style={{ marginBottom: 6 }}>소개마다 견주기</h3>
              {angles.map((a) => { const x = r.angles.find((y) => y.id === a.id); return <div key={a.id} className="f jb" style={{ gap: 12, padding: "10px 0", borderTop: "1px solid var(--line)" }}><div style={{ minWidth: 0 }}><b className="t sm">{a.name}{a.is_current ? " · 지금 소개" : ""}</b>{a.audience && <p className="xs">{a.audience}</p>}</div><span className="sm" style={{ textAlign: "right", flex: "none" }}>방문 {num(x?.visitors ?? 0)}<br />신청 <b className="t">{num(x?.signups ?? 0)}</b></span></div>; })}
            </div>
          )}
          {r.answers.length > 0 && (
            <div className="k-art"><h3 className="h3">“{d.question || "질문"}”에 남긴 답 {r.answers.length === 50 ? "(최근 50개)" : ""}</h3><ul style={{ maxHeight: 320, overflow: "auto", marginTop: 8 }}>{r.answers.map((a, i) => <li key={i} style={{ padding: "10px 0", borderTop: "1px solid var(--line)", whiteSpace: "pre-wrap" }}><span className="t">{a.body}</span> <span className="xs">{dayText(a.at)}</span></li>)}</ul></div>
          )}
        </section>

        {d.opened_at && (
          <section style={{ marginBottom: 24 }}>
            <div style={{ textAlign: "center", marginBottom: 18 }}><h2 style={{ fontSize: 22 }}>이제 어떻게 할까요?</h2><p style={{ marginTop: 4 }}>숫자는 참고예요. 결과와 상관없이 네 가지 모두 고를 수 있어요.</p></div>
            <DecideForm key={angle?.id} id={d.id} intro={angle?.intro ?? ""} />
            {decisions.length > 0 && <div className="c" style={{ gap: 10, marginTop: 18 }}>{decisions.map((x) => <div key={x.id} className="mk-row"><div><b className="t">{DECISION_LABEL[x.decision].title}</b><p className="xs">{dayText(x.created_at)} · 방문자 {num(x.visitors)}명, 신청 {num(x.signups)}명일 때</p></div><p className="sm">{[x.reason && `이유: ${x.reason}`, x.expect && `기대: ${x.expect}`].filter(Boolean).join(" / ") || "이유를 적지 않았어요"}</p><span /></div>)}</div>}
          </section>
        )}

        {work && (
          <section className="panel pad">
            <h2 className="h2" style={{ marginBottom: 10 }}>시작 소식</h2>
            {!work.is_published ? <p>「{work.title}」을 공개하면 시작 소식을 보낼 수 있어요. <Link className="lk" style={{ minHeight: 0 }} href={`/studio/works/${work.id}`}>작품 열기</Link></p> : r.unsent === 0 ? <p>{d.start_mail_at ? "신청한 분들께 시작 소식을 모두 보냈어요." : "시작 소식을 보낼 분이 아직 없어요."}</p> : (
              <MkForm action={sendStartNews} hidden={{ id: d.id }} className="c" confirmText={{ default: `보낸 메일은 취소할 수 없어요. ${num(r.unsent)}명에게 보낼까요?` }}>
                <label className="lb" htmlFor="s-n">함께 전할 말 (선택)</label><textarea className="in" id="s-n" name="note" rows={3} maxLength={1000} />
                <p className="hint" style={{ marginBottom: 12 }}>제목 앞에 (광고)가 붙고 수신거부 링크가 들어가요. 밤 9시부터 아침 8시까지는 보낼 수 없어요. 한 번에 40명까지 나눠 보내요.</p>
                <button className="btnp" style={{ alignSelf: "flex-start" }}>{num(r.unsent)}명에게 보내기</button>
              </MkForm>
            )}
          </section>
        )}
      </div>
    </MkPage>
  );
}
