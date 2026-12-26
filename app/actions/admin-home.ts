"use server";

import { revalidatePath } from "next/cache";
import { audit, dbError, gate, inputError, str, type AdminState } from "@/lib/admin/gate";
import { BANNER_KINDS, parseBanner, parseOrder, RESUME_TEXT_KEY, type BannerKind } from "@/lib/admin/home";
import { bannerImageExt, HOME_BANNER_BUCKET, HOME_VIDEO_BUCKET, homeVideoName, homeVideoUrl, MAX_BANNER_BYTES } from "@/lib/story-files";

// A2 홈 화면 관리. 모든 동작이 맨 위에서 gate()로 로그인·이메일 확인·운영자 여부를 다시 확인한다.
// 서버 전용 열쇠는 쓰지 않는다(로그인한 운영자 본인 연결 + RLS + 보관함 규칙 0051).
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const done = (message: string): AdminState => {
  revalidatePath("/admin/home");
  return { ok: true, message };
};

// 올린 그림 파일을 검사한다: 2MB 이하, 머리글자로 webp·jpeg·png 확인.
async function readImage(fd: FormData): Promise<{ none: true } | { bytes: Uint8Array; ext: "webp" | "jpg" | "png" } | { error: string }> {
  const f = fd.get("image");
  if (!(f instanceof File) || f.size === 0) return { none: true };
  if (f.size > MAX_BANNER_BYTES) return { error: "그림은 2MB 이하로 올려 주세요." };
  const bytes = new Uint8Array(await f.arrayBuffer());
  const ext = bannerImageExt(bytes);
  if (!ext) return { error: "그림은 webp·jpeg·png만 올릴 수 있어요." };
  return { bytes, ext };
}
const MIME = { webp: "image/webp", jpg: "image/jpeg", png: "image/png" } as const;

// 영상은 4.5MB 요청 한도 때문에 브라우저가 보관함에 직접 올린다. 여기서는 운영자 확인 뒤 1회용 올리기 자리만 만든다.
export async function prepareHomeVideo(): Promise<{ path: string; token: string; url: string } | { error: string }> {
  const g = await gate();
  if ("error" in g) return { error: g.error };
  const path = `${crypto.randomUUID()}.mp4`;
  const r = await g.sb.storage.from(HOME_VIDEO_BUCKET).createSignedUploadUrl(path);
  if (r.error || !r.data) return { error: "영상을 올릴 자리를 만들지 못했어요. 보관함(0057 SQL)이 실행됐는지 확인해 주세요." };
  return { path, token: r.data.token, url: homeVideoUrl(path) };
}

export async function saveBanner(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  if (id && !UUID.test(id)) return { message: "배너 번호가 올바르지 않아요." };
  const parsed = parseBanner((k) => str(fd, k));
  if (!parsed.value) return inputError(parsed);
  const v = parsed.value;
  const img = await readImage(fd);
  if ("error" in img) return inputError({ field: "image", error: img.error });

  let oldImage: string | null = null;
  let oldVideo: string | null = null;
  let kindSame = true;
  if (id) {
    const cur = await g.sb.from("home_banners").select("image_path, video_path, kind").eq("id", id).limit(1);
    const row = cur.data?.[0] as { image_path: string | null; video_path: string | null; kind: BannerKind } | undefined;
    if (cur.error || !row) return { message: "배너를 찾지 못했어요." };
    oldImage = row.image_path;
    oldVideo = homeVideoName(row.video_path);
    // 종류를 바꿀 수 있는 것은 공지↔이벤트뿐이다(칸 구성이 다른 종류로는 못 바꾼다)
    const bannerKinds = ["notice", "event"];
    kindSame = row.kind === v.kind || (bannerKinds.includes(row.kind) && bannerKinds.includes(v.kind));
  }
  if (!kindSame) return { message: "종류는 공지와 이벤트끼리만 바꿀 수 있어요." };

  let newImage: string | null = null;
  if ("bytes" in img) {
    newImage = `${crypto.randomUUID()}.${img.ext}`;
    const up = await g.sb.storage.from(HOME_BANNER_BUCKET).upload(newImage, img.bytes, { contentType: MIME[img.ext], upsert: false });
    if (up.error) return { message: "그림을 올리지 못했어요. 보관함(0051 SQL)이 실행됐는지 확인해 주세요." };
  }
  const removeOld = str(fd, "remove_image") === "1";
  const imagePath = newImage ?? (removeOld ? null : oldImage);
  const row = { ...v, interview: v.interview, image_path: imagePath };
  const fail = async (msg: string) => {
    if (newImage) await g.sb.storage.from(HOME_BANNER_BUCKET).remove([newImage]);
    return { message: msg } as AdminState;
  };

  let savedId = id;
  if (id) {
    const up = await g.sb.from("home_banners").update(row).eq("id", id).select("id");
    if (up.error) return fail(dbError(up.error.message));
    if (!up.data?.length) return fail("배너를 찾지 못했어요.");
  } else {
    const last = await g.sb.from("home_banners").select("sort_order").eq("kind", v.kind).order("sort_order", { ascending: false }).limit(1);
    if (last.error) return fail(dbError(last.error.message));
    const order = ((last.data?.[0] as { sort_order: number } | undefined)?.sort_order ?? 0) + 1;
    const ins = await g.sb.from("home_banners").insert({ ...row, sort_order: order, created_by: g.userId }).select("id").single();
    if (ins.error || !ins.data) return fail(dbError(ins.error?.message ?? ""));
    savedId = String(ins.data.id);
  }
  if (oldImage && oldImage !== imagePath) await g.sb.storage.from(HOME_BANNER_BUCKET).remove([oldImage]);
  if (oldVideo && oldVideo !== homeVideoName(v.video_path)) await g.sb.storage.from(HOME_VIDEO_BUCKET).remove([oldVideo]);
  await audit(g, "home_banners", savedId, id ? "update" : "create", { kind: v.kind, title: v.title });
  return done(id ? "저장했어요." : "배너를 더했어요. 처음에는 숨김 상태예요. 목록에서 「게시」를 눌러야 앱에 나와요.");
}

