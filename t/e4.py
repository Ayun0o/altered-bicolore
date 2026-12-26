from he import *
for kind in ('ph','pc'):
    b=B(kind); pg=b.page('index.html'); pg.wait_for_timeout(600)
    pg.evaluate("""()=>{const ds={dtest:{name:'Lyra',hero:'ALT_CORE_B_LY_01_C',cards:{},uniques:[],updated:Date.now()}};localStorage.setItem('alt-bi-decks',JSON.stringify(ds));localStorage.setItem('alt-bi-cur','dtest')}"""); pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(2200)
    t=time.time(); pg.evaluate("__uqxOpen()"); print(kind,'uniques',pg.evaluate("document.querySelector('#uqxN').textContent"),round(time.time()-t,1),'s'); pg.wait_for_timeout(1800)
    pg.screenshot(path=f'out/e4_{kind}_1.png')
    pg.fill('#uqxQ','piochez une carte'); pg.select_option('#uqxC','2'); pg.wait_for_timeout(1500); pg.evaluate("document.querySelector('[data-uqxa]').click()"); pg.wait_for_timeout(700); pg.screenshot(path=f'out/e4_{kind}_2.png'); print(pg.evaluate("document.querySelector('#uqxN').textContent"),b.errs); b.close()
