import type { Metadata } from "next";
import { TokenForm } from "@/components/marketing/soon-parts";
import "@/components/marketing/marketing.css";
import { one } from "@/lib/utils";

export const metadata: Metadata = { title: "알림 신청 마치기", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = one((await searchParams).t) ?? "";
  return (
    <div className="mk soon">
      <section className="panel empty" style={{ marginTop: 40 }}>
        <h1 style={{ fontSize: 22 }}>알림 신청 마치기</h1>
        <p>아래 버튼을 누르면 신청이 끝나요. 작품이 시작되면 이 이메일로 알려 드려요.</p>
        <TokenForm token={t} act="confirm" label="신청 마치기" />
      </section>
    </div>
  );
}
