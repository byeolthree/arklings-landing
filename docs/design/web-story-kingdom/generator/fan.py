COLS=['#a61e5c','#5f7c99','#6f8a7a','#d89a24','#1f5a66','#574a50']
def fcard(kind,i):
    c=COLS[i%6]
    ratio='16/9'
    price='<p style="margin:6px 0 0;font-size:14px;color:#2a2025"><b>[가격]</b></p>' if kind=='2차 창작 제품' else ''
    return f'''<a href="#" class="panel" style="display:flex;flex-direction:column;color:inherit;text-decoration:none;height:100%">
<div style="aspect-ratio:{ratio};background:{c};display:flex;align-items:flex-end;padding:14px;box-sizing:border-box"><span style="padding:3px 10px;border-radius:999px;background:rgba(42,32,37,.5);color:#fff;font-size:12px">{kind}</span></div>
<div style="padding:20px 24px 22px;display:flex;flex-direction:column;gap:12px;flex:1"><b style="display:block;font-size:20px;line-height:1.4;color:#2a2025">[제목]</b>
<p style="margin:6px 0 0;display:flex;align-items:center;gap:6px;font-size:13px">[닉네임] {ntag('사로국')}</p>{price}
<p style="margin:10px 0 0;display:flex;align-items:center;gap:6px;font-size:13px">{ic('heart',16)}[수]<span class="tch" style="margin-left:auto;color:#1f5a66" aria-label="공유">{ic('share',18)}</span></p></div></a>'''
KINDS=['밈','자문','2차 창작 제품']
TABS=''.join(f'<button onClick="{{{{ pick{i} }}}}" aria-pressed="{{{{ on{i} }}}}" style="min-height:44px;padding:0 18px;border-radius:999px;border:1px solid {{{{ bd{i} }}}};background:{{{{ bg{i} }}}};color:{{{{ fg{i} }}}};font:inherit;font-size:14px;font-weight:700;cursor:pointer">{k}</button>' for i,k in enumerate(KINDS))
GRIDS=''.join(f'<sc-if value="{{{{ on{i} }}}}" hint-placeholder-val="{{{{ {"true" if i==0 else "false"} }}}}"><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:24px">{"".join(fcard(k,j) for j in range(3))}</div></sc-if>' for i,k in enumerate(KINDS))
L='''state = { tab: 0 };
renderVals() {
const v = {};
[0,1,2].forEach((i) => { const on = this.state.tab === i; v['on'+i] = on; v['pick'+i] = () => this.setState({ tab: i }); v['bg'+i] = on ? '#574a50' : '#fff'; v['fg'+i] = on ? '#fff' : '#574a50'; v['bd'+i] = on ? '#574a50' : '#e8dfe3'; });
return v;
}'''
