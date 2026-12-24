import { getOrigin } from "@/lib/origin";

// 채널에 붙일 추적 링크의 앞부분. 실제 사이트에서는 늘 대표 주소를 쓰고(배포마다 붙는 주소로 새지 않게),
// 미리보기·내 컴퓨터에서는 지금 주소를 쓴다.
export async function linkBase(): Promise<string> {
  const main = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return process.env.VERCEL_ENV === "production" && main ? `https://${main}` : getOrigin();
}
export const isPreviewSite = () => process.env.VERCEL_ENV === "preview";
