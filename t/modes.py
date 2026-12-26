# « Comment la jouer ? », n'importe quelle expédition, oui / non : vrais clics
import sys, json, re
from h import *
HOOK="window.AltPlay = { _set(s, p) { S = JSON.parse(s); me = p | 0; mode = 'ai'; names = S.players.map(x => x.name); hist = []; sel = null; V = null; showGame(true); push(); }, _get() { return JSON.stringify(S); }, _sel(x) { sel = x; render(); }, "
ST=json.load(open(T+'/out/states.json'))
imgs=[]
for kind in ('ph','pc'):
    b=B(kind)
    def inject(route):
        t=open('/home/claude/altered-bicolore/js/play.js',encoding='utf8').read(); route.fulfill(body=t.replace('window.AltPlay = { ',HOOK,1),content_type='text/javascript')
    b.ctx.route(re.compile(r'js/play\.js'),inject)
    pg=b.page('play.html',init="localStorage.setItem('alt-bi-speed','0')"); pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500")
    def put(s): pg.evaluate("s=>{window.AlteredAI.next=()=>null;AltPlay._set(s,0)}",s); pg.wait_for_timeout(500)
    def shot(n): pg.wait_for_load_state('networkidle'); p=f'{T}/out/mo_{kind}_{n}.png'; pg.screenshot(path=p); imgs.append(p)
    s=json.loads(ST['modes']['s']); put(json.dumps(s))
    cards=pg.evaluate("[...document.querySelectorAll('#hand .c')].map(c=>c.dataset.id||c.outerHTML.slice(0,120))"); print(kind,cards)
    pg.evaluate("document.querySelectorAll('#hand .c')[4].click()"); pg.wait_for_timeout(500); shot('sel')
    pg.evaluate("(()=>{const z=document.querySelectorAll('.zone.exp.mine')[0];z.click()})()"); pg.wait_for_timeout(500); shot('mode')
    print(kind, pg.evaluate("[...document.querySelectorAll('[data-mode]')].map(b=>b.textContent)"), pg.evaluate("document.getElementById('prompt').innerText"))
    print(b.errs[:5]); b.close()
from PIL import Image
L=[Image.open(p).convert('RGB') for p in imgs]; H=max(x.height for x in L); o=Image.new('RGB',(sum(x.width+10 for x in L),H)); x0=0
for x in L: o.paste(x,(x0,0)); x0+=x.width+10
o=o.resize((o.width*9//20,o.height*9//20),Image.LANCZOS); o.save('out/m1.png'); print(o.size)
