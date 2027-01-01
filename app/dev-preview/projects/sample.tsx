import type { ProjectRecord } from "@/components/projects/types";
import dance from "./dance.jpg";
import hunter from "./hunter.jpg";
import "./sample.css";

// 「프로젝트」 샘플 화면에만 쓰는 지어낸 기록이다. 그래프 둘은 창작자가 붙인 그림을 흉내 낸 것이고, 아클링스가 그래프를 만드는 기능은 없다.
const HU = "벽화 속의 사냥꾼";
const DA = "불 꺼진 성의 춤";
const BE = "금허리띠의 주인";
const BR = "을지의 붓";

export const SAMPLE_ME = "서루";

const visitors = (
  <div className="pjs-a" role="img" aria-label="스레드에서 하루에 들어온 사람. 작품 소개를 올렸을 때 평균 12명, 1화 대목을 올렸을 때 평균 47명">
    <span>스레드에서 하루에 들어온 사람 <em>(12월 11일~17일, 18일~24일 평균)</em></span>
    <div className="g"><b>작품 소개를 올렸을 때</b><p><i /><strong>12명</strong></p></div>
    <div><b>1화 대목을 올렸을 때</b><p><i /><strong>47명</strong></p></div>
  </div>
);
const visitorsThumb = <span className="pjs-at"><i /><i /></span>;

