exec(open('/tmp/wgen/w.py').read())
LATTICE="background-color:#2a2025;background-image:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,transparent 1px 28px),repeating-linear-gradient(90deg,rgba(255,255,255,.035) 0 1px,transparent 1px 28px),radial-gradient(120% 90% at 85% 10%,rgba(166,30,92,.55),transparent 60%),radial-gradient(90% 80% at 0% 100%,rgba(31,90,102,.45),transparent 60%)"
def ph(label,ratio='16/9',dark=False,extra=''):
    bg='rgba(255,255,255,.06)' if dark else '#f3eef0'
    bd='rgba(255,255,255,.18)' if dark else '#e8dfe3'
    col='rgba(255,255,255,.7)' if dark else '#8a7a81'
    return f'<div style="aspect-ratio:{ratio};border-radius:14px;border:1px dashed {bd};background:{bg};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:{col};font-size:12px;{extra}">{ic("img",22)}{label}</div>'
def wtag(t):
    return f'<span style="padding:3px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.35);color:#fff;font-size:12px">{t}</span>'
eps=[(1,'free',''),(2,'free','이어보기'),(3,'pass',''),(4,'pass',''),(5,'pass','')]
def eprow(n,a,st):
    badge=(f'<span style="padding:3px 10px;border-radius:999px;background:#1f5a66;color:#fff;font-size:12px">무료</span>' if a=='free'
        else f'<span style="display:inline-flex;align-items:center;gap:4px;font-size:12px;color:#574a50">{ic("lock",16)}이용권</span>')
    stx=f'<span style="font-size:12px;font-weight:700;color:{"#a61e5c" if st=="이어보기" else "#8a7a81"}">{st}</span>' if st else ''
    return f'''<li style="list-style:none"><a href="{"Episode.dc.html" if a=="free" else "Popups.dc.html"}" style="display:flex;align-items:center;gap:20px;padding:14px 0;border-bottom:1px solid #e8dfe3;color:inherit;text-decoration:none">
<div style="width:168px;flex:none">{ph('[회차 그림]')}</div>
<div style="flex:1;min-width:0"><p style="margin:0;font-size:13px;color:#8a7a81">{n}화 · [공개일]</p><b style="display:block;margin-top:2px;font-size:16px;color:#2a2025">[회차 제목]</b><p style="margin:4px 0 0;font-size:13px">[회차 소개 한 줄]</p></div>
<div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">{badge}{stx}</div></a></li>'''
def fan(kind):
    meta={'밈':('[밈 이미지]','1/1'),'자문':('[자문 글 대표 그림]','4/3'),'2차 창작 제품':('[제품 사진]','1/1')}[kind]
    foot = ('<p style="margin:6px 0 0;font-size:13px;color:#2a2025"><b>[가격]</b></p>' if kind=='2차 창작 제품' else '')
    return f'''<a href="#" class="panel" style="display:flex;flex-direction:column;gap:10px;padding:12px;border-radius:18px;color:inherit;text-decoration:none">
{ph(meta[0],meta[1])}<div style="padding:0 4px 4px"><b style="display:block;font-size:14px;color:#2a2025">[제목]</b>
<p style="margin:4px 0 0;display:flex;align-items:center;gap:6px;font-size:12px">[닉네임] {ntag('사로국')}</p>{foot}
<p style="margin:8px 0 0;display:flex;gap:12px;font-size:12px">{ic('heart',15)}[수] <span style="margin-left:auto;color:#1f5a66">{ic('share',15)}</span></p></div></a>'''
tabs=''.join(f'<button onClick="{{{{ pick{i} }}}}" aria-pressed="{{{{ on{i} }}}}" style="min-height:44px;padding:0 18px;border-radius:999px;border:1px solid {{{{ bd{i} }}}};background:{{{{ bg{i} }}}};color:{{{{ fg{i} }}}};font:inherit;font-size:14px;font-weight:700;cursor:pointer">{k}</button>' for i,k in enumerate(['밈','자문','2차 창작 제품']))
grids=''.join(f'<sc-if value="{{{{ on{i} }}}}" hint-placeholder-val="{{{{ {"true" if i==0 else "false"} }}}}"><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:20px">{fan(k)*4}</div></sc-if>' for i,k in enumerate(['밈','자문','2차 창작 제품']))
rel=''.join(f'''<a href="StoryHome.dc.html" style="display:flex;gap:14px;align-items:center;color:inherit;text-decoration:none"><div style="width:120px;flex:none">{ph('[표지]')}</div>
<span style="display:flex;flex-direction:column;gap:4px"><span style="align-self:flex-start;padding:2px 10px;border-radius:999px;background:#d89a24;color:#fff;font-size:12px">{tag}</span><b class="serif" style="font-size:16px;color:#2a2025">{t}</b></span></a>''' for t,tag in [('사다함의 꿈','같은 인물'),('[스토리 제목]','같은 나라'),('[스토리 제목]','같은 나라')])
body=f'''{header('스토리','#2a2025').replace('color:#574a50','color:rgba(255,255,255,.78)').replace('background:#fff;color:#a61e5c','background:transparent;color:#fff;border-color:rgba(255,255,255,.6)')}
<section style="{LATTICE};color:#fff">
<div style="max-width:1440px;margin:0 auto;padding:24px 80px 56px;box-sizing:border-box">
<a href="StoryList.dc.html" style="display:inline-flex;align-items:center;gap:6px;min-height:44px;font-size:13px;color:rgba(255,255,255,.8)">{ic('back',16)}스토리 목록</a>
<div style="display:flex;flex-wrap:wrap;gap:48px;align-items:center;margin-top:16px">
<div style="flex:5 1 360px;min-width:0;display:flex;flex-direction:column;gap:18px">
<p style="margin:0;font-size:13px;letter-spacing:.08em;color:#e8b8cc">연재 중 · 매주 금요일</p>
<h1 class="serif" style="margin:0;font-size:56px;line-height:1.15;color:#fff">악의 꽃</h1>
<p style="margin:0;font-size:15px;color:rgba(255,255,255,.8)">[작가 이름]</p>
<p style="margin:0;max-width:520px;font-size:16px;line-height:1.8;color:rgba(255,255,255,.88)">[한 줄 줄거리. 전체 줄거리는 아래 「줄거리 더 보기」에서 펼칩니다.]</p>
<div style="display:flex;flex-wrap:wrap;gap:6px">{wtag('역사 판타지')}{wtag('궁중')}{ntag('사로국',True)}{ntag('압독국',True)}</div>
<div style="display:flex;gap:28px;padding:14px 0;border-top:1px solid rgba(255,255,255,.15);border-bottom:1px solid rgba(255,255,255,.15)">
<span><span style="display:block;font-size:12px;color:rgba(255,255,255,.65)">추천 크레딧</span><b style="font-size:24px">[숫자]</b></span>
<span><span style="display:block;font-size:12px;color:rgba(255,255,255,.65)">추천한 프로듀서</span><b style="font-size:24px">[숫자]</b></span>
<span><span style="display:block;font-size:12px;color:rgba(255,255,255,.65)">회차</span><b style="font-size:24px">[개수]화</b></span></div>
<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;max-width:460px">
<a href="Popups.dc.html" class="btnp" style="width:100%">{ic('thumb',18)}크레딧으로 추천</a>
<button class="btng" style="width:100%;color:#fff;border-color:rgba(255,255,255,.7)">{ic('share',18)}공유</button></div>
</div>
<div style="flex:7 1 480px;min-width:0;position:relative">
{ph('[티저 영상 · 키 아트]','16/9',True,'border-radius:22px')}
<button aria-label="티저 재생" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:72px;height:72px;border-radius:50%;border:0;background:rgba(255,255,255,.92);color:#a61e5c;display:grid;place-items:center">{ic('play',28)}</button>
</div></div></div></section>
<main style="max-width:1440px;margin:0 auto;padding:48px 80px 120px;box-sizing:border-box;display:flex;flex-direction:column;gap:64px">
<section><div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px"><h2 style="margin:0;font-size:22px;color:#2a2025">회차</h2>
</div>
<ul style="margin:8px 0 0;padding:0">{''.join(eprow(*e) for e in eps)}</ul>
<a href="#" class="btng" style="margin-top:20px;width:100%">회차 더 보기</a></section>
<section><h2 style="margin:0 0 6px;font-size:22px;color:#2a2025">팬들이 만든 악의 꽃</h2><p style="margin:0 0 18px;font-size:14px">프로듀서들이 올린 밈, 자문, 2차 창작 제품이에요.</p>
<div role="group" aria-label="종류" style="display:flex;gap:8px;margin-bottom:20px">{tabs}</div>{grids}</section>
<section style="padding:28px;border-radius:22px;background:#f5ecf0"><h2 style="margin:0 0 16px;font-size:18px;color:#2a2025">줄거리 더 보기</h2>
<p style="margin:0;max-width:860px;font-size:15px;line-height:1.8;color:#2a2025">[전체 줄거리]</p></section>
<section><h2 style="margin:0 0 16px;font-size:18px;color:#2a2025">같은 세계의 스토리</h2>
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:24px">{rel}</div></section>
</main>'''
L='''state = { tab: 0 };
renderVals() {
const v = {};
[0,1,2].forEach((i) => { const on = this.state.tab === i; v['on'+i] = on; v['pick'+i] = () => this.setState({ tab: i }); v['bg'+i] = on ? '#574a50' : '#fff'; v['fg'+i] = on ? '#fff' : '#574a50'; v['bd'+i] = on ? '#574a50' : '#e8dfe3'; });
return v;
}'''
print(page('StoryHome.dc.html','스토리 홈',1440,2600,body,logic=L))
