# Scellé à deux : créer, ouvrir, construire, prêt des deux côtés, jouer, meilleur des trois
from lib import *
import fakesb, fakert, sys
lg=sys.argv[1] if len(sys.argv)>1 else 'fr'
base=fakesb.Base(); rt=fakert.RT(); A=B('pc'); P=A.twin('ph')
NOPEER="Object.defineProperty(window,'Peer',{get(){return undefined},set(){}})"
def prep(X,l): hook(X.ctx); X.ctx.route(re.compile(r'supabase\.co/(rest|auth)'),lambda r: base.handle(r)); rt.attach(X.ctx); X.ctx.add_init_script(NOPEER); pg=X.page('play.html',init=lang(l)); pg.wait_for_function(READY); pg.wait_for_timeout(700); return pg
a=prep(A,lg); p=prep(P,lg); O=f'out/se1_{lg}_'; ph=[]; pc=[]
def snap(pg,n,L,**k): pg.wait_for_timeout(600); pg.screenshot(path=O+n+'.png',**k); L.append(O+n+'.png')
a.select_option('#hostFmt','seal'); a.select_option('#hostBo','3'); snap(a,'a0',pc); a.click('#bHost'); a.wait_for_timeout(2500); code=a.evaluate("document.querySelector('.wcode')?.textContent"); print('code',code); snap(a,'a1',pc)
p.fill('#jcode',code); p.click('#bJoin'); p.wait_for_timeout(4000); snap(p,'p0',ph); print('réserve tél',p.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('alt-bi-sealed-g'));return [s.pool.length,s.heroes,Object.keys(s.uq),s.code]})()"))
snap(a,'a2',pc)
# à la main : un héros, quelques cartes, 4e faction refusée
p.click('[data-sl=hero] >> nth=0'); p.wait_for_timeout(200)
for f in ('AX','BR','LY','MU'):
    q=p.query_selector(f'[data-sl=fac][data-k={f}]'); q.click(); p.wait_for_timeout(120); t=p.query_selector('[data-sl=in]'); 
    if t: t.click(); p.wait_for_timeout(120)
    p.query_selector(f'[data-sl=fac][data-k={f}]').click(); p.wait_for_timeout(100)
print('4e faction :',p.evaluate("(document.getElementById('toast')||{}).textContent"),p.evaluate("JSON.parse(localStorage.getItem('alt-bi-sealed-g')).deck.length")); snap(p,'p1',ph)
p.reload(); p.wait_for_function(READY); p.wait_for_timeout(900); print('téléphone rechargé :',p.evaluate("document.getElementById('resumeBox').innerText.replace(/\\n/g,' ')")); p.click('#resumeBox .pri'); p.wait_for_timeout(3500); print('  même réserve :',p.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('alt-bi-sealed-g'));return [s.pool.length,s.deck.length,s.hero]})()"),p.evaluate("!!document.querySelector('.slhr')"))
a.reload(); a.wait_for_function(READY); a.wait_for_timeout(900); print('PC rechargé :',a.evaluate("document.getElementById('resumeBox').innerText.replace(/\\n/g,' ')")); a.click('#resumeBox .pri'); a.wait_for_timeout(5000); print('  reprise',a.evaluate("[!!document.querySelector('.slhr'),(document.getElementById('conn')||{}).textContent]"),p.evaluate("(document.getElementById('conn')||{}).textContent"))
p.click('[data-sl=fill]'); snap(p,'p2',ph); print('complété',p.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('alt-bi-sealed-g')),D=AltPlay.DB;return [s.deck.length,D[s.hero].n,[...new Set(s.deck.map(r=>D[r].f))],[1,2,3,4,5,6,7].map(k=>s.deck.filter(r=>+D[r].c===k).length)]})()"))
p.click('[data-sl=ok]'); snap(p,'p3',ph); a.wait_for_timeout(600); print('hôte prévenu :',a.evaluate("(document.getElementById('toast')||{}).textContent"))
a.reload(); a.wait_for_function(READY); a.wait_for_timeout(900); a.click('#resumeBox .pri'); a.wait_for_timeout(5500); print('PC rechargé, téléphone déjà prêt :',a.evaluate("(document.getElementById('toast')||{}).textContent"),p.evaluate("(document.querySelector('.slw')||{}).textContent"))
a.click('[data-sl=fill]'); snap(a,'a3',pc); a.click('[data-sl=ok]'); a.wait_for_timeout(2500); snap(a,'a4',pc); snap(p,'p4',ph); print('partie',a.evaluate("[__T.mode,__T.S.step,Object.keys(__T.S.cards).length,JSON.stringify(__T.V.x)]"),p.evaluate("[__T.mode,__T.V.step]"))
# manche gagnée, puis suivante
a.evaluate("()=>{const T=__T;T.S.winner=1;T.S.step='END';T.push()}"); a.wait_for_timeout(2500); snap(a,'a5',pc); snap(p,'p5',ph); p.click('#endBox .pri'); p.wait_for_timeout(1500); print('manche 2',a.evaluate("[__T.S.step,JSON.stringify(__T.V.x.bo)]"))
a.evaluate("()=>{const T=__T;T.S.winner=1;T.S.step='END';T.push()}"); a.wait_for_timeout(2500); snap(p,'p6',ph); print('match',p.evaluate("document.querySelector('#endBox .ebo').innerText"),a.evaluate("document.querySelector('#endBox .ebo').innerText+' / '+document.querySelector('#endBox .pri').innerText"))
print('erreurs',A.errs[:5],P.errs[:5]); strip(ph,f'out/se1_{lg}_ph.png',375); strip(pc,f'out/se1_{lg}_pc.png',900,3); A.close()
