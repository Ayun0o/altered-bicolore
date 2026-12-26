# Lot 3, suite : tous les écrans de récompense et les rencontres
import sys
from lib import *
kind=sys.argv[1] if len(sys.argv)>1 else 'ph'; lg=sys.argv[2] if len(sys.argv)>2 else 'fr'
b,pg=table(kind,lg); O=f'out/l3b_{kind}_{lg}_'; shots=[]
def snap(n,full=False):
    pg.wait_for_timeout(450); pg.screenshot(path=O+n+'.png',full_page=full); shots.append(O+n+'.png')
def setR(js,scr=True): pg.evaluate("([js,s])=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue'));new Function('r',js)(r);localStorage.setItem('alt-bi-rogue',JSON.stringify(r));if(s)AltRogue.screen()}",[js,scr])
def R(e): return pg.evaluate("(e)=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue'));return new Function('r','return '+e)(r)}",e)
start_run(pg,'BR',0)
def at(i,js=''): # une aventure fraîche posée à l'étape i
    pg.evaluate("localStorage.removeItem('alt-bi-rogue');AltRogue.screen()"); pg.evaluate("document.querySelector('[data-rg=start][data-f=BR]').click()")
    setR("r.seed=4242;delete r.map;r.path=[];r.i=%d;%s"%(i,js))
at(3); snap('mini')
pg.evaluate("AltRogue._after(true)"); snap('benediction')
pg.click('#rogue [data-rg=bless] >> nth=0'); snap('draft_mini'); print('bl',R('r.bl'),R('r.reward.cards'))
# atelier
def node(i,k,e=None): # pose un nœud du genre voulu à l'étape i, et l'ouvre
    at(i); setR("const q=AltRogue._routes(r)[0];r.map.c[r.i][q]={k:'%s'%s};"%(k,",e:'%s'"%e if e else '')); pg.click('#rogue .rgopt .rgopb >> nth=0'); pg.click('#rogue [data-rg=go]')
node(4,'w'); snap('atelier'); pg.click('[data-k=up2]'); snap('atelier_choix'); 
for n in (0,3): pg.click(f'#rogue .rgsel .rgitem >> nth={n}')
snap('atelier_pris'); print('dessus',pg.evaluate("[scrollY,document.documentElement.scrollHeight]")); pg.click('[data-rg=selok]'); snap('atelier_fini')
node(4,'w'); pg.click('[data-k=cut3]'); 
for n in (0,0,2): pg.click(f'#rogue .rgsel .rgitem >> nth={n}')
snap('atelier_retire'); pg.click('[data-rg=selok]'); print('min',R('r.cut'),R('Object.values(r.deck.cards).reduce((a,b)=>a+b,0)'))
node(5,'h'); snap('refuge'); setR('r.lives=1'); snap('refuge_blesse'); pg.click('[data-rg=heal]'); snap('refuge_soin')
print(b.errs[:6]); b.close(); strip(shots,f'out/l3b_{kind}_{lg}.png',375 if kind=='ph' else 720,6 if kind=='ph' else 3)