const readers = (
  <div className="pjs-b">
    <svg viewBox="0 0 826 464" className="w" role="img" aria-label="1화를 연 100명 가운데 끝까지 읽은 사람은 31명에서 58명, 2화까지 연 사람은 12명에서 36명"><text x="40" y="46" fontSize="15" textAnchor="start" fill="#2a2025" fontWeight="700">1화를 연 100명 가운데</text><circle cx="560" cy="41" r="6" fill="#8fa3a8"/><text x="574" y="46" fontSize="14" textAnchor="start" fill="#574a50">설명으로 시작</text><circle cx="684" cy="41" r="6" fill="#a61e5c"/><text x="698" y="46" fontSize="14" textAnchor="start" fill="#574a50">장면으로 시작</text><path d="M110 372H730" stroke="#8fa3a8" strokeWidth="1"/><path d="M150 102.0L430 288.3L690 339.6" fill="none" stroke="#8fa3a8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><circle cx="150" cy="102.0" r="7" fill="#8fa3a8" stroke="#e3edef" strokeWidth="2"/><circle cx="430" cy="288.3" r="7" fill="#8fa3a8" stroke="#e3edef" strokeWidth="2"/><circle cx="690" cy="339.6" r="7" fill="#8fa3a8" stroke="#e3edef" strokeWidth="2"/><path d="M150 102.0L430 215.39999999999998L690 274.8" fill="none" stroke="#a61e5c" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><circle cx="150" cy="102.0" r="7" fill="#a61e5c" stroke="#e3edef" strokeWidth="2"/><circle cx="430" cy="215.39999999999998" r="7" fill="#a61e5c" stroke="#e3edef" strokeWidth="2"/><circle cx="690" cy="274.8" r="7" fill="#a61e5c" stroke="#e3edef" strokeWidth="2"/><text x="130" y="110.0" fontSize="22" textAnchor="end" fill="#2a2025" fontWeight="700">100명</text><text x="436" y="195.39999999999998" fontSize="32" textAnchor="middle" fill="#2a2025" fontWeight="700">58명</text><text x="708" y="285.8" fontSize="32" textAnchor="start" fill="#2a2025" fontWeight="700">36명</text><text x="424" y="322.3" fontSize="22" textAnchor="middle" fill="#574a50" fontWeight="700">31명</text><text x="708" y="347.6" fontSize="22" textAnchor="start" fill="#574a50" fontWeight="700">12명</text><text x="150" y="408" fontSize="14" textAnchor="middle" fill="#574a50">1화를 연 사람</text><text x="430" y="408" fontSize="14" textAnchor="middle" fill="#574a50">1화를 끝까지 읽은 사람</text><text x="690" y="408" fontSize="14" textAnchor="middle" fill="#574a50">2화까지 연 사람</text></svg>
    <svg viewBox="0 0 354 288" className="m" role="img" aria-label="1화를 연 100명 가운데 끝까지 읽은 사람은 31명에서 58명, 2화까지 연 사람은 12명에서 36명"><text x="16" y="28" fontSize="13" textAnchor="start" fill="#2a2025" fontWeight="700">1화를 연 100명 가운데</text><circle cx="21" cy="47" r="5" fill="#8fa3a8"/><text x="32" y="51" fontSize="12" textAnchor="start" fill="#574a50">설명으로 시작</text><circle cx="125" cy="47" r="5" fill="#a61e5c"/><text x="136" y="51" fontSize="12" textAnchor="start" fill="#574a50">장면으로 시작</text><path d="M40 236H318" stroke="#8fa3a8"/><path d="M64 86.0L184 189.5L290 218.0" fill="none" stroke="#8fa3a8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/><circle cx="64" cy="86.0" r="5.5" fill="#8fa3a8" stroke="#e3edef" strokeWidth="2"/><circle cx="184" cy="189.5" r="5.5" fill="#8fa3a8" stroke="#e3edef" strokeWidth="2"/><circle cx="290" cy="218.0" r="5.5" fill="#8fa3a8" stroke="#e3edef" strokeWidth="2"/><path d="M64 86.0L184 149.0L290 182.0" fill="none" stroke="#a61e5c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/><circle cx="64" cy="86.0" r="5.5" fill="#a61e5c" stroke="#e3edef" strokeWidth="2"/><circle cx="184" cy="149.0" r="5.5" fill="#a61e5c" stroke="#e3edef" strokeWidth="2"/><circle cx="290" cy="182.0" r="5.5" fill="#a61e5c" stroke="#e3edef" strokeWidth="2"/><text x="78" y="84.0" fontSize="16" textAnchor="start" fill="#2a2025" fontWeight="700">100명</text><text x="192" y="135.0" fontSize="24" textAnchor="middle" fill="#2a2025" fontWeight="700">58명</text><text x="294" y="168.0" fontSize="24" textAnchor="middle" fill="#2a2025" fontWeight="700">36명</text><text x="174" y="213.5" fontSize="16" textAnchor="middle" fill="#574a50" fontWeight="700">31명</text><text x="294" y="207.0" fontSize="16" textAnchor="middle" fill="#574a50" fontWeight="700">12명</text><text x="64" y="258" fontSize="12" textAnchor="middle" fill="#574a50">1화를</text><text x="64" y="274" fontSize="12" textAnchor="middle" fill="#574a50">연 사람</text><text x="184" y="258" fontSize="12" textAnchor="middle" fill="#574a50">1화를 끝까지</text><text x="184" y="274" fontSize="12" textAnchor="middle" fill="#574a50">읽은 사람</text><text x="290" y="258" fontSize="12" textAnchor="middle" fill="#574a50">2화까지</text><text x="290" y="274" fontSize="12" textAnchor="middle" fill="#574a50">연 사람</text></svg>
  </div>
);
const readersThumb = (
  <svg viewBox="0 0 112 72" aria-hidden="true"><path d="M14 14L56 48L98 58" fill="none" stroke="#8fa3a8" strokeWidth="3" /><path d="M14 14L56 33L98 44" fill="none" stroke="#a61e5c" strokeWidth="3" /><circle cx="98" cy="44" r="4" fill="#a61e5c" /><circle cx="98" cy="58" r="4" fill="#8fa3a8" /></svg>
);

