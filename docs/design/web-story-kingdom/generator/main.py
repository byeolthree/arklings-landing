exec(open('/tmp/wgen/w.py').read())
old=''.join(f'<span style="padding:7px 8px;color:#574a50">{m}</span>' for m in ['킹덤','프로젝트','스튜디오','크리에이터','라이브러리'])
def strip(label,inner):
    return f'''<div style="display:flex;flex-direction:column;gap:10px"><p style="margin:0;font-size:13px;font-weight:700;color:#1f5a66">{label}</p>
<div class="panel" style="border-radius:16px">{inner}</div></div>'''
oldh=f'''<div style="padding:0 80px;display:flex;align-items:center;gap:28px;height:68px;background:#faf7f8">
<span style="font-weight:700;font-size:24px;color:#a61e5c">Arklings</span><nav aria-label="지금 메뉴" style="display:flex;gap:6px;font-size:15px">{old}</nav>
<div style="margin-left:auto;display:flex;gap:8px"><span class="ico" style="background:#a61e5c;color:#fff">{ic('plus')}</span><span class="ico">{ic('person')}</span><span class="ico">{ic('bell')}</span></div></div>'''
mob_items=''.join(f'<a href="{LINK.get(m,"#")}" style="padding:14px 4px;font-size:16px;color:{"#a61e5c;font-weight:700" if m=="스토리" else "#2a2025"};border-bottom:1px solid #e8dfe3;text-decoration:none">{m}</a>' for m in MENU)
mobile=f'''<div class="panel" style="width:390px;border-radius:16px;flex:none">
<div style="display:flex;align-items:center;gap:12px;height:68px;padding:0 16px">
<button aria-label="메뉴 닫기" aria-expanded="true" style="width:40px;height:44px;border:0;background:none;color:#2a2025;padding:0;margin-left:-8px">{ic('plus',22,'transform:rotate(45deg)')}</button>
<span style="font-weight:700;font-size:22px;color:#a61e5c">Arklings</span>
<div style="margin-left:auto;display:flex;gap:8px"><span class="ico" style="background:#a61e5c;color:#fff">{ic('plus')}</span><span class="ico">{ic('person')}</span><span class="ico">{ic('bell')}</span></div></div>
<nav aria-label="모바일 메뉴" style="display:grid;padding:4px 20px 16px">{mob_items}</nav></div>'''
body=f'''<div style="padding:56px 64px;display:flex;flex-direction:column;gap:32px;box-sizing:border-box">
<div><h1 style="margin:0;font-size:28px;color:#2a2025">상단 메뉴 이름 통일</h1>
<p style="margin:8px 0 0;font-size:15px">「킹덤」 자리를 「스토리」로 바꾸고, 커뮤니티 「킹덤」을 왼쪽 메뉴의 맨 오른쪽에 둡니다. 오른쪽 아이콘 셋은 그대로입니다.</p></div>
{strip('지금 (dev)', oldh)}
{strip('바뀐 뒤 · 화면 폭 900px 이상', header('스토리','#fff'))}
<div style="display:flex;gap:40px;align-items:flex-start">
<div style="display:flex;flex-direction:column;gap:10px"><p style="margin:0;font-size:13px;font-weight:700;color:#1f5a66">바뀐 뒤 · 휴대폰 폭 (햄버거를 연 모습)</p>{mobile}</div>
<ul style="margin:34px 0 0;padding-left:18px;font-size:15px;line-height:1.9;max-width:560px">
<li>「스토리」를 누르면 스토리 목록으로 갑니다.</li>
<li>「킹덤」을 누르면 킹덤 피드로 갑니다.</li>
<li>지금 보고 있는 메뉴는 주색 굵은 글씨입니다(지금 웹과 같은 규칙).</li>
</ul></div></div>'''
print(page('Main.dc.html','상단 메뉴',1440,900,body,footer=False))
