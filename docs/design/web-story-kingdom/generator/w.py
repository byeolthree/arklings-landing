import json, datetime, pathlib
OUT=pathlib.Path('/mnt/user-data/outputs/artifacts/823e7f2f/project'); OUT.mkdir(parents=True, exist_ok=True)
FOOTER='''<footer style="color:#574a50;font-size:14px;line-height:1.6"><div style="max-width:1440px;margin:0 auto;padding:22px 80px 26px;box-sizing:border-box;display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap">
<div><b style="color:#2a2025;font-size:18px">Arklings</b><p style="margin:0;font-size:13px">한국 신화·고대사 기반 IP 스튜디오.<br>다양한 창작자가 함께 고유 세계관을 만들어갑니다.</p><p style="margin:0;font-size:13px">© 2026 Arklings. All rights reserved.</p></div>
<div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;font-size:12px"><span>이용약관</span><a href="#" style="color:inherit">개인정보처리방침</a><span>hello@arklings.kr</span></div></div></footer>'''
FONTS='<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&amp;family=Noto+Serif+KR:wght@600;700&amp;display=swap" rel="stylesheet">'
CSS="""<style>
body{margin:0;background:#faf7f8}
a{color:#a61e5c;text-decoration:none}a:hover{color:#861349}
.sv{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.serif{font-family:'Noto Serif KR',serif;font-weight:700}
.btnp{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 20px;border-radius:999px;border:1.5px solid #a61e5c;background:#a61e5c;color:#fff;font:inherit;font-weight:700;font-size:14px;box-shadow:0 8px 24px -10px rgba(166,30,92,.55);cursor:pointer;box-sizing:border-box}
.btng{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 20px;border-radius:999px;border:1.5px solid #1f5a66;background:transparent;color:#1f5a66;font:inherit;font-weight:700;font-size:14px;cursor:pointer;box-sizing:border-box}
.panel{background:#fff;border-radius:22px;box-shadow:0 18px 40px -24px rgba(42,32,37,.4),0 2px 6px rgba(42,32,37,.05);overflow:hidden}
.ico{display:inline-grid;place-items:center;width:38px;height:38px;border-radius:50%;border:1.5px solid #a61e5c;background:#fff;color:#a61e5c;box-sizing:border-box;padding:0;position:relative}
.tch{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;box-sizing:border-box}
.pagebg{background:#faf7f8}
.pjmedia{background:radial-gradient(120% 90% at 75% 20%,#5a2a40 0%,#2a2025 60%)}
.pearl{position:absolute;left:50%;top:150px;z-index:0;width:660px;height:600px;transform:translateX(-50%);pointer-events:none;border-radius:46% 54% 51% 49%/53% 45% 55% 47%;background:radial-gradient(22% 16% at 34% 26%,rgba(255,255,255,.95),rgba(255,255,255,0) 70%),radial-gradient(14% 10% at 66% 30%,rgba(255,255,255,.8),rgba(255,255,255,0) 70%),radial-gradient(18% 12% at 30% 34%,rgba(166,30,92,.16),rgba(166,30,92,0) 70%),radial-gradient(closest-side,rgba(255,255,255,0) 62%,rgba(150,110,160,.22) 84%,rgba(255,255,255,.9) 95%,rgba(255,255,255,0) 100%),radial-gradient(60% 60% at 50% 55%,rgba(243,236,246,.95),rgba(234,222,236,.9) 70%,rgba(225,236,240,.85) 100%);box-shadow:0 0 0 2px rgba(200,232,236,.55),0 0 40px rgba(220,200,230,.45);filter:blur(3px);opacity:.92}
.sheet{position:relative;z-index:1;margin-top:56px;background:#fff;border-radius:40px;padding:56px 80px 96px;box-sizing:border-box}
.bgw,.bga{position:relative;isolation:isolate;background:linear-gradient(180deg,#f2ecee,#faf7f8)}
.bgw::before,.bga::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background-image:radial-gradient(circle,rgba(42,32,37,.12) 1px,transparent 1.6px);background-size:22px 22px;-webkit-mask-image:linear-gradient(180deg,#000,transparent 90%);mask-image:linear-gradient(180deg,#000,transparent 90%)}
</style>"""
IC={
'plus':'<path d="M12 5v14M5 12h14"/>','person':'<circle cx="12" cy="8" r="3.6"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/>',
'bell':'<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
'search':'<circle cx="10" cy="10" r="7"/><path d="M21 21l-6-6"/>','filter':'<path d="M4 6h16"/><path d="M7 12h10"/><path d="M10 18h4"/>',
'share':'<path d="M4 12l16-8-6 16-2.5-6.5z"/>','heart':'<path d="M19.5 12.6l-7.5 7.4l-7.5-7.4a5 5 0 1 1 7.5-6.6a5 5 0 1 1 7.5 6.6"/>',
'chat':'<path d="M3 20l1.3-3.9a9 9 0 1 1 3.4 2.9z"/>','lock':'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
'play':'<path d="M8 5l11 7-11 7z"/>','back':'<path d="M19 12H5"/><path d="M11 18l-6-6 6-6"/>','right':'<path d="M9 6l6 6-6 6"/>',
'down':'<path d="M6 9l6 6 6-6"/>','up':'<path d="M6 15l6-6 6 6"/>','home':'<path d="M5 12H3l9-9 9 9h-2"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
'thumb':'<path d="M7 11v9H4v-9z"/><path d="M7 11l4-7a2 2 0 0 1 3 2l-1 5h6a2 2 0 0 1 2 2.3l-1.3 6A2 2 0 0 1 17.7 21H7"/>',
'img':'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 8"/>',
}
def ic(n,s=20,st=''):
    return f'<svg class="sv" width="{s}" height="{s}" viewBox="0 0 24 24" aria-hidden="true"{(" style=%s" % chr(34)+st+chr(34)) if st else ""}>{IC[n]}</svg>'
