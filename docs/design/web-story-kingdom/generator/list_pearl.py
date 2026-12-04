# W1 스토리 목록 — 배경 시안 (loumi.tech 참고: 진주빛 방울 + 반투명 카드 + 둥근 판 겹침). 원본 list.py는 그대로 둔다.
src=open(__file__.replace('list_pearl.py','list.py')).read()
src=src.replace("print(page('StoryList.dc.html','스토리 목록',1440,1760,","print(page('StoryList_pearl.dc.html','W1-B 스토리 목록 배경 시안',1440,1860,")
# 1) 히어로: 점무늬 대신 진주빛 방울 하나 (높이 211px 그대로)
src=src.replace("{hero('스토리','카드를 눌러 아클링스의 스토리를 읽어 보세요.')}",
'''<section style="position:relative;z-index:1;min-height:211px;box-sizing:border-box;padding:80px 0 48px">
<h1 style="margin:0 auto;text-align:center;font-size:32px;line-height:1.3;color:#2a2025;letter-spacing:-0.02em">스토리</h1>
<p style="margin:12px auto 0;text-align:center;font-size:18px">카드를 눌러 아클링스의 스토리를 읽어 보세요.</p></section>''')
# 2) 방울은 히어로와 TOP 구역 뒤에 걸쳐 놓는다
src=src.replace('<main style="max-width:1440px;margin:0 auto;padding:0 80px 120px;box-sizing:border-box">',
'<div class="pearl" aria-hidden="true"></div>\n<main style="position:relative;z-index:1;max-width:1440px;margin:0 auto;padding:0 80px 0;box-sizing:border-box">')
# 3) TOP 카드: 반투명 하양 + 뒤 흐림
src=src.replace("border-radius:14px;background:#fff;color:inherit;text-decoration:none;box-shadow:0 2px 6px rgba(42,32,37,.05)",
"border-radius:14px;background:rgba(255,255,255,.62);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);color:inherit;text-decoration:none;box-shadow:0 2px 6px rgba(42,32,37,.05)")
# 4) 전체 스토리: 구분선 대신 둥근 하얀 판이 위로 올라와 덮음
src=src.replace('<section style="margin-top:44px"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;padding-top:20px;border-top:1px solid #e8dfe3">',
'</main>\n<div class="sheet"><section style="max-width:1280px;margin:0 auto"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">')
src=src.replace("</ul></section>\n</main>'''","</ul></section></div>'''")
exec(src)
