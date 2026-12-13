exec(open('/tmp/wgen/w.py').read())
def modal(label,text,btns):
    return f'''<div style="display:flex;flex-direction:column;gap:12px;align-items:center"><p style="margin:0;font-size:13px;font-weight:700;color:#1f5a66">{label}</p>
<div style="width:380px;height:420px;border-radius:22px;background:rgba(42,32,37,.45);display:grid;place-items:center">
<div role="dialog" aria-label="{label}" style="width:320px;box-sizing:border-box;padding:32px 24px 24px;border-radius:18px;background:#fff;box-shadow:0 30px 60px -30px rgba(42,32,37,.5);text-align:center">
<p style="margin:0 0 24px;font-size:15px;line-height:1.7;color:#2a2025;white-space:pre-line">{text}</p>
<div style="display:flex;justify-content:center;gap:8px">{btns}</div></div></div></div>'''
body=f'''<div style="padding:56px 64px;display:flex;flex-direction:column;gap:28px">
<div><h1 style="margin:0;font-size:28px;color:#2a2025">안내 팝업</h1><p style="margin:8px 0 0;font-size:15px">웹의 다른 안내와 같은 가운데 팝업입니다. 글은 가운데 정렬, 버튼은 아래 가운데에 둡니다. 버튼이 둘이면 닫기는 왼쪽, 주색 버튼은 오른쪽입니다.</p></div>
<div style="display:flex;gap:48px">
{modal('로그인 안내 (로그인 전, 잠긴 회차를 누름)','로그인하여 이어서 보기','<button class="btng" style="min-width:96px">닫기</button><a href="#" class="btnp" style="min-width:120px">로그인</a>')}
{modal('이용권 안내 (로그인 뒤, 이용권 없음)','이용권으로 2화를 이어서 볼 수 있어요.','<button class="btng" style="min-width:96px">닫기</button><a href="#" class="btnp" style="min-width:120px">이용권 사기</a>')}
{modal('크레딧 안내 (남은 크레딧 없이 추천)','크레딧을 모두 추천했어요.\n다음 크레딧이 들어오면 또 추천할 수 있어요.','<button class="btnp" style="min-width:120px">확인</button>')}
</div></div>'''
print(page('Popups.dc.html','안내 팝업',1440,640,body,footer=False))