type Row = Omit<ProjectRecord, "id" | "group" | "mine" | "saves" | "comments"> & Partial<Pick<ProjectRecord, "saves" | "comments">>;
const ROWS: Row[] = [
  { stage: "공개", by: "하연", work: DA, date: "12월 26일", line: "「불 꺼진 성의 춤」 3화" },
  { stage: "홍보", by: SAMPLE_ME, work: BE, date: "12월 25일", line: "「금허리띠의 주인」 1화를 X에 배포" },
  { stage: "홍보", by: "도담", work: HU, date: "12월 25일", line: "「벽화 속의 사냥꾼」 1화를 스레드에 배포", saves: 41, media: { kind: "node", full: visitors, thumb: visitorsThumb }, text: "스레드에 작품 소개를 올렸을 때는 하루에 열두 명쯤 들어왔어요. 12월 18일부터 소개를 빼고 1화에서 사냥꾼이 활을 내리는 대목만 잘라 올렸어요. 링크는 맨 끝이 아니라 첫 글에 붙였어요.", comments: [{ who: "하연", text: "대목은 몇 줄이나 잘랐어요?" }, { who: "도담", text: "여섯 줄이요. 활을 내리는 순간에서 끊었어요." }] },
  { stage: "기획", by: "노을", work: BR, date: "12월 24일", line: "「을지의 붓」 기획안" },
  { stage: "공개", by: "도담", work: HU, date: "12월 24일", line: "「벽화 속의 사냥꾼」 5화" },
  { stage: "홍보", by: "하연", work: DA, date: "12월 24일", line: "「불 꺼진 성의 춤」 2화를 인스타그램에 배포" },
  { stage: "조정", by: "하연", work: DA, date: "12월 22일", line: "「불 꺼진 성의 춤」 1화를 고침", saves: 34, media: { kind: "node", full: readers, thumb: readersThumb }, text: "1화 첫머리가 성의 역사를 설명하는 글이었는데, 거기서 절반이 나갔어요. 12월 14일에 그 설명을 2화로 옮기고 무희가 적장 앞에 서는 장면부터 시작했어요.", comments: [{ who: "노을", text: "설명을 옮기고 2화는 괜찮았나요?" }] },
  { stage: "기획", by: "미르", work: "소금길의 아이", date: "12월 21일", line: "「소금길의 아이」 기획안" },
  { stage: "제작", by: "도담", work: HU, date: "12월 20일", line: "「벽화 속의 사냥꾼」 표지", saves: 23, media: { kind: "image", url: hunter.src, alt: "말을 탄 사냥꾼이 호랑이를 쫓는 벽화 그림", fit: "cover" }, text: "표지를 어두운 밤 장면으로 만들었더니 휴대폰에서는 사냥꾼이 보이지 않았어요. 벽화처럼 황토색 바탕을 깔고 말과 호랑이를 한 줄로 세우니 작은 화면에서도 무슨 장면인지 보였어요.", comments: [] },
  { stage: "홍보", by: "노을", work: BR, date: "12월 19일", line: "「을지의 붓」 소개를 유튜브에 배포" },
  { stage: "공개", by: SAMPLE_ME, work: BE, date: "12월 19일", line: "「금허리띠의 주인」 1화" },
  { stage: "공개", by: "하연", work: DA, date: "12월 17일", line: "「불 꺼진 성의 춤」 2화", saves: 18, media: { kind: "image", url: dance.src, alt: "비 젖은 마당에서 춤추는 무희", fit: "cover", position: "50% 47%" }, text: "금요일 밤 열한 시에 공개했더니 댓글이 다음 날 낮에야 달렸어요. 2화는 수요일 저녁 여덟 시에 열고, 이 춤 장면을 한 시간 먼저 보여 줬어요. 그날 밤에 댓글이 스물세 개 달렸어요.", comments: [{ who: "미르", text: "수요일로 정한 까닭이 있어요?" }] },
  { stage: "기획", by: "도담", work: HU, date: "12월 11일", line: "「벽화 속의 사냥꾼」 기획안" },
  { stage: "기획", by: "하연", work: DA, date: "12월 9일", line: "「불 꺼진 성의 춤」 기획안" },
  { stage: "기획", by: SAMPLE_ME, work: BE, date: "12월 8일", line: "「금허리띠의 주인」 기획안" }
];

export const SAMPLE_RECORDS: ProjectRecord[] = ROWS.map((r, i) => ({ saves: 0, comments: [], ...r, id: String(i), group: r.work, mine: r.by === SAMPLE_ME }));
