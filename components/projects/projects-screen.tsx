"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { flushSync } from "react-dom";
import { addProjectComment, deleteProjectComment, saveProjectNote, setProjectFollow, setProjectSave, type Done } from "@/app/actions/projects";
import { AlertPopup } from "@/components/ui/alert-popup";
import { COMMENT_MAX } from "@/lib/project-rules";
import { uploadProjectMedia } from "@/lib/project-upload-client";
import { Icon, MediaView, Track } from "./parts";
import { STAGES, type Comment, type Media, type ProjectRecord, type Stage } from "./types";
import { WriteWindow } from "./write-window";
import "./projects.css";

const OFFLINE = { ok: false as const, message: "연결이 끊겼어요. 잠시 뒤 다시 시도해 주세요." };
const NARROW = "(max-width: 899px)";
const watchNarrow = (cb: () => void) => {
  const m = window.matchMedia(NARROW);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const flip = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [x, ...list]);

// 「프로젝트」 화면. records는 최신순이다. live가 없으면(샘플) 저장·댓글·알림 신청·수정이 이 화면 안에서만 바뀐다.
export function ProjectsScreen({ records: initial, me, savedIds = [], followed = [], live = false }: { records: ProjectRecord[]; me: string | null; savedIds?: string[]; followed?: string[]; live?: boolean }) {
  const router = useRouter();
  const [records, setRecords] = useState(initial);
  const [saved, setSaved] = useState(savedIds);
  const [bells, setBells] = useState(followed);
  const [q, setQ] = useState("");
  const [find, setFind] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [picked, setPicked] = useState<Stage[]>([]);
  const [applied, setApplied] = useState<Stage[]>([]);
  const [folded, setFolded] = useState<string[]>([]); // 한 줄로 접은 큰 글
  const [logs, setLogs] = useState<string[]>([]); // 이전 기록을 펼친 것
  const [talk, setTalk] = useState<string | null>(null);
  const [shared, setShared] = useState<{ id: string; ok: boolean } | null>(null);
  const [alert, setAlert] = useState("");
  const [writing, setWriting] = useState<string | null>(null);

  const count = (r: ProjectRecord) => r.saves + (saved.includes(r.id) ? 1 : 0) - (savedIds.includes(r.id) ? 1 : 0);
  const feed = records.filter((r) => (!applied.length || applied.includes(r.stage)) && (!find || `${r.work} ${r.by} ${r.line} ${r.text ?? ""}`.includes(find)));
  const top = records.filter((r) => count(r) > 0).sort((a, b) => count(b) - count(a)).slice(0, 3);
  const mine = saved.map((id) => records.find((r) => r.id === id)).filter((r) => r !== undefined);
  const write = records.find((r) => r.id === writing);

  const reset = () => {
    setQ("");
    setFind("");
    setPicked([]);
    setApplied([]);
    setFilterOpen(false);
  };
  const search = (word: string) => {
    setQ(word);
    setFind(word.trim());
    setFilterOpen(false);
  };
  // 사이드패널이나 이전 기록의 줄을 누르면 그 기록으로 간다.
  const jump = (id: string) => {
    flushSync(() => {
      reset();
      setFolded((l) => l.filter((x) => x !== id));
    });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`r-${id}`)?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  };
  const share = async (id: string) => {
    try {
      await navigator.clipboard.writeText(`${location.origin}${location.pathname}#r-${id}`);
      setShared({ id, ok: true });
    } catch {
      setShared({ id, ok: false });
    }
  };
  // 로그인해야 하는 동작. 로그인 전이면 로그인 화면으로 갔다가 이 화면으로 돌아온다.
  const needLogin = () => {
    if (live && me === null) router.push("/login?next=/projects");
    return live && me === null;
  };
  // 먼저 화면을 바꾸고, 서버가 받지 못하면 되돌리고 알린다.
  const sync = async (run: () => Promise<Done>, undo: () => void) => {
    if (!live) return;
    const r = await run().catch((): Done => OFFLINE);
    if (r.ok) return;
    undo();
    setAlert(r.message);
  };
  const toggleSave = (id: string) => {
    if (needLogin()) return;
    const on = !saved.includes(id);
    const turn = (to: boolean) => setSaved((l) => (to ? [id, ...l.filter((x) => x !== id)] : l.filter((x) => x !== id)));
    turn(on);
    void sync(() => setProjectSave(id, on), () => turn(!on));
  };
  const toggleBell = (group: string) => {
    if (needLogin()) return;
    const on = !bells.includes(group);
    const turn = (to: boolean) => setBells((l) => (to ? [group, ...l.filter((x) => x !== group)] : l.filter((x) => x !== group)));
    turn(on);
    void sync(() => setProjectFollow(group, on), () => turn(!on));
  };
  const comments = (id: string, f: (l: Comment[]) => Comment[]) => setRecords((l) => l.map((r) => (r.id === id ? { ...r, comments: f(r.comments) } : r)));
  // 남겼으면 true. 실패하면 쓰던 글을 칸에 그대로 둔다.
  const comment = async (id: string, text: string): Promise<boolean> => {
    if (needLogin()) return false;
    const r = live ? await addProjectComment(id, text).catch(() => OFFLINE) : { ok: true as const, id: undefined };
    if (!r.ok) {
      setAlert(r.message);
      return false;
    }
    comments(id, (l) => [...l, { id: r.id, who: me ?? "", text, mine: true }]);
    return true;
  };
  const uncomment = (id: string, c: Comment) => {
    comments(id, (l) => l.filter((x) => x !== c));
    void sync(() => deleteProjectComment(c.id ?? ""), () => comments(id, (l) => [...l, c]));
  };
  // 글을 올린다. 실패하면 창에 보일 문구를 돌려준다.
  const post = async (r: ProjectRecord, v: { text: string; media?: Media; file?: File }): Promise<string | null> => {
    let media = v.media;
    if (live) {
      try {
        let path = media && media.kind !== "node" ? (media.path ?? null) : null;
        if (v.file) {
          const up = await uploadProjectMedia(v.file);
          if (!up.ok) return up.message;
          path = up.path;
        }
        const done = await saveProjectNote(r.id, v.text, path);
        if (!done.ok) return done.message;
        media = path && done.url && media && media.kind !== "node" ? { kind: media.kind, url: done.url, alt: r.line, path } : undefined;
      } catch {
        return OFFLINE.message;
      }
    }
    patch(r.id, { text: v.text, media });
    setFolded((l) => l.filter((x) => x !== r.id));
    setWriting(null);
    return null;
  };
  const patch = (id: string, v: Partial<ProjectRecord>) => setRecords((l) => l.map((r) => (r.id === id ? { ...r, ...v } : r)));

  return (
    <div className="pj">
      <section className="pj-hero">
        <h1>프로젝트</h1>
        <p>작품이 만들어지는 과정을 따라가 보세요</p>
      </section>

      <div className="pj-find">
        <form role="search" onSubmit={(e) => { e.preventDefault(); search(q); }}>
          <input aria-label="프로젝트 찾기" placeholder="글이나 닉네임으로 찾기" value={q} onChange={(e) => setQ(e.target.value)} />
          <button type="submit" className="pj-btn">검색</button>
          <button type="button" className="pj-btng pj-fbtn" aria-label="필터" aria-expanded={filterOpen} onClick={() => { setPicked(applied); setFilterOpen(!filterOpen); }}>
            <Icon name="filter" />
            <span>필터</span>
          </button>
        </form>
        {filterOpen && (
          <section className="pj-filter" aria-label="필터">
            <div role="group" aria-label="단계">
              <p>단계</p>
              <div className="chips">
                {STAGES.map((s) => (
                  <button key={s} type="button" className="pj-chip" aria-pressed={picked.includes(s)} onClick={() => setPicked(flip(picked, s))}>{s}</button>
                ))}
              </div>
            </div>
            <div className="acts">
              <button type="button" className="pj-btng" onClick={reset}>초기화</button>
              <button type="button" className="pj-btn" onClick={() => { setApplied(STAGES.filter((s) => picked.includes(s))); setFilterOpen(false); }}>적용</button>
            </div>
          </section>
        )}
      </div>

      <div className="pj-main">
        <SidePanel>
          <SideList title="많이 저장한 기록" rows={top} count={count} onGo={jump} />
          <SideList title="내가 저장한 기록" rows={mine} count={count} onGo={jump} empty="저장을 누르면 여기에 모여요." />
        </SidePanel>

        <div className="pj-feed">
          {(applied.length > 0 || find) && (
            <div className="pj-picked">
              <b>고른 조건</b>
              {applied.map((s) => <Picked key={s} label={s} onRemove={() => setApplied(applied.filter((x) => x !== s))} />)}
              {find && <Picked label={find} onRemove={() => search("")} />}
              <button type="button" className="clear" onClick={reset}>모두 지우기</button>
              <span className="n">{feed.length}개</span>
            </div>
          )}
          {feed.length === 0 ? (
            <div className="pj-panel pj-empty">
              <b>{applied.length || find ? "고른 조건에 맞는 기록이 아직 없어요." : "아직 올라온 기록이 없어요."}</b>
              {(applied.length > 0 || find) && <button type="button" className="pj-btng" onClick={reset}>조건 지우기</button>}
            </div>
          ) : (
            <div className="pj-panel pj-list">
              {feed.map((r) => (
                <Article
                  key={r.id}
                  r={r}
                  own={r.mine}
                  earlier={records.slice(records.indexOf(r) + 1).filter((x) => x.group === r.group)}
                  saves={count(r)}
                  saved={saved.includes(r.id)}
                  bell={bells.includes(r.group)}
                  folded={folded.includes(r.id)}
                  logOpen={logs.includes(r.id)}
                  talking={talk === r.id}
                  shared={shared?.id === r.id ? shared.ok : null}
                  onSave={() => toggleSave(r.id)}
                  onBell={() => toggleBell(r.group)}
                  onFold={() => setFolded(flip(folded, r.id))}
                  onLog={() => setLogs(flip(logs, r.id))}
                  onTalk={() => setTalk(talk === r.id ? null : r.id)}
                  onComment={(c) => comment(r.id, c)}
                  onUncomment={(c) => uncomment(r.id, c)}
                  onShare={() => share(r.id)}
                  onOnly={() => search(r.work)}
                  onWrite={() => setWriting(r.id)}
                  onGo={jump}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {write && (
        <WriteWindow
          key={write.id}
          record={write}
          onClose={() => setWriting(null)}
          onPost={(v) => post(write, v)}
        />
      )}
      {alert && <AlertPopup onClose={() => setAlert("")}>{alert}</AlertPopup>}
    </div>
  );
}

function Picked({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button type="button" className="chip" aria-label={`${label} 빼기`} onClick={onRemove}>
      {label}
      <Icon name="close" size={14} />
    </button>
  );
}

function SidePanel({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <aside className={open ? "pj-side" : "pj-side off"} aria-label="저장한 기록">
      <div className="top">
        <button type="button" aria-expanded={open} aria-label={open ? "사이드패널 접기" : "사이드패널 펼치기"} onClick={() => setOpen(!open)}>
          <Icon name="panel" size={22} />
        </button>
      </div>
      <div hidden={!open}>{children}</div>
    </aside>
  );
}

// 넓은 화면에서는 펼친 채로, 휴대폰 너비에서는 접힌 채로 시작한다. 누른 뒤에는 누른 대로 둔다.
function SideList({ title, rows, count, onGo, empty }: { title: string; rows: ProjectRecord[]; count: (r: ProjectRecord) => number; onGo: (id: string) => void; empty?: string }) {
  const narrow = useSyncExternalStore(watchNarrow, () => window.matchMedia(NARROW).matches, () => false);
  const [choice, setChoice] = useState<boolean | null>(null);
  const open = choice ?? !narrow;
  return (
    <section className="sec">
      <h2>
        <button type="button" aria-expanded={open} onClick={() => setChoice(!open)}>
          {title}
          <Icon name={open ? "up" : "down"} size={20} />
        </button>
      </h2>
      <div className={choice === null ? "rows auto" : "rows"} hidden={!open}>
        {rows.map((r) => (
          <button type="button" key={r.id} className="row" onClick={() => onGo(r.id)}>
            <span className="tx">
              <b>{r.work}</b>
              <span className="by">
                <span>{r.by}</span>
                <Icon name="save" size={14} />
                <span aria-label={`저장 ${count(r)}`}>{count(r)}</span>
              </span>
              <Track stage={r.stage} />
            </span>
            {r.media && <MediaView media={r.media} thumb />}
          </button>
        ))}
        {rows.length === 0 && empty && <p>{empty}</p>}
      </div>
    </section>
  );
}

type ArticleProps = {
  r: ProjectRecord;
  own: boolean;
  earlier: ProjectRecord[];
  saves: number;
  saved: boolean;
  bell: boolean;
  folded: boolean;
  logOpen: boolean;
  talking: boolean;
  shared: boolean | null;
  onSave: () => void;
  onBell: () => void;
  onFold: () => void;
  onLog: () => void;
  onTalk: () => void;
  onComment: (text: string) => Promise<boolean>;
  onUncomment: (c: Comment) => void;
  onShare: () => void;
  onOnly: () => void;
  onWrite: () => void;
  onGo: (id: string) => void;
};

function Article(p: ArticleProps) {
  const { r } = p;
  const big = Boolean(r.text || r.media);
  const full = big && !p.folded;
  const open = big ? full : p.logOpen;
  const log = <Earlier rows={p.earlier} onGo={p.onGo} />;
  return (
    <article id={`r-${r.id}`}>
      <header>
        <b className="st">{r.stage}</b>
        <Track stage={r.stage} />
        <span className="who">
          <i aria-hidden="true" />
          <b>{r.by}</b>
          {!full && <span>{r.line}</span>}
        </span>
        <span className="d"><span className="dot-sep">· </span>{r.date}</span>
        {p.own && (
          <button type="button" className="pj-btng edit" onClick={p.onWrite}>
            <Icon name="pen" size={14} />
            수정
          </button>
        )}
        <button type="button" className="fold" aria-expanded={open} aria-label={open ? "접기" : "펼치기"} onClick={big ? p.onFold : p.onLog}>
          <Icon name={open ? "up" : "down"} size={24} />
        </button>
      </header>
      {!big && p.logOpen && <div className="one">{log}</div>}
      {full && (
        <>
          {r.text && <p className="txt">{r.text}</p>}
          {r.media && <MediaView media={r.media} />}
          <button type="button" className="tag" onClick={p.onOnly}>#{r.work}</button>
          <div className="acts">
            {p.own ? (
              <span className="act"><Icon name="save" />저장 {p.saves}</span>
            ) : (
              <button type="button" className="act" aria-pressed={p.saved} onClick={p.onSave}><Icon name="save" filled={p.saved} />{p.saved ? "저장함" : "저장"} {p.saves}</button>
            )}
            <button type="button" className="act" aria-expanded={p.talking} onClick={p.onTalk}><Icon name="talk" />댓글 {r.comments.length}</button>
            <button type="button" className={p.shared === null ? "act" : "act on"} onClick={p.onShare}><Icon name="share" /><span aria-live="polite">{p.shared === null ? "공유" : p.shared ? "주소 복사됨" : "복사하지 못했어요"}</span></button>
            {!p.own && <button type="button" className="act" aria-pressed={p.bell} onClick={p.onBell}><Icon name="bell" />{p.bell ? "알림 신청함" : "알림 신청"}</button>}
          </div>
          {p.talking && <Talk comments={r.comments} onSend={p.onComment} onRemove={p.onUncomment} />}
          <button type="button" className="more" aria-expanded={p.logOpen} aria-label={p.logOpen ? "이전 기록 접기" : "이전 기록 펼치기"} onClick={p.onLog}>
            <Icon name={p.logOpen ? "up" : "down"} size={24} />
          </button>
          {p.logOpen && log}
        </>
      )}
    </article>
  );
}

function Talk({ comments, onSend, onRemove }: { comments: Comment[]; onSend: (text: string) => Promise<boolean>; onRemove: (c: Comment) => void }) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    const t = draft.trim();
    if (!t || busy) return;
    setBusy(true);
    if (await onSend(t)) setDraft("");
    setBusy(false);
  };
  return (
    <div className="talk">
      {comments.map((c, i) => <p key={c.id ?? i}><b>{c.who}</b> {c.text}{c.mine && <button type="button" className="rm" aria-label="내 댓글 지우기" onClick={() => onRemove(c)}>지우기</button>}</p>)}
      <form onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <input aria-label="댓글 쓰기" placeholder="댓글 쓰기" maxLength={COMMENT_MAX} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button type="submit" className="pj-btn" disabled={busy}>남기기</button>
      </form>
    </div>
  );
}

function Earlier({ rows, onGo }: { rows: ProjectRecord[]; onGo: (id: string) => void }) {
  return (
    <section className="log" aria-label="이전 기록">
      {rows.map((g) => (
        <button type="button" key={g.id} onClick={() => onGo(g.id)}>
          <b className="st">{g.stage}</b>
          <Track stage={g.stage} />
          <span className="l">{g.line}</span>
          <span className="d"><span className="dot-sep">· </span>{g.date}</span>
        </button>
      ))}
      {rows.length === 0 && <p>이 작품의 첫 기록이에요.</p>}
    </section>
  );
}
