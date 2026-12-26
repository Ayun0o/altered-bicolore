# Joue une vraie partie en cliquant dans l'interface (l'ordinateur choisit mes coups), à vitesse normale
from h import *
import sys
kind=sys.argv[1]; fac=sys.argv[2]; spd=sys.argv[3] if len(sys.argv)>3 else '2'; seed=sys.argv[4]; maxs=int(sys.argv[5]) if len(sys.argv)>5 else 150
b=B(kind); hook(b.ctx)
pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','%s')}catch(e){}"%spd); pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500"); D=json.loads(subprocess.run(["node","rdeck.js",seed,fac],capture_output=True,text=True).stdout); pg.evaluate("d=>AltPlay.start(d[0],d[1],'Ana','Bob',()=>{},null)",D); pg.wait_for_timeout(500)
MOB=kind=='ph'
def st(): return pg.evaluate("""()=>{const T=__T,S=T.S;if(!S)return null;const seq=document.body.dataset.seq||'';if(seq||document.querySelector('.fly'))return {busy:1};if(S.winner!=null)return{win:S.winner,day:S.day};const a=AlteredAI.next(S,0,T.DB);return {a,step:S.step,day:S.day,turn:S.turn,ch:S.choices.length?S.choices[0].kind:null}}""")
def tap(sel):
    e=pg.query_selector(sel)
    if not e: raise Exception('introuvable '+sel)
    if MOB: e.tap(timeout=4000)
    else: e.click(timeout=4000)
def clickCard(id):
    s=f'#hand .c[data-id="{id}"]'
    if not pg.query_selector(s): s=f'#game .main .c[data-id="{id}"]'
    e=pg.query_selector(s)
    if not e: raise Exception('carte introuvable '+id)
    bb=e.bounding_box(); x=bb['x']+min(14,bb['width']/4); y=bb['y']+bb['height']*.4
    if MOB: pg.touchscreen.tap(x,y)
    else: pg.mouse.click(x,y)
