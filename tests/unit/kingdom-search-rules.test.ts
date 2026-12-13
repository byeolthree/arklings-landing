import { describe, expect, it } from "vitest";
import { isLongText, parseSort, parseTab, sortPosts, splitHighlight } from "@/lib/kingdom-search-rules";

const post = (id: string, body: string, created_at: string, like_count = 0, comment_count = 0) => ({ id, body, created_at, like_count, comment_count });

describe("탭·정렬 값", () => {
  it("모르는 값은 기본값으로", () => {
    expect(parseTab("post")).toBe("post");
    expect(parseTab("x")).toBe("all");
    expect(parseTab(undefined)).toBe("all");
    expect(parseSort("pop")).toBe("pop");
    expect(parseSort("zzz")).toBe("rel");
  });
});

describe("splitHighlight", () => {
  it("검색어 앞·중간·뒤로 나눈다(대소문자 무시)", () => {
    expect(splitHighlight("악의 꽃과 Abc 그리고 abc", "ABC")).toEqual([
      { t: "악의 꽃과 ", hit: false }, { t: "Abc", hit: true }, { t: " 그리고 ", hit: false }, { t: "abc", hit: true },
    ]);
  });
  it("검색어가 비었거나 없으면 한 덩어리", () => {
    expect(splitHighlight("안녕", "  ")).toEqual([{ t: "안녕", hit: false }]);
    expect(splitHighlight("안녕", "꽃")).toEqual([{ t: "안녕", hit: false }]);
  });
  it("정규식 기호가 들어가도 그대로 글자로 찾는다", () => expect(splitHighlight("a.c a+c", ".")).toEqual([{ t: "a", hit: false }, { t: ".", hit: true }, { t: "c a+c", hit: false }]));
  it("붙여 쓴 글자 전체가 검색어여도 된다", () => expect(splitHighlight("꽃", "꽃")).toEqual([{ t: "꽃", hit: true }]));
});

describe("sortPosts", () => {
  const a = post("a", "그냥 글", "2026-12-01T00:00:00Z", 1, 0);
  const b = post("b", "꽃이 핀다", "2026-11-01T00:00:00Z", 0, 0);
  const c = post("c", "꽃 꽃", "2026-12-10T00:00:00Z", 5, 5);
  it("최신순", () => expect(sortPosts([a, b, c], "new", "").map((p) => p.id)).toEqual(["c", "a", "b"]));
  it("인기순(좋아요+댓글, 같으면 최신)", () => expect(sortPosts([a, b, c], "pop", "").map((p) => p.id)).toEqual(["c", "a", "b"]));
  it("관련순: 본문에 검색어가 있는 글 먼저, 그다음 최신순", () => expect(sortPosts([a, b, c], "rel", "꽃").map((p) => p.id)).toEqual(["c", "b", "a"]));
  it("원래 배열을 바꾸지 않는다", () => {
    const list = [a, b, c];
    sortPosts(list, "new", "");
    expect(list.map((p) => p.id)).toEqual(["a", "b", "c"]);
  });
});

describe("isLongText", () => {
  it("짧은 글은 아니고 긴 글은 맞다", () => {
    expect(isLongText("짧다")).toBe(false);
    expect(isLongText("가".repeat(111))).toBe(true);
    expect(isLongText("a\nb\nc\nd")).toBe(true);
  });
});
