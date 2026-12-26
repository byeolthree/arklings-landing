import Link from "next/link";

// 스토리 목록 시안의 하단. 위쪽 구분선은 없다.
export function StoryFooter() {
  return (
    <footer className="border-t-0 text-[14px] leading-[1.6] text-[#574a50]">
      <div className="mx-auto flex max-w-[1440px] flex-wrap justify-between gap-5 px-4 pt-[22px] pb-[26px] min-[900px]:px-20">
        <div>
          <b className="text-[18px] text-[#2a2025]">Arklings</b>
          <p className="m-0 text-[13px]">
            한국 신화·고대사 기반 IP 스튜디오.
            <br />
            다양한 창작자가 함께 고유 세계관을 만들어갑니다.
          </p>
          <p className="m-0 text-[13px]">© 2026 Arklings. All rights reserved.</p>
        </div>
        <div className="flex flex-col items-end gap-1 text-[12px]">
          <span>이용약관 (준비 중)</span>
          <Link href="/privacy" className="text-inherit no-underline hover:text-[#861349]">
            개인정보처리방침
          </Link>
          <span>hello@arklings.kr</span>
        </div>
      </div>
    </footer>
  );
}
