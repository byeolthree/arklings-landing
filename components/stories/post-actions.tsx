"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addComment, deleteComment, deletePost, loadComments, toggleLike, type CommentView } from "@/app/actions/kingdom";
import { ago } from "@/components/stories/shared";

// 글 아래 「좋아요·댓글·지우기」. 로그인하지 않았으면 눌렀을 때 로그인 화면으로 보낸다. 최종 권한은 서버 동작과 DB 규칙이 확인한다.
export function PostActions({ postId, liked, likes, comments, mine, loggedIn }: { postId: string; liked: boolean; likes: number; comments: number; mine: boolean; loggedIn: boolean }) {
  const router = useRouter();
  const [isLiked, setLiked] = useState(liked);
  const [likeCount, setLikeCount] = useState(likes);
  const [commentCount, setCommentCount] = useState(comments);
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<CommentView[] | null>(null);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const toLogin = () => router.push(`/login?next=${encodeURIComponent("/kingdom")}`);

  function like() {
    if (!loggedIn) return toLogin();
    const next = !isLiked;
    setLiked(next);
    setLikeCount((c) => c + (next ? 1 : -1));
    start(async () => {
      const r = await toggleLike(postId, next);
      if (!r.ok) {
        setLiked(!next);
        setLikeCount((c) => c + (next ? -1 : 1));
        setMsg(r.message ?? "");
      } else setMsg("");
    });
  }
  async function toggleComments() {
    const next = !open;
    setOpen(next);
    if (next && list === null) {
      const r = await loadComments(postId);
      setList(r.comments);
      if (!r.ok) setMsg(r.message ?? "");
    }
  }
  function send() {
    if (!loggedIn) return toLogin();
    start(async () => {
      const r = await addComment(postId, text);
      if (!r.ok) return setMsg(r.message ?? "");
      setMsg("");
      setText("");
      setCommentCount((c) => c + 1);
      setList((await loadComments(postId)).comments);
    });
  }
  function removeComment(id: string) {
    start(async () => {
      const r = await deleteComment(id);
      if (!r.ok) return setMsg(r.message ?? "");
      setCommentCount((c) => Math.max(0, c - 1));
      setList((l) => (l ?? []).filter((c) => c.id !== id));
    });
  }
  function removePost() {
    if (!window.confirm("이 글을 지울까요? 지우면 되돌릴 수 없어요.")) return;
    start(async () => {
      const r = await deletePost(postId);
      if (!r.ok) return setMsg(r.message ?? "");
      router.refresh();
    });
  }
  return (
    <div className="kd-act">
      <div className="kd-meta">
        <button type="button" onClick={like} aria-pressed={isLiked} disabled={pending} className={isLiked ? "on" : ""}>
          {isLiked ? "♥" : "♡"} 좋아요 {likeCount}
        </button>
        <button type="button" onClick={toggleComments} aria-expanded={open}>댓글 {commentCount}</button>
        {mine && <button type="button" onClick={removePost} disabled={pending} className="del">지우기</button>}
      </div>
      {msg && <p role="alert" className="kd-err">{msg}</p>}
      {open && (
        <div className="kd-cm">
          {list === null ? <p>불러오는 중…</p> : list.length === 0 ? <p>아직 댓글이 없어요.</p> : list.map((c) => (
            <p key={c.id}><b>{c.nickname}</b> {c.body} <span>· {ago(c.created_at)}</span>{c.mine && <button type="button" className="del" onClick={() => removeComment(c.id)} disabled={pending}>지우기</button>}</p>
          ))}
          <div className="kd-cmf">
            <input value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder={loggedIn ? "댓글을 적어 주세요 (500자)" : "로그인하면 댓글을 쓸 수 있어요"} aria-label="댓글 내용" />
            <button type="button" onClick={send} disabled={pending || (loggedIn && !text.trim())}>올리기</button>
          </div>
        </div>
      )}
    </div>
  );
}
