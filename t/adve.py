# Une Aventure de bout en bout : l'ordinateur joue mon côté à toute vitesse, je passe par les vrais écrans (combat, draft, amélioration, deck)
from he import *
import sys
kind=sys.argv[1] if len(sys.argv)>1 else 'ph'; fac=sys.argv[2] if len(sys.argv)>2 else 'MU'; nmax=int(sys.argv[3]) if len(sys.argv)>3 else 4
b=B(kind); hook(b.ctx); pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','0')}catch(e){}"); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5")
pg.evaluate("localStorage.removeItem('alt-bi-rogue');AltRogue.screen()"); pg.wait_for_timeout(400)
pg.click(f'[data-rg=start][data-f={fac}]'); pg.wait_for_timeout(400)
for k in range(nmax):
    r=json.loads(pg.evaluate("localStorage.getItem('alt-bi-rogue')")); 
    if r.get('over'): print('fini',r['over']); break
    if k in (0,3): pg.screenshot(path=f'out/adv_{kind}_{k}.png')
    pg.click('[data-rg=fight]'); pg.wait_for_function("window.__T&&__T.S&&__T.S.players.length===2",timeout=8000); pg.wait_for_timeout(700)
    foe=pg.evaluate("(()=>{const P=__T.S.players[1],ids=P.deck.concat(P.hand,P.reserve,P.mana.map(m=>m.id)).filter(i=>__T.S.cards[i]),c=ids.map(i=>__T.DB[__T.S.cards[i].ref]);return {hero:__T.DB[__T.S.cards[P.hero].ref].n,f:__T.DB[__T.S.cards[P.hero].ref].f,n:c.length,rares:c.filter(x=>x&&x.y==='R').length,uniques:c.filter(x=>x&&x.u).map(x=>x.r+' '+x.n),mana:P.mana.length,main:P.hand.length}})()")
    print('combat',r['i']+1,'adversaire',foe['hero'],foe['f'],'cartes',foe['n'],'rares',foe['rares'],'uniques',len(foe['uniques']),foe['uniques'][:2],'mana',foe['mana'],'main',foe['main'])
    t0=time.time()
    while time.time()-t0<60:
        w=pg.evaluate("""()=>{const T=__T,S=T.S;if(!S)return 'x';if(S.winner!=null)return S.winner;let n=0,k=0;while(n++<60&&S.winner==null){const a=AlteredAI.next(S,0,T.DB,{lv:2});if(!a)break;k++;const e=T.act(0,a);if(e)T.act(0,{type:'pass'});}if(k)T.push();return S.winner==null?null:S.winner}""")
        if w is not None: break
        pg.wait_for_timeout(60)
    print('   gagnant',w,'jour',pg.evaluate("__T.S&&__T.S.day"),'mana de l’adversaire',pg.evaluate("__T.S&&__T.S.players[1].mana.length"))
    if w is None: print('   PAS FINI',pg.evaluate("(()=>{const S=__T.S;return JSON.stringify({step:S.step,jour:S.day,tour:S.turn,passe:S.passed,choix:S.choices.map(c=>[c.p,c.kind,c.label]),pret:S.ready,journal:S.log.slice(-6).map(l=>l.m)})})()")); pg.screenshot(path=f'out/adv_{kind}_bloc.png'); break
    pg.wait_for_timeout(500); 
    if k==0: pg.screenshot(path=f'out/adv_{kind}_end.png')
    pg.click('#endBox [data-do=rogueEnd]'); pg.wait_for_timeout(600)
    # récompenses : première carte du draft, première amélioration, puis Terminé
    for step in range(6):
        st=pg.evaluate("(()=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue'));return r.over?'over':r.org?'org':r.reward?r.reward.step:'carte'})()")
        if st in('over','carte'): break
        if st=='draft': pg.click('[data-rg=draft]')
        elif st=='boon':
            e=pg.query_selector('[data-rg=up]') or pg.query_selector('[data-rg=upgrade]'); 
            if e: e.click()
            else: print('   boutons',pg.evaluate("[...document.querySelectorAll('#rogue [data-rg]')].map(e=>e.dataset.rg).join(' ')")); break
        elif st=='org': [x for x in pg.query_selector_all('[data-rg=orgdone]') if x.is_visible()][0].click() if pg.query_selector('[data-rg=orgdone]') else print('   org',pg.evaluate("[...document.querySelectorAll('#rogue [data-rg],#rogue button')].map(e=>(e.dataset.rg||'')+':'+e.innerText.slice(0,16)).join(' | ')")[:400])
        pg.wait_for_timeout(900)
print(b.errs); b.close()
