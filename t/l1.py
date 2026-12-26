# Lot 1 sur le vrai site : annonce du boss, écran de fin (gagné, perdu), totaux au doigt, vraies uniques, deck en image. Français et anglais.
from h import *
import sys
READY="window.AltPlay&&AltPlay.STARTERS.length>5&&Object.keys(AltPlay.DB).length>500"
AUTO="""(want)=>{const T=__T;for(let g=0;g<40;g++){AltPlay.start(AltPlay.STARTERS[1],AltPlay.STARTERS[4],T.LANG==='en'?'You':'Toi','Ordis',()=>{},{lv:1});T.stopAI();const S=T.S;let n=0;while(S.winner==null&&n++<4000){let d=false;for(const p of[0,1]){const a=AlteredAI.next(S,p,T.DB,{lv:1});if(a){const e=T.act(p,a);if(e)T.act(p,{type:'pass'});d=true;break}}if(!d)break}if(S.winner===want){T.noFR();T.push();return [S.winner,S.day,g]}}return null}"""
for kind in ('ph','pc'):
    for lg in (['fr','en'] if kind=='ph' else ['fr']):
        b=B(kind); hook(b.ctx); pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-lang','%s')}catch(e){}"%lg); pg.wait_for_function(READY)
        start_run(pg,'BR',9); pg.wait_for_timeout(900); pg.screenshot(path=f'out/l1_{kind}_{lg}_boss.png')
        pg.evaluate("document.querySelector('[data-rg=home]').click()")
        for w,nm in ((0,'win'),(1,'lose')):
            r=pg.evaluate(AUTO,w); pg.wait_for_timeout(2600); print(kind,lg,nm,r,pg.evaluate("!!document.getElementById('endBox')")); pg.screenshot(path=f'out/l1_{kind}_{lg}_{nm}.png')
            if nm=='win': pg.click('[data-endv]'); pg.wait_for_timeout(500); print('  table visible',pg.evaluate("!document.getElementById('endBox')")); 
        pg.close(); pg=b.page('index.html',init="try{localStorage.setItem('alt-bi-lang','%s')}catch(e){}"%lg); pg.wait_for_timeout(1500)
        print(b.errs[:6]); b.close()
