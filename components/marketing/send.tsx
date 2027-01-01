"use client";

// 배포함에서 글 말고 파일이 함께 가는 채널: 인스타그램 카드 그림과 유튜브 영상.
import { useSyncExternalStore } from "react";
import { finishYouTube, startYouTube, uploadCard } from "@/app/actions/studio-channels";
import { cardBlobs } from "./insta-cards";

export type CardMeta = { title: string; subtitle: string; cover: string | null };
export async function uploadCards(id: string, post: CardMeta & { parts: string[]; caption: string }): Promise<string | null> {
  try {
    const blobs = await cardBlobs(post);
    for (const [n, blob] of blobs.entries()) {
      const fd = new FormData();
      fd.set("id", id);
      fd.set("n", String(n));
      fd.set("file", new File([blob], `${n + 1}.jpg`, { type: "image/jpeg" }));
      const r = await uploadCard(fd);
      if (!r.ok) return r.message ?? "카드 그림을 저장하지 못했어요.";
    }
    return null;
  } catch {
    return "카드 그림을 만들지 못했어요. 다시 눌러 주세요.";
  }
}

// 붙인 영상은 화면에만 들고 있다가 올릴 때 유튜브로 바로 보낸다
type Video = { file: File; synthetic: boolean; kids: boolean; at: string }; // at: 예약할 시각(한국 시간), 비면 바로
const videos = new Map<string, Video>();
const watchers = new Set<() => void>();
const subscribe = (f: () => void) => (watchers.add(f), () => void watchers.delete(f));
const setVideo = (id: string, v: Video) => {
  videos.set(id, v);
  watchers.forEach((f) => f());
};
export const useVideo = (id: string) => useSyncExternalStore(subscribe, () => videos.get(id) ?? null, () => null);

export function VideoAttach({ id }: { id: string }) {
  const v = useVideo(id);
  return (
    <div className="c" style={{ gap: 8 }}>
      <label className="k-video" style={{ cursor: "pointer", padding: 12, textAlign: "center", overflowWrap: "anywhere" }}>
        <input type="file" accept="video/*" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (file) setVideo(id, { file, synthetic: v?.synthetic ?? false, kids: v?.kids ?? false, at: v?.at ?? "" }); }} />
        <span>{v ? v.file.name : "영상 붙이기"}</span>
      </label>
      {v && (
        <>
          <label className="f ac sm" style={{ gap: 8, minHeight: 32 }}><input type="checkbox" checked={v.synthetic} onChange={(e) => setVideo(id, { ...v, synthetic: e.target.checked })} />실제처럼 보이는 AI 장면이 있어요</label>
          <label className="f ac sm" style={{ gap: 8, minHeight: 32 }}><input type="checkbox" checked={v.kids} onChange={(e) => setVideo(id, { ...v, kids: e.target.checked })} />아동용 영상이에요</label>
          <label className="lb" htmlFor={`${id}-at`} style={{ margin: "8px 0 0" }}>올릴 시각 (비워 두면 바로)</label>
          <input className="in" style={{ minWidth: 0 }} id={`${id}-at`} type="datetime-local" value={v.at} onChange={(e) => setVideo(id, { ...v, at: e.target.value })} />
        </>
      )}
    </div>
  );
}

export async function sendVideo(id: string): Promise<{ ok: boolean; message: string; url?: string; at?: string }> {
  const v = videos.get(id);
  if (!v) return { ok: false, message: "영상을 먼저 붙여 주세요." };
  try {
    const start = await startYouTube(id, { size: v.file.size, type: v.file.type, synthetic: v.synthetic, kids: v.kids, at: v.at });
    if (!start.ok) return { ok: false, message: start.message };
    if (!start.uploadUrl) return { ok: true, message: "지난번에 올린 영상을 확인했어요." };
    let videoId = "";
    try {
      const res = await fetch(start.uploadUrl, { method: "PUT", body: v.file, headers: { "Content-Type": v.file.type } });
      videoId = res.ok ? String(((await res.json()) as { id?: unknown }).id ?? "") : "";
    } catch {
      // 아래에서 못 올린 것으로 적는다. 다시 누르면 올라갔는지부터 확인한다
    }
    return await finishYouTube(id, videoId);
  } catch {
    return { ok: false, message: "아클링스에서 답을 받지 못했어요. 화면을 새로 열어 됐는지 확인해 주세요." };
  }
}
