# Nettoyage de la nuit au téléphone : cartes à défausser de la Réserve, prises au doigt
from h import *
import sys
for n in (3,4,5):
    b=B('ph'); hook(b.ctx)
    pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','2')}catch(e){}"); pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500")
    D=json.loads(subprocess.run(["node","rdeck.js","71","rnd"],capture_output=True,text=True,env=dict(os.environ,UQ='10')).stdout)
    pg.evaluate("d=>AltPlay.start(d[0],d[1],'Ana','Bob',()=>{},null)",D); pg.wait_for_timeout(900)
    pg.evaluate("""n=>{const T=__T,S=T.S;T.stopAI();for(let i=0;i<n;i++)S.players[0].reserve.push(S.players[0].deck.pop());for(const p of[0,1]){const P=S.players[p];while(P.mana.length<3)P.mana.push({id:P.deck.pop(),ex:false})}
      S.day=3;S.step='CLEANUP';S.phase='NIGHT';S.ready=[false,true];S.choices=[];T.push()}""",n); pg.wait_for_timeout(1500)
    pg.screenshot(path=f'out/net{n}a.png')
    ids=pg.evaluate("__T.S.players[0].reserve.slice(-%d)"%(n-2))
    for i in ids:
        bb=pg.query_selector(f'#hand .c[data-id="{i}"]').bounding_box(); pg.touchscreen.tap(bb['x']+min(14,bb['width']/4),bb['y']+bb['height']*.4); pg.wait_for_timeout(60)
    pg.wait_for_timeout(500); pg.screenshot(path=f'out/net{n}b.png'); print(n,pg.evaluate("document.querySelector('#prompt').innerText.replace(/\\s+/g,' ')"),pg.evaluate("document.querySelector('#prompt button.pri').disabled"),b.errs); b.close()
