"use client";

import { ErrorView } from "@/components/creators/error-view";

export default function ProjectsError({ retry }: { error: Error; retry: () => void }) {
  return <ErrorView title="프로젝트를 불러오지 못했어요" retry={retry} />;
}
