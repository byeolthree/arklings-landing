import { getOrigin } from "@/lib/origin";

// 채널에 붙일 추적 링크의 앞부분. 실제 사이트에서는 늘 대표 주소를 쓰고(배포마다 붙는 주소로 새지 않게),
// 미리보기·내 컴퓨터에서는 지금 주소를 쓴다.
export async function linkBase(): Promise<string> {
  const main = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return process.env.VERCEL_ENV === "production" && main ? `https://${main}` : getOrigin();
}

// Vercel이 배포마다 붙이는 주소에는 팀 이름(계정 주인을 알 수 있는 글자)이 들어 있다. 밖으로 나가는 글에 쓰지 않는다
export const EXPOSING_HOST = /-projects\.vercel\.app/i;

// 채널에 나가는 링크의 앞부분. 미리보기 사이트이거나 지금 주소가 밖에 내보내면 안 되는 주소이면 실제 사이트의 주소를 쓰고, live=false로 바로 올리기·예약을 막게 한다
export async function publicBase(): Promise<{ url: string; live: boolean }> {
  const here = await linkBase();
  const preview = process.env.VERCEL_ENV === "preview"; // 미리보기 사이트에서는 주소가 무엇이든 올리지 않는다(시험 글이 공개로 나가지 않게)
  if (!preview && !EXPOSING_HOST.test(here)) return { url: here, live: true };
  const main = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return { url: main && !EXPOSING_HOST.test(main) ? `https://${main}` : "https://example.com", live: false };
}
