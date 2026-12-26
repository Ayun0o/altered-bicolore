from h import *
for kind in ('ph','pc'):
    b=B(kind); hook(b.ctx); pg=b.page('play.html'); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5"); pg.wait_for_timeout(600)
    pg.evaluate("document.querySelector('#aiLvBox').scrollIntoView({block:'center'})"); pg.wait_for_timeout(500); pg.screenshot(path=f'out/lob_{kind}.png')
    pg.evaluate("document.querySelector('input[name=ailv][value=\"2\"]').click()"); print(kind,pg.evaluate("localStorage.getItem('alt-bi-ailv')")); pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(1500); print(pg.evaluate("document.querySelector('input[name=ailv]:checked').value"),b.errs)
    pg.evaluate("document.querySelector('#soloBoth').click()"); print('deux côtés → niveau visible ?',pg.evaluate("getComputedStyle(document.querySelector('#aiLvBox')).display")); b.close()
