exec(open('/tmp/wgen/w.py').read())
P=["새벽 안개가 사로의 성벽을 타고 내려왔다. 대장간 굴뚝에서는 아직 연기가 오르지 않았다.",
"아라는 풀무 앞에 쪼그려 앉아 귀를 기울였다. 쇠는 식으면서 저마다 다른 소리를 냈다. 오늘 들리는 소리는 어딘가 어긋나 있었다.",
"「또 그 소리를 듣는구나.」 등 뒤에서 아버지의 목소리가 들렸다. 아라는 대답 대신 식어 가는 칼날을 집게로 들어 올렸다.",
"칼날 한가운데, 눈으로는 보이지 않는 금이 가 있었다. 아라는 그 금이 어디서 시작되었는지 알 것 같았다.",
"그날 오후, 이웃 나라의 사신이 대장간 문을 두드렸다. 사신은 칼을 보러 온 것이 아니었다. 그는 아라의 얼굴을 오래 바라보았다.",
"「봄 교역선이 떠나기 전에, 왕께서 이 아이를 보고자 하십니다.」",
"아버지의 손이 멈췄다. 풀무의 바람 소리만 대장간 안을 채웠다.",
"아라는 칼날을 물통에 담갔다. 쉭, 하는 소리와 함께 김이 올랐다. 금 간 소리는 물속에서도 사라지지 않았다."]
paras=''.join(f'<p style="margin:0 0 28px;font-size:18px;line-height:2;color:#2a2025">{t}</p>' for t in P)
def rbtn(href,icn,label):
    return f'<a href="{href}" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:64px;min-height:60px;border-radius:16px;font-size:11px;color:#574a50;text-decoration:none">{ic(icn,22)}{label}</a>'
rail=f'''<nav aria-label="회차 메뉴" style="position:sticky;top:140px;align-self:flex-start;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px;border-radius:22px;background:#fff;box-shadow:0 18px 40px -24px rgba(42,32,37,.4),0 2px 6px rgba(42,32,37,.05)">
{rbtn('StoryHome.dc.html','home','스토리 홈')}{rbtn('Popups.dc.html','thumb','추천')}{rbtn('#','share','공유')}
<a href="Popups.dc.html" aria-label="다음 화 보기" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:64px;min-height:64px;margin-top:4px;border-radius:16px;background:#a61e5c;color:#fff;font-size:11px;font-weight:700;text-decoration:none">{ic('right',22)}다음 화</a></nav>'''
def epcard(label,n,lock):
    right = f'<span style="display:inline-flex;align-items:center;gap:4px;font-size:12px">{ic("lock",15)}이용권</span>' if lock else '<span style="padding:3px 10px;border-radius:999px;background:#1f5a66;color:#fff;font-size:12px">무료</span>'
    return f'''<a href="{"Popups.dc.html" if lock else "Episode.dc.html"}" class="panel" style="flex:1 1 240px;display:flex;flex-direction:column;gap:6px;padding:18px 20px;border-radius:18px;color:inherit;text-decoration:none">
<span style="font-size:12px;font-weight:700;color:#1f5a66">{label}</span><b style="font-size:16px;color:#2a2025">{n}화 [회차 제목]</b><span style="display:flex;justify-content:space-between;align-items:center;font-size:13px">[회차 소개 한 줄]{right}</span></a>'''
body=f'''{header('스토리','#f2ecee')}
<div class="bga" style="min-height:211px;box-sizing:border-box;display:flex;align-items:flex-end"><div style="width:100%;max-width:680px;margin:0 auto;padding:48px 20px 36px;box-sizing:border-box">
<p style="margin:0 0 6px;font-size:14px;font-weight:700;color:#a61e5c">2화</p>
<h1 class="serif" style="margin:0;font-size:34px;line-height:1.35;color:#2a2025">[회차 제목]</h1>
<p style="margin:10px 0 0;font-size:13px">[작가 이름] · [공개일]</p></div></div>
<div style="position:sticky;top:0;z-index:5;background:rgba(250,247,248,.96);border-bottom:1px solid #e8dfe3">
<div style="max-width:1040px;margin:0 auto;padding:0 20px;height:48px;display:flex;align-items:center;gap:10px;font-size:14px;box-sizing:border-box">
<a href="StoryHome.dc.html" class="serif" style="color:#2a2025">악의 꽃</a><span style="color:#8a7a81">·</span><b style="color:#a61e5c">2화</b><span>[회차 제목]</span>
<span style="margin-left:auto;font-size:12px;color:#8a7a81">읽은 위치 40%</span></div>
<div style="height:3px;background:#e8dfe3"><div style="width:40%;height:3px;background:#a61e5c"></div></div></div>
<div style="max-width:1040px;margin:0 auto;padding:44px 20px 100px;box-sizing:border-box;display:flex;gap:56px;justify-content:center">
<div style="width:96px;flex:none"></div>
<article style="flex:0 1 680px;min-width:0">
<p style="margin:0 0 24px;font-size:12px;color:#8a7a81">예시 본문</p>
{paras}
<p style="margin:32px 0 0;text-align:center;font-size:13px;color:#8a7a81">2화 끝</p>
<div style="position:relative;isolation:isolate;margin-top:40px;padding-top:0"><div class="gridz" aria-hidden="true" style="position:absolute;z-index:-1;top:0;bottom:-100px;left:50%;width:100vw;transform:translateX(-50%)"></div>
<section style="padding:28px;border-radius:22px;background:#fff;box-shadow:0 18px 40px -24px rgba(42,32,37,.4);text-align:center">
<p style="margin:0;font-size:16px;color:#2a2025">2화가 좋았다면 크레딧으로 추천해 주세요.</p>
<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;max-width:420px;margin:18px auto 0">
<a href="Popups.dc.html" class="btnp" style="width:100%">{ic('thumb',18)}크레딧으로 추천</a><button class="btng" style="width:100%">{ic('share',18)}공유</button></div></section>
<div style="display:flex;flex-wrap:wrap;gap:16px;margin-top:24px">{epcard('이전 화',1,False)}{epcard('다음 화',3,True)}</div></div>
</article>
<div style="width:96px;flex:none;display:flex;justify-content:flex-end">{rail}</div>
</div>'''
print(page('Episode.dc.html','스토리 상세',1440,1900,body,root_extra=';overflow-x:clip'))
