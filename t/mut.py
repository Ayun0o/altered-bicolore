# Mutation : elle doit marcher sans GitHub, garder la faction de la carte, et ne jamais proposer une carte sans unique
from h import *
import json,sys
for kind in ['ph','pc']:
    b=B(kind); hook(b.ctx); gh=[]
    b.ctx.route('**/api.github.com/**',lambda r:(gh.append(r.request.url),r.abort()))
    b.ctx.route('**/raw.githubusercontent.com/**',lambda r:(gh.append(r.request.url),r.abort()))
    pg=b.page('play.html'); start_run(pg,'LY',2); res=[]
    for t in range(6):
        pg.evaluate("""(()=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue'));const DB=AltPlay.DB||window.DB;r.reward={step:'boon',ups:AltRogue._upOffer(r),upsLeft:1};localStorage.setItem('alt-bi-rogue',JSON.stringify(r));AltRogue.screen()})()"""); pg.wait_for_timeout(300)
        ok=pg.evaluate("(()=>{const x=document.querySelector('[data-rg=mutpick]');if(!x||x.disabled)return document.querySelector('.rgbox').innerText.slice(0,300);x.click();return ''})()")
        if ok: res.append(ok); break
        pg.wait_for_timeout(300)
        n=pg.evaluate("document.querySelectorAll('.rgmodal [data-rg=mut]').length"); 
        if t==0: pg.screenshot(path=f'out/mut0_{kind}.png')
        i=t%max(n,1); r=pg.evaluate("i=>{const x=document.querySelectorAll('.rgmodal [data-rg=mut]')[i];const r=x.dataset.r;x.click();return r}",i)
        pg.wait_for_timeout(1200)
        st=pg.evaluate("(()=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue'));const w=r.reward||{};return {fail:w.fail,res:(w.res||[]).map(x=>{const u=r.uq[x];return u&&[u.r,u.f,u.c,u.rc,u.p.join('/'),u.x.slice(0,90),u.e.slice(0,60)]})}})()"); res.append([n,r,st])
        if t==0: pg.wait_for_timeout(1500); pg.screenshot(path=f'out/mut1_{kind}.png')
    for x in res: print(kind,json.dumps(x,ensure_ascii=False))
    print(kind,'appels GitHub',len(gh),'erreurs',b.errs[:5]); b.close()
