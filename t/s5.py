# Compte, suite : combat en cours d'un appareil à l'autre, deux aventures à départager, panne de réseau, déconnexion
from lib import *
import fakesb
base=fakesb.Base()
A=B('pc'); hook(A.ctx); fakesb.login(A.ctx,base); P=A.twin('ph'); hook(P.ctx); fakesb.login(P.ctx,base,'tel')
J=lambda pg,k: pg.evaluate("k=>JSON.parse(localStorage.getItem(k)||'null')",k)
PLAY="""(jour)=>{const T=__T;T.stopAI();const S=T.S;let n=0;while(n++<900&&S.winner==null){if(S.day>=jour&&S.step==='AFTERNOON'&&S.turn===0&&!S.choices.length)break;let d=false;for(const p of[0,1]){const x=AlteredAI.next(S,p,T.DB,{lv:1});if(x){const e=T.act(p,x);if(e)T.act(p,{type:'pass'});d=true;break}}if(!d)break}T.noFR();T.push();T.stopAI();return [S.day,S.step,S.log.length]}"""
a=A.page('play.html'); a.wait_for_function(READY); a.wait_for_timeout(1500); p=P.page('play.html'); p.wait_for_function(READY); p.wait_for_timeout(1500)
# 1. combat commencé sur PC
a.evaluate("AltRogue.screen()"); a.click('#rogue [data-rg=start][data-f=YZ]'); a.wait_for_timeout(300); a.click('[data-rg=fight]'); a.wait_for_timeout(2500); print('PC joue',a.evaluate(PLAY,2)); a.evaluate("AltSync.now()"); a.wait_for_timeout(900)
p.evaluate("AltSync.now()"); p.wait_for_timeout(1000); print('salon du téléphone :',p.evaluate("document.getElementById('resumeBox').innerText.replace(/\\n/g,' ')"))
p.click('#resumeBox .pri'); p.wait_for_timeout(1500); print('téléphone reprend',p.evaluate("[__T.S.day,__T.S.step,__T.S.log.length]")); print('téléphone joue',p.evaluate(PLAY,3)); p.evaluate("AltSync.now()"); p.wait_for_timeout(900)
a.evaluate("AltSync.now()"); a.wait_for_timeout(1200); print('PC : table fermée ?',a.evaluate("[document.getElementById('game').classList.contains('hidden'),document.querySelector('#rogue .pri').innerText,(document.getElementById('flash')||{}).innerText||'']")); a.screenshot(path='out/s5_pc.png')
a.click('#rogue [data-rg=fight]'); a.wait_for_timeout(1200); print('PC reprend',a.evaluate("[__T.S.day,__T.S.log.length]"))
# 2. le combat se termine sur le téléphone (gagné), page fermée avant « Continuer »
p.evaluate("()=>{const T=__T;T.stopAI();T.S.winner=0;T.S.step='END';T.push()}"); p.wait_for_timeout(1500); p.reload(); p.wait_for_function(READY); p.wait_for_timeout(1500); p.evaluate("AltRogue.screen()"); p.wait_for_timeout(400); print('victoire gardée :',p.evaluate("document.querySelector('#rogue .rgtop').innerText.replace(/\\n/g,' ')"),J(p,'alt-bi-rogue')['i']); p.screenshot(path='out/s5_ph.png')
p.evaluate("AltSync.now()"); p.wait_for_timeout(900); a.evaluate("AltSync.now()"); a.wait_for_timeout(1200); print('PC suit :',a.evaluate("document.querySelector('#rogue .rgtop').innerText.replace(/\\n/g,' ')"),J(a,'alt-bi-rogue')['i'],'combat gardé ?',a.evaluate("!!localStorage.getItem('alt-bi-game-adv')&&AltRogue.canResume(AltPlay.saved())"))
# 3. deux aventures différentes, chacune en cours : il choisit
base.off.add('tel'); a.click('#rogue [data-rg=draftskip]'); a.wait_for_timeout(200); a.click('#rogue [data-rg=boonskip]'); a.wait_for_timeout(300); a.evaluate('AltSync.now()'); p.evaluate("()=>{localStorage.removeItem('alt-bi-rogue');AltRogue.screen()}"); p.click('#rogue [data-rg=start][data-f=OR]'); p.evaluate("AltRogue._after(true)"); p.wait_for_timeout(3500); print('panne :',p.evaluate("AltSync.state"),p.evaluate("(document.getElementById('acctSt')||{}).innerText")); base.off.clear()
p.wait_for_timeout(9000); print('après la panne',p.evaluate("AltSync.state")); p.evaluate("void AltSync.now()"); p.wait_for_timeout(2500); print('question :',p.evaluate("(document.querySelector('.askDlg')||{innerText:'?'}).innerText.replace(/\\n+/g,' | ')")); p.screenshot(path='out/s5_choix.png'); p.click('.askDlg button >> nth=0'); p.wait_for_timeout(1200)
a.evaluate("AltSync.now()"); a.wait_for_timeout(1200); print('gardée partout :',J(p,'alt-bi-rogue')['f'],J(a,'alt-bi-rogue')['f'],[ (r['data'].get('r') or {}).get('f') for r in base.t['decks'] if r['id']=='__adv'])
# 4. abandon sur le téléphone : l'aventure disparaît du PC
p.evaluate("AltRogue.screen()"); p.evaluate("()=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue'));r.reward=null;r.org=false;localStorage.setItem('alt-bi-rogue',JSON.stringify(r));AltRogue.screen()}"); p.click('#rogue [data-rg=quit]'); p.wait_for_timeout(300); p.click('.askDlg .askyes'); p.wait_for_timeout(500); p.evaluate("AltSync.now()"); p.wait_for_timeout(900); a.evaluate("AltSync.now()"); a.wait_for_timeout(900); print('après abandon :',J(p,'alt-bi-rogue'),J(a,'alt-bi-rogue'))
print('erreurs',A.errs[:5],P.errs[:5]); P.close(); A.close()
