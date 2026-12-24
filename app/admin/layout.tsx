import { isAdminUser } from "@/lib/admin-collab";
import { AdminShell } from "@/components/admin/shell";
import { countReviewWorks } from "@/lib/marketing/load";
import { MEASURE_ENABLED } from "@/lib/measure/server";

export const dynamic = "force-dynamic";

// 운영자 화면 공통 틀: 운영자 계정이면 왼쪽 메뉴를 덧씌운다. 운영자가 아니면 틀 없이 그대로 통과시키고,
// 로그인·404 판단은 각 화면이 한다(여기서 막지 않는다). 권한 확인은 각 화면과 서버 동작이 다시 한다.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdminUser())) return <>{children}</>;
  return <AdminShell showUsage={MEASURE_ENABLED} reviews={await countReviewWorks()}>{children}</AdminShell>;
}
