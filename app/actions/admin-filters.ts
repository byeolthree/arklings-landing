"use server";

import { revalidatePath } from "next/cache";
import { audit, dbError, gate, inputError, intOr, str, type AdminState } from "@/lib/admin/gate";

// A8 필터 항목 관리(장르·시대·나라). 모든 동작이 맨 위에서 gate()로 로그인·이메일 확인·운영자 여부를 다시 확인한다.
const BAD = /[\u0001-\u001f\u007f<>]/;
const KINDS = ["genre", "era"];
const LINEAGES = ["silla", "goguryeo", "baekje", "etc"];
const REASONS: Record<string, string> = {
  login_required: "로그인이 필요해요.",
  not_admin: "운영자만 쓸 수 있어요.",
  bad_request: "이름은 1~20자이고 < > 를 쓸 수 없어요.",
  not_found: "항목을 찾지 못했어요.",
  duplicate: "같은 이름이 이미 있어요.",
};
const done = (message: string): AdminState => {
  revalidatePath("/admin/filters");
  revalidatePath("/admin/stories");
  return { ok: true, message };
};
const nameError = (n: string) => (n.length < 1 || n.length > 20 ? "이름은 1~20자로 적어 주세요." : BAD.test(n) ? "이름에 < > 나 제어 문자를 쓸 수 없어요." : null);

export async function addTaxonomy(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const kind = str(fd, "kind");
  const name = str(fd, "name").trim();
  if (!KINDS.includes(kind)) return { message: "종류가 올바르지 않아요." };
  const bad = nameError(name);
  if (bad) return inputError({ field: "name", error: bad });
  const last = await g.sb.from("taxonomy_items").select("sort_order").eq("kind", kind).order("sort_order", { ascending: false }).limit(1);
  if (last.error) return { message: dbError(last.error.message) };
  const order = ((last.data?.[0] as { sort_order: number } | undefined)?.sort_order ?? 0) + 1;
  const ins = await g.sb.from("taxonomy_items").insert({ kind, name, sort_order: order }).select("id").single();
  if (ins.error || !ins.data) return { message: dbError(ins.error?.message ?? "") };
  await audit(g, "taxonomy_items", String(ins.data.id), "create", { kind, name });
  return done(`「${name}」을(를) 더했어요. 지금부터 필터에 보여요.`);
}

// 이름·순서 저장. 이름이 바뀌면 SQL 함수가 쓰인 작품의 장르·시대도 함께 바꾸고 운영 기록도 스스로 남긴다.
export async function saveTaxonomy(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = intOr(fd, "id");
  const name = str(fd, "name").trim();
  const order = intOr(fd, "sort_order", NaN);
  if (!Number.isInteger(id) || id < 1) return { message: "항목 번호가 올바르지 않아요." };
  const bad = nameError(name);
  if (bad) return inputError({ field: "name", error: bad });
  if (!Number.isInteger(order) || order < 0 || order > 9999) return inputError({ field: "sort_order", error: "순서는 0~9999 사이 정수로 적어 주세요." });
  const cur = await g.sb.from("taxonomy_items").select("name, sort_order").eq("id", id).limit(1);
  const row = cur.data?.[0] as { name: string; sort_order: number } | undefined;
  if (cur.error || !row) return { message: "항목을 찾지 못했어요." };
  let works = 0;
  if (row.name !== name) {
    const r = await g.sb.rpc("admin_rename_taxonomy_item", { p_id: id, p_new_name: name });
    if (r.error) return { message: dbError(r.error.message) };
    const j = r.data as { ok: boolean; reason?: string; works?: number };
    if (!j?.ok) return { message: REASONS[j?.reason ?? ""] ?? "이름을 바꾸지 못했어요." };
    works = j.works ?? 0;
  }
  if (row.sort_order !== order) {
    const up = await g.sb.from("taxonomy_items").update({ sort_order: order }).eq("id", id).select("id");
    if (up.error) return { message: dbError(up.error.message) };
    await audit(g, "taxonomy_items", String(id), "update", { sort_order: order });
  }
  return done(works > 0 ? `저장했어요. 쓰인 작품 ${works}개의 이름도 함께 바뀌었어요.` : "저장했어요.");
}

export async function setTaxonomyActive(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = intOr(fd, "id");
  const on = str(fd, "active") === "1";
  const up = await g.sb.from("taxonomy_items").update({ is_active: on }).eq("id", id).select("id");
  if (up.error) return { message: dbError(up.error.message) };
  if (!up.data?.length) return { message: "항목을 찾지 못했어요." };
  await audit(g, "taxonomy_items", String(id), on ? "update" : "hide", { is_active: on });
  return done(on ? "다시 켰어요." : "숨겼어요. 앱 필터에서 빠져요.");
}

