from he import *
import sys
for kind in ('ph','pc'):
    b=B(kind); hook(b.ctx); pg=b.page('play.html'); pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500")
    for f,i in (('LY',3),('BR',9),('MU',5)):
        start_run(pg,f,i); pg.wait_for_timeout(900); pg.screenshot(path=f'out/e1_{kind}_{i}.png')
    print(kind,b.errs); b.close()
