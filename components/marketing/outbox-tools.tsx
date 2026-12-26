import { connectThreads, disconnectThreads, saveStyle, tryThreads } from "@/app/actions/studio-channels";
import type { MyAccount, MyStyle } from "@/lib/marketing/load";
import { dayTimeText } from "@/lib/marketing/numbers";
import { STYLE_MAX_CHARS } from "@/lib/marketing/style-file";
import { ChannelIcon } from "./bits";
import { MkForm } from "./form";

// 배포함 위쪽 두 칸: 각색할 때 따를 내 스타일 파일, 바로 올릴 스레드 계정
export function OutboxTools({ style, threads, canConnect, trial }: { style: MyStyle | null; threads: MyAccount | null; canConnect: boolean; trial: boolean }) {
  return (
    <div className="mk-tools">
      <section className="card pad c" style={{ gap: 12 }}>
        <div>
          <h2 className="h3">내 스타일 파일</h2>
          <p className="sm" style={{ marginTop: 4 }}>말투와 문체, 줄바꿈처럼 글 쓰는 방식을 적은 파일(스킬 파일)을 올리면 AI가 각색할 때 그대로 따라요. 나만 볼 수 있어요.</p>
        </div>
        {style && <p className="t sm" style={{ overflowWrap: "anywhere" }}><b>{style.name}</b> · {dayTimeText(style.updated_at)}에 저장</p>}
        <MkForm key={style ? "change" : "first"} action={saveStyle} className="f ac w" busyText="파일을 읽고 있어요…">
          <input className="in" style={{ flex: "1 1 180px", minWidth: 0, paddingTop: 10 }} type="file" name="file" accept=".md,.markdown,.txt,.skill,.zip" aria-label="스타일 파일 고르기" required />
          <button className="btng" style={{ marginLeft: 8 }}>{style ? "바꾸기" : "올리기"}</button>
        </MkForm>
        {style ? (
          <details>
            <summary className="lk">보고 고치기</summary>
            <MkForm action={saveStyle} className="c" confirmText={{ delete: "스타일 파일을 지울까요? 이미 각색한 글은 그대로 남아요." }}>
              <textarea key={style.updated_at} className="in" name="body" rows={10} maxLength={STYLE_MAX_CHARS} defaultValue={style.body} aria-label="스타일 내용" />
              <div className="f w" style={{ gap: 8, marginTop: 10 }}><button className="btnq" name="do" value="edit">고친 것 저장하기</button><button className="lk" name="do" value="delete">지우기</button></div>
            </MkForm>
          </details>
        ) : (
          <p className="xs">파일이 없으면 원본의 문체를 이어 가요. .md, .txt, .skill, .zip을 받아요.</p>
        )}
      </section>

      <section className="card pad c" style={{ gap: 12 }}>
        <div className="f ac" style={{ gap: 12 }}><ChannelIcon channel="threads" size={40} /><div style={{ minWidth: 0 }}><h2 className="h3">스레드 계정</h2><p className="sm" style={{ overflowWrap: "anywhere" }}>{threads && !threads.broken ? <>글이 <b className="t">@{threads.username}</b>에 올라가요</> : threads ? "연결이 끊겼어요" : "아직 연결하지 않았어요"}</p></div></div>
        {!canConnect ? (
          <p className="sm">아클링스가 스레드에 앱을 등록해야 연결할 수 있어요. 등록이 끝날 때까지는 글을 복사해 직접 올려 주세요.</p>
        ) : (
          <>
            <p className="sm">연결하면 배포함에서 바로 올리거나 예약하고, 조회수와 좋아요, 댓글 수를 아클링스가 가져와요. 올리거나 예약한 글만 올라가요.</p>
            {(!threads || threads.broken) && <p className="xs">이 브라우저에서 로그인해 둔 스레드 계정으로 연결돼요. 허용하기 전에 화면에 나온 아이디를 확인해 주세요. 연결한 뒤에는 이 칸에 아이디가 나와요.</p>}
            {threads && !threads.broken && (
              <>
                <a className="lk" href={`https://www.threads.com/@${encodeURIComponent(threads.username)}`} target="_blank" rel="noreferrer">이 계정이 맞는지 스레드에서 보기</a>
                <details>
                  <summary className="lk">다른 계정으로 바꾸기</summary>
                  <div className="c" style={{ gap: 10 }}>
                    <p className="sm">스레드는 이 브라우저에 로그인된 계정으로 연결해요. 먼저 <a className="lk" style={{ display: "inline" }} href="https://www.threads.com/" target="_blank" rel="noreferrer">스레드</a>에서 원하는 계정으로 로그인한 뒤 아래 버튼을 눌러 주세요.</p>
                    <MkForm action={connectThreads} busyText="스레드로 옮겨 가고 있어요…" confirmText={{ default: `지금은 @${threads.username}에 연결돼 있어요. 바꾸면 예약한 글도 새 계정에 올라가요. 이미 올린 글은 @${threads.username}에 그대로 있어요.` }}><button className="btng">계정 바꾸기</button></MkForm>
                  </div>
                </details>
              </>
            )}
            {trial && threads && !threads.broken && (
              <details>
                <summary className="lk">비공개로 시험하기</summary>
                <MkForm action={tryThreads} className="c" busyText="시험 글을 보내고 있어요…">
                  <p className="sm">링크 없는 짧은 글 하나를 @{threads.username}에 보내요. 스레드 앱의 설정에서 계정을 비공개로 바꾼 뒤에 눌러 주세요. 팔로워에게는 보여요.</p>
                  <label className="f ac sm" style={{ gap: 8, minHeight: 44 }}><input type="checkbox" name="private" required />계정을 비공개로 바꿨어요</label>
                  <button className="btng">시험 글 하나 보내기</button>
                </MkForm>
              </details>
            )}
            <div className="f w" style={{ gap: 8 }}>
              {(!threads || threads.broken) && <MkForm action={connectThreads} busyText="스레드로 옮겨 가고 있어요…"><button className="btnp">{threads ? "다시 연결하기" : "스레드 계정 연결하기"}</button></MkForm>}
              {threads && <MkForm action={disconnectThreads} confirmText={{ default: "스레드 연결을 끊을까요? 예약한 글은 올라가지 않아요." }}><button className="btnq">연결 끊기</button></MkForm>}
            </div>
          </>
        )}
        <p className="xs">인스타그램, X, 유튜브는 각색한 글을 복사해 직접 올려요.</p>
      </section>
    </div>
  );
}
