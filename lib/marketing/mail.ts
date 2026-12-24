// 소개 페이지 알림 신청의 메일 두 가지: 확인 메일, 시작 소식.
import { esc, wrap } from "@/lib/mail-templates";

const button = (href: string, label: string) => `<p style="margin:20px 0 0"><a href="${esc(href)}" style="display:inline-block;background:#a61e5c;color:#ffffff;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:700">${esc(label)}</a></p>`;
const h = (t: string) => `<h2 style="margin:0 0 12px;color:#2a2025;font-size:18px">${esc(t)}</h2>`;

export function confirmMail(p: { title: string; confirm: string; stop: string }) {
  const lead = `「${p.title}」이 시작되면 이 주소로 알려 드려요. 아래 버튼을 눌러야 신청이 끝나요.`;
  return {
    subject: `[아클링스] 「${p.title}」 알림 신청을 마쳐 주세요`,
    text: `${lead}\n\n신청 마치기: ${p.confirm}\n\n신청하지 않았다면 이 메일을 지우시면 돼요. 7일 뒤 주소도 지워져요.\n신청 지우기: ${p.stop}\n`,
    html: wrap(`${h("알림 신청을 마쳐 주세요")}<p style="margin:0">${esc(lead)}</p>${button(p.confirm, "신청 마치기")}<p style="margin:20px 0 0;font-size:12px">신청하지 않았다면 이 메일을 지우시면 돼요. 7일 뒤 주소도 지워져요. <a href="${esc(p.stop)}" style="color:#1f5a66">신청 지우기</a></p>`),
  };
}

// 홍보성 소식이라 제목 맨 앞에 (광고), 본문에 보내는 곳의 이름·연락처, 바로 거부하는 링크를 넣는다(정보통신망법 제50조)
export function startMail(p: { title: string; note: string; link: string; stop: string }) {
  const lead = `기다리던 「${p.title}」이 시작됐어요.`;
  const foot = "이 메일은 소개 페이지에서 알림을 신청한 분께 보내요. 보내는 곳: 아클링스 (hello@arklings.kr)";
  return {
    subject: `(광고) [아클링스] 「${p.title}」이 시작됐어요`,
    text: `${lead}\n${p.note ? `\n${p.note}\n` : ""}\n작품 보러 가기: ${p.link}\n\n${foot}\n수신거부(누르면 바로 멈춰요): ${p.stop}\n`,
    html: wrap(`${h(lead)}${p.note ? `<p style="margin:0;white-space:pre-wrap">${esc(p.note)}</p>` : ""}${button(p.link, "작품 보러 가기")}<p style="margin:24px 0 0;font-size:12px">${esc(foot)}<br /><a href="${esc(p.stop)}" style="color:#1f5a66">수신거부</a> · 누르면 바로 멈추고 주소를 지워요.</p>`),
  };
}
