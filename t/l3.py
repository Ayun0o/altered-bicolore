# Lot 3 : chemin, routes, pouvoirs, bénédictions, rencontres (écran par écran)
import sys
from lib import *
kind=sys.argv[1] if len(sys.argv)>1 else 'ph'; lg=sys.argv[2] if len(sys.argv)>2 else 'fr'
b,pg=table(kind,lg); O=f'out/l3_{kind}_{lg}_'; shots=[]
def snap(n,full=False):
    pg.wait_for_timeout(500); pg.screenshot(path=O+n+'.png',full_page=full); shots.append(O+n+'.png')
def R(): return pg.evaluate("JSON.parse(localStorage.getItem('alt-bi-rogue'))")
def setR(js): pg.evaluate("(js)=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue'));new Function('r',js)(r);localStorage.setItem('alt-bi-rogue',JSON.stringify(r));AltRogue.screen()}",js)
pg.evaluate("localStorage.removeItem('alt-bi-rogue');AltRogue.screen()"); pg.wait_for_timeout(300)
pg.click("#rogue [data-rg=start][data-f=BR]"); snap('0_depart')
r=R(); print([[n['k']+(n.get('f','')+str(n.get('lv','')) if n.get('f') else '')+(':'+n['e'] if n.get('e') else '')+('/'+n['p'] if n.get('p') else '') for n in c] for c in r['map']['c']])
# étape 1 gagnée : récompense, puis deux routes
pg.evaluate("AltRogue._after(true)"); snap('1_draft')
setR("r.reward=null;r.org=false"); snap('2_routes')
pg.click('#rogue .rgopt .rgopb >> nth=1'); snap('3_choisie')
print('erreurs',b.errs[:5]); b.close()
strip(shots,f'out/l3_{kind}_{lg}.png',375 if kind=='ph' else 720)
