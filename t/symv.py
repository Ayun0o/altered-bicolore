# Symboles : unique agrandie, boîte de choix, lexique, fiches du deckbuilder
from h import *
b=B('ph'); hook(b.ctx)
pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','2')}catch(e){}"); pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500")
D=json.loads(subprocess.run(["node","rdeck.js","71","rnd"],capture_output=True,text=True,env=dict(os.environ,UQ='14')).stdout); D[0]['hero']='ALT_CORE_B_LY_01_C'
pg.evaluate("d=>AltPlay.start(d[0],d[1],'Ana','Bob',()=>{},null)",D); pg.wait_for_timeout(900)
pg.evaluate("""()=>{const T=__T,S=T.S;T.stopAI();for(const p of[0,1]){const P=S.players[p];while(P.mana.length<6)P.mana.push({id:P.deck.pop(),ex:false})}
  const mk=(id,ref)=>{S.cards[id]={id,ref,owner:0,boost:0,ex:false,fleeting:false,anchored:false,asleep:false};return id};
  const sup=Object.values(T.DB).filter(c=>c.y==='C'&&/^\\{D\\} ?: Target Character gains 1 boost/.test(c.ee||''));
  S.players[0].reserve.push(mk('q1',(sup[0]||Object.values(T.DB).find(c=>/^\\{D\\}/.test(c.ee||''))).r));S.players[0].exp.H.push(mk('q3','ALT_CORE_B_LY_06_C'));
  S.day=3;S.step='AFTERNOON';S.phase='AFTERNOON';S.turn=0;S.passed=[false,false];S.ready=[false,false];S.choices=[];T.push()}"""); pg.wait_for_timeout(1500)
bb=pg.query_selector('#game .main .c[data-id="q1"]').bounding_box(); pg.touchscreen.tap(bb['x']+10,bb['y']+30); pg.wait_for_timeout(700); pg.screenshot(path='out/symv1.png')
u=pg.evaluate("__T.S.players[0].deck.find(i=>__T.DB[__T.S.cards[i].ref].u&&/\\{J\\}|\\{H\\}|\\{R\\}/.test(__T.DB[__T.S.cards[i].ref].x)&&/\\{D\\}/.test(__T.DB[__T.S.cards[i].ref].e))||__T.S.players[0].deck.find(i=>__T.DB[__T.S.cards[i].ref].u)")
pg.evaluate("i=>{const S=__T.S;S.players[0].deck=S.players[0].deck.filter(x=>x!==i);S.players[0].hand.unshift(i);__T.sel=i;__T.push()}",u); pg.wait_for_timeout(1500); pg.screenshot(path='out/symv2.png')
pg.evaluate("(()=>{__T.sel=null;document.querySelector('[data-tool=lex]').click()})()"); pg.wait_for_timeout(700); pg.screenshot(path='out/symv3.png')
print(b.errs); b.close()
