"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { uploadStoryCover } from "@/app/actions/story-cover";
import { distribute } from "@/lib/marketing/distribute";
import { CHANNELS } from "@/lib/marketing/types";
import { isUuid } from "@/lib/stories";
import { checkParagraphs, parseEpisode, parseWork, splitParagraphs, type Errors } from "@/lib/stories-admin";
import { studioDbError, studioGate, type StudioGate } from "@/lib/studio";

// 창작자가 자기 작품과 회차를 직접 올리고 고치는 서버 동작. 맨 위에서 studioGate()로 로그인·이메일 확인·공인 여부를 다시 보고,
// 내 작품인지·운영자의 승인을 받았는지는 DB 규칙(0060)이 막는다. 서버 전용 열쇠는 쓰지 않는다.
export type WorkState = { ok?: boolean; message?: string; errors?: Errors; id?: string; no?: number };

const s = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");
const refresh = (id: string) => {
  revalidatePath("/studio", "layout");
  revalidatePath("/stories");
  revalidatePath(`/stories/${id}`, "layout");
};

// 새 작품 만들기와 소개 고치기. 시안의 칸만 보낸다(시대·티저처럼 아클링스가 정해 둔 값은 건드리지 않는다)
export async function saveWork(_p: WorkState, fd: FormData): Promise<WorkState> {
  const g = await studioGate();
  if ("error" in g) return { message: g.error };
  const id = s(fd, "id");
  if (id && !isUuid(id)) return { message: "작품을 찾지 못했어요." };
  const parsed = parseWork(fd);
  const tagline = s(fd, "tagline").trim();
  const errors: Errors = { ...parsed.errors };
  if (Array.from(tagline).length > 100 || /[\u0001-\u001f\u007f<>]/.test(tagline)) errors.tagline = "한 줄 소개는 100자 안으로, < > 없이 적어 주세요.";
  if (!parsed.value || Object.keys(errors).length) return { errors, message: "빨간 글자가 있는 칸을 고쳐 주세요." };
  const { title, synopsis, status, serial_day, genres } = parsed.value;
  const row = { title, tagline, synopsis, status, serial_day, genres };
  const r = id
    ? await g.sb.from("story_works").update(row).eq("id", id).eq("author_id", g.userId).select("id")
    : await g.sb.from("story_works").insert({ ...row, author_id: g.userId }).select("id");
  if (r.error) return { message: studioDbError(r.error.message) };
  const work = r.data?.[0]?.id as string | undefined;
  if (!work) return { message: "작품을 찾지 못했어요." };
  let cover = "";
  if (fd.get("full") instanceof File && (fd.get("full") as File).size > 0) {
    fd.set("work_id", work);
    const c = await uploadStoryCover({}, fd);
    if (!c.ok) cover = c.message ?? "표지를 올리지 못했어요.";
  }
  refresh(work);
  if (cover && id) return { message: `소개는 저장했어요. ${cover}` };
  if (cover) redirect(`/studio/works/${work}?cover=fail`);
  // 「새 작품」 화면을 남기지 않는다. 1화를 쓰다가 뒤로 가면 작품 화면이 나와야 한다
  if (s(fd, "do") === "next") redirect(`/studio/works/${work}/episode`, RedirectType.replace);
  if (!id) redirect(`/studio?work=${work}&made=1`);
  return { ok: true, message: "저장했어요." };
}

// 작품 공개. 운영자의 승인을 받지 않은 작품은 신청으로 남고, 운영자 계정의 자기 작품은 바로 공개된다
async function openOrAsk(g: StudioGate, id: string): Promise<{ error: string } | { opened: boolean }> {
  const admin = await g.sb.rpc("app_is_admin");
  const cur = await g.sb.from("story_works").select("open_approved_at").eq("id", id).eq("author_id", g.userId).limit(1);
  if (cur.error) return { error: studioDbError(cur.error.message) };
  if (!cur.data?.length) return { error: "작품을 찾지 못했어요." };
  const direct = admin.data === true || !!cur.data[0].open_approved_at;
  const r = await g.sb.from("story_works").update(direct ? { is_published: true } : { review_requested_at: new Date().toISOString() }).eq("id", id).eq("author_id", g.userId);
  return r.error ? { error: studioDbError(r.error.message) } : { opened: direct };
}

