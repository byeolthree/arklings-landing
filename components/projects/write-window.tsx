"use client";

import { useEffect, useRef, useState } from "react";
import { Icon, MediaView } from "./parts";
import { MEDIA_MAX_BYTES, mediaExt, NOTE_MAX } from "@/lib/project-rules";
import type { Media, ProjectRecord } from "./types";

// 「수정」을 누르면 뜨는 창. 내 기록에 특이사항이나 성과를 적고 이미지·영상을 붙인다.
export function WriteWindow({ record, onClose, onPost }: { record: ProjectRecord; onClose: () => void; onPost: (v: { text: string; media?: Media; file?: File }) => Promise<string | null> }) {
  const box = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(record.text ?? "");
  const [media, setMedia] = useState<Media | undefined>(record.media);
  const [file, setFile] = useState<File>();
  const [wrong, setWrong] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const d = box.current;
    d?.showModal();
    area.current?.focus(); // 창을 띄우면 첫 단추(취소)에 커서가 가므로 글 칸으로 옮긴다
    return () => d?.close();
  }, []);

  const pick = (f: File | undefined) => {
    if (!f) return;
    const kind = f.type.startsWith("video/") ? "video" : f.type.startsWith("image/") ? "image" : null;
    const why = !kind || (kind === "video" && !mediaExt(f.type)) ? "이미지나 MP4·WEBM·MOV 영상만 붙일 수 있어요." : kind === "video" && f.size > MEDIA_MAX_BYTES ? "영상은 30MB까지 붙일 수 있어요." : "";
    setWrong(why);
    if (why || !kind) return;
    setFile(f);
    setMedia({ kind, url: URL.createObjectURL(f), alt: f.name });
  };
  const body = text.trim();
  const post = async () => {
    if (!body || busy) return;
    setBusy(true);
    setWrong("");
    const why = await onPost({ text: body, media, file });
    if (why === null) return; // 올라가면 창이 닫힌다
    setBusy(false);
    setWrong(why);
  };

  return (
    <dialog ref={box} className="pj-win" aria-label="기록 수정" onCancel={(e) => { if (e.target !== e.currentTarget) return; /* 파일 고르기를 취소한 것 */ e.preventDefault(); if (!busy) onClose(); }}>
      <form onSubmit={(e) => { e.preventDefault(); void post(); }}>
        <div className="pj-win-top">
          <p>
            <b className="st">{record.stage}</b>
            <b className="ln">{record.line}</b>
            <span>· {record.date}</span>
          </p>
          <button type="button" className="pj-btng gray" disabled={busy} onClick={onClose}>취소</button>
          <button type="submit" className="pj-btn" disabled={!body || busy}>{busy ? "올리는 중" : "올리기"}</button>
        </div>
        {wrong && <p role="alert" className="pj-win-bad">{wrong}</p>}
        <textarea ref={area} aria-label="내용" maxLength={NOTE_MAX} value={text} onChange={(e) => setText(e.target.value)} />
        <label className="pj-drop">
          <Icon name="image" size={28} />
          <span>가시적인 성과가 있다면 AI에 데이터 시각화를 요청해서 첨부해주세요</span>
          {media && <MediaView media={media} />}
          {/* 파일 칸이 이 자리를 모두 덮고 있어 누르는 것과 끌어다 놓는 것이 모두 된다 */}
          <input type="file" aria-label="이미지·영상 고르기" accept="image/*,video/mp4,video/webm,video/quicktime" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
      </form>
    </dialog>
  );
}
