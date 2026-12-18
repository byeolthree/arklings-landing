import { describe, expect, it } from "vitest";
import { parseWork } from "@/lib/stories-admin";

const fd = (o: Record<string, string | string[]>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) (Array.isArray(v) ? v : [v]).forEach((x) => f.append(k, x));
  return f;
};

describe("parseWork: 시대·주인공·티저 칸과 장르 합치기", () => {
  it("목록에서 고른 장르와 글자로 적은 장르를 중복 없이 합친다", () => {
    const r = parseWork(fd({ title: "시험", genre: ["사극", "로맨스"], genres: "로맨스, 판타지", era: "삼국시대", protagonist: "queen", teaser_thumb_x: "0.25", teaser_thumb_y: "" }));
    expect(r.value?.genres).toEqual(["사극", "로맨스", "판타지"]);
    expect(r.value?.era).toBe("삼국시대");
    expect(r.value?.protagonist).toBe("queen");
    expect(r.value?.teaser_thumb_x).toBe(0.25);
    expect(r.value?.teaser_thumb_y).toBeNull();
  });
  it("범위 밖 썸네일 위치와 알 수 없는 주인공은 거절한다", () => {
    const r = parseWork(fd({ title: "시험", teaser_thumb_x: "1.5", protagonist: "x" }));
    expect(r.errors?.teaser_thumb_x).toBeTruthy();
    expect(r.errors?.protagonist).toBeTruthy();
  });
  it("비워 두면 모두 null", () => {
    const r = parseWork(fd({ title: "시험" }));
    expect(r.value).toMatchObject({ era: null, protagonist: null, teaser_video_path: null, teaser_thumb_x: null });
  });
});
