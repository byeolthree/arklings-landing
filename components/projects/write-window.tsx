"use client";

import { useEffect, useRef, useState } from "react";
import { Icon, MediaView } from "./parts";
import type { Media, ProjectRecord } from "./types";

// 「수정」을 누르면 뜨는 창. 내 기록에 특이사항이나 성과를 적고 이미지·영상을 붙인다.
export function WriteWindow({ record, onClose, onPost }: { record: ProjectRecord; onClose: () => void; onPost: (v: { text: string; media?: Media }) => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(record.text ?? "");
  const [media, setMedia] = useState<Media | undefined>(record.media);
  const [wrong, setWrong] = useState(false);

  useEffect(() => {
    const d = box.current;
    d?.showModal();
    area.current?.focus(); // 창을 띄우면 첫 단추(취소)에 커서가 가므로 글 칸으로 옮긴다
    return () => d?.close();
  }, []);

  const pick = (f: File | undefined) => {
    if (!f) return;
    const kind = f.type.startsWith("video/") ? "video" : f.type.startsWith("image/") ? "image" : null;
    setWrong(!kind);
    if (kind) setMedia({ kind, url: URL.createObjectURL(f), alt: f.name });
  };
  const body = text.trim();

  return (
    <dialog ref={box} className="pj-win" aria-label="기록 수정" onCancel={(e) => { if (e.target !== e.currentTarget) return; /* 파일 고르기를 취소한 것 */ e.preventDefault(); onClose(); }}>
      <form onSubmit={(e) => { e.preventDefault(); if (body) onPost({ text: body, media }); }}>
        <div className="pj-win-top">
          <p>
            <b className="st">{record.stage}</b>
            <b className="ln">{record.line}</b>
            <span>· {record.date}</span>
          </p>
          <button type="button" className="pj-btng gray" onClick={onClose}>취소</button>
          <button type="submit" className="pj-btn" disabled={!body}>올리기</button>
        </div>
        <textarea ref={area} aria-label="내용" value={text} onChange={(e) => setText(e.target.value)} />
        <label className="pj-drop">
          <Icon name="image" size={28} />
          <span>가시적인 성과가 있다면 AI에 데이터 시각화를 요청해서 첨부해주세요</span>
          {wrong && <span role="alert" className="bad">이미지나 영상 파일만 붙일 수 있어요.</span>}
          {media && <MediaView media={media} />}
          {/* 파일 칸이 이 자리를 모두 덮고 있어 누르는 것과 끌어다 놓는 것이 모두 된다 */}
          <input type="file" aria-label="이미지·영상 고르기" accept="image/*,video/*" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
      </form>
    </dialog>
  );
}
