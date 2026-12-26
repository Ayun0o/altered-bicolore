from he import *
b=B('ph'); hook(b.ctx); pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','2')}catch(e){}"); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5")
pg.evaluate("()=>AltPlay.start(AltPlay.STARTERS[1],AltPlay.STARTERS[4],'Toi','Ordis',()=>{},null)"); pg.wait_for_timeout(900)
pg.evaluate("""()=>{const T=__T,S=T.S;T.stopAI();for(const p of[0,1]){const P=S.players[p];while(P.mana.length<6)P.mana.push({id:P.deck.pop(),ex:false})}
  const ch=(p)=>{const P=S.players[p],i=P.deck.findIndex(x=>T.DB[S.cards[x].ref].t==='CHARACTER');return P.deck.splice(i,1)[0]};
  S.players[0].exp.H.push(ch(0));S.players[1].exp.H.push(ch(1),ch(1));S.players[1].exp.C.push(ch(1));S.players[0].hand.unshift(ch(0));
  S.day=3;S.step='AFTERNOON';S.phase='AFTERNOON';S.turn=0;S.passed=[false,false];S.ready=[false,false];S.choices=[];S.adv.forEach(a=>a.up=true);T.push()}"""); pg.wait_for_timeout(1500)
pg.screenshot(path='out/e2a.png')
id=pg.evaluate("__T.S.players[0].hand[0]"); bb=pg.query_selector(f'#hand .c[data-id="{id}"]').bounding_box(); pg.touchscreen.tap(bb['x']+12,bb['y']+40); pg.wait_for_timeout(700); pg.screenshot(path='out/e2b.png'); print(b.errs); b.close()
