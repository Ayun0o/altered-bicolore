# Photos de l'interface sur des états préparés : ui.py <ph|pc|pcl> <état,…|all> [fr|en] [sélection : z:i]
import sys, json, re
from h import *
kind=sys.argv[1]; which=sys.argv[2]; lang=sys.argv[3] if len(sys.argv)>3 else 'fr'; sel=sys.argv[4] if len(sys.argv)>4 else ''
ST=json.load(open(T+'/out/states.json')); keys=list(ST) if which=='all' else which.split(',')
HOOK="window.AltPlay = { _set(s, p) { S = JSON.parse(s); me = p | 0; mode = 'ai'; names = S.players.map(x => x.name); hist = []; sel = null; V = null; showGame(true); push(); }, _get() { return JSON.stringify(S); }, _sel(x) { sel = x; render(); }, "
b=B(kind)
def inject(route):
    t=open('/home/claude/altered-bicolore/js/play.js',encoding='utf8').read(); assert 'window.AltPlay = { ' in t
    route.fulfill(body=t.replace('window.AltPlay = { ',HOOK,1),content_type='text/javascript')
b.ctx.route(re.compile(r'js/play\.js'),inject)
pg=b.page('play.html',init="localStorage.setItem('alt-bi-lang','%s');localStorage.setItem('alt-bi-speed','0')"%lang)
pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500")
for k in keys:
    pg.evaluate("s=>{window.AlteredAI.next=()=>null;AltPlay._set(s,0)}",ST[k]['s']); pg.wait_for_timeout(500)
    if sel:
        z,i=sel.split(':'); s=json.loads(ST[k]['s']); P=s['players'][0]; L=[P['hero']] if z=='hero' else P['exp'][z] if z in 'HC' else P[z]; pg.evaluate("x=>AltPlay._sel(x)",L[int(i)]); pg.wait_for_timeout(300)
    pg.wait_for_load_state('networkidle'); pg.screenshot(path=f'{T}/out/ui_{kind}_{lang}_{k}{"_"+sel.replace(":","") if sel else ""}.png')
print('erreurs',b.errs[:12]); b.br.close(); b.pw.stop()
