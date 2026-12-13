// 읽은 위치 %: 스크롤 비율로 5(맨 위) → 100(맨 아래)을 1% 단위로 정한다(글 길이를 코드에 박지 않는다).
export function readingPercent(scrollY: number, scrollHeight: number, viewportHeight: number): number {
  const max = scrollHeight - viewportHeight;
  const r = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  return Math.round(5 + 95 * r);
}
