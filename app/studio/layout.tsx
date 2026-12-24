import { getCurrentUser, isConfirmed } from "@/lib/auth";
import { certified, NOT_CREATOR } from "@/lib/studio";
import "@/components/marketing/marketing.css";

// 「내 작품」은 아클링스가 공인한 크리에이터만 쓴다. 로그인·이메일 확인 안내는 각 화면의 requireUser가 하고, 쓰기는 서버 동작과 DB가 한 번 더 막는다.
export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (user && isConfirmed(user) && (await certified()) === false) {
    return <div className="mk" style={{ paddingTop: 48 }}><div className="panel empty"><h1 className="h2">공인한 크리에이터의 공간이에요</h1><p>{NOT_CREATOR}</p></div></div>;
  }
  return children;
}
