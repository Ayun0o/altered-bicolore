# Écran du boss pour les trois pouvoirs longs, téléphone FR et PC EN, et zoom du héros en combat
from lib import *
out=[]
for kind,lg in (('ph','fr'),('pc','en')):
    b,pg=table(kind,lg)
    for f in ('AX','YZ','LY'):
        pg.evaluate("localStorage.removeItem('alt-bi-rogue');AltRogue.screen()"); pg.evaluate("document.querySelector('[data-rg=start][data-f=BR]').click()")
        pg.evaluate("f=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue'));r.seed=4242;delete r.map;r.path=[];r.i=9;r.bl=['aube','bottes','oeil'];localStorage.setItem('alt-bi-rogue',JSON.stringify(r));AltRogue.screen();const q=JSON.parse(localStorage.getItem('alt-bi-rogue'));q.map.c[9][0]={k:'b',f,lv:2};localStorage.setItem('alt-bi-rogue',JSON.stringify(q));AltRogue.screen()}",f)
        pg.wait_for_timeout(500); n=f'out/boss_{kind}_{f}.png'; pg.screenshot(path=n); out.append(n)
    pg.click('[data-rg=fight]'); pg.wait_for_timeout(2500); print(kind,pg.evaluate("__T.DB[__T.S.cards[__T.S.players[1].hero].ref].x"),b.errs[:3]); b.close()
strip([x for x in out if '_ph_' in x],'out/boss_ph.png',375); strip([x for x in out if '_pc_' in x],'out/boss_pc.png',900,3)
