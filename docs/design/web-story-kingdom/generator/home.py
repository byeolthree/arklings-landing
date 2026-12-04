exec(open('/tmp/wgen/w.py').read())
eps=[(1,'[회차 제목]','free'),(2,'[회차 제목]','pass'),(3,'[회차 제목]','pass'),(4,'[회차 제목]','pass'),(5,'[회차 제목]','pass')]
def eprow(n,t,a):
    right=(f'<span style="padding:3px 10px;border-radius:999px;background:#1f5a66;color:#fff;font-size:12px">무료</span>' if a=='free'
           else f'<span style="display:inline-flex;align-items:center;gap:4px;font-size:12px;color:#574a50">{ic("lock",16)}이용권</span>')
    return f'''<li style="list-style:none;border-top:1px solid #e8dfe3"><a href="{"Episode.dc.html" if a=="free" else "Popups.dc.html"}" style="display:flex;align-items:center;gap:20px;min-height:72px;padding:12px 4px;color:inherit;text-decoration:none">
<b style="width:48px;font-size:15px;color:#2a2025">{n}화</b><span style="flex:1;min-width:0"><b style="display:block;font-size:15px;color:#2a2025">{t}</b><span style="font-size:13px">[회차 소개 한 줄]</span></span>{right}</a></li>'''
rel=[('사다함의 꿈','같은 인물','#5f7c99',['구야국','사로국']),('[스토리 제목]','같은 나라','#1f5a66',['사로국'])]
relc=''.join(f'''<a href="StoryHome.dc.html" class="panel" style="display:flex;gap:16px;align-items:center;padding:14px;color:inherit;text-decoration:none">
<span style="width:96px;aspect-ratio:16/9;border-radius:10px;background:{c};flex:none"></span>
<span style="display:flex;flex-direction:column;gap:6px;min-width:0"><span style="align-self:flex-start;padding:2px 10px;border-radius:999px;background:#d89a24;color:#fff;font-size:12px">{tag}</span>
<b class="serif" style="font-size:16px;color:#2a2025">{t}</b><span style="display:flex;gap:6px">{''.join(ntag(n) for n in ns)}</span></span></a>''' for t,tag,c,ns in rel)
body=f'''{header('스토리','#f2ecee')}
<div class="bga"><div style="max-width:1440px;margin:0 auto;padding:40px 80px 48px;box-sizing:border-box">
<a href="StoryList.dc.html" style="display:inline-flex;align-items:center;gap:6px;min-height:44px;font-size:13px;color:#1f5a66">{ic('back',16)}스토리 목록</a>
<div style="display:flex;flex-wrap:wrap;gap:48px;margin-top:12px;align-items:flex-start">
<div class="pjmedia" style="flex:7 1 480px;min-width:0;position:relative;aspect-ratio:16/9;border-radius:22px;display:grid;place-items:center">
<button aria-label="티저 재생" style="width:72px;height:72px;border-radius:50%;border:0;background:rgba(255,255,255,.92);color:#a61e5c;display:grid;place-items:center">{ic('play',28)}</button>
<span style="position:absolute;left:20px;bottom:18px;padding:4px 12px;border-radius:999px;background:rgba(0,0,0,.45);color:#fff;font-size:13px">티저 · [길이]</span></div>
<div style="flex:5 1 340px;min-width:0;display:flex;flex-direction:column;gap:16px">
<div><h1 class="serif" style="margin:0;font-size:36px;line-height:1.25;color:#2a2025">악의 꽃</h1><p style="margin:6px 0 0;font-size:14px">[작가 이름] · 연재 중 · 매주 금요일</p></div>
<div style="display:flex;flex-wrap:wrap;gap:6px">{gtag('역사 판타지')}{gtag('궁중')}{ntag('사로국')}{ntag('압독국')}</div>
<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">
<div style="padding:14px 16px;border-radius:14px;background:#fff;box-shadow:0 2px 6px rgba(42,32,37,.05)"><p style="margin:0;font-size:12px;font-weight:700;color:#1f5a66">추천 크레딧</p><b style="font-size:24px;color:#2a2025">[숫자]</b></div>
<div style="padding:14px 16px;border-radius:14px;background:#fff;box-shadow:0 2px 6px rgba(42,32,37,.05)"><p style="margin:0;font-size:12px;font-weight:700;color:#1f5a66">추천한 프로듀서</p><b style="font-size:24px;color:#2a2025">[숫자]</b></div></div>
<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">
<a href="Popups.dc.html" class="btnp" style="width:100%">{ic('thumb',18)}크레딧으로 추천</a>
<button class="btng" style="width:100%">{ic('share',18)}공유</button></div>
</div></div></div></div>
<main style="max-width:1440px;margin:0 auto;padding:8px 80px 0;box-sizing:border-box">
<section style="margin-top:32px"><h2 style="margin:0 0 12px;font-size:18px;color:#2a2025">전체 줄거리</h2>
<p style="margin:0;max-width:860px;font-size:16px;line-height:1.8;color:#2a2025">[전체 줄거리. 작가가 쓴 글이 들어갑니다.]</p></section>

<section style="margin-top:48px;padding-top:20px;border-top:1px solid #e8dfe3"><div style="display:flex;align-items:baseline;justify-content:space-between"><h2 style="margin:0 0 8px;font-size:18px;color:#2a2025">회차</h2><span style="font-size:13px">전체 [개수]화</span></div>
<ul style="margin:0;padding:0">{''.join(eprow(*e) for e in eps)}</ul></section>
</main>
<div class="gridz"><main style="max-width:1440px;margin:0 auto;padding:0 80px 120px;box-sizing:border-box">
<section style="margin-top:48px;padding-top:20px;border-top:1px solid #e8dfe3"><h2 style="margin:0 0 6px;font-size:18px;color:#2a2025">팬들이 만든 악의 꽃</h2>
<div role="group" aria-label="종류" style="display:flex;gap:8px;margin:12px 0 20px">@@TABS@@</div>@@GRIDS@@</section>
<section style="margin-top:48px;padding-top:20px;border-top:1px solid #e8dfe3"><h2 style="margin:0 0 14px;font-size:18px;color:#2a2025">같은 세계의 스토리</h2>
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px">{relc}</div></section>
</main></div>'''
exec(open('/tmp/wgen/fan.py').read())
body=body.replace('@@TABS@@',TABS).replace('@@GRIDS@@',GRIDS)
print(page('StoryHome.dc.html','스토리 홈',1440,2700,body,logic=L))
