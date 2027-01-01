import type { Metadata } from "next";
import { saveSlug } from "@/app/actions/studio-marketing";
import { LoadFail, MkPage } from "@/components/marketing/bits";
import { CopyButton, MkForm } from "@/components/marketing/form";
import { Kv, Sec } from "@/components/marketing/side";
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
  const show = url.replace(/^https?:\/\//, "");
  const side = (
    <>
      <Sec title="주소 끝 글자">
        <Kv k="지금" v={slug.data} />
        <details>
          <summary className="lk">바꾸기</summary>
          <MkForm action={saveSlug} className="c"><input className="in" name="slug" aria-label="주소 끝 글자" defaultValue={slug.data} minLength={3} maxLength={30} required autoCapitalize="none" spellCheck={false} style={{ marginBottom: 8 }} /><button className="btng">바꾸기</button><p className="hint">영어 소문자와 숫자로 적어요.</p></MkForm>
        </details>
      </Sec>
      <Sec title="알아 둘 것">
        <p className="sm">끝 글자를 바꾸면 전에 걸어 둔 주소는 열리지 않아요.</p>
        {!site.live && <p className="sm" style={{ marginTop: 8 }}>여기는 미리보기 사이트라 주소도 미리보기 사이트의 주소예요.</p>}
      </Sec>
    </>
  );
  return (
    <MkPage {...head} side={side} bar={<a className="btng" href={`/links/${slug.data}`} target="_blank">독자 화면 보기</a>}>
      <div className="panel k-links">
        <div className="l">
          {CHANNELS.map((c) => <div key={c} className="k-art k-ch-row"><div style={{ flex: "1 1 220px", minWidth: 0 }}><b className="t" style={{ fontSize: 16 }}>{CHANNEL_LABEL[c]}</b><span className="sm" style={{ display: "block", color: "var(--teal)", overflowWrap: "anywhere" }}>{`${show}?c=${c}`}</span></div><CopyButton text={`${url}?c=${c}`} label="주소 복사" className={c === "instagram" ? "btnp" : "btng"} style={{ flex: "none" }} /></div>)}
        </div>
        <div className="r" aria-label="독자 화면 미리보기" role="group">
          <p className="sm" style={{ fontWeight: 700, color: "var(--teal)", marginBottom: 24 }}>독자에게 보이는 화면</p>
          <LinkPageBody preview name={page.ok ? page.data?.name ?? "" : ""} items={page.ok ? page.data?.items ?? [] : []} />
        </div>
      </div>
    </MkPage>
  );
}
