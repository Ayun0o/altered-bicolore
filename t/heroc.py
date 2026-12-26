import json, re
from h import *
HOOK="window.AltPlay = { _set(s, p) { S = JSON.parse(s); me = p | 0; mode = 'ai'; names = S.players.map(x => x.name); hist = []; sel = null; V = null; showGame(true); push(); }, _sel(x) { sel = x; render(); }, "
ST=json.load(open(T+'/out/states.json')); imgs=[]
db={c['r']:c for c in json.load(open('/home/claude/altered-bicolore/cards.json'))}
heroes=[r for r,c in db.items() if c['t']=='HERO' and re.search(r'compteur',c.get('x','')+c.get('e',''))]
print(len(heroes),[(r,db[r]['n']) for r in heroes][:12])
for kind in ('ph','pc'):
    b=B(kind)
    def inject(route):
        t=open('/home/claude/altered-bicolore/js/play.js',encoding='utf8').read(); route.fulfill(body=t.replace('window.AltPlay = { ',HOOK,1),content_type='text/javascript')
    b.ctx.route(re.compile(r'js/play\.js'),inject)
    pg=b.page('play.html',init="localStorage.setItem('alt-bi-speed','0')"); pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500")
    s=json.loads(ST['tour']['s']); h0,h1=s['players'][0]['hero'],s['players'][1]['hero']
    s['cards'][h0].update(ref='ALT_CORE_B_AX_02_C',ctr={'scrap':3}); s['cards'][h1].update(ref='ALT_CORE_B_AX_02_C',ctr={'scrap':5})
    pg.evaluate("s=>{window.AlteredAI.next=()=>null;AltPlay._set(s,0)}",json.dumps(s)); pg.wait_for_timeout(700); pg.wait_for_load_state('networkidle')
    print(pg.evaluate("document.querySelector('.herocol.mine')?document.querySelector('.herocol.mine').innerHTML.slice(0,900):''"))
    p=f'{T}/out/hc_{kind}.png'; pg.screenshot(path=p); imgs.append(p); print(b.errs); b.close()
from PIL import Image
a=Image.open(imgs[0]).convert('RGB').crop((250,230,500,800)).resize((500,1140)); c=Image.open(imgs[1]).convert('RGB').crop((480,130,680,620)).resize((465,1140)); o=Image.new('RGB',(975,1140)); o.paste(a,(0,0)); o.paste(c,(510,0)); o.save('out/m1.png')
