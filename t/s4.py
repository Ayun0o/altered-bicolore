# Le compte suit le joueur : PC et téléphone, decks, suppressions, Aventure, pièces, combat en cours
from lib import *
import fakesb
base=fakesb.Base()
A=B('pc'); hook(A.ctx); hookdeck(A.ctx); fakesb.login(A.ctx,base); P=A.twin('ph'); hook(P.ctx); fakesb.login(P.ctx,base)
J=lambda pg,k: pg.evaluate("k=>JSON.parse(localStorage.getItem(k)||'null')",k)
def wait(pg,cond,t=9000): pg.wait_for_function(cond,timeout=t)
# 1. le deckbuilder du PC envoie ses decks
d=A.page('index.html'); d.wait_for_function("window.__D&&Object.keys(__D.BY).length>500",timeout=20000); d.wait_for_timeout(600)
d.evaluate("""()=>{const h='ALT_CORE_B_MU_01_C',c={};for(const x of __D.CARDS.filter(x=>x.f==='MU'&&x.y==='C'&&x.t==='CHARACTER').slice(0,13))c[x.r]=3;__D.decks.d1={name:'Deck du PC',hero:h,sec:'',cards:c,uniques:[],updated:Date.now()};__D.cur='d1';__D.touch();__D.render()}""")
d.wait_for_timeout(6500); print('base après le PC :',[(r['id'],r['data'].get('name')) for r in base.t['decks']],'|',d.evaluate("document.getElementById('sync').textContent"))
# 2. le téléphone les reçoit au salon
p=P.page('play.html'); p.wait_for_function(READY); p.wait_for_timeout(2500); print('téléphone :',[v['name'] for v in (J(p,'alt-bi-decks') or {}).values()],'|',p.evaluate("document.getElementById('acctInfo').innerText"))
# 3. modifié sur le téléphone, puis revu sur le PC au retour sur la page
p.evaluate("()=>{const D=JSON.parse(localStorage.getItem('alt-bi-decks'));D.d1.name='Renommé au téléphone';D.d1.updated=Date.now();localStorage.setItem('alt-bi-decks',JSON.stringify(D))}"); p.wait_for_timeout(5000)
d.evaluate("AltSync.now()"); d.wait_for_timeout(800); print('PC :',d.evaluate("__D.decks.d1.name"),J(d,'alt-bi-decks')['d1']['name'])
# 4. supprimé sur le PC → parti du téléphone aussi, et ne revient pas
d.evaluate("()=>{const X=__D.decks;delete X.d1;__D.cur=Object.keys(X)[0]||null;if(!__D.cur){X.z=__D.newDeck('Vide');__D.cur='z'}localStorage.setItem('alt-bi-decks',JSON.stringify(X))}"); d.wait_for_timeout(5000)
print('base :',[r['id'] for r in base.t['decks']]); p.evaluate("AltSync.now()"); p.wait_for_timeout(800); print('téléphone après suppression :',list((J(p,'alt-bi-decks') or {}).keys())); p.evaluate("AltSync.now()"); p.wait_for_timeout(500); print('base :',[r['id'] for r in base.t['decks']])
# 5. une base vidée n'efface rien
p.evaluate("()=>{const D={d2:{name:'Gardé',hero:'ALT_CORE_B_MU_01_C',sec:'',cards:{'ALT_CORE_B_MU_05_C':3},uniques:[],updated:Date.now()}};localStorage.setItem('alt-bi-decks',JSON.stringify(D))}"); p.evaluate("AltSync.now()"); p.wait_for_timeout(500); base.t['decks']=[]; p.evaluate("AltSync.now()"); p.wait_for_timeout(700); print('base vidée :',list(J(p,'alt-bi-decks').keys()),'| renvoyé :',[r['id'] for r in base.t['decks']])
# 6. Aventure : commencée sur PC, reprise sur téléphone
a=A.page('play.html'); a.wait_for_function(READY); a.wait_for_timeout(1500); a.evaluate("AltRogue.screen()"); a.click('#rogue [data-rg=start][data-f=LY]'); a.evaluate("AltRogue._after(true)"); a.wait_for_timeout(400); a.click('#rogue [data-rg=draft] >> nth=0'); a.wait_for_timeout(4500)
adv=[r for r in base.t['decks'] if r['id']=='__adv']; print('compte :',adv and (adv[0]['data']['r']['f'],adv[0]['data']['r']['i'],adv[0]['data']['m']['earned']))
p.evaluate("AltSync.now()"); p.wait_for_timeout(900); r=J(p,'alt-bi-rogue'); print('téléphone :',r and (r['f'],r['i'],r['reward'] and r['reward']['step']),'pièces',J(p,'alt-bi-rogue-meta')['earned'],J(p,'alt-bi-rogue-meta')['dev'])
# le téléphone avance, gagne des pièces ; le PC aussi de son côté (hors ligne) : rien ne se perd
p.evaluate("()=>{AltRogue.screen()}"); p.wait_for_timeout(300); p.click('#rogue [data-rg=boonskip]'); p.wait_for_timeout(200); p.click('#rogue .rgobig'); p.wait_for_timeout(300)
p.click('#rogue .rgopt .rgopb >> nth=0'); p.evaluate("()=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue'));r.path[r.i]=0;r.map.c[r.i][0].k='f';localStorage.setItem('alt-bi-rogue',JSON.stringify(r))}"); p.evaluate("AltRogue._after(true)"); p.wait_for_timeout(4500)
a.evaluate("AltSync.now()"); a.wait_for_timeout(900); r=J(a,'alt-bi-rogue'); print('PC rattrapé :',(r['f'],r['i'],r['reward'] and r['reward']['step']),'pièces',J(a,'alt-bi-rogue-meta')['earned'],J(a,'alt-bi-rogue-meta')['dev'],'| écran',a.evaluate("document.querySelector('#rogue .rgtop').innerText.slice(0,60)"))
print('erreurs',A.errs[:5],P.errs[:5]); print('requêtes',len(base.log),sum(x[2] for x in base.log)//1024,'Ko envoyés')
P.close(); A.close()
