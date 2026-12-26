# Vue « Voir mon deck » avec des uniques
from h import *
D=json.loads(subprocess.run(["node","/home/claude/t/rdeck.js","77","rnd"],capture_output=True,text=True,env=dict(os.environ,UQ='14'),cwd='/home/claude/t').stdout)[0]
uq=list(D['uq'].values())
for kind in ('ph','pc'):
    b=B(kind); pg=b.page('index.html'); pg.wait_for_timeout(300)
    pg.evaluate("""([D,U])=>{const cards={};for(const [r,n] of Object.entries(D.cards))if(!/_U_/.test(r))cards[r]=n;
      const mu={};for(const c of U)mu[c.r]=c;localStorage.setItem('alt-bi-uniques',JSON.stringify(mu));
      const id='dtest';const ds={};ds[id]={name:'Essai uniques',hero:D.hero,cards,uniques:U.map(c=>({r:c.r,n:c.n,f:c.f,card:c})),updated:Date.now()};localStorage.setItem('alt-bi-decks',JSON.stringify(ds));localStorage.setItem('alt-bi-cur',id)}""",[D,uq])
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(2500)
    pg.click('#viewDeck' if kind=='pc' else '#mbDeck'); pg.wait_for_timeout(1500); pg.screenshot(path=f'out/dbu_{kind}_2.png')
    # aller jusqu'aux uniques
    pg.evaluate("(()=>{const e=[...document.querySelectorAll('.uqw')].find(e=>e.getBoundingClientRect().width>40);if(e)e.scrollIntoView({block:'center'})})()"); pg.wait_for_timeout(1200); pg.screenshot(path=f'out/dbu_{kind}_3.png')
    pg.evaluate("(()=>{const e=[...document.querySelectorAll('.uqw')].find(e=>{const r=e.getBoundingClientRect();return r.width>40&&r.top>0&&r.bottom<innerHeight});if(e){const h=e.parentNode.querySelector('.hz')||e;h.click()}})()"); pg.wait_for_timeout(1200); pg.screenshot(path=f'out/dbu_{kind}_4.png')
    print(b.errs); b.close()
b=B('pc'); pg=b.page('index.html'); pg.evaluate("""([D,U])=>{const cards={};for(const [r,n] of Object.entries(D.cards))if(!/_U_/.test(r))cards[r]=n;
      const mu={};for(const c of U)mu[c.r]=c;localStorage.setItem('alt-bi-uniques',JSON.stringify(mu));
      const id='dtest';const ds={};ds[id]={name:'Essai uniques',hero:D.hero,cards,uniques:U.map(c=>({r:c.r,n:c.n,f:c.f,card:c})),updated:Date.now()};localStorage.setItem('alt-bi-decks',JSON.stringify(ds));localStorage.setItem('alt-bi-cur',id)}""",[D,uq])
pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(2500)
pg.click('#viewDeck'); pg.wait_for_timeout(1200)
h=pg.query_selector_all('.uqw'); 
for e in h:
    if (e.bounding_box() or {'width':0})['width']>40: e.scroll_into_view_if_needed(); bb=e.bounding_box(); break
pg.mouse.move(bb['x']+bb['width']/2,bb['y']+bb['height']*.45); pg.wait_for_timeout(900); pg.screenshot(path='out/dbu_pc_5.png'); print('survol',b.errs)
pg.keyboard.press('Escape'); pg.mouse.move(5,5)
b.close()
