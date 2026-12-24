import { SiteNav, type NavNotice } from "@/components/site-nav";
import { toNotices } from "@/lib/nav-notices";
import { getCurrentUser } from "@/lib/auth";
import { certified } from "@/lib/studio";
import { isAdminUser } from "@/lib/admin-collab";
import { countNewCollab, listNewCollab } from "@/lib/collab-count";
import { bellCount, countUnreadNotifications } from "@/lib/notifications";
import { createAuthClient } from "@/lib/supabase/server";

// 로그인 여부를 서버에서 확인해 메뉴에 넘긴다. 확인이 안 되면(설정 없음·연결 문제) 로그아웃 상태로 보여 준다.
// 로그인했으면 새 협업 신청의 개수와 최근 목록(종 아이콘)도 함께 읽는다. 못 읽으면 개수는 생략하고 목록은 빈다.
export async function SiteHeader() {
  const user = await getCurrentUser();
  const admin = user ? await isAdminUser() : false;
  const creator = admin || (user ? (await certified()) === true : false);
  const [count, list, unread] = user ? await Promise.all([countNewCollab(user.id, admin), listNewCollab(user.id, admin), countUnreadNotifications()]) : [null, [], null];
  const notices: NavNotice[] = toNotices(list);
  // ＋를 누르면 갈 곳: 내 크리에이터 상세(프로필이 없으면 프로필 등록). 못 읽으면 메뉴 기본값을 쓴다.
  let plusHref: string | undefined;
  if (user) {
    try {
      const { data } = await (await createAuthClient()).from("creator_profiles").select("public_handle").eq("user_id", user.id).maybeSingle();
      const handle = (data as { public_handle?: string } | null)?.public_handle;
      plusHref = handle ? `/creators/${handle}` : "/portfolio/new?step=profile";
    } catch {
      plusHref = undefined;
    }
  }
  // 종 아이콘 개수 = 접수 상태 협업 신청 수 + 읽지 않은 알림 수
  return <SiteNav loggedIn={user !== null} userId={user?.id} newCount={bellCount(count, unread)} unreadNotifications={unread ?? 0} notices={notices} isAdmin={admin} isCreator={creator} plusHref={plusHref} />;
}
