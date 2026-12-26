# Trouver un adversaire (PC et téléphone), minuteur, meilleur des trois, temps écoulé
from lib import *
import fakesb, fakert, sys
base=fakesb.Base(); rt=fakert.RT()
A=B('pc'); P=A.twin('ph'); X3=[A.twin('pc') for _ in range(2)]
NOPEER="Object.defineProperty(window,'Peer',{get(){return undefined},set(){}})"
def prep(X): hook(X.ctx); X.ctx.route(re.compile(r'supabase\.co/(rest|auth)'),lambda r: base.handle(r)); rt.attach(X.ctx); X.ctx.add_init_script(NOPEER); pg=X.page('play.html'); pg.wait_for_function(READY); pg.wait_for_timeout(800); return pg
a=prep(A); p=prep(P)
a.screenshot(path='out/q1_salon_pc.png'); p.evaluate("document.getElementById('bSeek').scrollIntoView({block:'center'})"); p.wait_for_timeout(300); p.screenshot(path='out/q1_salon_ph.png')
a.click('#bSeek'); a.wait_for_timeout(1500); print('seul :',a.evaluate("document.getElementById('seekTx').innerText")); a.screenshot(path='out/q1_seul.png')
p.click('#bSeek'); p.wait_for_timeout(5000); st="[__T.mode,!!__T.V,__T.V&&__T.V.step,(document.getElementById('conn')||{}).textContent,document.getElementById('bSeek').innerText,JSON.stringify(__T.V&&__T.V.x)]"
print('PC',a.evaluate(st)); print('tél',p.evaluate(st)); print('salle',[len(v) for k,v in rt.top.items() if 'cherche' in k])
a.wait_for_timeout(2500); a.screenshot(path='out/q1_a.png'); p.screenshot(path='out/q1_p.png'); print('horloges',a.evaluate("[...document.querySelectorAll('.clk')].map(e=>e.dataset.p+' '+e.textContent+' '+e.className)"),p.evaluate("[...document.querySelectorAll('.clk')].map(e=>e.dataset.p+' '+e.textContent+' '+e.className)"))
# le temps du téléphone s'épuise
a.evaluate("()=>{const T=__T;T.S.players&&0;for(const x of [0,1]);}"); 
a.evaluate("()=>{__T.clk.left[1]=2500}"); p.wait_for_timeout(4500); print('temps écoulé : PC',a.evaluate("[__T.V.step,__T.V.winner,(document.querySelector('#endBox h2')||{}).innerText,__T.V.log.slice(-1)[0].m]"),'tél',p.evaluate("[__T.V.step,__T.V.winner,(document.querySelector('#endBox h2')||{}).innerText]"))
a.screenshot(path='out/q1_fin_a.png'); p.screenshot(path='out/q1_fin_p.png')
# trois joueurs cherchent, puis un quatrième
for q in (a,p): q.evaluate("document.querySelector('#endBox [data-do=leave]').click()"); q.wait_for_timeout(300)
c=prep(X3[0]); d=prep(X3[1])
for q in (a,p,c): q.click('#bSeek'); q.wait_for_timeout(350)
c.wait_for_timeout(5000); print('trois :',[q.evaluate("__T.mode") for q in (a,p,c)],'|',c.evaluate("document.getElementById('seekTx').innerText")[:60]); d.click('#bSeek'); d.wait_for_timeout(6000); print('quatre :',[q.evaluate("__T.mode") for q in (a,p,c,d)])
print('erreurs',A.errs[:4],P.errs[:4],X3[0].errs[:3],X3[1].errs[:3])
strip(['out/q1_salon_ph.png','out/q1_p.png','out/q1_fin_p.png'],'out/q1ph.png',375); strip(['out/q1_seul.png','out/q1_a.png','out/q1_fin_a.png'],'out/q1pc.png',900); A.close()
