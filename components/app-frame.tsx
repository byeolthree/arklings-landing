"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// 스토리 시안은 시안 속 상단·하단을 쓴다. 사이트 공통 메뉴와 두 줄로 겹치지 않게 그 주소에서만 숨긴다.
const OWN_CHROME = ["/dev-preview/stories", "/dev-preview/kingdom", "/dev-preview/popups", "/dev-preview/producers"];

export function AppFrame({
  header,
  footer,
  children,
}: {
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  const path = usePathname() ?? "";
  const own = OWN_CHROME.some((p) => path === p || path.startsWith(`${p}/`));
  return (
    <>
      {own ? null : header}
      <main className="flex flex-1 flex-col">{children}</main>
      {own ? null : footer}
    </>
  );
}
