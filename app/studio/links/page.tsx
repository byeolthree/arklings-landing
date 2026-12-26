import type { Metadata } from "next";
import { saveSlug } from "@/app/actions/studio-marketing";
import { ChannelIcon, LoadFail, MkPage } from "@/components/marketing/bits";
import { CopyButton, MkForm } from "@/components/marketing/form";
import { LinkPageBody } from "@/components/studio/link-page";
import { requireUser } from "@/lib/auth";
import { publicBase } from "@/lib/marketing/link";
import { ensureLinkSlug, loadLinkItems } from "@/lib/marketing/load";
import { CHANNEL_LABEL, CHANNELS } from "@/lib/marketing/types";

export const metadata: Metadata = { title: "내 작품 · 프로필 링크", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function StudioLinksPage() {
  await requireUser("/studio/links");
  const head = { tab: "links", title: "프로필 링크", desc: "채널 프로필에 이 주소를 걸어 두세요" } as const;
  const slug = await ensureLinkSlug();
  if (!slug.ok) return <MkPage {...head}><LoadFail message={slug.message} /></MkPage>;
  const [site, page] = await Promise.all([publicBase(), loadLinkItems(slug.data, null)]);
  const url = `${site.url}/links/${slug.data}`;
  return (
    <MkPage {...head}>
      <div className="st-links">
        <div className="c" style={{ gap: 24, minWidth: 0 }}>
          <section className="card pad">
            <h2 className="h2" style={{ marginBottom: 14 }}>채널마다 주소가 달라요</h2>
            {CHANNELS.map((c) => <div key={c} className="st-ch"><ChannelIcon channel={c} /><span style={{ flex: 1, minWidth: 0 }}><b className="t" style={{ fontSize: 15 }}>{CHANNEL_LABEL[c]}</b><span className="sm" style={{ display: "block", color: "var(--teal)", overflowWrap: "anywhere" }}>{`${url}?c=${c}`.replace(/^https?:\/\//, "")}</span></span><CopyButton text={`${url}?c=${c}`} label="주소 복사" className={c === "instagram" ? "btnp" : "btng"} style={{ flex: "none" }} /></div>)}
            {!site.live && <p className="hint">여기는 미리보기 사이트예요. 이 주소는 이 기능이 실제 사이트에 공개된 뒤부터 열려요.</p>}
          </section>
          <section className="card pad">
            <MkForm action={saveSlug} className="f w jb">
              <div className="f w" style={{ gap: 12, alignItems: "flex-end" }}><div><label className="lb" htmlFor="l-s">주소 끝 글자</label><input className="in" id="l-s" name="slug" defaultValue={slug.data} minLength={3} maxLength={30} required autoCapitalize="none" spellCheck={false} style={{ maxWidth: 260 }} /></div><button className="btnq" style={{ minHeight: 48 }}>바꾸기</button></div>
              <a className="btnt" href={`/links/${slug.data}`} target="_blank" style={{ alignSelf: "flex-end", minHeight: 48 }}>독자 화면 보기</a>
            </MkForm>
            <p className="hint">영어 소문자와 숫자로 적어요. 바꾸면 전에 걸어 둔 주소는 열리지 않아요.</p>
          </section>
        </div>
        <div className="st-phone" aria-label="독자 화면 미리보기" role="group"><LinkPageBody preview name={page.ok ? page.data?.name ?? "" : ""} items={page.ok ? page.data?.items ?? [] : []} /></div>
      </div>
    </MkPage>
  );
}
