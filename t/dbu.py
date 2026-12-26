# Deckbuilder : un deck avec des uniques, vue du deck, carte agrandie, téléphone et PC
from h import *
import random
D=json.loads(subprocess.run(["node","/home/claude/t/rdeck.js","77","rnd"],capture_output=True,text=True,env=dict(os.environ,UQ='14'),cwd='/home/claude/t').stdout)[0]
uq=[]; 
for r,c in D['uq'].items(): uq.append(c)
for kind in ('ph','pc'):
    b=B(kind); pg=b.page('index.html'); pg.wait_for_timeout(500)
    print(kind,pg.evaluate("""([D,U])=>{const cards={};for(const [r,n] of Object.entries(D.cards))if(!/_U_/.test(r))cards[r]=n;
      const mu={};for(const c of U)mu[c.r]=c;localStorage.setItem('alt-bi-uniques',JSON.stringify(mu));
      const id='dtest';const ds={};ds[id]={name:'Essai uniques',hero:D.hero,cards,uniques:U.map(c=>({r:c.r,n:c.n,f:c.f,card:c})),updated:Date.now()};localStorage.setItem('alt-bi-decks',JSON.stringify(ds));localStorage.setItem('alt-bi-cur',id);return Object.keys(cards).length}""",[D,uq]))
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(2500); pg.screenshot(path=f'out/dbu_{kind}_0.png')
    print(pg.evaluate("[...document.querySelectorAll('[data-open]')].map(e=>e.dataset.open).join(' ')"))
    e=pg.query_selector('[data-open="dtest"]'); 
    if e: (e.tap if kind=='ph' else e.click)(); pg.wait_for_timeout(1500)
    pg.screenshot(path=f'out/dbu_{kind}_1.png')
    print(pg.evaluate("[...document.querySelectorAll('button')].filter(e=>e.offsetParent).map(e=>(e.id||'')+':'+e.innerText.trim().slice(0,18)).join(' | ')")[:1500])
    print(b.errs); b.close()
