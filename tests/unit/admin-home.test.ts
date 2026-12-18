import { describe, expect, it } from "vitest";
import { bannerImageExt, BANNER_PATH_RE } from "@/lib/story-files";
import { bannerStatus, isHttps, isLink, parseBanner, parseOrder } from "@/lib/admin/home";

const U = "f8a9ef97-af67-4b8a-874c-c9f8502fd2e7";
const mk = (o: Record<string, string>) => (k: string) => o[k] ?? "";

describe("이동 주소", () => {
  it("https·/ 로 시작만 통과", () => {
    expect(isLink("https://a.com/x")).toBe(true);
    expect(isLink("/stories/1?x=1")).toBe(true);
    for (const bad of ["//evil.com", "/\\evil.com", "javascript:alert(1)", "/a b", "ftp://x.com", "evil.com"]) expect(isLink(bad)).toBe(false);
  });
  it("영상은 https 주소만", () => {
    expect(isHttps("https://youtu.be/abc")).toBe(true);
    expect(isHttps("http://a.com/v.mp4")).toBe(false);
    expect(isHttps("https://a b")).toBe(false);
  });
});

describe("배너 칸 검사", () => {
  it("공지를 통과시키고 기간 순서를 본다", () => {
    expect(parseBanner(mk({ kind: "notice", title: "안내", starts_at: "2026-12-14T00:00", ends_at: "2026-12-31T23:59", bg_color: "#A61E5C" })).value?.kind).toBe("notice");
    expect(parseBanner(mk({ kind: "notice", title: "안내", starts_at: "2026-12-31T00:00", ends_at: "2026-12-14T00:00" })).error).toMatch(/뒤/);
  });
  it("제목·색·주소 오류를 거른다", () => {
    expect(parseBanner(mk({ kind: "event", title: "" })).error).toBeTruthy();
    expect(parseBanner(mk({ kind: "event", title: "<b>" })).error).toBeTruthy();
    expect(parseBanner(mk({ kind: "event", title: "a", bg_color: "red" })).error).toMatch(/색/);
    expect(parseBanner(mk({ kind: "event", title: "a", link_url: "//x.com" })).error).toMatch(/이동/);
    expect(parseBanner(mk({ kind: "x", title: "a" })).error).toBeTruthy();
  });
  it("하이라이트 영상은 https, 썸네일 위치는 0~1 둘 다", () => {
    expect(parseBanner(mk({ kind: "highlight", title: "a", video_path: "http://x.com/a.mp4" })).error).toBeTruthy();
    expect(parseBanner(mk({ kind: "highlight", title: "a", thumb_x: "0.5" })).error).toBeTruthy();
    expect(parseBanner(mk({ kind: "highlight", title: "a", thumb_x: "1.2", thumb_y: "0" })).error).toBeTruthy();
    const v = parseBanner(mk({ kind: "highlight", title: "a", video_path: "https://youtu.be/x", thumb_x: "0.5", thumb_y: "0.25" })).value;
    expect(v?.thumb_x).toBe(0.5);
  });
  it("인터뷰 질문·답은 짝이 맞아야 한다", () => {
    expect(parseBanner(mk({ kind: "interview", title: "이름", qa_q_0: "질문" })).error).toMatch(/둘 다/);
    const v = parseBanner(mk({ kind: "interview", title: "이름", iv_role: "작가", qa_q_0: "Q", qa_a_0: "A", qa_q_2: "Q2", qa_a_2: "A2" })).value;
    expect(v?.interview?.qa).toHaveLength(2);
  });
});

describe("앱에 나오는 상태", () => {
  const now = new Date("2026-12-20T00:00:00Z");
  it("숨김·예약·기간 끝·게시 중", () => {
    expect(bannerStatus({ is_published: false, starts_at: null, ends_at: null }, now)).toBe("숨김");
    expect(bannerStatus({ is_published: true, starts_at: "2026-12-25T00:00:00Z", ends_at: null }, now)).toBe("예약");
    expect(bannerStatus({ is_published: true, starts_at: null, ends_at: "2026-12-01T00:00:00Z" }, now)).toBe("기간 끝");
    expect(bannerStatus({ is_published: true, starts_at: null, ends_at: null }, now)).toBe("게시 중");
  });
});

describe("순서·그림 파일", () => {
  it("순서 목록 검사", () => {
    expect(parseOrder(`${U},${U}`)).toBeNull();
    expect(parseOrder("abc")).toBeNull();
    expect(parseOrder(U)).toEqual([U]);
  });
  it("그림 종류와 경로", () => {
    expect(bannerImageExt(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpg");
    expect(bannerImageExt(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
    expect(bannerImageExt(new Uint8Array([1, 2, 3]))).toBeNull();
    expect(BANNER_PATH_RE.test(`${U}.png`)).toBe(true);
    expect(BANNER_PATH_RE.test(`x/${U}.png`)).toBe(false);
    expect(BANNER_PATH_RE.test(`${U}.gif`)).toBe(false);
  });
});
