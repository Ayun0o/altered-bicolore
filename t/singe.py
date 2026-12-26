# Un singe parcourt des aventures entières par les vrais écrans : boutons au hasard, combats décidés au hasard (80 % gagnés), page rechargée de temps en temps
import sys, random
from lib import *
kind=sys.argv[1]; lg=sys.argv[2]; N=int(sys.argv[3]); seed=int(sys.argv[4]) if len(sys.argv)>4 else 1; talents=len(sys.argv)>5
R=random.Random(seed); b,pg=table(kind,lg); seen={}; ov=[]; bad=[]; stat={'fights':0,'clicks':0,'reload':0}
pg.evaluate("localStorage.setItem('alt-bi-speed','0')")
if talents: pg.evaluate("AltRogue._meta.save(Object.assign(AltRogue._meta.load(),{c:200}))")
SKIP=('home','new','quit','bday','day','curv','usetal','tal','tadd','tsub','dsend','bl')
INV="""()=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue')||'null');if(!r)return null;const n=Object.values(r.deck.cards).reduce((a,x)=>a+x,0),D=AltPlay.DB,e=[];
 if(Object.entries(r.deck.cards).some(([k,v])=>!(v>0)||!D[k]))e.push('carte inconnue ou à zéro');if(n<30||n>60)e.push('deck à '+n);if(!(r.lives>=0&&r.lives<=4))e.push('cœurs '+r.lives);if(!(r.i>=0&&r.i<=10))e.push('étape '+r.i);if(/NaN|undefined|null,|\\[object/.test(document.getElementById('rogue').innerText))e.push('texte cassé : '+document.getElementById('rogue').innerText.match(/.{0,30}(NaN|undefined|\\[object).{0,30}/));
 return {i:r.i,l:r.lives,n,over:r.over||'',st:r.reward?r.reward.step:'',k:r.map&&r.path&&r.path.length>r.i?(r.map.c[r.i]||[{}])[r.path[r.i]||0].k:'',e,cut:r.cut|0,bl:(r.bl||[]).length}}"""
for g in range(N):
    fac=R.choice(['AX','BR','LY','MU','OR','YZ']); pg.evaluate("localStorage.removeItem('alt-bi-rogue');AltRogue.screen()"); pg.wait_for_timeout(120)
    pg.evaluate("f=>document.querySelector('[data-rg=start][data-f='+f+']').click()",fac); pg.wait_for_timeout(120); same=0; last=None; path=[]; inorg=False
    for t in range(400):
        s=pg.evaluate(INV)
        if not s: bad.append(('plus d’aventure',fac)); break
        if s['e'] and not (inorg and all('deck' in x for x in s['e'])): bad.append((g,s)); break
        if s['over']: ov.append(s['over']+str(s['i']+1)); break
        k=(s['i'],s['st'],s['n'],s['l'],s['bl']); same=same+1 if k==last else 0; last=k
        if same>45: bad.append(('bloqué',s,pg.evaluate("[...document.querySelectorAll('#rogue [data-rg]')].filter(e=>e.offsetParent).map(e=>e.dataset.rg+(e.disabled?'(off)':'')).join(' ')"))); pg.screenshot(path=f'out/singe_bloc_{g}.png'); break
        # débordement à droite
        o=pg.evaluate("document.documentElement.scrollWidth-innerWidth"); 
        if o>1: bad.append(('déborde',o,s)); 
        if R.random()<.04: pg.reload(); pg.wait_for_function(READY); pg.wait_for_timeout(150); pg.evaluate("AltRogue.screen()"); pg.wait_for_timeout(120); stat['reload']+=1; continue
        B=pg.evaluate("sk=>[...document.querySelectorAll('#rogue [data-rg]')].map((e,i)=>[i,e.dataset.rg,e.disabled||!e.offsetParent]).filter(x=>!x[2]&&!sk.includes(x[1]))",list(SKIP))
        names=[x[1] for x in B]; inorg='orgdone' in [x['r'] for x in pg.evaluate("[...document.querySelectorAll('#rogue [data-rg]')].map(e=>({r:e.dataset.rg}))")]
        if inorg:
            # dans l'organisation : quelques retraits et ajouts, puis Terminé dès qu'il est permis
            if 'orgdone' in names and R.random()<.4: B=[x for x in B if x[1]=='orgdone']
            elif s['n']<39 and 'in' in names: B=[x for x in B if x[1]=='in']
        elif 'org' in names and R.random()<.85: B=[x for x in B if x[1]!='org'] or B
        if not B and pg.evaluate("!document.getElementById('game').classList.contains('hidden')"):   # le singe a lancé le combat lui-même
            pg.wait_for_timeout(90); pg.evaluate("w=>{const T=__T;T.stopAI();T.S.winner=w;T.S.step='END';T.S.choices=[];T.push()}",0 if R.random()<.8 else 1); pg.wait_for_timeout(120); pg.evaluate("document.querySelector('#endBox [data-do=rogueEnd]').click()"); pg.wait_for_timeout(120); stat['fights']+=1; continue
        if 'selok' in names and R.random()<.6: B=[x for x in B if x[1]=='selok']
        if 'fight' in names and R.random()<.8:
            pg.evaluate("document.querySelector('#rogue [data-rg=fight]').click()"); 
            try: pg.wait_for_function("window.__T&&__T.S&&__T.S.players.length===2&&__T.S.players[1]",timeout=9000)
            except Exception: 
                if pg.evaluate("document.getElementById('game').classList.contains('hidden')"): continue
                bad.append(('combat pas lancé',s)); break
            w=0 if R.random()<.8 else 1; pg.wait_for_timeout(90); pg.evaluate("w=>{const T=__T;T.stopAI();T.S.winner=w;T.S.step='END';T.S.choices=[];T.push()}",w); pg.wait_for_timeout(120)
            if R.random()<.08: pg.reload(); pg.wait_for_function(READY); pg.wait_for_timeout(150); pg.evaluate("AltRogue.screen()"); stat['reload']+=1
            else: pg.evaluate("[...document.querySelectorAll('#endBox [data-do=rogueEnd],[data-do=rogueEnd]')][0].click()")
            pg.wait_for_timeout(120); stat['fights']+=1; continue
        if not B: bad.append(('aucun bouton',s)); pg.screenshot(path=f'out/singe_vide_{g}.png'); break
        x=R.choice(B); seen[x[1]]=seen.get(x[1],0)+1; stat['clicks']+=1; pg.evaluate("i=>document.querySelectorAll('#rogue [data-rg]')[i].click()",x[0]); pg.wait_for_timeout(70 if R.random()<.9 else 500)
        a=pg.query_selector('dialog[open] .askok, dialog[open] .pri')
        if a and a.is_visible(): a.click(); pg.wait_for_timeout(60)
    else: bad.append(('trop long',fac,last))
print(kind,lg,'aventures',N,'fins',ov,'|',stat); print('boutons',seen); print('PROBLÈMES',bad[:8]); print('erreurs',b.errs[:6]); b.close()
