# Lot 2 : noms du journal, mots-clés reçus (téléphone, PC, anglais)
from lib import *
PUT="()=>{const T=__T,S=T.S,P=S.players[0],a=P.hand.shift();S.cards[a].ref='ALT_CORE_B_MU_30_C';P.lm=[a];T.noFR();T.push();T.stopAI();return JSON.stringify(T.E.given(T.V,T.DB))}"
for kind,lg in (('ph','fr'),('ph','en'),('pc','fr')):
    b,pg=table(kind,lg)
    for g in range(30):
        r=run(pg,3,4,MINE+"&&S.day>=4&&S.players[0].exp.H.length&&S.players[0].hand.length>2")
        if r['gagne'] is None: break
    print(kind,lg,r,pg.evaluate(PUT)); pg.wait_for_timeout(1800); pg.screenshot(path=f'out/l2_{kind}_{lg}_0.png'); i=pg.evaluate("__T.S.players[0].exp.H[0]")
    if kind=='ph':
        bb=pg.query_selector(f'#myExps .c[data-id="{i}"]').bounding_box(); pg.touchscreen.tap(bb['x']+bb['width']/2,bb['y']+bb['height']/2); pg.wait_for_timeout(700); pg.screenshot(path=f'out/l2_{kind}_{lg}_1.png'); pg.evaluate("__T.sel=null;__T.render();document.body.classList.add('sideopen')"); pg.wait_for_timeout(600)
    else: pg.hover(f'#myExps .c[data-id="{i}"]'); pg.wait_for_timeout(400); pg.screenshot(path=f'out/l2_{kind}_{lg}_1.png'); pg.mouse.move(5,5)
    pg.evaluate("document.querySelector('#log .lgc').scrollIntoView({block:'center'})"); pg.wait_for_timeout(300); pg.screenshot(path=f'out/l2_{kind}_{lg}_2.png'); pg.click('#log .lgc'); pg.wait_for_timeout(500); pg.screenshot(path=f'out/l2_{kind}_{lg}_3.png')
    print('  ouvert',pg.evaluate("!!document.getElementById('lgBig')"),b.errs[:4]); pg.click('#lgBig'); assert pg.evaluate("!document.getElementById('lgBig')"); b.close()
strip(['out/l2_ph_fr_0.png','out/l2_ph_fr_1.png','out/l2_ph_en_1.png','out/l2_ph_en_2.png'],'out/l2a.png')
