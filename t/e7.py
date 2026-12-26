from he import *
import base64
D=json.loads(subprocess.run(["node","/home/claude/t/rdeck.js","77","rnd"],capture_output=True,text=True,env=dict(os.environ,UQ='2'),cwd='/home/claude/t').stdout)[0]; uq=list(D['uq'].values())
st=json.load(open('/home/claude/altered-essais/starters.json'))
b=B('pc'); pg=b.page('index.html'); pg.wait_for_timeout(600)
pg.evaluate("""([S,U])=>{const cards=Object.assign({},S.cards);const mu={};for(const c of U)mu[c.r]=c;localStorage.setItem('alt-bi-uniques',JSON.stringify(mu));const ds={dtest:{name:'Muna des cimes',hero:S.hero,sec:'OR',cards,uniques:U.map(c=>({r:c.r,n:c.n,f:c.f,card:c})),updated:Date.now()}};localStorage.setItem('alt-bi-decks',JSON.stringify(ds));localStorage.setItem('alt-bi-cur','dtest')}""",[st[3],uq]); pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(2200)
u=pg.evaluate("__deckImage()"); open('/home/claude/t/out/e7.webp','wb').write(base64.b64decode(u.split(',')[1])); print(b.errs); b.close()
from PIL import Image
im=Image.open('/home/claude/t/out/e7.webp'); print(im.size); im.convert('RGB').save('/home/claude/t/out/e7.png')
