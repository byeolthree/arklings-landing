// 방문이 단계마다 얼마나 남는지 보이는 띠. 숫자는 바로 위에 글로 있으므로 그림은 읽기 프로그램에서 숨긴다.
export function FlowChart({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  const N = values.length;
  // x(0~N)에서의 두께: 단계 안쪽은 평평하고 경계 앞뒤에서만 부드럽게 바뀐다
  const at = (x: number) => {
    const i = Math.min(N - 1, Math.floor(x));
    const near = Math.round(x);
    const d = x - near;
    if (near < 1 || near > N - 1 || Math.abs(d) > 0.3) return values[i];
    const t = (d + 0.3) / 0.6;
    const k = t * t * (3 - 2 * t);
    return values[near - 1] * (1 - k) + values[near] * k;
  };
  const xs = Array.from({ length: N * 24 + 1 }, (_, i) => i / 24);
  const y = (x: number, s: 1 | -1) => (100 + s * Math.max(1, (at(x) / max) * 100)).toFixed(1);
  const px = (x: number) => ((x / N) * 1000).toFixed(1);
  const d = `M${xs.map((x) => `${px(x)} ${y(x, -1)}`).join("L")}L${[...xs].reverse().map((x) => `${px(x)} ${y(x, 1)}`).join("L")}Z`;
  return (
    <svg className="mk-flow" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="mk-flow-g"><stop offset="0" stopColor="#ecd3de" /><stop offset=".5" stopColor="#cb5f91" /><stop offset="1" stopColor="#a61e5c" /></linearGradient></defs>
      <path d={d} fill="url(#mk-flow-g)" />
    </svg>
  );
}
