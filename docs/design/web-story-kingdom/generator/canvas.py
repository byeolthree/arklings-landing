import json
B={
 "Main.dc.html":{"x":0,"y":0,"w":1440,"h":900,"title":"W0 상단 메뉴"},
 "StoryList.dc.html":{"x":0,"y":1300,"w":1440,"h":1760,"title":"W1 스토리 목록","expand":"fill"},
 "StoryHome.dc.html":{"x":1520,"y":1300,"w":1440,"h":1960,"title":"W2 스토리 홈","expand":"fill"},
 "Episode.dc.html":{"x":3040,"y":1300,"w":1440,"h":1360,"title":"W3 스토리 상세 (회차)","expand":"fill"},
 "Popups.dc.html":{"x":4560,"y":1300,"w":1440,"h":640,"title":"W4 안내 팝업"},
 "Kingdom.dc.html":{"x":6080,"y":1300,"w":1440,"h":1700,"title":"W5 킹덤","expand":"fill","is_interactive":True},
}
notes={
 "t1":{"x":0,"y":1000,"text":"웹 스토리 · 킹덤","kind":"title1","maxW":7520},
}
d={"v":3,"createdOnFiles":{"v":1,"at":"2026-11-30T09:00:00Z"},"title":"아클링스 웹 스토리·킹덤 화면 시안","launch":{"view":"canvas"},"pages":[],"boards":B,"order":list(B),"notes":notes,"designSystems":[]}
open('/mnt/user-data/outputs/artifacts/823e7f2f/project/canvas.json','w').write(json.dumps(d,ensure_ascii=False,indent=1))
