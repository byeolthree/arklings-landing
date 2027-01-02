import { Noto_Sans_KR, Noto_Serif_KR } from "next/font/google";
import type { Metadata } from "next";
import { Suspense } from "react";
import { MeasureAnalytics, MeasureGtm, SpaPageReady } from "@/lib/measure/client";
import { MeasureIdentity } from "@/lib/measure/server";
import { AppFrame } from "@/components/app-frame";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";
import "@/components/landing-kit.css";

const notoSans = Noto_Sans_KR({
  variable: "--font-noto-sans",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const notoSerif = Noto_Serif_KR({
  variable: "--font-noto-serif",
  subsets: ["latin"],
  weight: ["700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "아클링스", template: "%s | 아클링스" },
  description: "한국 신화·고대사 기반 IP 스튜디오, 아클링스의 협업 신청.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ko"
      className={`${notoSans.variable} ${notoSerif.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background font-sans text-body">
        <AppFrame header={<SiteHeader />} footer={<SiteFooter />}>
          {children}
        </AppFrame>
        {/* 방문 통계(Vercel Web Analytics). 켜고 끄기는 lib/measure/config.ts */}
        <MeasureAnalytics />
        {/* GA4는 GTM 한 길로만 보낸다. ID·키가 비어 있으면 아무것도 불러오지 않는다(lib/measure/config.ts) */}
        <MeasureGtm />
        <SpaPageReady />
        {/* 로그인 확인을 기다리느라 화면이 늦게 뜨지 않게 따로 보낸다 */}
        <Suspense fallback={null}>
          <MeasureIdentity />
        </Suspense>
      </body>
    </html>
  );
}
