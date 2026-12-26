# Film d'une fin de journée en milieu de partie, puis d'un coup de l'adversaire
from h import *
from PIL import Image
import sys
kind=sys.argv[1] if len(sys.argv)>1 else 'pc'; N=int(sys.argv[2]) if len(sys.argv)>2 else 12
b=B(kind); hook(b.ctx)
pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','0.3')}catch(e){}"); start_run(pg,'MU',0); fight(pg)
for _ in range(12):
    r=auto(pg,"S.day>=3&&S.day<=5&&S.step==='AFTERNOON'&&S.turn===0&&S.players[0].exp.H.length+S.players[0].exp.C.length>=2&&S.players[1].exp.H.length+S.players[1].exp.C.length>=1&&S.passed[1]&&!(S.choices||[]).length")
    print(r)
    if r['win'] is None: break
    pg.evaluate("AltRogue.screen()"); start_run(pg,'MU',0); fight(pg)
pg.wait_for_timeout(3800)
ims=[]; info=[]
def shot():
    pg.screenshot(path='out/_x.png'); ims.append(Image.open('out/_x.png').convert('RGB').copy()); info.append(pg.evaluate("(document.body.dataset.seq||'-')+' '+document.querySelectorAll('.fly').length+' '+document.getElementById('phase').textContent"))
shot()
pg.evaluate("(()=>{const b=[...document.querySelectorAll('#prompt button')].find(b=>/Passer/.test(b.textContent));b&&b.click()})()")
for k in range(N-1): pg.wait_for_timeout(650); shot()
print(info); print(b.errs[:10]); b.close()
w=600 if kind!='ph' else 280; ims=[i.resize((w,int(i.height*w/i.width))) for i in ims]
C=3 if kind!='ph' else 7; R=(len(ims)+C-1)//C
o=Image.new('RGB',(C*(w+6),R*(ims[0].height+6)),(255,255,255))
for n,i in enumerate(ims): o.paste(i,((n%C)*(w+6),(n//C)*(ims[0].height+6)))
o.save(f'out/film2_{kind}.png'); print(o.size)
