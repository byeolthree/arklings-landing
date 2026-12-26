import { describe, expect, it } from "vitest";
import { conditionHref, hasCond, matchWorkIds, parseConditions } from "@/lib/kingdom-conditions";

describe("킹덤 찾기 조건", () => {
  it("주소 값을 읽고 잘못된 값은 버린다", () => {
    const c = parseConditions({ q: " 꽃 ", lead: "prince", nation: ["1", "x", "1", "-2"], genre: "로맨스", era: ["삼국시대"] });
    expect(c).toEqual({ q: "꽃", lead: null, genres: ["로맨스"], nations: [1], eras: ["삼국시대"], works: [] });
    expect(hasCond(parseConditions({}))).toBe(false);
  });
  it("조건 하나만 뺀 주소를 만든다", () => {
    const c = parseConditions({ q: "a", lead: "queen", nation: ["1", "2"] });
    expect(conditionHref("/kingdom", c, { nation: 1 })).toBe("/kingdom?q=a&lead=queen&nation=2");
    expect(conditionHref("/kingdom", parseConditions({ q: "a" }), { q: true })).toBe("/kingdom");
  });
  it("종류끼리는 모두, 같은 종류 안에서는 하나라도 맞는 작품만 고른다", () => {
    const works = [
      { id: "a", genres: ["로맨스"], era: "삼국시대", protagonist: "queen" },
      { id: "b", genres: ["액션"], era: "삼국시대", protagonist: "king" },
      { id: "c", genres: null, era: null, protagonist: null },
    ];
    expect(matchWorkIds(works, parseConditions({ genre: ["로맨스", "액션"], era: "삼국시대" }))).toEqual(["a", "b"]);
    expect(matchWorkIds(works, parseConditions({ lead: "king", genre: "로맨스" }))).toEqual([]);
  });
});