// 숨긴 항목만 지운다. 작품이 쓰고 있으면 막는다(작품에는 이름이 글자로 들어 있어서 지우면 이름만 남는다).
export async function deleteTaxonomy(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = intOr(fd, "id");
  const cur = await g.sb.from("taxonomy_items").select("kind, name, is_active").eq("id", id).limit(1);
  const row = cur.data?.[0] as { kind: string; name: string; is_active: boolean } | undefined;
  if (cur.error || !row) return { message: "항목을 찾지 못했어요." };
  if (row.is_active) return { message: "먼저 숨기고 나서 지울 수 있어요." };
  const used = row.kind === "genre"
    ? await g.sb.from("story_works").select("id", { count: "exact", head: true }).contains("genres", [row.name])
    : await g.sb.from("story_works").select("id", { count: "exact", head: true }).eq("era", row.name);
  if (used.error) return { message: dbError(used.error.message) };
  if ((used.count ?? 0) > 0) return { message: `작품 ${used.count}개가 쓰고 있어서 지울 수 없어요. 숨기기만 해 두세요.` };
  const del = await g.sb.from("taxonomy_items").delete().eq("id", id).select("id");
  if (del.error) return { message: dbError(del.error.message) };
  await audit(g, "taxonomy_items", String(id), "delete", { kind: row.kind, name: row.name });
  return done(row.kind === "genre" ? "장르를 지웠어요." : "시대를 지웠어요.");
}

function nationFields(fd: FormData): { value?: { name: string; lineage: string; tag_color: string | null; sort_order: number }; error?: string; field?: string } {
  const name = str(fd, "name").trim();
  const lineage = str(fd, "lineage");
  const color = str(fd, "tag_color").trim();
  const order = intOr(fd, "sort_order", NaN);
  const bad = nameError(name);
  if (bad) return { field: "name", error: bad };
  if (!LINEAGES.includes(lineage)) return { field: "lineage", error: "계열을 골라 주세요." };
  if (color && !/^#[0-9A-Fa-f]{6}$/.test(color)) return { field: "tag_color", error: "태그 색은 #A61E5C 같은 형식으로 적어 주세요." };
  if (!Number.isInteger(order) || order < 0 || order > 9999) return { field: "sort_order", error: "순서는 0~9999 사이 정수로 적어 주세요." };
  return { value: { name, lineage, tag_color: color || null, sort_order: order } };
}

export async function addNation(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const code = str(fd, "code").trim();
  if (!/^[a-z][a-z0-9_]{1,19}$/.test(code)) return inputError({ field: "code", error: "코드는 영문 소문자로 시작하는 2~20자(영문·숫자·_)예요. 만든 뒤에는 바꿀 수 없어요." });
  const f = nationFields(fd);
  if (!f.value) return inputError(f);
  const ins = await g.sb.from("nations").insert({ code, ...f.value }).select("id").single();
  if (ins.error || !ins.data) return { message: dbError(ins.error?.message ?? "") };
  await audit(g, "nations", String(ins.data.id), "create", { code, ...f.value });
  return done(`나라 「${f.value.name}」을(를) 더했어요.`);
}

// 나라 이름을 바꾸면 쓰인 곳은 나라 번호로 이어져 있어서 태그도 함께 바뀐다(백제국→십제국도 여기서 바꾼다).
export async function saveNation(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = intOr(fd, "id");
  const f = nationFields(fd);
  if (!f.value) return inputError(f);
  const up = await g.sb.from("nations").update(f.value).eq("id", id).select("id");
  if (up.error) return { message: dbError(up.error.message) };
  if (!up.data?.length) return { message: "나라를 찾지 못했어요." };
  await audit(g, "nations", String(id), "update", f.value);
  return done("저장했어요.");
}

export async function setNationActive(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = intOr(fd, "id");
  const on = str(fd, "active") === "1";
  const up = await g.sb.from("nations").update({ is_active: on }).eq("id", id).select("id");
  if (up.error) return { message: dbError(up.error.message) };
  if (!up.data?.length) return { message: "나라를 찾지 못했어요." };
  await audit(g, "nations", String(id), on ? "update" : "hide", { is_active: on });
  return done(on ? "다시 켰어요." : "숨겼어요.");
}

// 숨긴 나라만 지운다. 작품·프로필·글이 쓰고 있으면 DB의 외래키가 막는다.
export async function deleteNation(_p: AdminState, fd: FormData): Promise<AdminState> {
  const g = await gate();
  if ("error" in g) return { message: g.error };
  const id = intOr(fd, "id");
  const cur = await g.sb.from("nations").select("name, is_active").eq("id", id).limit(1);
  const row = cur.data?.[0] as { name: string; is_active: boolean } | undefined;
  if (cur.error || !row) return { message: "나라를 찾지 못했어요." };
  if (row.is_active) return { message: "먼저 숨기고 나서 지울 수 있어요." };
  const del = await g.sb.from("nations").delete().eq("id", id).select("id");
  if (del.error) return { message: dbError(del.error.message) };
  await audit(g, "nations", String(id), "delete", { name: row.name });
  return done("나라를 지웠어요.");
}
