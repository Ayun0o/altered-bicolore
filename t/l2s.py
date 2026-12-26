# Les vrais sons sont-ils demandés, lus, et joués à la place des autres ?
from lib import *
b=B('ph'); hook(b.ctx); L=[]
pg=b.page('play.html',init="""(()=>{const A=window.AudioContext,o=A.prototype.createBufferSource;window.__snd=[];A.prototype.createBufferSource=function(){const s=o.call(this),st=s.start.bind(s);s.start=function(...a){window.__snd.push([+(s.buffer?s.buffer.duration:0).toFixed(2),a[0]]);return st(...a)};return s}})()""")
pg.on('response',lambda r: L.append((r.url.split('/')[-1],r.status)) if '/snd/' in r.url else None); pg.wait_for_function(READY)
pg.touchscreen.tap(200,300); pg.wait_for_timeout(900); print('fichiers',L)
r=run(pg,3,5,MINE+"&&S.day>=2&&S.players[0].hand.some(i=>(T.DB[S.cards[i].ref]||{}).t==='CHARACTER'&&T.E.playCost(S,0,i,T.DB)<=S.players[0].mana.filter(m=>!m.ex).length)"); pg.wait_for_timeout(1500); pg.evaluate("window.__snd=[]")
pg.evaluate("()=>{const T=__T,S=T.S,i=S.players[0].hand.find(i=>(T.DB[S.cards[i].ref]||{}).t==='CHARACTER'&&T.E.playCost(S,0,i,T.DB)<=S.players[0].mana.filter(m=>!m.ex).length);T.act(0,{type:'play',id:i,e:'H'});T.push();T.stopAI()}"); pg.wait_for_timeout(900); print('carte posée →',pg.evaluate("window.__snd"))
print(b.errs); b.close()
