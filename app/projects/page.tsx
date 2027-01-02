import type { Metadata } from "next";
import { ProjectsScreen } from "@/components/projects/projects-screen";
import { getCurrentUser, readDisplayName } from "@/lib/auth";
import { loadProjects } from "@/lib/projects";

export const metadata: Metadata = { title: "프로젝트", description: "작품이 만들어지는 과정을 따라가 보세요" };
export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const [loaded, me] = await Promise.all([loadProjects(), getCurrentUser().then((u) => (u ? readDisplayName(u.id) : null))]);
  if (!loaded.ok) throw new Error("projects_load_failed");
  const { records, savedIds, followed } = loaded.data;
  return <ProjectsScreen live records={records} me={me} savedIds={savedIds} followed={followed} />;
}
