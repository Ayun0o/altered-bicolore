# Lot 3 : les huit rencontres, choix par choix
import sys
from lib import *
kind=sys.argv[1] if len(sys.argv)>1 else 'ph'; lg=sys.argv[2] if len(sys.argv)>2 else 'fr'
b,pg=table(kind,lg); O=f'out/l3e_{kind}_{lg}_'; shots=[]
def snap(n,full=False):
    pg.wait_for_timeout(500); pg.screenshot(path=O+n+'.png',full_page=full); shots.append(O+n+'.png')
def setR(js,scr=True): pg.evaluate("([js,s])=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue'));new Function('r',js)(r);localStorage.setItem('alt-bi-rogue',JSON.stringify(r));if(s)AltRogue.screen()}",[js,scr])
def R(e): return pg.evaluate("(e)=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue'));return new Function('r','DB','M','return '+e)(r,AltPlay.DB,JSON.parse(localStorage.getItem('alt-bi-rogue-meta')||'{}'))}",e)
N="Object.values(r.deck.cards).reduce((a,b)=>a+b,0)"
def node(e,js='',seed=4242):
    pg.evaluate("localStorage.removeItem('alt-bi-rogue');AltRogue.screen()"); pg.evaluate("document.querySelector('[data-rg=start][data-f=BR]').click()")
    setR("r.seed=%d;delete r.map;r.path=[];r.i=4;%s"%(seed,js)); setR("const q=AltRogue._routes(r)[0];r.map.c[r.i][q]={k:'q',e:'%s'};"%e); pg.click('#rogue .rgopt .rgopb >> nth=0'); pg.click('#rogue [data-rg=go]'); pg.wait_for_timeout(300)
def go(k): pg.click(f'#rogue [data-rg=evgo][data-k="{k}"]'); pg.wait_for_timeout(500)
node('baba'); snap('baba'); go(0); snap('baba_rare'); pg.click('#rogue .rgsel .rgitem >> nth=0'); pg.click('[data-rg=selok]'); pg.wait_for_timeout(900); snap('baba_uniques'); pg.click('#rogue [data-rg=uqtake] >> nth=1'); snap('baba_fin'); print('baba',R(N),R("r.org"),R("Object.keys(r.deck.cards).filter(x=>/_U_/.test(x))"))
node('baba'); go(1); snap('baba_non'); print('rr',R('r.rr'))
node('kit'); pg.wait_for_timeout(700); snap('kit'); pg.click('#rogue [data-rg=flip] >> nth=1'); pg.wait_for_timeout(500); snap('kit_ouvert'); print('kit',R('r.reward.got'),R('r.reward.cards'),R(N)); pg.click('[data-rg=evok]'); print('org',R('r.org'),R('r.i'))
node('roi'); snap('roi'); m0=R('M.earned|0'); go(0); pg.click('#rogue .rgsel .rgitem >> nth=0'); pg.click('#rogue .rgsel .rgitem >> nth=1'); pg.click('[data-rg=selok]'); snap('roi_vendu'); print('roi',R(N),R('r.cut'),R('M.earned|0')-m0)
node('roi'); go(1); snap('roi_tas')
node('doc'); snap('doc'); go(0); snap('doc_choix'); pg.click('#rogue .rgmbox .rgitem >> nth=0'); pg.wait_for_timeout(1500); snap('doc_unique'); pg.click('[data-rg=mutkeep]'); pg.wait_for_timeout(300); print('doc',R(N),R('r.org'),R('r.reward'))
node('jeanne','r.lives=2'); snap('jeanne'); go(1); snap('jeanne_mana'); pg.click('[data-rg=evok]'); snap('jeanne_carte')
node('sable'); snap('sable'); go(0); print('nx',R('r.nx'))
node('merlin'); snap('merlin'); go(0); snap('merlin_sorts'); print('sorts',R("r.reward.cards.map(x=>DB[x].t+DB[x].y)"))
node('loup'); snap('loup'); go(0); snap('loup_a'); print('loup',R('r.reward.step'),R('r.lives'))
node("loup","",4247); go(0); pg.wait_for_timeout(900); snap("loup_b"); print("loup",R("r.reward.step"),R("r.lives"))
node('loup','r.lives=1'); snap('loup_seul')
print(b.errs[:6]); b.close(); strip(shots,f'out/l3e_{kind}_{lg}.png',375 if kind=='ph' else 720,8 if kind=='ph' else 3)
