from h import *
for kind in ('ph','pc'):
    b=B(kind); hook(b.ctx); pg=b.page('play.html'); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5")
    pg.evaluate("(()=>{const M=AltRogue._meta.load();M.earned=129;M.alloc={pre:3,rare:3,mini2:1,wide:1,rr:3,ban:3,mtok:2,srare:2,pickup:1,mini2up:1,smut:1,dmut:1,bi:1};M.useTal=true;AltRogue._meta.save(M);localStorage.removeItem('alt-bi-rogue');AltRogue.screen()})()"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('[data-rg=tal]').click()"); pg.wait_for_timeout(700); pg.evaluate("document.querySelector('.rgheat').scrollIntoView({block:'center'})"); pg.wait_for_timeout(300); pg.screenshot(path=f'out/heat_{kind}.png'); print(pg.evaluate("document.querySelector('.rgheat').innerText"))
    start_run(pg,'AX',9); pg.screenshot(path=f'out/heat2_{kind}.png'); print(b.errs); b.close()
