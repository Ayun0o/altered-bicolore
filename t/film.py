# Film d'une fin de journée et du début de la suivante, vus par le joueur (téléphone, vitesse 1)
from h import *
import sys,time
from PIL import Image, ImageDraw
kind=sys.argv[1]; me=int(sys.argv[2]); fo=int(sys.argv[3]); day=int(sys.argv[4]); secs=float(sys.argv[5]); name=sys.argv[6]
b=B(kind); hook(b.ctx); pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','1')}catch(e){}"); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5&&Object.keys(AltPlay.DB).length>500")
pg.evaluate("([m,f])=>AltPlay.start(AltPlay.STARTERS[m],AltPlay.STARTERS[f],'Toi','Ordinateur',()=>{},{lv:2})",[me,fo]); pg.wait_for_timeout(300)
r=pg.evaluate("""(D)=>{const T=__T,S=T.S;T.stopAI();let n=0;while(S.winner==null&&n++<900){if(S.day===D&&S.step==='AFTERNOON'&&S.turn===0&&!S.choices.length&&S.players[0].hand.length<=3)break;for(const p of[0,1]){const a=AlteredAI.next(S,p,T.DB,{lv:2});if(!a)continue;const e=T.act(p,a);if(e&&a.type==='play')T.act(p,{type:'pass'});break}}T.noFR();T.push();return [S.day,S.step,S.winner]}""",day); print(r)
pg.wait_for_timeout(1500); n0=pg.evaluate("__T.S.log.length"); t0=time.time(); sh=[]; last=0
while time.time()-t0<secs:
    if time.time()-last>.9:
        last=time.time(); st=pg.evaluate("""()=>{if(document.body.dataset.seq||!__T.S||__T.S.winner!=null)return 0;const a=AlteredAI.next(__T.S,0,__T.DB,{lv:2});if(!a)return 0;const e=__T.act(0,a);if(e)__T.act(0,{type:'pass'});__T.push();return 1}""")
    im=pg.screenshot(type='jpeg',quality=70); sh.append((time.time()-t0,im))
import io
print('images',len(sh)); print('\n'.join(pg.evaluate("n=>__T.S.log.slice(n).map(l=>l.m)",n0)[:60]))
step=max(1,len(sh)//24); P=sh[::step][:24]; s=.30 if kind=='ph' else .26; ims=[]
for t,i in P:
    j=Image.open(io.BytesIO(i)).convert('RGB'); j=j.resize((int(j.width*s),int(j.height*s))); ImageDraw.Draw(j).text((4,4),f'{t:.1f}s',fill=(255,255,0)); ims.append(j)
c=8 if kind=='ph' else 4; W,H=ims[0].size; o=Image.new('RGB',(c*(W+6),((len(ims)+c-1)//c)*(H+6)),(120,120,120))
for k,i in enumerate(ims): o.paste(i,((k%c)*(W+6),(k//c)*(H+6)))
o.save(f'out/{name}.png'); print(o.size,b.errs); b.close()