export async function setWorkOpen(_p: WorkState, fd: FormData): Promise<WorkState> {
  const g = await studioGate();
  if ("error" in g) return { message: g.error };
  const id = s(fd, "id");
  const act = s(fd, "do");
  if (!isUuid(id)) return { message: "작품을 찾지 못했어요." };
  if (act === "hide" || act === "cancel") {
    const r = await g.sb.from("story_works").update(act === "hide" ? { is_published: false } : { review_requested_at: null }).eq("id", id).eq("author_id", g.userId);
    if (r.error) return { message: studioDbError(r.error.message) };
    refresh(id);
    return { ok: true, message: act === "hide" ? "작품을 숨겼어요. 언제든 다시 열 수 있어요." : "신청을 거뒀어요." };
  }
  const r = await openOrAsk(g, id);
  if ("error" in r) return { message: r.error };
  refresh(id);
  return { ok: true, message: r.opened ? "작품을 공개했어요. 이제 누구나 볼 수 있어요." : "작품 공개를 신청했어요. 결과는 알림으로 알려 드려요." };
}

// 회차 저장. do = draft(임시저장) | publish(승인 신청, 공개된 회차면 고친 글의 승인 신청) | hide(비공개로) | cancel(신청 거두기)
export async function saveStudioEpisode(_p: WorkState, fd: FormData): Promise<WorkState> {
  const g = await studioGate();
  if ("error" in g) return { message: g.error };
  const work = s(fd, "work_id");
  const id = s(fd, "episode_id");
  const act = s(fd, "do");
  if (!isUuid(work) || (id && !isUuid(id))) return { message: "회차를 찾지 못했어요." };

  if (act === "hide") {
    const r = await g.sb.from("story_episodes").update({ is_published: false }).eq("id", id).eq("work_id", work).select("id");
    if (r.error) return { message: studioDbError(r.error.message) };
    if (!r.data?.length) return { message: "회차를 찾지 못했어요." };
    refresh(work);
    return { ok: true, message: "비공개로 바꿨어요. 독자에게 안 보여요." };
  }

  if (act === "cancel") {
    const r = await g.sb.rpc("story_cancel_review", { p_episode: id });
    if (r.error) return { message: studioDbError(r.error.message) };
    refresh(work);
    return { ok: true, message: "신청을 거뒀어요." };
  }

  const admin = (await g.sb.rpc("app_is_admin")).data === true;
  let no = 1;
  let live = false;
  if (id) {
    const cur = await g.sb.from("story_episodes").select("episode_no, is_published").eq("id", id).eq("work_id", work).limit(1);
    if (cur.error) return { message: studioDbError(cur.error.message) };
    if (!cur.data?.length) return { message: "회차를 찾지 못했어요." };
    no = cur.data[0].episode_no as number;
    live = cur.data[0].is_published as boolean;
  } else {
    const last = await g.sb.from("story_episodes").select("episode_no").eq("work_id", work).order("episode_no", { ascending: false }).limit(1);
    if (last.error) return { message: studioDbError(last.error.message) };
    no = ((last.data?.[0]?.episode_no as number | undefined) ?? 0) + 1;
  }
  fd.set("episode_no", String(no));
  if (!s(fd, "title").trim() && act === "draft") fd.set("title", `${no}화`);
  const parsed = parseEpisode(fd);
  const list = splitParagraphs(s(fd, "body"));
  const errors: Errors = { ...parsed.errors };
  if (/[<>]/.test(s(fd, "title"))) errors.title = "< > 기호는 쓸 수 없어요. 지우고 다시 저장해 주세요.";
  const bad = list.length || act === "publish" || live ? checkParagraphs(list) : null;
  if (bad) errors.body = /[<>]/.test(s(fd, "body")) ? `${list.findIndex((p) => /[<>]/.test(p)) + 1}번째 문단에 < > 기호가 있어요. < > 기호는 쓸 수 없어요.` : bad.replace("문단을 한 개 이상", "본문을");
  if (!parsed.value || Object.keys(errors).length) return { errors, message: "빨간 글자가 있는 칸을 고쳐 주세요." };

  // 공개된 회차는 고친 글을 따로 두고 승인을 받은 뒤에 바꾼다. 그동안 독자는 전에 승인한 글을 본다(운영자의 자기 작품은 바로 바뀐다)
  if (live && !admin) {
    const r = await g.sb.rpc("story_submit_edit", { p_episode: id, p_title: parsed.value.title, p_access: parsed.value.access, p_paragraphs: list });
    if (r.error) return { message: studioDbError(r.error.message) };
    refresh(work);
    return { ok: true, message: "고친 글의 승인을 신청했어요. 승인되면 독자에게 보여요." };
  }

  // 회차 소개(intro)는 이 화면에 칸이 없어 보내지 않는다(적어 둔 값이 지워지지 않게)
  const row = { title: parsed.value.title, access: parsed.value.access };
  const r = id
    ? await g.sb.from("story_episodes").update(row).eq("id", id).select("id, is_published")
    : await g.sb.from("story_episodes").insert({ ...row, work_id: work, episode_no: no, is_published: false }).select("id, is_published");
  if (r.error) return { message: studioDbError(r.error.message) };
  const ep = r.data?.[0] as { id: string; is_published: boolean } | undefined;
  if (!ep) return { message: "회차를 찾지 못했어요." };
  // 새 회차인데 본문 저장이 실패해도, 다시 누를 때 같은 회차가 한 번 더 생기지 않게 회차 화면으로 보낸다
  const stop = (m: string): WorkState => {
    if (!id) redirect(`/studio/works/${work}/episode?ep=${ep.id}&body=fail`);
    return { message: m };
  };
  if (list.length) {
    const up = await g.sb.from("story_paragraphs").upsert(list.map((body, i) => ({ episode_id: ep.id, paragraph_no: i + 1, body })), { onConflict: "episode_id,paragraph_no" });
    if (up.error) return stop(studioDbError(up.error.message));
  }
  const cutOff = await g.sb.from("story_paragraphs").delete().eq("episode_id", ep.id).gt("paragraph_no", list.length); // 글을 줄이면 남는 뒷부분을 지운다
  if (cutOff.error) return stop(studioDbError(cutOff.error.message));

  if (id) await g.sb.from("story_episode_edits").delete().eq("episode_id", id); // 숨긴 회차를 바로 고쳤으면, 전에 고쳐 둔 글은 이 글로 바뀐 것이다

  if (act !== "publish") {
    refresh(work);
    return { ok: true, id: ep.id, no, message: ep.is_published ? "고친 것을 저장했어요. 독자에게 바로 보여요." : "임시저장했어요." };
  }

  // 승인 신청. 작품이 아직 승인 전이면 작품도 함께 신청된다(0060 story_request_review)
  const p = await g.sb.rpc("story_request_review", { p_episode: ep.id });
  if (p.error) return stop(studioDbError(p.error.message));
  const channels = CHANNELS.filter((c) => fd.getAll("channel").includes(c));
  // 이미 있는 채널 글(창작자가 고쳐 둔 글)은 덮어쓰지 않는다. 새로 만드는 일은 배포함에서 물어본 뒤에만 한다
  const made = channels.length ? await distribute(g, { episode: ep.id }, channels, { upto: 10, keep: true }) : null; // 각색하지 못해도 회차는 이미 저장됐고, 배포함에서 다시 각색할 수 있다
  refresh(work);
  const now = await g.sb.from("story_episodes").select("is_published").eq("id", ep.id).limit(1);
  const q = `work=${work}&ep=${ep.id}&done=${now.data?.[0]?.is_published ? "open" : "ask"}`;
  redirect(channels.length ? `/studio/outbox?${q}${made && "skipped" in made && made.skipped ? "&kept=1" : ""}` : `/studio?${q}`);
}
