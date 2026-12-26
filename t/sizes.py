from h import *
import sys
SZ=[('pc',1366,650),('pc',1024,700),('pc',1280,720),('pc',2560,1300),('ph',360,560),('ph',430,740),('ph',768,950),('ph',667,331)]
for kind,w,h in SZ:
    b=B(kind,viewport={'width':w,'height':h},**({'device_scale_factor':1} if kind=='ph' else {})); hook(b.ctx)
    pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','0')}catch(e){}"); start_run(pg,'OR',3); fight(pg)
    r=auto(pg,"S.day>=5&&S.step==='AFTERNOON'&&S.turn===0&&S.players[0].exp.H.length+S.players[0].exp.C.length>=2&&!(S.choices||[]).length"); pg.wait_for_timeout(700)
    m=pg.evaluate("""()=>{const r=s=>{const e=document.querySelector(s);if(!e)return null;const b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)]};const mn=document.querySelector('#game .main');
      return {scroll:mn.scrollHeight-mn.clientHeight,doc:document.documentElement.scrollHeight-innerHeight,docw:document.documentElement.scrollWidth-innerWidth,strip:r('#myStrip'),hand:r('#hand'),prompt:r('#prompt'),cw:getComputedStyle(document.querySelector('#game .c')).width,hw:document.querySelector('#hand .c')?getComputedStyle(document.querySelector('#hand .c')).width:0}}""")
    print(kind,w,h,r['day'],m,b.errs[:3]); pg.screenshot(path=f'out/sz_{w}x{h}.png'); b.close()
