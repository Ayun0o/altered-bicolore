from h import *
for kind in ['pc','ph']:
    b=B(kind)
    pg=b.page('play.html'); pg.wait_for_timeout(1500)
    pg.screenshot(path=f'out/lobby_{kind}.png')
    pg.screenshot(path=f'out/lobby_{kind}_full.png',full_page=True)
    pg2=b.page('index.html'); pg2.wait_for_timeout(2500)
    pg2.screenshot(path=f'out/deck_{kind}.png')
    print(kind,b.errs[:10]); b.close()
