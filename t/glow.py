import json, re
from h import *
HOOK="window.AltPlay = { _set(s, p) { S = JSON.parse(s); me = p | 0; mode = 'ai'; names = S.players.map(x => x.name); hist = []; sel = null; V = null; showGame(true); push(); }, _sel(x) { sel = x; render(); }, "
ST=json.load(open(T+'/out/states.json')); imgs=[]
for kind in ('ph','pc'):
    b=B(kind)
    def inject(route):
        t=open('/home/claude/altered-bicolore/js/play.js',encoding='utf8').read(); route.fulfill(body=t.replace('window.AltPlay = { ',HOOK,1),content_type='text/javascript')
    b.ctx.route(re.compile(r'js/play\.js'),inject)
    pg=b.page('play.html',init="localStorage.setItem('alt-bi-speed','1')"); pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500")
    s=json.loads(ST['tour']['s']); s['cards'][s['players'][0]['hero']]['ref']='ALT_CORE_B_LY_01_C'
    pg.evaluate("s=>{window.AlteredAI.next=()=>null;AltPlay._set(s,0)}",json.dumps(s)); pg.wait_for_timeout(1500); pg.wait_for_load_state('networkidle')
    pg.evaluate("s=>AltPlay._sel(s)",s['players'][0]['lm'][0]); pg.wait_for_timeout(500); p=f'{T}/out/gl_{kind}0.png'; pg.screenshot(path=p); imgs.append(p)
    print(pg.evaluate("[...document.querySelectorAll('.qkb')].map(b=>b.textContent)")); pg.evaluate("document.querySelector('.qkb').click()"); pg.wait_for_timeout(330); p=f'{T}/out/gl_{kind}1.png'; pg.screenshot(path=p); imgs.append(p); print(b.errs); b.close()
from PIL import Image
L=[Image.open(p).convert('RGB') for p in imgs]; H=max(x.height for x in L); o=Image.new('RGB',(sum(x.width+10 for x in L),H)); x0=0
for x in L: o.paste(x,(x0,0)); x0+=x.width+10
o=o.resize((o.width*9//20,o.height*9//20),Image.LANCZOS); o.save('out/m1.png'); print(o.size)