MENU=['스토리','프로젝트','스튜디오','크리에이터','라이브러리','킹덤']
LINK={'스토리':'StoryList.dc.html','킹덤':'Kingdom.dc.html'}
def header(cur, bg='#faf7f8'):
    links=''.join(
        (f'<a href="{LINK[m]}" style="padding:7px 8px;border-radius:10px;color:{"#a61e5c" if m==cur else "#574a50"};{"font-weight:700;" if m==cur else ""}text-decoration:none">{m}</a>' if m in LINK
         else f'<span style="padding:7px 8px;color:#574a50">{m}</span>') for m in MENU)
    return f'''<header style="background:{bg}"><div style="max-width:1440px;margin:0 auto;padding:0 80px;box-sizing:border-box;display:flex;align-items:center;gap:28px;height:68px">
<a href="StoryList.dc.html" style="font-weight:700;font-size:24px;color:#a61e5c;letter-spacing:-0.02em">Arklings</a>
<nav aria-label="주요 메뉴" style="display:flex;gap:6px;font-size:15px">{links}</nav>
<div style="margin-left:auto;display:flex;gap:8px">
<a class="ico" href="#" aria-label="등록하기" style="background:#a61e5c;color:#fff">{ic('plus')}</a>
<a class="ico" href="#" aria-label="마이페이지">{ic('person')}</a>
<a class="ico" href="#" aria-label="알림">{ic('bell')}<span style="position:absolute;top:-5px;right:-5px;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:9px;background:#c83a3a;color:#fff;font-size:11px;font-weight:700;line-height:18px;text-align:center">2</span></a>
</div></div></header>'''
def hero(title, desc):
    return f'''<section class="bgw" style="position:relative;min-height:211px;box-sizing:border-box;padding:80px 0 48px">
<h1 style="margin:0 auto;text-align:center;font-size:32px;line-height:1.3;color:#2a2025;letter-spacing:-0.02em">{title}</h1>
<p style="margin:12px auto 0;text-align:center;font-size:18px">{desc}</p></section>'''
def page(name,title,w,h,body,logic='renderVals() { return {}; }',root_extra='',footer=True):
    p=json.dumps({"$preview":{"width":w,"height":h}})
    html=f'''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
{FONTS}
{CSS}
</helmet>
<div class="pagebg" style="width:100%;min-height:{h}px;font-family:'Noto Sans KR',sans-serif;color:#574a50;font-size:14px;line-height:1.6;word-break:keep-all{root_extra}">
{body}
{FOOTER if footer else ''}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{p}'>
class Component extends DCLogic {{
{logic}
}}
</script>
</body>
</html>
'''
    (OUT/name).write_text(html)
    return len(html)
NAT={'사로국':'#a61e5c','구야국':'#a61e5c','압독국':'#a61e5c','부여':'#1f5a66','동옥저':'#1f5a66','동예':'#1f5a66','백제국':'#d89a24','목지국':'#d89a24','건마국':'#d89a24','탐라':'#574a50','읍루':'#574a50'}
def ntag(n,fill=False):
    c=NAT[n]
    return (f'<span style="padding:3px 10px;border-radius:999px;background:{c};border:1px solid {c};color:#fff;font-size:12px;line-height:1.5">{n}</span>' if fill
            else f'<span style="padding:3px 10px;border-radius:999px;border:1px solid {c};color:{"#9a6a12" if c=="#d89a24" else c};font-size:12px;line-height:1.5">{n}</span>')
def gtag(g):
    return f'<span style="padding:3px 10px;border-radius:999px;border:1px solid #e8dfe3;background:#fff;color:#574a50;font-size:12px;line-height:1.5">{g}</span>'

DOTS='background-color:#f2edef;background-image:radial-gradient(circle,rgba(42,32,37,.12) 1px,transparent 1.6px),linear-gradient(180deg,#f2edef,#faf7f8);background-size:22px 22px,100% 100%'
