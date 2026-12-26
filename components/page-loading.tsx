// 메뉴를 누르는 즉시 보이는 화면: 그 화면의 제목과 내용이 들어올 자리를 먼저 보여 준다
const bar = (h: number, w: string, r = 10): React.CSSProperties => ({ display: "block", height: h, width: w, maxWidth: "100%", borderRadius: r, background: "#e8dfe3" });

export function PageLoading({ wrap, hero, title, desc }: { wrap: string; hero: string; title: string; desc: string }) {
  return (
    <div className={wrap} role="status" aria-live="polite">
      <section className={hero}>
        <h1>{title}</h1>
        <p>{desc}</p>
      </section>
      <div className="animate-pulse motion-reduce:animate-none" aria-hidden="true" style={{ maxWidth: 1120, margin: "0 auto", padding: "8px 16px 80px", display: "flex", flexDirection: "column", gap: 28, boxSizing: "border-box" }}>
        <span style={{ ...bar(48, "720px", 999), margin: "0 auto" }} />
        <div style={{ display: "grid", gap: 20, gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))" }}>
          {Array.from({ length: 6 }, (_, i) => <span key={i} style={bar(220, "100%", 22)} />)}
        </div>
      </div>
      <span className="sr-only">{title} 화면을 불러오는 중이에요</span>
    </div>
  );
}
