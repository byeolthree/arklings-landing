exec(open('/tmp/wgen/w.py').read())
def post(nat,media,work,first=False):
    c=NAT[nat]
    med=f'<div style="margin-top:12px;aspect-ratio:16/9;border-radius:14px;background:#f5ecf0;display:grid;place-items:center;color:#574a50;font-size:13px">{ic("img",22)} [이미지·영상]</div>' if media else ''
    bt='' if first else 'border-top:1px solid #e8dfe3;'
    return f'''<article style="display:flex;gap:14px;padding:20px 4px;{bt}">
<span style="width:44px;height:44px;border-radius:50%;border:2px solid {c};background:#fff;flex:none" aria-hidden="true"></span>
<div style="flex:1;min-width:0"><p style="margin:0;display:flex;align-items:center;gap:8px;font-size:14px"><b style="color:#2a2025">[닉네임]</b>{ntag(nat)}<span>· [시간]</span></p>
<p style="margin:8px 0 0;font-size:15px;line-height:1.7;color:#2a2025">[글 내용]</p>{med}
<a href="StoryHome.dc.html" style="display:inline-flex;align-items:center;min-height:44px;font-size:13px;font-weight:700;color:#1f5a66">#{work}</a>
<div style="display:flex;gap:4px;margin-left:-12px">
<button aria-label="좋아요" class="tch" style="gap:6px;border:0;background:none;color:#574a50;font:inherit;font-size:13px;padding:0 12px">{ic('heart',18)}[수]</button>
<button aria-label="댓글" class="tch" style="gap:6px;border:0;background:none;color:#574a50;font:inherit;font-size:13px;padding:0 12px">{ic('chat',18)}[수]</button>
<button aria-label="공유" class="tch" style="border:0;background:none;color:#574a50;padding:0 12px">{ic('share',18)}</button></div></div></article>'''
rows=[('사로국','#a61e5c'),('부여','#1f5a66'),('백제국','#d89a24')]
board=''.join(f'<div style="display:flex;align-items:center;gap:10px"><span style="width:64px">{ntag(n,True)}</span><span style="flex:1;height:10px;border-radius:5px;background:#f5ecf0"><span style="display:block;width:50%;height:10px;border-radius:5px;background:{c}"></span></span><b style="font-size:13px;color:#2a2025">[점수]</b></div>' for n,c in rows)
def fsel(label,ph):
    return f'<label style="display:flex;flex-direction:column;gap:6px;font-size:12px;font-weight:700;color:#1f5a66">{label}<input placeholder="{ph}" style="height:44px;padding:0 14px;border:1px solid #e8dfe3;border-radius:12px;background:#fff;font:inherit;font-size:14px;font-weight:400;color:#2a2025"></label>'
def fchips(label,items):
    ch=''.join(f'<a href="#" style="display:inline-flex;align-items:center;min-height:32px;padding:0 12px;border:1px solid #574a50;border-radius:999px;font-size:12px;color:#574a50;text-decoration:none">{i}</a>' for i in items)
    return f'<div><p style="margin:0 0 8px;font-size:12px;font-weight:700;color:#1f5a66">{label}</p><div style="display:flex;flex-wrap:wrap;gap:6px">{ch}</div></div>'
