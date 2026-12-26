from h import *
b=B('ph'); hook(b.ctx)
pg=b.page('play.html'); start_run(pg,'LY',0); fight(pg)
pg.evaluate("document.addEventListener('click',e=>{(window.__ck=window.__ck||[]).push((e.target.closest('.c[data-id]')||{dataset:{}}).dataset.id+'@'+Math.round(e.clientX))},true)")
for w in (60,150,400):
    ids=pg.evaluate("__T.V.players[0].hand")[:3] if w==60 else pg.evaluate("__T.V.players[0].hand")[3:6] if w==150 else pg.evaluate("__T.V.players[0].hand")[:3]
    for id in ids:
        e=pg.query_selector(f'#hand .c[data-id="{id}"]'); bb=e.bounding_box(); pg.touchscreen.tap(bb['x']+14,bb['y']+bb['height']*.4); pg.wait_for_timeout(w)
    pg.wait_for_timeout(600)
    print(w,ids,pg.evaluate("window.__ck"),pg.evaluate("document.getElementById('prompt').textContent"),pg.evaluate("[...document.querySelectorAll('#hand .c.sel')].map(e=>e.dataset.id)")); pg.evaluate("window.__ck=[]")
b.close()
