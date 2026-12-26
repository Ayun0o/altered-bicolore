# Trois images pour le bilan : sort adverse, cible entourée, partie qui attend au salon
from h import *
from PIL import Image, ImageDraw, ImageFont
b=B('ph'); hook(b.ctx); pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','0.5')}catch(e){}"); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5&&Object.keys(AltPlay.DB).length>500")
got=False
for g in range(40):
    pg.evaluate("k=>AltPlay.start(AltPlay.STARTERS[4],AltPlay.STARTERS[k],'Toi',['','','Lyra','Muna','','Yzmir'][k],()=>{},{lv:2})",[2,5,3][g%3]); pg.wait_for_timeout(200)
    r=pg.evaluate("""()=>{const T=__T,S=T.S;T.stopAI();let n=0;while(S.winner==null&&n++<600){for(const p of[0,1]){const a=AlteredAI.next(S,p,T.DB,{lv:2});if(!a)continue;if(p===1&&a.type==='play'&&S.day>2&&S.players[0].exp.H.length&&S.players[0].exp.C.length&&T.DB[S.cards[a.id].ref].t==='SPELL'){const Z=JSON.parse(JSON.stringify(S));T.E.act(Z,1,a,T.DB);const c=AlteredAI.next(Z,1,T.DB,{lv:2});if(c&&c.type==='choose'&&(Z.players[0].exp.H.includes(c.target)||Z.players[0].exp.C.includes(c.target)))return [T.DB[S.cards[a.id].ref].n,S.day]}const e=T.act(p,a);if(e&&a.type==='play')T.act(p,{type:'pass'});break}}return null}""")
    if r: got=True; break
print(got,r); pg.evaluate("__T.noFR();__T.push()"); a1=a2=None; t0=time.time()
while time.time()-t0<16 and not (a1 and a2):
    s=pg.evaluate("document.body.dataset.seq||''")
    if s=='cast' and not a1: pg.wait_for_timeout(1300); a1=pg.screenshot(path='out/m1.png')
    elif s=='aim' and not a2: pg.wait_for_timeout(700); a2=pg.screenshot(path='out/m2.png')
    pg.wait_for_timeout(40)
print(bool(a1),bool(a2)); pg.reload(wait_until='domcontentloaded'); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5&&Object.keys(AltPlay.DB).length>500")
pg.evaluate("()=>AltPlay.STARTERS&&document.getElementById('bSolo').click()"); pg.wait_for_timeout(600); pg.evaluate("()=>{const T=__T,S=T.S;T.stopAI();let n=0;while(S.day<4&&S.winner==null&&n++<400){for(const p of[0,1]){const a=AlteredAI.next(S,p,T.DB);if(a){const e=T.act(p,a);if(e&&a.type==='play')T.act(p,{type:'pass'});break}}}T.noFR();T.push()}"); pg.wait_for_timeout(500); pg.reload(wait_until='domcontentloaded'); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5&&Object.keys(AltPlay.DB).length>500"); pg.wait_for_timeout(900); pg.screenshot(path='out/m3.png'); print(b.errs); b.close()
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',34); T3=['Son sort s’affiche en grand','puis sa cible est entourée','Ta partie t’attend au salon']
ims=[Image.open(f'out/m{k}.png').convert('RGB') for k in (1,2,3)]; W,H=ims[0].size; o=Image.new('RGB',(W*3+80,H+96),(245,246,249)); d=ImageDraw.Draw(o)
for k,i in enumerate(ims): x=20+k*(W+20); o.paste(i,(x,76)); w=d.textlength(T3[k],font=F); d.text((x+(W-w)/2,20),T3[k],font=F,fill=(25,28,38))
o.save('out/bilan.png'); print(o.size)
