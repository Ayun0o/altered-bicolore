# Ce qu'on voit quand l'ordinateur joue un sort, un Permanent, ou choisit une cible
from h import *
import sys
from PIL import Image
kind=sys.argv[1]; want=sys.argv[2]
b=B(kind); hook(b.ctx); pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','1')}catch(e){}"); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5&&Object.keys(AltPlay.DB).length>500")
ok=False
for g in range(12):
    pg.evaluate("k=>AltPlay.start(AltPlay.STARTERS[4],AltPlay.STARTERS[k],'Toi','Ordinateur',()=>{},null)",[2,5,3,0][g%4]); pg.wait_for_timeout(250)
    r=pg.evaluate("""(w)=>{const T=__T,S=T.S;T.stopAI();let n=0;while(S.winner==null&&n++<600){for(const p of[0,1]){const a=AlteredAI.next(S,p,T.DB);if(!a)continue;if(p===1&&a.type==='play'&&S.day>1){const d=T.DB[S.cards[a.id].ref];if(w==='SPELL'?d.t==='SPELL':/PERMANENT/.test(d.t)){return [d.n,S.day]}}const e=T.act(p,a);if(e&&a.type==='play')T.act(p,{type:'pass'});break}}return null}""",want)
    if r: ok=True; break
print(kind,want,r); pg.evaluate("__T.noFR&&__T.noFR();__T.push()")
import time
t0=time.time(); shots=[]
for k in range(12):
    pg.screenshot(path=f'out/as_{k}.jpg',type='jpeg',quality=80); shots.append(round(time.time()-t0,2)); pg.wait_for_timeout(180)
print(shots,pg.evaluate("__T.S.log.slice(-6).map(l=>l.m)"),b.errs)
ims=[Image.open(f'out/as_{k}.jpg') for k in (1,3,5,6,7,8,9,11)]; s=.36 if kind=='ph' else .32
ims=[i.resize((int(i.width*s),int(i.height*s))) for i in ims]; W=ims[0].width; H=ims[0].height
o=Image.new('RGB',(W*4+30,H*2+10),(120,120,120))
for k,i in enumerate(ims): o.paste(i,((k%4)*(W+10),(k//4)*(H+10)))
o.save(f'out/as_{kind}_{want}.png'); print(o.size); b.close()
