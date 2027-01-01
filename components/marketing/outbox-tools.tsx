import { connectChannel, disconnectChannel, saveStyle } from "@/app/actions/studio-channels";
import type { MyAccount, MyStyle } from "@/lib/marketing/load";
import { dayTimeText } from "@/lib/marketing/numbers";
import { STYLE_MAX_CHARS } from "@/lib/marketing/style-file";
import { CHANNEL_LABEL, CHANNELS, type Channel } from "@/lib/marketing/types";
import { MkForm } from "./form";

// 배포함 옆 칸: 채널마다 따를 스타일 파일
export function StyleBox({ style, mine }: { style: MyStyle | null; mine: Partial<Record<Channel, string>> }) {
  return (
    <div className="c" style={{ gap: 12 }}>
      {CHANNELS.map((c) => (
        <div key={c} style={{ borderTop: "1px solid var(--line)", paddingTop: 8 }}>
          <p className="t sm" style={{ overflowWrap: "anywhere" }}><b>{CHANNEL_LABEL[c]}</b> · {mine[c] ?? (style ? "공통 파일을 따라요" : "파일 없음")}</p>
          <MkForm action={saveStyle} hidden={{ channel: c }} className="c" busyText="파일을 읽고 있어요…" confirmText={{ delete: `${CHANNEL_LABEL[c]} 지침 파일을 지울까요?` }}>
            <input className="in" style={{ minWidth: 0, paddingTop: 10 }} type="file" name="file" accept=".md,.markdown,.txt,.skill,.zip" aria-label={`${CHANNEL_LABEL[c]} 스타일 파일 고르기`} />
            <div className="f ac" style={{ gap: 12 }}><button className="lk">올리기</button>{mine[c] && <button className="lk" name="do" value="delete">지우기</button>}</div>
          </MkForm>
        </div>
      ))}
      <details>
        <summary className="lk">모든 채널 공통 파일</summary>
        <div className="c" style={{ gap: 8 }}>
          {style && <p className="t sm" style={{ overflowWrap: "anywhere" }}><b>{style.name}</b> · {dayTimeText(style.updated_at)}에 저장</p>}
          <MkForm key={style ? "change" : "first"} action={saveStyle} className="c" busyText="파일을 읽고 있어요…">
            <input className="in" style={{ minWidth: 0, paddingTop: 10 }} type="file" name="file" accept=".md,.markdown,.txt,.skill,.zip" aria-label="공통 스타일 파일 고르기" required />
            <button className="lk">{style ? "바꾸기" : "올리기"}</button>
          </MkForm>
          {style && (
            <MkForm action={saveStyle} className="c" confirmText={{ delete: "공통 스타일 파일을 지울까요? 이미 각색한 글은 그대로 남아요." }}>
              <textarea key={style.updated_at} className="in" name="body" rows={8} maxLength={STYLE_MAX_CHARS} defaultValue={style.body} aria-label="스타일 내용" />
              <div className="f w" style={{ gap: 12 }}><button className="lk" name="do" value="edit">고친 것 저장하기</button><button className="lk" name="do" value="delete">지우기</button></div>
            </MkForm>
          )}
        </div>
      </details>
      <p className="xs">.md, .txt, .skill, .zip을 받아요. 파일이 없으면 원본의 문체를 이어 가요.</p>
    </div>
  );
}

const NAME: Record<Channel, string> = { threads: "스레드", instagram: "인스타그램", x: "X", youtube: "유튜브" };
const ORDER: Channel[] = ["threads", "instagram", "x", "youtube"];
const NOTE: Partial<Record<Channel, string>> = { instagram: "비즈니스나 크리에이터 계정이어야 해요.", x: "X는 이 브라우저에 로그인된 계정으로 연결돼요.", threads: "이 브라우저에 로그인된 스레드 계정으로 연결돼요.", youtube: "채널이 있는 구글 계정을 골라 주세요." };
const handle = (c: Channel, name: string) => (c === "youtube" ? name : `@${name}`);

// 배포함 옆 칸: 채널마다 연결 한 번. 누르면 그 채널의 로그인·허용 화면으로 가고, 돌아오면 끝난다
export function AccountsBox({ accounts, ready }: { accounts: Partial<Record<Channel, MyAccount>>; ready: Channel[] }) {
  return (
    <div className="c" style={{ gap: 12 }}>
      {ORDER.map((c) => {
        const a = accounts[c];
        const on = !!a && !a.broken;
        return (
          <div key={c} style={{ borderTop: "1px solid var(--line)", paddingTop: 12 }}>
            <p className="t sm" style={{ overflowWrap: "anywhere" }}><b>{NAME[c]}</b> · {!ready.includes(c) ? "준비 중" : on ? handle(c, a.username) : a ? "연결이 끊겼어요" : "연결 전"}</p>
            {ready.includes(c) && (
              <div className="f w ac" style={{ gap: 8, marginTop: 8 }}>
                {!on && <MkForm action={connectChannel} hidden={{ channel: c }} busyText={`${NAME[c]}로 옮겨 가고 있어요…`}><button className="btnp">{a ? "다시 연결" : "연결"}</button></MkForm>}
                {a && <MkForm action={disconnectChannel} hidden={{ channel: c }} confirmText={{ default: `${NAME[c]} 연결을 끊을까요? 예약한 글은 올라가지 않아요.` }}><button className="btnq">연결 끊기</button></MkForm>}
              </div>
            )}
            {ready.includes(c) && !on && NOTE[c] && <p className="xs" style={{ marginTop: 4 }}>{NOTE[c]}</p>}
          </div>
        );
      })}
      <p className="xs">연결하면 배포함에서 올리고, 조회수와 좋아요, 댓글 수를 아클링스가 가져와요. 연결 전에는 글을 복사해 직접 올려요.</p>
    </div>
  );
}
