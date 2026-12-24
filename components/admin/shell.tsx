"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// 운영자 화면 왼쪽 메뉴(시안 docs/design/admin/ 왼쪽 줄). 데스크톱은 왼쪽 세로, 모바일은 위쪽 가로 줄.
const MAIN = [
  { href: "/admin/dashboard", label: "대시보드" },
  { href: "/admin/home", label: "홈 화면 관리" },
  { href: "/admin/stories", label: "스토리 관리" },
  { href: "/admin/kingdom", label: "킹덤 관리" },
  { href: "/admin/members", label: "회원·크레딧" },
  { href: "/admin/notify", label: "알림 보내기" },
  { href: "/admin/settings", label: "앱 설정·고객센터" },
  { href: "/admin/filters", label: "필터 항목 관리" },
];
const SUB = [
  { href: "/admin", label: "협업 신청 현황" },
  { href: "/admin/usage", label: "사용 기록" },
];

export function AdminShell({ children, showUsage, reviews = 0 }: { children: React.ReactNode; showUsage: boolean; reviews?: number }) {
  const path = usePathname() ?? "";
  const on = (href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`));
  const item = (m: { href: string; label: string }, small = false) => (
    <Link
      key={m.href}
      href={m.href}
      aria-current={on(m.href) ? "page" : undefined}
      className={`flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-lg px-3.5 ${small ? "text-[13px]" : "text-[14px]"} ${on(m.href) ? "bg-[#F5ECF0] font-bold text-jaju" : "font-medium text-body"}`}
    >
      {m.label}
      {m.href === "/admin/stories" && reviews > 0 && <span aria-label={`확인할 새 작품 ${reviews}개`} className="ml-auto grid h-[18px] min-w-[18px] place-items-center rounded-full bg-jaju px-1 text-[11px] font-bold text-white">{reviews}</span>}
    </Link>
  );
  return (
    <div className="flex min-h-[70vh] w-full flex-1 flex-col md:flex-row">
      <nav aria-label="운영자 메뉴" className="shrink-0 border-[#E8DFE3] bg-white md:w-[232px] md:border-r md:px-4 md:py-6">
        <p className="hidden px-3.5 pb-4 text-[12px] text-body md:block">운영자 · 앱 관리</p>
        <div className="flex gap-1 overflow-x-auto px-2 py-2 md:flex-col md:overflow-visible md:p-0">
          {MAIN.map((m) => item(m))}
          <span className="mx-1 w-px shrink-0 bg-[#E8DFE3] md:mx-0 md:my-3 md:h-px md:w-auto" />
          {SUB.filter((m) => showUsage || m.href !== "/admin/usage").map((m) => item(m, true))}
        </div>
      </nav>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
