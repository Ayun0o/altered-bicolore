from h import *
from PIL import Image
import sys
kind=sys.argv[1] if len(sys.argv)>1 else 'pc'
b=B(kind); hook(b.ctx)
pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','0.25')}catch(e){}"); start_run(pg,'LY',0); fight(pg)
print(auto(pg,"S.day>=3&&S.step==='AFTERNOON'&&S.turn===0&&S.players[0].exp.H.length+S.players[0].exp.C.length>=2&&S.passed[1]&&!(S.choices||[]).length"))
pg.wait_for_timeout(600)
pg.screenshot(path=f'out/f0_{kind}.png')
# je passe : la fin de journée se déroule
pg.evaluate("[...document.querySelectorAll('#prompt button')].find(b=>/Passer/.test(b.textContent)).click()")
t0=time.time(); k=1
while k<16:
    pg.wait_for_timeout(560); pg.screenshot(path=f'out/f{k}_{kind}.png',type='png'); print(k,round(time.time()-t0,1),pg.evaluate("document.body.dataset.seq+' | '+document.getElementById('phase').textContent+' | vols '+document.querySelectorAll('.fly').length")); k+=1
print(b.errs[:10]); b.close()
ims=[Image.open(f'out/f{i}_{kind}.png').convert('RGB') for i in range(0,16)]
w=480 if kind!='ph' else 250; ims=[i.resize((w,int(i.height*w/i.width))) for i in ims]
C=4 if kind!='ph' else 8; R=(len(ims)+C-1)//C
o=Image.new('RGB',(C*(w+6),R*(ims[0].height+6)),(255,255,255))
for n,i in enumerate(ims): o.paste(i,((n%C)*(w+6),(n//C)*(ims[0].height+6)))
o.save(f'out/film_{kind}.png')
