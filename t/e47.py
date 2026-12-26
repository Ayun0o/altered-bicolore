# Deckbuilder d'essai : catalogue des vraies uniques par le vrai bouton, puis le deck en image
from he import *
import base64
D=json.loads(subprocess.run(["node","/home/claude/t/rdeck.js","77","rnd"],capture_output=True,text=True,env=dict(os.environ,UQ='0'),cwd='/home/claude/t').stdout)[0]
st=json.load(open('/home/claude/altered-essais/starters.json'))
for kind in ('ph','pc'):
    b=B(kind); pg=b.page('index.html'); pg.wait_for_timeout(600)
    pg.evaluate("""(S)=>{const ds={dtest:{name:'Muna des cimes',hero:S.hero,sec:'OR',cards:S.cards,uniques:[],updated:Date.now()}};localStorage.setItem('alt-bi-decks',JSON.stringify(ds));localStorage.setItem('alt-bi-cur','dtest')}""",st[3]); pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(2200)
    pg.evaluate("document.querySelector('#addU').scrollIntoView({block:'center'})"); pg.wait_for_timeout(300)
    vis=pg.evaluate("(()=>{const r=document.querySelector('#addU').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()"); print(kind,'bouton',vis)
    pg.evaluate("document.querySelector('#addU').click()"); pg.wait_for_timeout(600); pg.screenshot(path=f'out/e47_{kind}_0.png')
    pg.click('#uSiteAll'); pg.wait_for_timeout(2500); print(pg.evaluate("document.querySelector('#uqxN').textContent"),pg.evaluate("document.querySelector('#uqxT').textContent"))
    pg.screenshot(path=f'out/e47_{kind}_1.png')
    pg.select_option('#uqxC','3'); pg.wait_for_timeout(900)
    for k in range(3): pg.evaluate("k=>document.querySelectorAll('[data-uqxa]:not(.on)')[k*3].click()",k); pg.wait_for_timeout(400)
    pg.fill('#uqxQ','Ancré'); pg.wait_for_timeout(900); pg.screenshot(path=f'out/e47_{kind}_2.png')
    # toucher une carte la montre en grand
    pg.evaluate("document.querySelector('#uqxG .uqxc img').click()"); pg.wait_for_timeout(700); print('zoom',pg.evaluate("document.querySelector('#zoom').open")); pg.screenshot(path=f'out/e47_{kind}_z.png'); pg.evaluate("document.querySelector('#zoom').open&&document.querySelector('#zoom').close()")
    pg.click('#uqxX'); pg.wait_for_timeout(500); print('uniques dans le deck',pg.evaluate("JSON.parse(localStorage.getItem('alt-bi-decks')).dtest.uniques.length"))
    pg.evaluate("document.querySelector('#dimg').click()"); pg.wait_for_timeout(3500); pg.screenshot(path=f'out/e47_{kind}_3.png'); print(pg.evaluate("(()=>{const i=document.querySelector('#dimgI');return [i.naturalWidth,i.naturalHeight,document.querySelector('#dimgP').textContent]})()"))
    if kind=='pc':
        u=pg.evaluate("fetch(document.querySelector('#dimgI').src).then(r=>r.blob()).then(b=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok([b.size,f.result]);f.readAsDataURL(b)}))"); print('taille',u[0]); open('out/e47_img.jpg','wb').write(base64.b64decode(u[1].split(',')[1]))
    print(b.errs); b.close()
