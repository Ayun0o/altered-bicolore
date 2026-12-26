# Téléphone : un choix qui porte sur la main et la Réserve
from h import *
b=B('ph'); hook(b.ctx)
pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','2')}catch(e){}"); pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500")
D=json.loads(subprocess.run(["node","rdeck.js","71","rnd"],capture_output=True,text=True).stdout)
pg.evaluate("d=>AltPlay.start(d[0],d[1],'Ana','Bob',()=>{},null)",D); pg.wait_for_timeout(900)
for n in (1,2):
    pg.evaluate("""n=>{const T=__T,S=T.S;T.stopAI();for(let i=0;i<n;i++)S.players[0].reserve.push(S.players[0].deck.pop());for(const p of[0,1]){const P=S.players[p];while(P.mana.length<9)P.mana.push({id:P.deck.pop(),ex:false})}
      S.day=3;S.step='AFTERNOON';S.phase='AFTERNOON';S.turn=0;S.ready=[false,false];S.choices=[];
      const L=Object.values(T.DB).find(c=>c.t==='CHARACTER'&&/You may \\[?Rush/i.test(c.xe||'')&&c.y==='C');const id='zz'+n;S.cards[id]={id,ref:L.r,owner:0,boost:0,ex:false,fleeting:false,anchored:false,asleep:false};S.players[0].hand.push(id);T.push();T.act(0,{type:'play',id,e:'H'});T.push()}""",n); pg.wait_for_timeout(1700)
    print(pg.evaluate("JSON.stringify(__T.S.choices.map(c=>[c.kind,c.label,c.p]))"),pg.evaluate("[...document.querySelectorAll('#hand .c')].map(e=>e.dataset.z+(e.classList.contains('tgt')?'*':'')).join(' ')"))
    pg.screenshot(path=f'out/mix{n}.png')
print(b.errs); b.close()
