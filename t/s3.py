from h import *
for kind in ['pc','ph','pcl']:
    b=B(kind); hook(b.ctx)
    pg=b.page('play.html'); start_run(pg,'LY',0); fight(pg)
    print(kind, auto(pg,"S.day>=4&&S.step==='AFTERNOON'&&S.turn===0&&S.players[0].exp.H.length+S.players[0].exp.C.length>=2&&S.players[1].exp.H.length+S.players[1].exp.C.length>=2&&!(S.choices||[]).length"))
    pg.wait_for_timeout(1500); pg.screenshot(path=f'out/m1_{kind}.png')
    print(kind,b.errs[:10]); b.close()
