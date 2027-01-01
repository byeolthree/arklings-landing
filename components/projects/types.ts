import type { ReactNode } from "react";

// 작품이 거치는 다섯 단계. 조정 다음에는 2차 창작이 같은 다섯 단계를 다시 거친다.
export const STAGES = ["기획", "제작", "홍보", "공개", "조정"] as const;
export type Stage = (typeof STAGES)[number];

// fit: 사진은 칸을 꽉 채우고(cover), 창작자가 붙인 그림은 그래프일 수 있어 잘리지 않게 한다(contain).
export type Media =
  | { kind: "image" | "video"; url: string; alt: string; fit?: "cover" | "contain"; position?: string; path?: string }
  | { kind: "node"; full: ReactNode; thumb: ReactNode };

export type Comment = { id?: string; who: string; text: string; mine?: boolean };

// 기록 한 건. 기획안 올라옴·작품 공개·채널 배포는 line 한 줄이고, text나 media가 있으면(특이사항·성과) 크게 보인다.
export type ProjectRecord = {
  id: string;
  stage: Stage;
  by: string;
  work: string;
  group: string; // 같은 작품의 기록은 이 값이 같다
  mine: boolean;
  date: string;
  line: string;
  text?: string;
  media?: Media;
  saves: number;
  comments: Comment[];
};
