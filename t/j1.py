# Rejoindre : deck absent (refusé avec la raison), deck hors format (refusé), puis bon deck ; le code revient chez l'hôte
from lib import *
import fakesb, fakert, sys
lg=sys.argv[1] if len(sys.argv)>1 else 'fr'
base=fakesb.Base(); rt=fakert.RT(); A=B('pc'); P=A.twin('ph'); NOPEER="Object.defineProperty(window,'Peer',{get(){return undefined},set(){}})"
def prep(X,l,ini=''): hook(X.ctx); X.ctx.route(re.compile(r'supabase\.co/(rest|auth)'),lambda r: base.handle(r)); rt.attach(X.ctx); X.ctx.add_init_script(NOPEER); pg=X.page('play.html',init=lang(l)+ini); pg.wait_for_function(READY); pg.wait_for_timeout(700); return pg
bad=json.dumps({'alt-bi-decks':{'d1':{'name':'Vide','hero':'ALT_CORE_B_AX_01_C','cards':{'ALT_CORE_B_AX_08_C':3},'t':1}}})
a=prep(A,lg); p=prep(P,lg,"if(!localStorage.getItem('zz')){localStorage.setItem('zz','1');for(const[k,v]of Object.entries("+bad+"))localStorage.setItem(k,JSON.stringify(v))}")
print('decks',p.evaluate("[...document.getElementById('pdeck').options].map(o=>o.value).slice(0,4)"))
a.select_option('#hostFmt','std'); a.click('#bHost'); a.wait_for_timeout(1500); code=a.evaluate("document.querySelector('.wcode').textContent")
def lob(t): print(t,'|',p.evaluate("document.getElementById('lobbyMsg').innerText"),'| salon',p.evaluate("!document.getElementById('lobby').classList.contains('hidden')"),'| code chez l’hôte',a.evaluate("!!document.getElementById('waitBox')"),a.evaluate("document.getElementById('conn').textContent"))
v=p.evaluate("[...document.getElementById('pdeck').options].map(o=>o.value).find(x=>/d1/.test(x))||''"); print('sans deck',v)
if v: p.evaluate("v=>{const s=document.getElementById('pdeck');s.value=v;s.dispatchEvent(new Event('change'))}",v)
p.fill('#jcode',code); p.click('#bJoin'); p.wait_for_timeout(2500); lob('deck vide'); a.wait_for_timeout(5500); lob('  après 5 s')
s=p.evaluate("[...document.getElementById('pdeck').options].map(o=>o.value).find(x=>!/d1/.test(x))"); p.evaluate("v=>{const s=document.getElementById('pdeck');s.value=v;s.dispatchEvent(new Event('change'))}",s)
p.click('#bJoin'); p.wait_for_timeout(3000); lob('deck de départ en Standard'); print('  jeu',p.evaluate("[__T.mode,__T.V&&__T.V.step]"))
print('erreurs',A.errs[:5],P.errs[:5]); A.close()
