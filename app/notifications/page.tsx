import type { Metadata } from "next";
import { NotificationList } from "@/components/notifications/notification-list";
import { isAdminUser } from "@/lib/admin-collab";
import { requireUser } from "@/lib/auth";
import { listNewCollab } from "@/lib/collab-count";
import { toNotices } from "@/lib/nav-notices";
import { listNotifications } from "@/lib/notifications";

export const metadata: Metadata = { title: "알림", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// 알림 목록. 읽기는 로그인한 본인의 권한(RLS)으로만 하고, 내 알림만 돌아온다.
export default async function NotificationsPage() {
  const user = await requireUser("/notifications");
  // 종 아이콘의 숫자에는 아직 「접수」인 협업 신청도 들어간다. 숫자와 목록이 맞도록 그 신청도 여기에 함께 보여 준다.
  const [rows, collab] = await Promise.all([listNotifications(50), isAdminUser().then((admin) => listNewCollab(user.id, admin, 10))]);
  return <NotificationList rows={rows} collab={toNotices(collab)} />;
}
