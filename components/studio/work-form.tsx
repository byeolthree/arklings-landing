"use client";

import { useState } from "react";
import { saveWork, type WorkState } from "@/app/actions/studio-works";
import { MkForm } from "@/components/marketing/form";
import { compressToWebp } from "@/lib/image-compress";
import { DAY_LABEL, DAYS } from "@/lib/stories-admin";

export type WorkInit = { id: string; title: string; tagline: string; synopsis: string; genres: string[]; serial_day: string | null; status: "serializing" | "completed"; cover: string | null };

// 새 작품 만들기와 작품 소개 고치기가 함께 쓰는 폼. 오른쪽은 적는 대로 바뀌는 독자 화면 미리보기다
export function WorkForm({ work, genres, author }: { work?: WorkInit; genres: string[]; author: string }) {
  const [title, setTitle] = useState(work?.title ?? "");
  const [tagline, setTagline] = useState(work?.tagline ?? "");
  const [day, setDay] = useState(work?.serial_day ?? "");
  const [done, setDone] = useState(work?.status === "completed");
  const [cover, setCover] = useState(work?.cover ?? "");
  const [files, setFiles] = useState<{ full: Blob; thumb: Blob } | null>(null);
  const [note, setNote] = useState("");
  const options = Array.from(new Set([...genres, ...(work?.genres ?? [])]));

  const pick = async (f?: File) => {
    if (!f) return;
    setNote("그림을 줄이고 있어요…");
    try {
      const [full, thumb] = await Promise.all([compressToWebp(f, 1600, 0.82), compressToWebp(f, 480, 0.8)]);
      if (full.size > 1024 * 1024) throw new Error("줄여도 1MB가 넘어요. 더 작은 그림을 골라 주세요.");
      setFiles({ full, thumb });
      setCover(URL.createObjectURL(full));
      setNote("");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "그림을 읽지 못했어요. 다른 파일을 골라 주세요.");
    }
  };
  const act = (p: WorkState, fd: FormData) => {
    if (files) {
      fd.set("full", new File([files.full], "full.webp", { type: "image/webp" }));
      fd.set("thumb", new File([files.thumb], "thumb.webp", { type: "image/webp" }));
    }
    return saveWork(p, fd);
  };
  const line = done ? "완결" : day ? `매주 ${DAY_LABEL[day]}요일` : "연재 중";

  return (
    <MkForm action={act} hidden={work ? { id: work.id } : undefined} className="two st-form">
      <section className="card c st-pad" style={{ gap: 24 }}>
        <div><label className="lb" htmlFor="w-t">작품 제목</label><input className="st-title serif" id="w-t" name="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} required placeholder="제목을 적어 주세요" aria-describedby="w-tn" /><p className="hint" id="w-tn">{title.length}/60{title.length >= 60 && <b style={{ color: "#c83a3a" }}> · 제목은 60자까지 쓸 수 있어요</b>}</p></div>
        <div>
          <p className="lb">표지</p>
          <label className={`st-cover ${cover ? "" : "none"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {cover && <img src={cover} alt="고른 표지" />}
            <span className="btnq"><svg className="sv" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-9 8" /></svg>{cover ? "표지 바꾸기" : "표지 고르기"}</span>
            <input type="file" accept="image/*" aria-label="표지 고르기" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {note && <p className="hint" role="status">{note}</p>}
        </div>
        <div><label className="lb" htmlFor="w-l">한 줄 소개</label><input className="in" id="w-l" name="tagline" value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={100} /></div>
        <div><label className="lb" htmlFor="w-s">전체 줄거리</label><textarea className="in" id="w-s" name="synopsis" rows={5} maxLength={3000} defaultValue={work?.synopsis} /></div>
        <div className="half" style={{ gap: 24 }}>
          <fieldset><legend className="lb">장르</legend>
            {options.length ? <div className="f w" style={{ gap: 8 }}>{options.map((x) => <label key={x} className="st-chip"><input type="checkbox" name="genre" value={x} defaultChecked={work?.genres.includes(x)} />{x}</label>)}</div> : <input className="in" name="genres" aria-label="장르" placeholder="쉼표로 나눠 적어 주세요" />}
          </fieldset>
          <fieldset><legend className="lb">연재 요일</legend>
            <div className="f w" style={{ gap: 6 }}>{DAYS.map((d) => <label key={d} className="st-day"><input type="checkbox" checked={!done && day === d} onChange={() => { setDay(day === d ? "" : d); setDone(false); }} aria-label={`${DAY_LABEL[d]}요일`} />{DAY_LABEL[d]}</label>)}</div>
            <input type="hidden" name="serial_day" value={done ? "" : day} />
            <input type="hidden" name="status" value={done ? "completed" : "serializing"} />
            {work && <label className="f ac sm" style={{ gap: 8, minHeight: 44 }}><input type="checkbox" checked={done} onChange={(e) => setDone(e.target.checked)} />연재를 마쳤어요</label>}
          </fieldset>
        </div>
      </section>
      <aside className="c" style={{ gap: 20 }}>
        <div className="card" style={{ overflow: "hidden" }}>
          <p className="k" style={{ padding: "18px 22px 12px" }}>독자에게는 이렇게 보여요</p>
          <div className="st-prev">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {cover && <img src={cover} alt="" />}
            <div><b className="serif">{title || "작품 제목"}</b>{tagline && <p>{tagline}</p>}<p className="sm">{author} · {line}</p></div>
          </div>
        </div>
        {work ? <button className="btnp st-big" name="do" value="save">고친 것 저장하기</button> : <><button className="btnp st-big" name="do" value="next">1화 올리러 가기</button><button className="btnq" name="do" value="save">임시저장</button></>}
      </aside>
    </MkForm>
  );
}
