# La version d'essai : chaque bouton, sur téléphone et PC, sans toucher aux vraies données
from h import *
import sys
for kind in ('ph','pc'):
    b=B(kind); pg=b.page('play.html'); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5")
    pg.evaluate("""()=>{const s=AltPlay.STARTERS[3];localStorage.setItem('alt-bi-decks',JSON.stringify({d1:{name:'Mon vrai deck',hero:s.hero,sec:'OR',cards:s.cards,uniques:[],updated:Date.now()}}));localStorage.setItem('alt-bi-cur','d1');localStorage.setItem('alt-bi-rogue',JSON.stringify({v:2,f:'AX',i:2,seed:1,lives:3,deck:{hero:AltPlay.STARTERS[0].hero,cards:AltPlay.STARTERS[0].cards},uq:{},bench:{},log:[],t:{},queue:[],banned:[]}))}""")
    real=lambda: pg.evaluate("JSON.stringify(Object.keys(localStorage).filter(k=>/^alt-bi-(decks|rogue|stats|game|uniques)/.test(k)).sort().map(k=>[k,localStorage.getItem(k)]))")
    r0=real(); pg.goto(BASE+'/essai.html',wait_until='domcontentloaded'); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5&&Object.keys(AltPlay.DB).length>500"); pg.wait_for_timeout(900); pg.screenshot(path=f'out/ess_{kind}_0.png')
    for k in ('boss','win','lose','play'):
        pg.evaluate("k=>document.querySelector('[data-ess='+k+']').click()",k); pg.wait_for_timeout(3300)
        if k=='play' and kind=='ph':
            c=pg.evaluate("(()=>{const e=[...document.querySelectorAll('#hand .c.can')].find(x=>x.dataset.id);return e&&e.dataset.id})()"); el=pg.query_selector(f'#hand .c[data-id="{c}"]'); bb=el.bounding_box(); pg.touchscreen.tap(bb['x']+14,bb['y']+50); pg.wait_for_timeout(800)
        pg.screenshot(path=f'out/ess_{kind}_{k}.png')
        if k=='boss': pg.evaluate("document.querySelector('#rogue [data-rg=home],#rogue [data-rg=back]')?.click()"); pg.wait_for_timeout(300)
        pg.goto(BASE+'/essai.html',wait_until='domcontentloaded'); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5&&Object.keys(AltPlay.DB).length>500"); pg.wait_for_timeout(600)
    for q in ('u','i'):
        pg.goto(BASE+'/essai-deck.html?ess='+q,wait_until='domcontentloaded'); pg.wait_for_timeout(5500); pg.screenshot(path=f'out/ess_{kind}_{q}.png')
    print(kind,'vraies données intactes',real()==r0,pg.evaluate("Object.keys(localStorage).filter(k=>/essai/.test(k)).join(' ')"),b.errs[:5]); b.close()