MODES=[]; CAP={}; RT=[0]; SEEN=set(); t0=time.time(); n=0; last=None; same=0
while time.time()-t0<maxs:
    s=st()
    if not s: print('pas de partie'); break
    if 'win' in s: print('fini',s); break
    if s.get('busy') or not s['a']: pg.wait_for_timeout(120); continue
    a=s['a']; key=json.dumps(a)
    same=same+1 if key==last else 0; last=key
    if same>4:
        print('BLOQUÉ sur',a,s); pg.screenshot(path=f'out/bloc_{kind}.png'); break
    n+=1
    kk=(s['step'],s['ch'] or a['type'])
    if kk not in SEEN and len(sys.argv)>6:
        SEEN.add(kk); pg.wait_for_timeout(350); pg.screenshot(path=f'out/st_{kind}_{len(SEEN):02d}_{kk[0]}_{kk[1]}.png')
    try:
        if a['type']=='toManaMany':
            for id in a['ids']: clickCard(id); pg.wait_for_timeout(60)
            tap('#prompt button.pri')
        elif a['type']=='toMana': clickCard(a['id']); pg.wait_for_timeout(60); tap('#prompt button.pri')
        elif a['type'] in('ready','pass','skipRush'): tap('#prompt button.pri')
        elif a['type']=='play':
            if MOB or n%2:
                clickCard(a['id']); pg.wait_for_timeout(120); t=pg.evaluate("id=>__T.DB[__T.S.cards[id].ref].t",a['id'])
                z=pg.query_selector(f'#myExps [data-drop="{a["e"]}"]'); bb=z.bounding_box(); x=bb['x']+(8 if a['e']=='H' else bb['width']-8); y=bb['y']+bb['height']-6
                (pg.touchscreen.tap if MOB else pg.mouse.click)(x,y)
            else:
                e=pg.query_selector(f'#hand .c[data-id="{a["id"]}"]') or pg.query_selector(f'#myStrip .c[data-id="{a["id"]}"]'); bb=e.bounding_box(); z=pg.query_selector(f'#myExps [data-drop="{a["e"]}"]').bounding_box()
                pg.mouse.move(bb['x']+12,bb['y']+40); pg.mouse.down(); pg.mouse.move(bb['x']+30,bb['y']+10,steps=3); pg.mouse.move(z['x']+z['width']/2,z['y']+z['height']/2,steps=6); pg.mouse.up()
            pg.wait_for_timeout(80); q=pg.query_selector('#prompt [data-mode]')
            if q: tap(f'#prompt [data-mode="{a.get("m") or ""}"]'); MODES.append(a.get('m') or '')
        elif a['type']=='choose':
            t=a['target']
            if t is None: tap('#prompt [data-choose="none"]')
            elif s['ch'] in('option','exp','anyexp','yesno'): tap(f'#prompt [data-choose="{t}"]')
            elif s['ch']=='pick': tap(f'#pickBox [data-choose="{t}"]')
            else: clickCard(t)
        elif a['type']=='cleanup':
            ids=pg.evaluate("a=>{const P=__T.S.players[0];return P.reserve.filter(x=>P.reserve.length>P.rl&&!a.keepR.includes(x)).concat(P.lm.filter(x=>P.lm.length>P.ll&&!a.keepL.includes(x)))}",a)
            for id in ids:
                e=pg.query_selector(f"#hand .c[data-id=\"{id}\"]"); bb=e and e.bounding_box(); print("avant",id,bb,pg.evaluate("(q)=>{const e=document.elementFromPoint(q[0],q[1]);const c=e&&e.closest(\".c[data-id]\");return [e&&(e.id||e.className||e.tagName),c&&c.dataset.id,document.body.dataset.seq||\"\",document.querySelectorAll(\".fly\").length]}",[bb["x"]+14,bb["y"]+bb["height"]*.4]) if bb else None); clickCard(id); pg.wait_for_timeout(60); print("après",pg.evaluate("document.querySelector(\"#prompt\").innerText.replace(/\\s+/g,\" \")"))
            if pg.evaluate("(document.querySelector('#prompt button.pri')||{}).disabled"): print('défausse : bouton éteint, je recommence',a,pg.evaluate("document.querySelector('#prompt').innerText.replace(/\\s+/g,' ')")); pg.wait_for_timeout(400); continue
            tap('#prompt button.pri')
        elif a['type'] in('support','tap'):
            clickCard(a['id']); pg.wait_for_timeout(150)
            i=pg.evaluate("a=>[...document.querySelectorAll('#prompt .qkb')].findIndex(b=>{const x=JSON.parse(b.dataset.act);return x.type===a.type&&x.id===a.id&&(a.i==null||x.i==null||x.i===a.i)})",a)
            if i<0: print('bouton de capacité introuvable',a,pg.evaluate("[...document.querySelectorAll('#prompt .qkb')].map(b=>b.dataset.act).join(' ')"),pg.evaluate("document.querySelector('#prompt').innerText")); pg.screenshot(path=f'out/bloc_{kind}.png'); break
            q=pg.query_selector_all('#prompt .qkb')[i]; (q.tap if MOB else q.click)(timeout=4000); CAP[a['type']]=CAP.get(a['type'],0)+1
        else: print('?',a); break
    except Exception as ex:
        if 'not attached' in str(ex) or 'introuvable' in str(ex) and RT[0]<6: RT[0]+=1; pg.wait_for_timeout(200); continue
        print('ERREUR',a,s,str(ex)[:300]); pg.screenshot(path=f'out/bloc_{kind}.png'); break
    pg.wait_for_timeout(60)
    hid=pg.evaluate("[...document.querySelectorAll('#game .c[data-id]')].filter(e=>e.style.visibility==='hidden').length+'/'+document.querySelectorAll('.fly').length")
    if hid.split('/')[1]=='0' and hid.split('/')[0]!='0': print('carte cachée oubliée',hid)
print(kind,fac,seed,'façons',MODES,'capacités',CAP,'coups',n,'durée',round(time.time()-t0),b.errs[:8]); pg.wait_for_timeout(600); pg.screenshot(path=f'out/bot_{kind}.png'); b.close()
