# Liaison de secours : sans PeerJS, deux appareils jouent par le serveur du site ; coupure ; page rechargée ; code faux ; troisième joueur
from lib import *
import fakesb, fakert
base=fakesb.Base(); rt=fakert.RT()
A=B('pc'); P=A.twin('ph'); C=A.twin('pc')
for X,w in ((A,'a'),(P,'p'),(C,'c')): hook(X.ctx); X.ctx.route(re.compile(r'supabase\.co/(rest|auth)'),lambda r: base.handle(r)); rt.attach(X.ctx,w)
NOPEER="Object.defineProperty(window,'Peer',{get(){return undefined},set(){}})"
def open_(X): pg=X.page('play.html',init=NOPEER if MODE=='sans' else None); pg.wait_for_function(READY); pg.wait_for_timeout(900); return pg
import sys; MODE=sys.argv[1] if len(sys.argv)>1 else 'sans'
a=open_(A); p=open_(P)
a.click('#bHost') if a.query_selector('#bHost') else a.evaluate("[...document.querySelectorAll('button')].find(b=>/Créer une partie/.test(b.textContent)).click()")
a.wait_for_timeout(2500); code=a.evaluate("document.querySelector('.wcode').textContent"); print('code',code)
p.fill('#jcode',code); p.evaluate("[...document.querySelectorAll('button')].find(b=>/^\\s*Rejoindre/.test(b.textContent)).click()"); p.wait_for_timeout(11000 if MODE!='sans' else 3500)
print('hôte',a.evaluate("document.getElementById('conn')?.textContent||''"),a.evaluate("[__T.S&&__T.S.players.length,__T.S.step]"),'| invité',p.evaluate("[!!__T.V,__T.V&&__T.V.step,(document.getElementById('conn')||{}).textContent]"))
# les deux jouent quelques actions
def play(n):
    for _ in range(n):
        a.evaluate("()=>{const T=__T,x=AlteredAI.next(T.S,0,T.DB,{lv:1});if(x){if(T.act(0,x))T.act(0,{type:'pass'});T.push()}}"); a.wait_for_timeout(120)
        x=a.evaluate("()=>AlteredAI.next(__T.S,1,__T.DB,{lv:1})")
        if x: p.evaluate("x=>__T.send?__T.send(x):0",x); a.wait_for_timeout(200)
HK="()=>{__T.send=null}"
print('avant',a.evaluate("[__T.S.day,__T.S.step,__T.S.log.length]"))
for _ in range(14):
    r=a.evaluate("()=>{const T=__T,x=AlteredAI.next(T.S,0,T.DB,{lv:1});if(x){if(T.act(0,x))T.act(0,{type:'pass'});T.push();return 1}return 0}")
    a.wait_for_timeout(150); x=a.evaluate("()=>AlteredAI.next(__T.S,1,__T.DB,{lv:1})")
    if x: p.evaluate("x=>__T.dispatch(x)",x); p.wait_for_timeout(250)
p.wait_for_timeout(1500); s=a.evaluate("[__T.S.day,__T.S.step,__T.S.turn,__T.S.log.length]"); v=p.evaluate("[__T.V.day,__T.V.step,__T.V.turn,__T.V.log.length]"); print('hôte',s,'invité',v,'messages',rt.msg,'plus gros',rt.big//1024,'Ko, total',rt.oct//1024,'Ko')
a.screenshot(path='out/r1_a.png'); p.screenshot(path='out/r1_p.png')
# troisième joueur : refusé
c=open_(C); c.fill('#jcode',code); c.evaluate("[...document.querySelectorAll('button')].find(b=>/^\\s*Rejoindre/.test(b.textContent)).click()"); c.wait_for_timeout(9500 if MODE!='sans' else 2500); print('troisième :',c.evaluate("document.getElementById('lobbyMsg').textContent"))
# l'invité recharge sa page et revient
p.reload(); p.wait_for_function(READY); p.wait_for_timeout(1200); print('retour :',p.evaluate("document.getElementById('resumeBox').innerText.replace(/\\n/g,' ')")); p.click('#resumeBox .pri'); p.wait_for_timeout(11000 if MODE!='sans' else 3000); print('invité revenu',p.evaluate("[!!__T.V,__T.V&&__T.V.day,__T.V&&__T.V.log.length]"),'hôte voit',a.evaluate("(document.getElementById('conn')||{}).textContent"))
# mauvais code
c.fill('#jcode','ZZZZZZ'); c.evaluate("[...document.querySelectorAll('button')].find(b=>/^\\s*Rejoindre/.test(b.textContent)).click()"); c.wait_for_timeout(13000); print('code faux :',c.evaluate("document.getElementById('lobbyMsg').textContent"))
print('erreurs',A.errs[:4],P.errs[:4],C.errs[:4]); C.close(); P.close(); A.close()
