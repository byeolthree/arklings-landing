import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProjectsScreen } from "@/components/projects/projects-screen";
import { getCurrentUser, readDisplayName } from "@/lib/auth";
import { loadProjects } from "@/lib/projects";

export const metadata: Metadata = { title: "프로젝트", description: "작품이 만들어지는 과정을 따라가 보세요" };
export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const [loaded, user] = await Promise.all([loadProjects(), getCurrentUser()]);
  // 0065를 실제 DB에 실행하기 전에는 미리보기에서 샘플 화면을 보여 준다. 실행한 뒤에는 이 두 줄과 loadProjects의 missing을 지운다.
  if (!loaded.ok && loaded.missing && process.env.VERCEL_ENV !== "production") redirect("/dev-preview/projects");
  if (!loaded.ok) throw new Error("projects_load_failed");
  const { records, savedIds, followed } = loaded.data;
  return <ProjectsScreen live records={records} me={user ? await readDisplayName(user.id) : null} savedIds={savedIds} followed={followed} />;
}