filt=f'''<section class="panel" style="max-width:640px;margin:0 auto 16px;border-radius:16px;padding:16px 18px;display:flex;flex-direction:column;gap:16px;box-sizing:border-box">
{fsel('작품명','작품명으로 찾기')}{fsel('작가','작가 이름으로 찾기')}
{fchips('장르',['역사 판타지','궁중','전쟁','로맨스','신화'])}
<div><p style="margin:0 0 8px;font-size:12px;font-weight:700;color:#1f5a66">나라 배경</p><div style="display:flex;flex-wrap:wrap;gap:6px">{''.join(ntag(n) for n in NAT)}</div></div>
{fchips('시대 배경',['열국시대','[시대 배경]','[시대 배경]'])}
<div style="display:flex;gap:8px"><button class="btng" style="flex:1">초기화</button><button class="btnp" style="flex:1">적용</button></div></section>'''
topw='<section class="panel" style="border-radius:18px;padding:18px 20px"><h2 style="margin:0 0 8px;font-size:16px;color:#2a2025">많이 이야기하는 스토리</h2>'+''.join(f'<a href="StoryHome.dc.html" style="display:flex;align-items:center;gap:10px;min-height:52px;color:inherit;text-decoration:none;border-top:1px solid #e8dfe3"><b style="width:18px;color:#a61e5c">{i+1}</b><span class="serif" style="font-size:15px;color:#2a2025">{t}</span><span style="margin-left:auto;font-size:12px">글 [수]</span></a>' for i,t in enumerate(['악의 꽃','사다함의 꿈','단 하나의 꿈']))+'</section>'
left=f'''<aside style="flex:1 1 280px;max-width:340px;display:flex;flex-direction:column;gap:16px;position:sticky;top:84px;max-height:calc(100vh - 100px);overflow-y:auto;padding:4px">
<section class="panel" style="border-radius:18px;padding:4px 20px">
<button onClick="{{{{ toggle }}}}" aria-expanded="{{{{ open }}}}" style="width:100%;min-height:56px;border:0;background:none;padding:0;display:flex;align-items:center;gap:10px;font:inherit;cursor:pointer">
<b style="font-size:16px;color:#2a2025">이번 주 진영전</b><span style="font-size:13px">내 소속 · 사로국</span>
<span style="margin-left:auto;color:#574a50"><sc-if value="{{{{ open }}}}" hint-placeholder-val="{{{{ false }}}}">{ic('up')}</sc-if><sc-if value="{{{{ closed }}}}" hint-placeholder-val="{{{{ true }}}}">{ic('down')}</sc-if></span></button>
<sc-if value="{{{{ open }}}}" hint-placeholder-val="{{{{ false }}}}"><div style="display:flex;flex-direction:column;gap:12px;padding:4px 0 18px">{board}</div></sc-if></section>
{topw}
</aside>'''
right=f'''<aside style="flex:1 1 220px;max-width:260px;position:sticky;top:84px">
<div class="panel" style="padding:20px;border-radius:18px;display:flex;flex-direction:column;gap:10px;align-items:flex-start">
<span style="width:56px;height:56px;border-radius:50%;border:2px solid #a61e5c;background:#fff" aria-hidden="true"></span>
<b style="font-size:16px;color:#2a2025">[내 닉네임]</b>{ntag('사로국')}
<a href="#" style="display:inline-flex;align-items:center;min-height:44px;font-size:13px;font-weight:700;color:#1f5a66">내 프로필 보기</a></div></aside>'''
body=f'''{header('킹덤','#f2ecee')}
{hero('킹덤','작품 구분 없이 프로듀서들이 함께 이야기하는 곳이에요.')}
<div class="gridz"><main style="max-width:1440px;margin:0 auto;padding:0 80px;box-sizing:border-box">
<div style="display:flex;gap:8px;max-width:640px;margin:0 auto 20px">
<label style="flex:1;display:flex"><span style="position:absolute;left:-9999px">킹덤 찾기</span><input placeholder="글이나 닉네임으로 찾기" style="flex:1;min-width:0;height:44px;padding:0 18px;border:1px solid #e8dfe3;border-radius:999px;background:#fff;font:inherit;font-size:14px;box-sizing:border-box"></label>
<button class="btnp">검색</button>
<button class="btng" style="color:#a61e5c;border-color:#a61e5c;background:#fff" onClick="{{{{ ftoggle }}}}" aria-expanded="{{{{ fopen }}}}">{ic('filter',18)}필터</button></div>
<sc-if value="{{{{ fopen }}}}" hint-placeholder-val="{{{{ false }}}}">{filt}</sc-if></main>
<main style="max-width:1440px;margin:0 auto;padding:20px 80px 140px;box-sizing:border-box;display:flex;flex-wrap:wrap;gap:32px;align-items:flex-start">
{left}
<div style="flex:3 1 560px;min-width:0;max-width:680px">{post('사로국',True,'악의 꽃',True)}{post('부여',False,'사다함의 꿈')}{post('백제국',False,'단 하나의 꿈')}{post('동예',True,'악의 꽃')}</div>
{right}
</main></div>
<a href="#" aria-label="글 올리기" style="position:fixed;right:40px;bottom:40px;width:60px;height:60px;border-radius:50%;background:#a61e5c;color:#fff;display:grid;place-items:center;box-shadow:0 14px 30px -12px rgba(166,30,92,.65)">{ic('plus',26)}</a>'''
print(page('Kingdom.dc.html','킹덤',1440,1800,body,logic='state = { open: false, fopen: false };\nrenderVals() { return { open: this.state.open, closed: !this.state.open, toggle: () => this.setState({ open: !this.state.open }), fopen: this.state.fopen, ftoggle: () => this.setState({ fopen: !this.state.fopen }) }; }'))
