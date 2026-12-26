import json, re
from h import *
HOOK="window.AltPlay = { _set(s, p) { S = JSON.parse(s); me = p | 0; mode = 'ai'; names = S.players.map(x => x.name); hist = []; sel = null; V = null; showGame(true); push(); }, _sel(x) { sel = x; render(); }, "
ST=json.load(open(T+'/out/states.json')); b=B('pc')
def inject(route):
    t=open('/home/claude/altered-bicolore/js/play.js',encoding='utf8').read(); route.fulfill(body=t.replace('window.AltPlay = { ',HOOK,1),content_type='text/javascript')
b.ctx.route(re.compile(r'js/play\.js'),inject)
pg=b.page('play.html',init="localStorage.setItem('alt-bi-speed','1')"); pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500")
s=json.loads(ST['tour']['s']); pg.evaluate("s=>{window.AlteredAI.next=()=>null;AltPlay._set(s,0)}",json.dumps(s)); pg.wait_for_timeout(1500)
pg.evaluate("s=>AltPlay._sel(s)",s['players'][0]['lm'][0]); pg.wait_for_timeout(500)
pg.evaluate("document.querySelector('.qkb').click()"); pg.evaluate("(()=>{const A=document.getAnimations();window.__A=A.map(a=>[a.effect.target.className,a.effect.getTiming().duration,Object.keys(a.effect.getKeyframes()[0]||{}).join()].join('|')).slice(0,12);for(const a of A){a.pause();try{a.currentTime=420}catch(e){}}})()")
print(pg.evaluate("window.__A")); pg.wait_for_timeout(200); pg.screenshot(path='out/gl2.png',clip={'x':560,'y':560,'width':260,'height':190}); print(b.errs); b.close()
