// 브라우저에서 그림을 줄이고 WebP로 압축한다(올리기 전). 서버 코드에서는 부르지 않는다.
export async function compressToWebp(file: File, maxWidth: number, quality: number): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("그림 파일만 올릴 수 있어요.");
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new Error("이 그림을 읽지 못했어요. 다른 파일을 골라 주세요.");
  }
  const scale = Math.min(1, maxWidth / bmp.width);
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("이 브라우저에서는 그림을 줄일 수 없어요.");
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/webp", quality));
  if (!blob || blob.type !== "image/webp") throw new Error("이 브라우저에서는 WebP로 줄일 수 없어요. 다른 브라우저로 시도해 주세요.");
  return blob;
}
