// 「내 작품」 왼쪽 칸. 접으면 분홍 아이콘만 남는다(스크립트 없이 CSS로).
export function Side({ closed, children }: { closed?: boolean; children: React.ReactNode }) {
  return (
    <aside className="k-side">
      <label className="k-tg">
        <input type="checkbox" defaultChecked={closed} aria-label="옆 칸 접기" />
        <svg className="sv" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /></svg>
      </label>
      <div className="k-side-body">{children}</div>
    </aside>
  );
}

export function Sec({ title, closed, children }: { title: string; closed?: boolean; children: React.ReactNode }) {
  return (
    <details className="k-sec" open={!closed}>
      <summary><b>{title}</b><svg className="sv" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></summary>
      {children}
    </details>
  );
}

export function Kv({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="k-kv"><span>{k}</span><b>{v}</b></div>;
}
