"use client";

import Link from "next/link";
import { Fragment, useState, useTransition } from "react";
import { createClient } from "@supabase/supabase-js";
import { deleteBanner, prepareHomeVideo, reorderBanners, saveBanner, saveResumeText, setBannerPublished } from "@/app/actions/admin-home";
import { HOME_VIDEO_BUCKET, MAX_HOME_VIDEO_BYTES } from "@/lib/story-files";
import { QA_MAX, type BannerKind, type BannerStatus } from "@/lib/admin/home";
import { flash } from "@/components/feedback";
import { ActionButton, AdminForm, useTurn } from "./controls";
import { area, btnSmall, input, label } from "./ui";

export type BannerRow = {
  id: string; kind: BannerKind; title: string; summary: string; body: string; image_url: string | null; video_path: string | null;
  thumb_x: number | null; thumb_y: number | null; work_id: string | null; link_url: string | null; bg_color: string | null;
  interview: { role?: string; nation?: string; qa?: { q: string; a: string }[] } | null;
  starts_at: string; ends_at: string; period: string; status: BannerStatus; is_published: boolean;
};
export type WorkOpt = { id: string; title: string };

// 순서 목록: 줄을 끌어서 바꾸거나, 키보드·터치용 「위로·아래로」 버튼으로 바꾼다. 놓으면 바로 저장한다.
export function BannerList({ rows, kinds, tab }: { rows: BannerRow[]; kinds: BannerKind[]; tab: string }) {
  const [items, setItems] = useState(rows);
  const [from, setFrom] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [prevRows, setPrevRows] = useState(rows);
  const [gone, setGone] = useState<{ title: string; before: string | null } | null>(null); // 지운 배너가 있던 자리(before = 바로 뒤의 줄)
  const [moved, setMoved] = useState<string | null>(null); // 방금 자리를 옮긴 줄
  const { mine, take } = useTurn();
  if (rows !== prevRows) {
    const at = prevRows.findIndex((r) => !rows.some((x) => x.id === r.id));
    if (at >= 0) setGone({ title: prevRows[at].title, before: prevRows.slice(at + 1).find((r) => rows.some((x) => x.id === r.id))?.id ?? null });
    else if (rows.length > prevRows.length) setGone(null);
    setPrevRows(rows);
    setItems(rows);
  }

  const save = (next: BannerRow[], id: string) => {
    setMoved(id);
    setMsg(null);
    setGone(null);
    take();
    const before = items;
    setItems(next);
    const fd = new FormData();
    fd.set("kinds", kinds.join(","));
    fd.set("ids", next.map((r) => r.id).join(","));
    start(async () => {
      const r = await reorderBanners({}, fd);
      setMsg({ ok: !!r.ok, text: r.message ?? "" });
      if (!r.ok) setItems(before);
    });
  };
  const move = (i: number, to: number) => {
    if (to < 0 || to >= items.length || to === i) return;
    const next = [...items];
    const [x] = next.splice(i, 1);
    next.splice(to, 0, x);
    save(next, x.id);
  };
  const note = gone && <li role="status" className="flex flex-wrap items-center gap-2 bg-[#e3edef] px-4 py-3 text-[14px] text-title"><b>배너를 지웠어요</b><span>「{gone.title}」</span></li>;
  if (items.length === 0 && gone) return <ul>{note}</ul>;
  if (items.length === 0) return <p className="text-[13px]">아직 등록된 줄이 없어요. 오른쪽(아래) 폼에서 더해 주세요.</p>;
  return (
    <div>
      <ul className="divide-y divide-[#e8dfe3] border-y border-[#e8dfe3]" aria-label="순서 목록">
        {items.map((r, i) => (
          <Fragment key={r.id}>
          {gone?.before === r.id && note}
          <li
            id={`banner-${r.id}`}
            draggable
            onDragStart={() => setFrom(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => { if (from !== null) move(from, i); setFrom(null); }}
            onDragEnd={() => setFrom(null)}
            className={`flex flex-wrap items-center gap-3 py-3 ${from === i ? "opacity-50" : ""}`}
          >
            <span aria-hidden className="cursor-grab select-none text-[16px] text-body" title="끌어서 순서 바꾸기">⠿</span>
            <span className="w-6 text-[13px] text-body">{i + 1}</span>
            <div className="min-w-[160px] flex-1">
              <p className="text-[14px] font-medium text-title">{r.title}</p>
              <p className="text-[12px] text-body">{r.kind === "notice" ? "공지" : r.kind === "event" ? "이벤트" : ""} {r.period}</p>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] ${r.status === "게시 중" ? "bg-[#16794b] text-white" : "border border-[#e8dfe3] text-body"}`}>{r.status}</span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" className={btnSmall} disabled={pending || i === 0} onClick={() => move(i, i - 1)} aria-label={`${r.title} 위로`}>↑</button>
              <button type="button" className={btnSmall} disabled={pending || i === items.length - 1} onClick={() => move(i, i + 1)} aria-label={`${r.title} 아래로`}>↓</button>
              <Link href={`/admin/home?tab=${tab}&edit=${r.id}`} className={btnSmall}>수정</Link>
              <ActionButton action={setBannerPublished} hidden={{ id: r.id, publish: r.is_published ? "0" : "1" }} label={r.is_published ? "숨기기" : "게시"} />
              <ActionButton action={deleteBanner} hidden={{ id: r.id }} label="삭제" danger disabled={r.is_published} title={r.is_published ? "먼저 숨겨야 지울 수 있어요" : undefined} confirmText={`「${r.title}」을(를) 지울까요? 되돌릴 수 없어요.`} />
            </div>
            {moved === r.id && mine && (pending || msg) && <p role={!msg || msg.ok ? "status" : "alert"} className={`w-full text-[13px] font-bold ${!msg || msg.ok ? "text-[#16794b]" : "text-[#c83a3a]"}`}>{pending ? "순서를 저장하는 중" : `${msg!.text}${msg!.ok ? ` 지금 ${i + 1}번째예요.` : ""}`}</p>}
          </li>
          </Fragment>
        ))}
        {gone && gone.before === null && note}
      </ul>
    </div>
  );
}

const dt = (id: string, name: string, text: string, v: string) => (
  <div>
    <label className={label} htmlFor={id}>{text}</label>
    <input id={id} name={name} type="datetime-local" defaultValue={v} className={input} />
  </div>
);

// 영상: 파일(mp4)을 고르면 보관함에 올리고 주소 칸을 채운다. 주소를 직접 적어도 된다.
function VideoField({ initial }: { initial: string }) {
  const [url, setUrl] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const upload = async (f: File) => {
    if (f.type !== "video/mp4") return setMsg({ ok: false, text: "mp4 영상만 올릴 수 있어요." });
    if (f.size > MAX_HOME_VIDEO_BYTES) return setMsg({ ok: false, text: "영상은 50MB 이하로 올려 주세요." });
    setBusy(true);
    setMsg({ ok: true, text: "영상을 올리는 중…" });
    try {
      const slot = await prepareHomeVideo();
      if ("error" in slot) return setMsg({ ok: false, text: slot.error });
      const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
      const up = await sb.storage.from(HOME_VIDEO_BUCKET).uploadToSignedUrl(slot.path, slot.token, f, { contentType: f.type });
      if (up.error) return setMsg({ ok: false, text: "영상을 올리지 못했어요. 잠시 뒤에 다시 시도해 주세요." });
      setUrl(slot.url);
      setMsg({ ok: true, text: "영상을 올렸어요. 아래 버튼을 눌러야 저장돼요." });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grid gap-2">
      <div>
        <label className={label} htmlFor="bf-vf">영상 파일 (mp4, 50MB 이하)</label>
        <input id="bf-vf" type="file" accept="video/mp4" disabled={busy} className="text-[13px]" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); }} />
        {msg && <p role={msg.ok ? "status" : "alert"} className={`mt-1 text-[12px] ${msg.ok ? "text-[#16794b]" : "text-[#c83a3a]"}`}>{msg.text}</p>}
      </div>
      <div><label className={label} htmlFor="bf-v">가로 영상 주소 (파일을 올리면 자동으로 채워져요)</label><input id="bf-v" name="video_path" maxLength={200} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" className={input} /></div>
    </div>
  );
}

// 칸 + 오른쪽 앱 모양 미리보기. edit가 있으면 고치기, 없으면 새로 만들기.
export function BannerForm({ tab, kind, edit, works, last }: { tab: string; kind: BannerKind; edit: BannerRow | null; works: WorkOpt[]; last: string | null }) {
  const [k, setK] = useState<BannerKind>(edit?.kind ?? kind);
  const [title, setTitle] = useState(edit?.title ?? "");
  const [summary, setSummary] = useState(edit?.summary ?? "");
  const [bg, setBg] = useState(edit?.bg_color ?? "#A61E5C");
  const [file, setFile] = useState<string | null>(null);
  const [round, setRound] = useState(0); // 더한 뒤 영상 칸까지 비우려고 센다
  const isBanner = k === "notice" || k === "event";
  const qa = edit?.interview?.qa ?? [];
  const shownImg = file ?? edit?.image_url ?? null;
  const goodBg = /^#[0-9A-Fa-f]{6}$/.test(bg) ? bg : "#A61E5C";
  const nameLabel = k === "interview" ? "크리에이터 이름" : "제목";
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
      <AdminForm
        key={edit?.id ?? "new"}
        action={saveBanner}
        submit={edit ? "저장" : "더하기"}
        askIf={(fd) => (!edit && isBanner && fd.get("ends_at") && !fd.get("starts_at") ? "노출 시작을 비웠어요. 게시하면 지금부터 바로 보여요. 이대로 저장할까요?" : null)}
        onDone={(s) => {
          if (!s.ok) return;
          setFile(null);
          if (!edit) { setTitle(""); setSummary(""); setBg("#A61E5C"); setRound(round + 1); }
        }}
        after={!edit && last ? <button type="button" className={btnSmall} onClick={() => flash(document.getElementById(`banner-${last}`))}>새 배너 보기</button> : null}
      >
        {edit && <input type="hidden" name="id" value={edit.id} />}
        {isBanner ? (
          <div>
            <label className={label} htmlFor="bf-kind">종류</label>
            <select id="bf-kind" name="kind" value={k} onChange={(e) => setK(e.target.value as BannerKind)} className={input}>
              <option value="notice">공지</option>
              <option value="event">이벤트</option>
            </select>
          </div>
        ) : <input type="hidden" name="kind" value={k} />}
        <div><label className={label} htmlFor="bf-title">{nameLabel} (1~80자)</label><input id="bf-title" name="title" maxLength={80} required value={title} onChange={(e) => setTitle(e.target.value)} className={input} /></div>
        <div><label className={label} htmlFor="bf-sum">{k === "interview" ? "한 줄 소개" : "한 줄 설명"} (200자 이하)</label><input id="bf-sum" name="summary" maxLength={200} value={summary} onChange={(e) => setSummary(e.target.value)} className={input} /></div>
        {isBanner && <div><label className={label} htmlFor="bf-body">본문 (앱의 공지 상세에 보여요, 5000자 이하)</label><textarea id="bf-body" name="body" rows={5} maxLength={5000} defaultValue={edit?.body ?? ""} className={area} /></div>}
        {isBanner && <div className="grid gap-4 sm:grid-cols-2">{dt("bf-s", "starts_at", "노출 시작 (한국 시간, 비우면 바로)", edit?.starts_at ?? "")}{dt("bf-e", "ends_at", "노출 끝 (비우면 계속)", edit?.ends_at ?? "")}</div>}
        {k === "highlight" && (
          <>
            <VideoField key={round} initial={edit?.video_path ?? ""} />
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className={label} htmlFor="bf-tx">세로 썸네일 위치 가로 (0~1, 0.5 = 가운데)</label><input id="bf-tx" name="thumb_x" inputMode="decimal" defaultValue={edit?.thumb_x ?? ""} className={input} /></div>
              <div><label className={label} htmlFor="bf-ty">세로 썸네일 위치 세로 (0~1)</label><input id="bf-ty" name="thumb_y" inputMode="decimal" defaultValue={edit?.thumb_y ?? ""} className={input} /></div>
            </div>
          </>
        )}
        {k === "interview" && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className={label} htmlFor="bf-role">역할 (30자 이하)</label><input id="bf-role" name="iv_role" maxLength={30} defaultValue={edit?.interview?.role ?? ""} className={input} /></div>
              <div><label className={label} htmlFor="bf-nation">담당 나라 (30자 이하)</label><input id="bf-nation" name="iv_nation" maxLength={30} defaultValue={edit?.interview?.nation ?? ""} className={input} /></div>
            </div>
            <fieldset className="grid gap-3">
              <legend className={label}>질문과 답 (최대 {QA_MAX}개, 비워 두면 건너뜀)</legend>
              {Array.from({ length: QA_MAX }, (_, i) => (
                <div key={i} className="grid gap-2 rounded-md border border-[#e8dfe3] p-3">
                  <input name={`qa_q_${i}`} aria-label={`질문 ${i + 1}`} placeholder={`질문 ${i + 1}`} maxLength={100} defaultValue={qa[i]?.q ?? ""} className={input} />
                  <textarea name={`qa_a_${i}`} aria-label={`답 ${i + 1}`} placeholder={`답 ${i + 1}`} rows={2} maxLength={1000} defaultValue={qa[i]?.a ?? ""} className={area} />
                </div>
              ))}
            </fieldset>
          </>
        )}
        <div><label className={label} htmlFor="bf-link">{k === "interview" ? "크리에이터 프로필 주소" : "누르면 이동할 곳"} (https://… 또는 /…)</label><input id="bf-link" name="link_url" maxLength={500} defaultValue={edit?.link_url ?? ""} placeholder="/stories/…" className={input} /></div>
        {k !== "interview" && (
          <div><label className={label} htmlFor="bf-work">연결 작품 (선택)</label>
            <select id="bf-work" name="work_id" defaultValue={edit?.work_id ?? ""} className={input}><option value="">없음</option>{works.map((w) => <option key={w.id} value={w.id}>{w.title}</option>)}</select>
          </div>
        )}
        {isBanner && <div><label className={label} htmlFor="bf-bg">배경 색 (#RRGGBB)</label><input id="bf-bg" name="bg_color" value={bg} onChange={(e) => setBg(e.target.value)} maxLength={7} className={input} /></div>}
        <div>
          <label className={label} htmlFor="bf-img">{k === "interview" ? "사진" : k === "highlight" ? "미리보기 그림" : "배너 그림"} (webp·jpeg·png, 2MB 이하, 선택)</label>
          <input id="bf-img" name="image" type="file" accept="image/webp,image/jpeg,image/png" className="text-[13px]" onChange={(e) => { const f = e.target.files?.[0]; setFile(f ? URL.createObjectURL(f) : null); }} />
          {edit?.image_url && <label className="mt-2 flex items-center gap-2 text-[13px]"><input type="checkbox" name="remove_image" value="1" />지금 그림 지우기</label>}
        </div>
        {edit && <Link href={`/admin/home?tab=${tab}`} className="text-[13px] text-jaju underline">새로 만들기로 돌아가기</Link>}
      </AdminForm>

      <aside aria-label="앱 미리보기" className="h-fit rounded-xl border border-[#e8dfe3] bg-[#FAF7F8] p-4">
        <p className="mb-2 text-[12px] font-medium text-title">앱 미리보기 (대략의 모양)</p>
        <div className="overflow-hidden rounded-xl text-white" style={{ background: isBanner ? goodBg : "#2A2025" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {shownImg && <img src={shownImg} alt="" className="h-28 w-full object-cover" />}
          <div className="p-4">
            <p className="text-[15px] font-bold leading-5">{title || "(제목)"}</p>
            {summary && <p className="mt-1 text-[12px] leading-4 opacity-90">{summary}</p>}
          </div>
        </div>
        <p className="mt-3 text-[11px] leading-4 text-body">앱은 위에서부터 2초마다 넘깁니다. 숨김이거나 노출 기간 밖이면 앱에 나오지 않습니다.</p>
      </aside>
    </div>
  );
}

export function ResumeForm({ initial }: { initial: string }) {
  return (
    <AdminForm action={saveResumeText}>
      <div><label className={label} htmlFor="rs-body">홈의 「이어보기」 안내 문구 (1~200자)</label><input id="rs-body" name="body" maxLength={200} required defaultValue={initial} className={input} /></div>
    </AdminForm>
  );
}
