# La Nuit au ralenti (×4) : les personnages rentrent en Réserve
from h import *
import sys,time,io
from PIL import Image, ImageDraw
kind=sys.argv[1]
b=B(kind); hook(b.ctx); pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','0.25')}catch(e){}"); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5&&Object.keys(AltPlay.DB).length>500")
for g in range(25):
  pg.evaluate("()=>AltPlay.start(AltPlay.STARTERS[3],AltPlay.STARTERS[5],'Toi','Ordinateur',()=>{},{lv:2})"); pg.wait_for_timeout(200)
  r=pg.evaluate("""()=>{const T=__T,S=T.S;T.stopAI();let n=0;out:while(S.winner==null&&n++<900){for(const p of[0,1]){const a=AlteredAI.next(S,p,T.DB,{lv:2});if(!a)continue;if(p===0&&a.type==='pass'&&S.passed[1]&&S.day>=2&&S.players[0].exp.H.concat(S.players[0].exp.C).length>=2&&S.players[0].exp.H.concat(S.players[0].exp.C).some(i=>S.cards[i].fleeting))break out;const e=T.act(p,a);if(e&&a.type==='play')T.act(p,{type:'pass'});break}}T.noFR();T.push();return [S.day,S.step,S.winner]}""")
  if r[2] is None: break
print(r)
pg.wait_for_timeout(1800); pg.evaluate("()=>{__T.act(0,{type:'pass'});__T.push()}"); t0=time.time(); sh=[]
while time.time()-t0<14:
    s=pg.evaluate("document.body.dataset.seq||''"); im=pg.screenshot(type='jpeg',quality=80); sh.append((time.time()-t0,s,im))
N=[x for x in sh if x[1]=='night']; print('images de nuit',len(N),[round(x[0],1) for x in N][:12])
P=N[:8]; s=.5 if kind=='ph' else .45; ims=[]
for t,q,i in P:
    j=Image.open(io.BytesIO(i)).convert('RGB'); j=j.crop((0,int(j.height*.28),j.width,int(j.height*.78))) if kind=='ph' else j; j=j.resize((int(j.width*s),int(j.height*s))); ImageDraw.Draw(j).text((4,4),f'{t:.2f}s',fill=(255,255,0)); ims.append(j)
c=4 if kind=='ph' else 2; W,H=ims[0].size; o=Image.new('RGB',(c*(W+6),((len(ims)+c-1)//c)*(H+6)),(120,120,120))
for k,i in enumerate(ims): o.paste(i,((k%c)*(W+6),(k//c)*(H+6)))
o.save(f'out/nuit_{kind}.png'); print(o.size,b.errs); b.close()
