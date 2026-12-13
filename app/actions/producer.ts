"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser, isConfirmed, CONFIRM_FIRST_MESSAGE } from "@/lib/auth";
import { createAuthClient } from "@/lib/supabase/server";

// 프로듀서 프로필 만들기·고치기(producer_profiles: 닉네임·소속 나라). 맨 위에서 로그인·이메일 확인을 다시 하고, 로그인한 본인 연결로 실행한다.
// 서버 전용 열쇠는 쓰지 않는다. 최종 규칙(닉네임 2~12자, 중복 불가)은 DB가 막는다.
export type ProducerState = { message?: string };

export async function saveProducerProfile(_p: ProducerState, fd: FormData): Promise<ProducerState> {
  const user = await getCurrentUser();
  if (!user) return { message: "로그인이 필요해요." };
  if (!isConfirmed(user)) return { message: CONFIRM_FIRST_MESSAGE };

  const nickname = String(fd.get("nickname") ?? "").trim();
  const nationId = Number(fd.get("nation_id"));
  if (nickname.length < 2 || nickname.length > 12) return { message: "닉네임은 2~12자로 적어 주세요." };
  if (/[\u0000-\u001f<>]/.test(nickname)) return { message: "닉네임에 < > 기호와 제어 문자는 쓸 수 없어요." };
  if (!Number.isInteger(nationId) || nationId < 1) return { message: "소속 나라를 골라 주세요." };

  const sb = await createAuthClient();
  const nat = await sb.from("nations").select("id").eq("id", nationId).limit(1);
  if (!nat.data?.length) return { message: "고른 나라를 찾지 못했어요." };
  const mine = await sb.from("producer_profiles").select("user_id").eq("user_id", user.id).limit(1);
  const res = mine.data?.length
    ? await sb.from("producer_profiles").update({ nickname, nation_id: nationId }).eq("user_id", user.id)
    : await sb.from("producer_profiles").insert({ user_id: user.id, nickname, nation_id: nationId });
  if (res.error) {
    const m = res.error.message;
    if (res.error.code === "23505" || m.includes("duplicate")) return { message: "이미 쓰고 있는 닉네임이에요. 다른 닉네임을 적어 주세요." };
    if (m.includes("row-level security")) return { message: "프로필을 저장할 권한이 없어요. 이메일 확인이 끝났는지 확인해 주세요." };
    return { message: "프로필을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요." };
  }
  revalidatePath("/producers");
  revalidatePath("/kingdom");
  redirect("/producers");
}
