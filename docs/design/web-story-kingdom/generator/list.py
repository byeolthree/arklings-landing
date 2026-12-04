exec(open('/tmp/wgen/w.py').read())
WORKS=[('악의 꽃','[작가 이름]',['역사 판타지','궁중'],['사로국','압독국'],'연재 중 · 매주 금','#a61e5c'),
 ('사다함의 꿈','[작가 이름]',['전쟁','역사 판타지'],['구야국','사로국'],'연재 중 · 매주 화','#5f7c99'),
 ('단 하나의 꿈','[작가 이름]',['로맨스','신화'],['백제국','목지국'],'완결','#6f8a7a'),
 ('[스토리 제목]','[작가 이름]',['신화'],['부여','동예'],'연재 중 · 매주 수','#1f5a66'),
 ('[스토리 제목]','[작가 이름]',['궁중'],['탐라'],'완결','#d89a24'),
 ('[스토리 제목]','[작가 이름]',['전쟁'],['건마국'],'연재 중 · 매주 일','#574a50')]
def card(w,i):
    t,a,gs,ns,st,c=w
    return f'''<li style="min-width:0;list-style:none"><a href="StoryHome.dc.html" class="panel" style="display:flex;flex-direction:column;color:inherit;text-decoration:none;height:100%">
<div style="position:relative;aspect-ratio:16/9;background:{c};display:flex;align-items:flex-end;padding:14px;box-sizing:border-box">
<span style="position:absolute;top:14px;left:14px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.9);color:{c};display:grid;place-items:center">{ic('play',18)}</span>
<span style="padding:4px 12px;border-radius:999px;background:rgba(42,32,37,.55);color:#fff;font-size:13px">티저</span></div>
<div style="padding:20px 24px 22px;display:flex;flex-direction:column;gap:12px;flex:1">
<div><h3 class="serif" style="margin:0;font-size:20px;color:#2a2025">{t}</h3><p style="margin:2px 0 0;font-size:13px">{a} · {st}</p></div>
<div style="display:flex;flex-wrap:wrap;gap:6px">{''.join(gtag(g) for g in gs)}{''.join(ntag(n) for n in ns)}</div>
<p style="margin:auto 0 0;display:flex;gap:16px;font-size:13px"><span>추천 크레딧 <b style="color:#2a2025">[숫자]</b></span><span>추천한 프로듀서 <b style="color:#2a2025">[숫자]</b></span></p>
</div></a></li>'''
top=''.join(f'''<a href="StoryHome.dc.html" style="display:flex;align-items:center;gap:14px;min-height:64px;padding:10px 16px;border-radius:14px;background:#fff;color:inherit;text-decoration:none;box-shadow:0 2px 6px rgba(42,32,37,.05)">
<b style="font-size:22px;color:#a61e5c;width:24px;text-align:center">{i+1}</b><span style="width:44px;height:44px;border-radius:10px;background:{w[5]};flex:none"></span>
<span style="min-width:0"><b class="serif" style="display:block;font-size:15px;color:#2a2025">{w[0]}</b><span style="font-size:12px">{w[2][0]} · {w[4]}</span></span></a>''' for i,w in enumerate(WORKS[:4]))
genres=['전체','역사 판타지','궁중','전쟁','로맨스','신화']
gchips=''.join(f'<a href="#" style="display:inline-flex;align-items:center;min-height:44px;padding:0 18px;box-sizing:border-box;border-radius:999px;font-size:14px;text-decoration:none;{"background:#574a50;color:#fff;font-weight:700;border:1px solid #574a50" if g=="전체" else "background:#fff;color:#574a50;border:1px solid #e8dfe3"}">{g}</a>' for g in genres)
sorts=''.join(f'<a href="#" style="display:inline-flex;align-items:center;min-height:44px;padding:0 6px;font-size:14px;text-decoration:none;{"color:#2a2025;font-weight:700" if s=="인기순" else "color:#574a50"}">{s}</a>' for s in ['인기순','최신순','완결'])
natfilter=''.join(ntag(n) for n in NAT)
body=f'''{header('스토리','#f2ecee')}
{hero('스토리','카드를 눌러 아클링스의 스토리를 읽어 보세요.')}
<div class="gridz"><main style="max-width:1440px;margin:0 auto;padding:0 80px 120px;box-sizing:border-box">
<div style="position:relative;display:flex;gap:8px;max-width:640px;margin:0 auto 20px">
<label style="flex:1;display:flex"><span style="position:absolute;left:-9999px">스토리 찾기</span><input placeholder="제목이나 작가로 찾기" style="flex:1;min-width:0;height:44px;padding:0 18px;border:1px solid #e8dfe3;border-radius:999px;background:#fff;font:inherit;font-size:14px;box-sizing:border-box"></label>
<button class="btnp">검색</button>
<button class="btng" style="color:#a61e5c;border-color:#a61e5c;background:#fff" onClick="{{{{ toggle }}}}" aria-expanded="{{{{ open }}}}">{ic('filter',18)}필터</button>

</div>
<sc-if value="{{{{ open }}}}" hint-placeholder-val="{{{{ false }}}}"><div class="panel" style="margin:0 auto 16px;max-width:640px;padding:16px 18px;border-radius:16px;box-sizing:border-box">
<p style="margin:0 0 10px;font-size:12px;font-weight:700;color:#1f5a66">소속 나라</p><div style="display:flex;flex-wrap:wrap;gap:8px">{natfilter}</div></div></sc-if>
<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:8px">{gchips}</div>
<section style="margin-top:36px"><h2 style="margin:0 0 14px;font-size:18px;color:#2a2025">TOP</h2>
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px">{top}</div></section>
<section style="margin-top:44px"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;padding-top:20px;border-top:1px solid #e8dfe3">
<h2 style="margin:0;font-size:18px;color:#2a2025">전체 스토리 <span style="font-size:13px;font-weight:400;color:#574a50">[개수]편</span></h2><nav aria-label="정렬" style="display:flex;gap:10px">{sorts}</nav></div>
<ul style="display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:24px;margin:0;padding:0">{''.join(card(w,i) for i,w in enumerate(WORKS))}</ul></section>
</main></div>'''
print(page('StoryList.dc.html','스토리 목록',1440,1760,body,logic='state = { open: false };\nrenderVals() { return { open: this.state.open, toggle: () => this.setState({ open: !this.state.open }) }; }'))
