import type { Metadata } from "next";
import { TokenForm } from "@/components/marketing/soon-parts";
import "@/components/marketing/marketing.css";
import { one } from "@/lib/utils";

export const metadata: Metadata = { title: "신청 지우기", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = one((await searchParams).t) ?? "";
  return (
    <div className="mk soon">
      <section className="panel empty" style={{ marginTop: 40 }}>
        <h1 style={{ fontSize: 22 }}>신청 지우기</h1>
        <p>아래 버튼을 누르면 이메일 주소를 바로 지우고 더는 메일을 보내지 않아요.</p>
        <TokenForm token={t} act="stop" label="신청 지우고 그만 받기" />
      </section>
    </div>
  );
}
