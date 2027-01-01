import type { Metadata } from "next";
import { ProjectsScreen } from "@/components/projects/projects-screen";
import { SAMPLE_ME, SAMPLE_RECORDS } from "./sample";

export const metadata: Metadata = { title: "프로젝트", robots: { index: false } };

export default function ProjectsPreviewPage() {
  return <ProjectsScreen records={SAMPLE_RECORDS} me={SAMPLE_ME} savedIds={["11"]} />;
}
