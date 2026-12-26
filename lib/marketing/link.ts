import { getOrigin } from "@/lib/origin";

// 채널에 붙일 추적 링크의 앞부분. 실제 사이트에서는 늘 대표 주소를 쓰고(배포마다 붙는 주소로 새지 않게),
// 미리보기·내 컴퓨터에서는 지금 주소를 쓴다.
export async function linkBase(): Promise<string> {
  const main = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return process.env.VERCEL_ENV === "production" && main ? `https://${main}` : getOrigin();
}

// Vercel이 배포마다 붙이는 주소에는 팀 이름(계정 주인을 알 수 있는 글자)이 들어 있다. 밖으로 나가는 글에 쓰지 않는다
export const EXPOSING_HOST = /-projects\.vercel\.app/i;

// 미리보기 사이트의 주소 가운데 계정 이름이 들어 있지 않은 것. 미리보기에서 채널로 나가는 링크는 이 주소로 붙여 바로 열리게 한다
export const PREVIEW_BASE = "https://arklings-main-deploy-dev.vercel.app";

// 채널에 나가는 링크의 앞부분. live는 실제 사이트인지(예약·소식 메일은 여기서만), direct는 「지금 올리기」를 눌러도 되는지.
// 미리보기에서도 지금 올리기는 된다(창작자가 직접 눌러 확인할 수 있게. 2026-12-26 아키텍터 지적)
export async function publicBase(): Promise<{ url: string; live: boolean; direct: boolean }> {
  if (process.env.VERCEL_ENV === "preview") return { url: PREVIEW_BASE, live: false, direct: true };
  const here = await linkBase();
  if (!EXPOSING_HOST.test(here)) return { url: here, live: true, direct: true };
  const main = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return { url: main && !EXPOSING_HOST.test(main) ? `https://${main}` : "https://example.com", live: false, direct: false };
}
