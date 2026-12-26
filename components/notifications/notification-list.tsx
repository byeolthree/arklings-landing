import Link from "next/link";
import { markAllNotificationsRead, openNotification } from "@/app/actions/notifications";
import { SubmitButton } from "@/components/submit-button";
import type { NavNoticeItem } from "@/lib/nav-notices";
import type { NotificationRow } from "@/lib/notifications";
import { formatKst } from "@/lib/time";
import "../creators/creators.css";
import "./notifications.css";

// 알림 목록(/notifications). 알림을 누르면 읽음 처리한 뒤 그 알림의 주소로 이동하고(openNotification), 「모두 읽음」은 안 읽은 알림을 한꺼번에 읽음으로 한다.
// 자바스크립트가 없어도 폼으로 동작한다.
export function NotificationList({ rows, collab = [] }: { rows: NotificationRow[] | null; collab?: NavNoticeItem[] }) {
  const unread = rows ? rows.filter((r) => r.readAt === null).length : 0;
  return (
    <div className="cr">
      <section className="cr-top">
        <div className="wrap">
          <h1 className="cr-title">알림</h1>
          <p className="cr-desc">협업 신청 결과와 새 대화 소식을 모아 보여 드려요.</p>
        </div>
      </section>
      <section className="cr-list">
        <div className="wrap nt-wrap">
          {collab.length > 0 && (
            <>
              <div className="nt-head">
                <p className="nt-count">
                  아직 답하지 않은 협업 신청 <b>{collab.length}</b>개
                </p>
              </div>
              <ul className="nt-rows">
                {collab.map((n) => (
                  <li key={n.id} className="panel nt-form">
                    <Link href={`/collab/${n.id}`} className="nt unread">
                      <span className="nt-dot" aria-hidden="true" />
                      <span className="nt-body">
                        <span className="nt-text">{n.text}</span>
                        <span className="nt-sub">{n.when} · 열어서 답하면 숫자에서 빠져요</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          {rows === null ? (
            <div className="panel cr-state" role="alert">
              <h2>알림을 불러오지 못했어요</h2>
              <p>잠시 뒤에 다시 열어 주세요.</p>
            </div>
          ) : rows.length === 0 && collab.length > 0 ? null : rows.length === 0 ? (
            <div className="panel cr-state">
              <h2>받은 알림이 없어요</h2>
              <p>보낸 협업 신청이 수락되거나 새 대화가 오면 여기에 알림이 와요.</p>
            </div>
          ) : (
            <>
              <div className="nt-head">
                <p className="nt-count">
                  읽지 않은 알림 <b>{unread}</b>개
                </p>
                {unread > 0 && (
                  <form action={markAllNotificationsRead}>
                    <SubmitButton className="btn btn-ghost" pendingLabel="읽음으로 바꾸는 중…">
                      모두 읽음
                    </SubmitButton>
                  </form>
                )}
              </div>
              <ul className="nt-rows">
                {rows.map((r) => (
                  <li key={r.id}>
                    <form action={openNotification} className="panel nt-form">
                      <input type="hidden" name="notification_id" value={r.id} />
                      <button type="submit" className={`nt${r.readAt === null ? " unread" : ""}`}>
                        <span className="nt-dot" aria-hidden="true" />
                        <span className="nt-body">
                          <span className="nt-text">{r.body}</span>
                          <span className="nt-sub">
                            {formatKst(r.createdAt)}
                            {r.readAt === null ? " · 읽지 않음" : ""}
                          </span>
                        </span>
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
