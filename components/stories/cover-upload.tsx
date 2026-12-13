"use client";

import { useActionState, useState, useTransition } from "react";
import { removeStoryCover, uploadStoryCover, type CoverState } from "@/app/actions/story-cover";
import { compressToWebp } from "@/lib/image-compress";
import { storyCoverUrl } from "@/lib/story-files";

const btn = "inline-flex min-h-11 items-center justify-center rounded-lg bg-jaju px-5 text-[13px] font-bold text-white disabled:opacity-50";
const btn2 = "inline-flex min-h-11 items-center justify-center rounded-lg border-[1.5px] border-jaju px-5 text-[13px] font-bold text-jaju disabled:opacity-50";

// 작품 표지 올리기. 고른 그림을 브라우저에서 줄여(큰 그림 가로 1600px, 작은 그림 480px, WebP) 서버로 보낸다.
export function CoverUpload({ workId, coverPath }: { workId: string; coverPath: string | null }) {
  const [state, upAct, upPending] = useActionState<CoverState, FormData>(uploadStoryCover, {});
  const [rmState, rmAct, rmPending] = useActionState<CoverState, FormData>(removeStoryCover, {});
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [, start] = useTransition();
  const [preview, setPreview] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setErr("");
    setBusy(true);
    try {
      const [full, thumb] = await Promise.all([compressToWebp(f, 1600, 0.82), compressToWebp(f, 480, 0.8)]);
      if (full.size > 1024 * 1024) throw new Error("압축해도 1MB가 넘어요. 더 작은 그림을 골라 주세요.");
      setPreview(URL.createObjectURL(thumb));
      const fd = new FormData();
      fd.set("work_id", workId);
      fd.set("full", new File([full], "full.webp", { type: "image/webp" }));
      fd.set("thumb", new File([thumb], "thumb.webp", { type: "image/webp" }));
      start(() => upAct(fd));
    } catch (x) {
      setErr(x instanceof Error ? x.message : "그림을 줄이지 못했어요.");
    } finally {
      setBusy(false);
    }
  }
  const msg = err || state.message || rmState.message;
  const ok = !err && (state.ok || rmState.ok);
  return (
    <section className="grid gap-3 rounded-xl bg-white p-5 shadow-[0_4px_12px_rgba(0,0,0,0.08)]" aria-label="표지">
      <h3 className="text-[15px] font-bold text-title">표지</h3>
      <p className="text-[13px]">고른 그림은 올리기 전에 브라우저에서 줄이고 압축해요(큰 그림 가로 1600px, 목록용 작은 그림 480px, WebP).</p>
      {(preview || coverPath) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview ?? storyCoverUrl(coverPath!, "thumb")} alt="현재 표지 미리보기" className="aspect-video w-full max-w-[360px] rounded-lg object-cover" />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label className={`${btn} cursor-pointer`}>
          {busy || upPending ? "올리는 중…" : coverPath ? "표지 바꾸기" : "표지 올리기"}
          <input type="file" accept="image/*" className="sr-only" onChange={onFile} disabled={busy || upPending} />
        </label>
        {coverPath && (
          <form action={rmAct}>
            <input type="hidden" name="work_id" value={workId} />
            <button type="submit" className={btn2} disabled={rmPending}>표지 지우기</button>
          </form>
        )}
      </div>
      {msg && (
        <p role={ok ? "status" : "alert"} className={`text-[13px] ${ok ? "text-[#16794b]" : "text-[#c83a3a]"}`}>
          {msg}
        </p>
      )}
    </section>
  );
}
