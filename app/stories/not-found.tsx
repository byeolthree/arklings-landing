import Link from "next/link";
import "@/components/stories/stories.css";

export default function StoriesNotFound() {
  return (
    <div className="sk">
      <div className="sk-main" style={{ paddingTop: 80 }}>
        <div className="sk-note">
          <b>스토리를 찾을 수 없어요</b>
          주소가 바뀌었거나 아직 공개되지 않은 스토리예요.
          <div style={{ marginTop: 16 }}>
            <Link href="/stories" className="sk-btnp">스토리 목록으로</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
