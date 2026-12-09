// 작품 수에 따라 칸 수를 정한다. 시안 W1·W1-1..W1-4와 같은 규칙.
// 1 = 한 줄(그림 왼쪽), 2 = 두 칸, 3 = 세 칸, 4 = 두 칸 × 두 줄, 5편 이상 = 세 칸(마지막 줄은 왼쪽 정렬).
// TOP은 1편이면 숨기고, 2·3편은 그 수만큼 한 줄, 4편 이상은 네 칸. W1(6편) 시안은 TOP을 4개만 그린다.

/** 둘러보기 카드의 한 줄 칸 수. */
export function cardColumnCount(workCount: number): number {
  if (workCount <= 1) return 1;
  if (workCount === 2) return 2;
  if (workCount === 3) return 3;
  if (workCount === 4) return 2;
  return 3;
}

/** TOP 한 줄 칸 수. null이면 구역 전체를 숨긴다. */
export function topColumnCount(workCount: number): number | null {
  if (workCount <= 1) return null;
  if (workCount === 2) return 2;
  if (workCount === 3) return 3;
  return 4;
}

/** TOP에 올릴 작품. 4편 이상이면 앞에서 4개만. */
export function topSlice<T>(works: T[]): T[] {
  if (topColumnCount(works.length) == null) return [];
  return works.slice(0, Math.min(4, works.length));
}

/** 900px 미만은 한 칸으로 쌓는다. 시안 HTML은 1440px만 있고, 가로 기준은 상단 메뉴의 900px뿐이다. */
export function cardGridClass(workCount: number): string {
  const cols = cardColumnCount(workCount);
  if (cols === 2) return "grid-cols-1 min-[900px]:grid-cols-2";
  if (cols === 3) return "grid-cols-1 min-[900px]:grid-cols-3";
  return "grid-cols-1";
}

export function topGridClass(workCount: number): string {
  const cols = topColumnCount(workCount);
  if (cols === 2) return "grid-cols-1 min-[900px]:grid-cols-2";
  if (cols === 3) return "grid-cols-1 min-[900px]:grid-cols-3";
  return "grid-cols-1 min-[900px]:grid-cols-4";
}
