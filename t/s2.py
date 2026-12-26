from h import *
import sys
for kind in ['pc','ph','pcl']:
    b=B(kind)
    pg=b.page('play.html'); 
    start_run(pg,'BR',0)
    pg.screenshot(path=f'out/map_{kind}.png')
    fight(pg); pg.screenshot(path=f'out/g1_{kind}.png')
    setup_mana(pg); pg.screenshot(path=f'out/g2_{kind}.png')
    # joue tout seul quelques tours en utilisant l'IA pour moi aussi
    print(kind, pg.evaluate("document.getElementById('prompt').innerText")[:200])
    print(kind,b.errs[:10]); b.close()
