# Écran de fin, avec de vraies données (toute la partie passe par la table)
from he import *
for kind,want in (('ph',0),('ph',1),('pc',0),('pc',1)):
    b=B(kind); hook(b.ctx); pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','2')}catch(e){}"); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5")
    for k in range(14):
        pg.evaluate("()=>AltPlay.start(AltPlay.STARTERS[1],AltPlay.STARTERS[4],'Toi','Ordis',()=>{},null)"); pg.wait_for_timeout(300)
        r=pg.evaluate(AUTO,None)
        if r['win']==want: break
    pg.wait_for_timeout(2600); pg.screenshot(path=f'out/e5r_{kind}_{want}.png'); print(kind,want,r,pg.evaluate("JSON.stringify([__T.S.race,Object.entries(__T.S.mv||{}).sort((a,b)=>b[1][0]-a[1][0]).slice(0,4)])"),b.errs)
    if kind=='ph' and want==0:
        pg.query_selector('[data-endv]').tap(); pg.wait_for_timeout(500); print('table visible',pg.evaluate("!document.getElementById('endBox')")); pg.screenshot(path='out/e5r_table.png')
    b.close()
