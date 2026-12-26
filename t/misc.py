from h import *
# anglais + les deux côtés
b=B('pc'); hook(b.ctx)
pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-lang','en')}catch(e){}"); pg.wait_for_timeout(1200)
pg.evaluate("document.getElementById('soloBoth').checked=true;document.getElementById('bSolo').click()"); pg.wait_for_timeout(2200)
print(auto(pg,"S.day>=3&&S.step==='AFTERNOON'&&S.turn===0")); pg.wait_for_timeout(900); pg.screenshot(path='out/en_pc.png')
pg.evaluate("document.getElementById('bSwitch').click()"); pg.wait_for_timeout(900); pg.screenshot(path='out/en_pc2.png')
print(b.errs[:6]); b.close()
b=B('ph'); hook(b.ctx)
pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-lang','en')}catch(e){}"); start_run(pg,'YZ',9); fight(pg); print(auto(pg,"S.day>=4&&S.step==='AFTERNOON'&&S.turn===0")); pg.wait_for_timeout(900)
pg.evaluate("document.querySelector('#hand .c').click()"); pg.wait_for_timeout(700); pg.screenshot(path='out/en_ph.png')
pg.evaluate("document.getElementById('sideTab').click()"); pg.wait_for_timeout(700); pg.screenshot(path='out/en_ph2.png'); print(b.errs[:6]); b.close()
