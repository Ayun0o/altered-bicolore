# Arriver par un lien d'invitation : grand bouton, connexion, refus, partie pleine
from lib import *
import fakesb, fakert, sys
lg=sys.argv[1] if len(sys.argv)>1 else 'fr'
base=fakesb.Base(); rt=fakert.RT(); A=B('pc'); P=A.twin('ph'); C=A.twin('ph'); NOPEER="Object.defineProperty(window,'Peer',{get(){return undefined},set(){}})"
def prep(X,l,u='play.html'): hook(X.ctx); X.ctx.route(re.compile(r'supabase\.co/(rest|auth)'),lambda r: base.handle(r)); rt.attach(X.ctx); X.ctx.add_init_script(NOPEER); pg=X.page(u,init=lang(l)); pg.wait_for_function(READY); pg.wait_for_timeout(700); return pg
a=prep(A,lg); a.click('#bHost'); a.wait_for_timeout(1500); code=a.evaluate("document.querySelector('.wcode').textContent"); print('code',code)
p=prep(P,lg,'play.html?join='+code); p.screenshot(path='out/j2_0.png'); box="document.getElementById('resumeBox').innerText.replace(/\\n+/g,' | ')"; print('lien',p.evaluate(box))
p.click('#resumeBox .pri'); p.wait_for_timeout(60); p.screenshot(path='out/j2_1.png'); p.wait_for_timeout(2500); print('partie',p.evaluate("[__T.mode,__T.V&&__T.V.step,location.search]"))
c=prep(C,lg,'play.html?join='+code); c.click('#resumeBox .pri'); c.wait_for_timeout(2500); print('troisième',c.evaluate(box),c.evaluate("[document.getElementById('lobbyMsg').innerText,location.search]")); c.screenshot(path='out/j2_2.png'); c.wait_for_timeout(9000); print('  dix secondes après',c.evaluate(box))
d=C.page('play.html?join=ZZZZZZ',init=lang(lg)); d.wait_for_function(READY); d.wait_for_timeout(700); d.click('#resumeBox .pri'); d.wait_for_timeout(11000); print('code faux',d.evaluate(box)); d.screenshot(path='out/j2_3.png')
print(A.errs[:4],P.errs[:4],C.errs[:4]); A.close(); strip(['out/j2_%d.png'%i for i in range(4)],'out/j2.png',375)
