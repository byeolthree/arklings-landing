"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { ANON_COOKIE_DAYS } from "@/lib/measure/anon";
import { SOON_CONSENT_VERSION } from "@/lib/marketing/consent";
import { confirmMail } from "@/lib/marketing/mail";
import { signupToken, TOKEN_RE, tokenHash } from "@/lib/marketing/token";
import { ANON_COOKIE, anonFrom, mayRecord, newAnon } from "@/lib/marketing/visit";
import { isMailConfigured, sendMail } from "@/lib/mail";
import { getOrigin } from "@/lib/origin";
import { getClientKey, isRateLimited, recordAttempt } from "@/lib/ratelimit";
import { isUuid } from "@/lib/stories";
import { createAdminClient } from "@/lib/supabase/admin";
import { createAuthClient } from "@/lib/supabase/server";

// 작품 소개 페이지(/soon)의 방문자 동작. 로그인 없이 누구나 누르는 입구라 값을 모두 다시 확인한다.
export type SoonState = { ok?: boolean; on?: boolean; message?: string; errors?: Record<string, string> };
const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");
const FAIL: SoonState = { message: "저장하지 못했어요. 잠시 뒤 다시 시도해 주세요." };

// 관심 표시·답은 방문자가 직접 누른 것이라, 이 브라우저를 구분할 값이 없으면 여기서 만든다(한 사람을 한 번만 세려고).
async function visitor(): Promise<string> {
  const jar = await cookies();
  const have = anonFrom(jar.get(ANON_COOKIE)?.value);
  if (have) return have;
  const id = newAnon();
  jar.set(ANON_COOKIE, id, { path: "/", maxAge: ANON_COOKIE_DAYS * 86400, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  return id;
}

// 만든 사람과 운영자가 누른 관심은 DB가 세지 않는다(0060 mkt_set_interest). 눌러도 숫자가 그대로인 까닭을 알려 주려고 같은 기준으로 본다
async function uncounted(sb: Awaited<ReturnType<typeof createAuthClient>>, id: string): Promise<boolean> {
  const [admin, own] = await Promise.all([sb.rpc("app_is_admin"), sb.from("mkt_demands").select("id").eq("id", id).limit(1)]);
  return admin.data === true || !!own.data?.length;
}

export async function setInterest(_p: SoonState, fd: FormData): Promise<SoonState> {
  const id = str(fd, "id");
  const on = str(fd, "on") === "1";
  if (!isUuid(id)) return FAIL;
  try {
    const sb = await createAuthClient();
    const r = await sb.rpc("mkt_set_interest", { p_id: id, p_anon: await visitor(), p_on: on });
    if (r.error) return { ...FAIL, on: !on };
    if (r.data !== on) return { on: false, message: "지금은 표시를 받지 않아요." };
    return { ok: true, on, message: on ? ((await uncounted(sb, id)) ? "내가 만든 소개라 내 관심은 세지 않아요" : "관심을 표시했어요") : "관심 표시를 지웠어요" };
  } catch {
    return { ...FAIL, on: !on };
  }
}

export async function sendAnswer(_p: SoonState, fd: FormData): Promise<SoonState> {
  const id = str(fd, "id");
  const body = str(fd, "body").trim();
  if (!isUuid(id)) return FAIL;
  if (!body || Array.from(body).length > 300) return { message: "답을 300자 안으로 적어 주세요." };
  try {
    const r = await (await createAuthClient()).rpc("mkt_answer", { p_id: id, p_anon: await visitor(), p_body: body });
    if (r.error) return FAIL;
    return r.data ? { ok: true, message: "답을 보냈어요. 고마워요." } : { message: "지금은 답을 받지 않아요." };
  } catch {
    return FAIL;
  }
}

// 이미 신청한 이메일인지는 알려 주지 않는다(남의 주소가 신청돼 있는지 떠보지 못하게). 화면의 안내는 늘 같다.
const SENT: SoonState = { ok: true, message: "확인 메일을 보냈어요. 메일의 링크를 눌러야 신청이 끝나요. 이미 신청한 주소라면 메일이 다시 가지 않아요." };

export async function requestSignup(_p: SoonState, fd: FormData): Promise<SoonState> {
  const id = str(fd, "id");
  const email = str(fd, "email").trim().toLowerCase();
  if (str(fd, "extra_note")) return SENT; // 사람 눈에 안 보이는 칸을 채웠으면 봇이다
  if (!isUuid(id)) return FAIL;
  if (email.length > 254 || !/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/.test(email)) return { message: "이메일 주소를 다시 확인해 주세요. 예: name@example.com" };
  if (str(fd, "consent") !== "on") return { message: "소식을 이메일로 받는 데 동의해야 신청할 수 있어요." };
  if (!isMailConfigured()) return { message: "지금은 신청을 받지 못해요. 잠시 뒤 다시 시도해 주세요." };
  try {
    const key = `soon-${await getClientKey()}`; // 협업 신청의 횟수와 따로 센다
    if (await isRateLimited(key, { hour: 20, day: 60 })) return { message: "잠깐 사이에 신청이 많았어요. 한 시간 뒤에 다시 시도해 주세요." };
    await recordAttempt(key);
    const jar = await cookies();
    const anon = mayRecord(await headers()) ? anonFrom(jar.get(ANON_COOKIE)?.value) : null;
    const admin = createAdminClient();
    const token = signupToken(id, email);
    const r = await admin.rpc("mkt_signup_request", { p_id: id, p_email: email, p_anon: anon, p_token_hash: tokenHash(token), p_consent: SOON_CONSENT_VERSION });
    if (r.error) return FAIL;
    if (r.data === "closed") return { message: "지금은 신청을 받지 않아요." };
    if (r.data === "mail") {
      const d = await admin.from("mkt_demands").select("title").eq("id", id).limit(1);
      const title = (d.data?.[0] as { title: string } | undefined)?.title ?? "";
      const origin = await getOrigin();
      const m = await sendMail({ to: email, ...confirmMail({ title, confirm: `${origin}/soon/confirm?t=${token}`, stop: `${origin}/soon/stop?t=${token}` }) });
      if (!m.ok) return { message: "확인 메일을 보내지 못했어요. 1분 뒤 다시 시도해 주세요." };
    }
    return SENT;
  } catch {
    return FAIL;
  }
}

// 메일의 링크를 열고 버튼을 눌렀을 때. 메일 프로그램이 링크를 미리 열어 봐도 신청이 끝나거나 지워지지 않게 버튼을 거친다.
export async function finishToken(_p: SoonState, fd: FormData): Promise<SoonState> {
  const token = str(fd, "t");
  const act = str(fd, "do");
  if (!TOKEN_RE.test(token) || (act !== "confirm" && act !== "stop")) return { message: "링크가 올바르지 않아요. 메일의 버튼을 다시 눌러 주세요." };
  let demand: string | null = null;
  try {
    const r = await (await createAuthClient()).rpc("mkt_signup_token", { p_token_hash: tokenHash(token), p_do: act });
    if (r.error) return FAIL;
    demand = typeof r.data === "string" ? r.data : null;
  } catch {
    return FAIL;
  }
  if (act === "stop") return { ok: true, message: "신청을 지웠어요. 더는 메일을 보내지 않아요." }; // 이미 지운 뒤 다시 눌러도 같은 안내
  if (!demand) return { message: "링크가 만료됐어요. 소개 페이지에서 다시 신청해 주세요." };
  redirect(`/soon/${demand}?done=1`);
}
