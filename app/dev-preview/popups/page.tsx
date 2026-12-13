import type { Metadata } from "next";
import { PopupSheet } from "@/components/story-kingdom/notice-popup";

export const metadata: Metadata = {
  title: "안내 팝업",
  robots: { index: false },
};

export default function PopupsPage() {
  return <PopupSheet />;
}
