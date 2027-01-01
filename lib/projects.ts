// 「프로젝트」 화면이 서울 DB를 읽는 한 곳. 기록은 DB 함수 project_feed(0065)가 모아 주고, 회원 번호는 넘어오지 않는다.
import type { ProjectRecord } from "@/components/projects/types";
import { needsSql } from "@/lib/marketing/load";
import { mediaKind, PROJECT_MEDIA_BUCKET, recordDate, type FeedRow } from "@/lib/project-rules";
import { createAuthClient } from "@/lib/supabase/server";

export const projectMediaUrl = (path: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}/storage/v1/object/public/${PROJECT_MEDIA_BUCKET}/${path}`;

export type ProjectsData = { records: ProjectRecord[]; savedIds: string[]; followed: string[] };

export async function loadProjects(): Promise<{ ok: true; data: ProjectsData } | { ok: false; missing: boolean }> {
  try {
    const { data, error } = await (await createAuthClient()).rpc("project_feed");
    if (error) return { ok: false, missing: needsSql(error.message) };
    const rows = (data ?? []) as FeedRow[];
    const saved = rows.filter((r) => r.saved_at !== null).sort((a, b) => b.saved_at!.localeCompare(a.saved_at!));
    return {
      ok: true,
      data: {
        records: rows.map((r) => ({
          id: r.record_id,
          stage: r.stage,
          by: r.creator,
          work: r.work_title,
          group: r.group_id,
          mine: r.mine,
          date: recordDate(r.happened_at),
          line: r.line,
          text: r.body ?? undefined,
          media: r.media_path ? { kind: mediaKind(r.media_path), url: projectMediaUrl(r.media_path), alt: r.line, path: r.media_path } : undefined,
          saves: r.saves,
          comments: r.comments,
        })),
        savedIds: saved.map((r) => r.record_id),
        followed: Array.from(new Set(rows.filter((r) => r.followed).map((r) => r.group_id))),
      },
    };
  } catch {
    return { ok: false, missing: false };
  }
}
