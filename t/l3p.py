# Lot 3 : pouvoirs et bénédictions sur la table (pastille du héros, note en grand, journal, reprise)
import sys
from lib import *
kind=sys.argv[1] if len(sys.argv)>1 else 'ph'; lg=sys.argv[2] if len(sys.argv)>2 else 'fr'
b,pg=table(kind,lg); O=f'out/l3p_{kind}_{lg}_'; shots=[]
def snap(n,full=False):
    pg.wait_for_timeout(450); pg.screenshot(path=O+n+'.png',full_page=full); shots.append(O+n+'.png')
def setR(js,scr=True): pg.evaluate("([js,s])=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue'));new Function('r',js)(r);localStorage.setItem('alt-bi-rogue',JSON.stringify(r));if(s)AltRogue.screen()}",[js,scr])
def at(i,js='',f='BR'):
    pg.evaluate("localStorage.removeItem('alt-bi-rogue');AltRogue.screen()"); pg.evaluate("document.querySelector('[data-rg=start][data-f=%s]').click()"%f)
    setR("r.seed=4242;delete r.map;r.path=[];r.i=%d;%s"%(i,js))
at(9,"r.bl=['aube','bottes','oeil'];r.nx={mana:1}"); setR("r.map.c[9][0]={k:'b',f:'OR',lv:0}"); snap('boss')
pg.click('[data-rg=fight]'); pg.wait_for_timeout(2600)
print(pg.evaluate("(()=>{const S=__T.S;return S.players.map(P=>[S.cards[P.hero].ref,P.hand.length,P.mana.length,(__T.DB[S.cards[P.hero].ref].xe||'').slice(-90)])})()"))
r=pg.evaluate("""()=>{const T=__T;T.stopAI();const S=T.S;let n=0;while(n++<400){if(S.step==='AFTERNOON'&&S.day===2&&S.turn===0&&!S.choices.length)break;let d=false;for(const p of[0,1]){const x=AlteredAI.next(S,p,T.DB,{lv:1});if(x){const e=T.act(p,x);if(e)T.act(p,{type:'pass'});T.push();T.stopAI();d=true;break}}if(!d)break}T.noFR();T.push();T.stopAI();return [S.day,S.step,S.players.map(P=>[P.hand.length,P.mana.length]),S.log.map(x=>x.m).slice(0,40)]}""")
print(r[0],r[1],r[2]); print('\n'.join(r[3]))
pg.wait_for_timeout(600); snap('table')
for who,sel in (('lui','.herocol:not(.mine) .c'),('moi','.herocol.mine .c')):
    bb=pg.query_selector(sel).bounding_box(); x,y=bb['x']+bb['width']/2,bb['y']+bb['height']/2
    if kind=='ph':
        c=pg.context.new_cdp_session(pg); c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]}); pg.wait_for_timeout(600); snap('zoom_'+who); c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); pg.wait_for_timeout(300)
    else: pg.mouse.move(x,y); pg.wait_for_timeout(700); snap('zoom_'+who); pg.mouse.move(700,20); pg.wait_for_timeout(200)
# page rechargée en plein combat : la règle est toujours là
pg.reload(); pg.wait_for_function(READY); pg.wait_for_timeout(800); print('à reprendre',pg.evaluate("document.getElementById('resumeBox').innerText")); pg.click('#resumeBox .pri'); pg.wait_for_timeout(1500)
print(pg.evaluate("(()=>{const S=__T.S;return S.players.map(P=>[S.cards[P.hero].ref,!!__T.DB[S.cards[P.hero].ref],(__T.DB[S.cards[P.hero].ref]||{}).pw&&__T.DB[S.cards[P.hero].ref].pw.length])})()")); snap('reprise')
print(b.errs[:6]); b.close(); strip(shots,f'out/l3p_{kind}_{lg}.png',375 if kind=='ph' else 900,6 if kind=='ph' else 2)
