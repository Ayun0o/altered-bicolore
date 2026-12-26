# Nettoyage : toutes les paires de cartes, prises au doigt
from h import *
import itertools
b=B('ph'); hook(b.ctx)
pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','2')}catch(e){}"); pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500")
D=json.loads(subprocess.run(["node","rdeck.js","71","rnd"],capture_output=True,text=True).stdout)
pg.evaluate("d=>AltPlay.start(d[0],d[1],'Ana','Bob',()=>{},null)",D); pg.wait_for_timeout(900)
pg.evaluate("""()=>{const T=__T,S=T.S;T.stopAI();for(const p of[0,1]){const P=S.players[p];while(P.mana.length<3)P.mana.push({id:P.deck.pop(),ex:false})}
  for(let i=0;i<4;i++)S.players[0].reserve.push(S.players[0].deck.pop());S.day=3;S.step='CLEANUP';S.phase='NIGHT';S.ready=[false,true];S.choices=[];T.push()}"""); pg.wait_for_timeout(1500)
ids=pg.evaluate("__T.S.players[0].reserve")
def tap(i):
    bb=pg.query_selector(f'#hand .c[data-id="{i}"]').bounding_box(); pg.touchscreen.tap(bb['x']+min(14,bb['width']/4),bb['y']+bb['height']*.4); pg.wait_for_timeout(60)
tx=lambda: re.search(r'\((.+?)\)',pg.evaluate("document.querySelector('#prompt').innerText")).group(1)
for a,c in itertools.permutations(ids,2):
    tap(a); r1=tx(); tap(c); r2=tx(); tap(a); r3=tx(); tap(c); r4=tx(); ok=(r1,r2,r3,r4)==('1/2','2/2','1/2','0/2')
    if not ok: print('PAS BON',ids.index(a),ids.index(c),r1,r2,r3,r4)
print('paires essayées',12,b.errs); b.close()