export async function setBannerPublished(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  if (!UUID.test(id)) return { message: "배너 번호가 올바르지 않아요." };
  const on = str(fd, "publish") === "1";
  const up = await g.sb.from("home_banners").update({ is_published: on }).eq("id", id).select("id");
  if (up.error) return { message: dbError(up.error.message) };
  if (!up.data?.length) return { message: "배너를 찾지 못했어요." };
  await audit(g, "home_banners", id, on ? "publish" : "hide", { is_published: on });
  return done(on ? "게시했어요. 노출 기간 안이면 앱에 나와요." : "숨겼어요. 앱에서 빠져요.");
}

// 숨긴 것만 지운다. 그림 파일도 함께 지운다.
export async function deleteBanner(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = str(fd, "id");
  if (!UUID.test(id)) return { message: "배너 번호가 올바르지 않아요." };
  const cur = await g.sb.from("home_banners").select("is_published, image_path, video_path, title, kind").eq("id", id).limit(1);
  const row = cur.data?.[0] as { is_published: boolean; image_path: string | null; video_path: string | null; title: string; kind: string } | undefined;
  if (cur.error || !row) return { message: "배너를 찾지 못했어요." };
  if (row.is_published) return { message: "먼저 숨기고 나서 지울 수 있어요." };
  const del = await g.sb.from("home_banners").delete().eq("id", id).select("id");
  if (del.error) return { message: dbError(del.error.message) };
  if (row.image_path) await g.sb.storage.from(HOME_BANNER_BUCKET).remove([row.image_path]);
  const video = homeVideoName(row.video_path);
  if (video) await g.sb.storage.from(HOME_VIDEO_BUCKET).remove([video]);
  await audit(g, "home_banners", id, "delete", { kind: row.kind, title: row.title });
  return done("배너를 지웠어요.");
}

// 끌어서 바꾼 순서를 저장한다. ids는 같은 탭 안 배너 번호를 위에서부터 쉼표로 이은 것.
export async function reorderBanners(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const kinds = str(fd, "kinds").split(",").filter((k): k is BannerKind => (BANNER_KINDS as readonly string[]).includes(k));
  const ids = parseOrder(str(fd, "ids"));
  if (!kinds.length || !ids) return { message: "순서 값이 올바르지 않아요." };
  const have = await g.sb.from("home_banners").select("id").in("kind", kinds).in("id", ids);
  if (have.error) return { message: dbError(have.error.message) };
  if ((have.data ?? []).length !== ids.length) return { message: "목록이 바뀌었어요. 새로고침한 뒤 다시 해 주세요." };
  for (let i = 0; i < ids.length; i++) {
    const up = await g.sb.from("home_banners").update({ sort_order: i + 1 }).eq("id", ids[i]).select("id");
    if (up.error) return { message: dbError(up.error.message) };
  }
  await audit(g, "home_banners", null, "update", { reorder: ids });
  return done("순서를 저장했어요.");
}

// 이어보기 문구(app_texts 한 줄). 앱은 key=home_resume_prompt 줄을 읽는다.
export async function saveResumeText(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const body = str(fd, "body").trim();
  if (body.length < 1 || body.length > 200 || /[\u0001-\u001f\u007f<>]/.test(body)) return inputError({ field: "body", error: "문구는 1~200자이고 < > 를 쓸 수 없어요." });
  const up = await g.sb.from("app_texts").upsert({ key: RESUME_TEXT_KEY, body, updated_by: g.userId }, { onConflict: "key" }).select("key");
  if (up.error) return { message: dbError(up.error.message) };
  await audit(g, "app_texts", RESUME_TEXT_KEY, "update", { body });
  return done("저장했어요.");
}
