import type { Metadata } from "next";
import { demandImageUrl, storyCoverUrl } from "@/lib/story-files";

// 링크를 채널이나 메신저에 붙였을 때 보이는 미리보기(제목·소개·그림). 그림이 없으면 제목과 소개만 보인다.
export function sharePreview(title: string, text: string, coverPath: string | null, bannerPath: string | null = null): Metadata {
  const description = text.replace(/\s+/g, " ").trim().slice(0, 120) || undefined;
  const image = coverPath ? storyCoverUrl(coverPath, "full") : bannerPath ? demandImageUrl(bannerPath) : null;
  return {
    title,
    ...(description ? { description } : {}),
    openGraph: { title, description, siteName: "아클링스", locale: "ko_KR", type: "article", ...(image ? { images: [{ url: image }] } : {}) },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image] } : {}) },
  };
}
