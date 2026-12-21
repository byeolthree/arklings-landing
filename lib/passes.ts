import { createAuthClient } from "@/lib/supabase/server";

// 이용권 안내 팝업(W4)에 보이는 상품 한 줄. 값(이름·가격·기간)은 pass_products에서만 읽고 코드에 적지 않는다.
export type PassProductView = { id: string; name: string; priceText: string; periodText: string };

export const priceText = (won: number) => `${won.toLocaleString("ko-KR")}원`;
export const periodText = (days: number | null) => (days == null ? "기간 제한 없음" : `${days}일`);

// 게시된 상품만(DB 읽기 규칙이 숨긴 상품을 걸러 준다). 읽기에 실패하면 null → 팝업은 「준비 중」으로 본다.
export async function loadPassProducts(): Promise<PassProductView[] | null> {
  try {
    const sb = await createAuthClient();
    const r = await sb.from("pass_products").select("id, name, price_won, duration_days").eq("is_published", true).order("sort_order").order("created_at").limit(20);
    if (r.error) return null;
    return ((r.data ?? []) as { id: string; name: string; price_won: number; duration_days: number | null }[]).map((p) => ({ id: p.id, name: p.name, priceText: priceText(p.price_won), periodText: periodText(p.duration_days) }));
  } catch {
    return null;
  }
}
