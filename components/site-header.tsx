import { Suspense } from "react";
import { SiteNav, type NavNotice } from "@/components/site-nav";
import { toNotices } from "@/lib/nav-notices";
import { getCurrentUser } from "@/lib/auth";
import { certified } from "@/lib/studio";
import { isAdminUser } from "@/lib/admin-collab";
import { countNewCollab, listNewCollab } from "@/lib/collab-count";
import { bellCount, countUnreadNotifications } from "@/lib/notifications";

// 로그인·알림을 읽는 동안 화면 전체가 기다리지 않게, 메뉴 글자를 먼저 보내고 오른쪽 아이콘은 읽은 뒤에 채운다.
export function SiteHeader() {
  return (
    <Suspense fallback={<SiteNav pending loggedIn={false} newCount={null} notices={[]} />}>
      <HeaderForUser />
    </Suspense>
  );
}

// 로그인 여부를 서버에서 확인해 메뉴에 넘긴다. 확인이 안 되면(설정 없음·연결 문제) 로그아웃 상태로 보여 준다.
// 로그인했으면 새 협업 신청의 개수와 최근 목록(종 아이콘)도 함께 읽는다. 못 읽으면 개수는 생략하고 목록은 빈다.
async function HeaderForUser() {
  const user = await getCurrentUser();
  if (!user) return <SiteNav loggedIn={false} newCount={null} notices={[]} />;
  // 서로 기다릴 필요가 없는 것은 함께 읽는다. 협업 신청은 운영자인지에 따라 읽을 것이 달라 그 뒤에 읽는다.
  const adminRead = isAdminUser();
  const [admin, cert, unread, [count, list]] = await Promise.all([
    adminRead,
    certified(),
    countUnreadNotifications(),
    adminRead.then((a) => Promise.all([countNewCollab(user.id, a), listNewCollab(user.id, a)])),
  ]);
  const notices: NavNotice[] = toNotices(list);
  // 종 아이콘 개수 = 접수 상태 협업 신청 수 + 읽지 않은 알림 수
  return <SiteNav loggedIn userId={user.id} newCount={bellCount(count, unread)} unreadNotifications={unread ?? 0} notices={notices} isAdmin={admin} isCreator={admin || cert === true} />;
}
