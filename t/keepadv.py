# Un combat d'Aventure quitté ou rechargé se reprend, puis la récompense arrive normalement
from h import *
import sys
kind=sys.argv[1] if len(sys.argv)>1 else 'ph'
b=B(kind); hook(b.ctx); pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','0')}catch(e){}")
def ready(): pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5&&Object.keys(AltPlay.DB).length>500"); pg.wait_for_timeout(500)
click=lambda s:(pg.query_selector(s).tap() if kind=='ph' else pg.click(s))
def play(n):
    for _ in range(n):
        pg.evaluate("()=>{const T=__T,S=T.S;if(!S||S.winner!=null)return;const a=AlteredAI.next(S,0,T.DB,{lv:2});if(a){const e=T.act(0,a);if(e)T.act(0,{type:'pass'});T.push()}}"); pg.wait_for_timeout(260)
SIG="(()=>{const S=__T.S;return JSON.stringify([S.day,S.step,S.players.map(p=>[p.name,p.hand.length,p.mana.length,p.pos.H,p.pos.C]),S.log.length])})()"
ready(); start_run(pg,'OR',3); pg.wait_for_timeout(800); print('bouton',pg.evaluate("document.querySelector('#rogue [data-rg=fight]').textContent"))
click('#rogue [data-rg=fight]'); pg.wait_for_timeout(2500); play(8); s1=pg.evaluate(SIG); u1=pg.evaluate("Object.values(__T.S.cards).filter(c=>/_U_/.test(c.ref)).length"); f1=pg.evaluate("[document.body.dataset.foe,document.body.className]"); print(s1,'uniques',u1,f1)
pg.reload(wait_until='domcontentloaded'); ready(); print('salon',pg.evaluate("document.getElementById('resumeBox').innerText.replace(/\\n/g,' | ')")); pg.screenshot(path=f'out/keepadv_{kind}_1.png')
click('[data-resume]'); pg.wait_for_timeout(1200); s2=pg.evaluate(SIG); print('identique',s1==s2,pg.evaluate("[document.body.dataset.foe,document.body.className]"),pg.evaluate("Object.values(__T.S.cards).filter(c=>/_U_/.test(c.ref)&&!AltPlay.DB[c.ref]).length"))
play(2)
if kind=='ph': click('#sideTab'); pg.wait_for_timeout(400)
pg.screenshot(path=f'out/keepadv_{kind}_2.png'); click('[data-do=leave]'); pg.wait_for_timeout(900); print('écran Aventure',pg.evaluate("[!document.getElementById('rogue').classList.contains('hidden'),document.querySelector('#rogue [data-rg=fight]').textContent]")); pg.screenshot(path=f'out/keepadv_{kind}_3.png')
click('#rogue [data-rg=fight]'); pg.wait_for_timeout(1200); print('repris',pg.evaluate(SIG)[:60])
for _ in range(400):
    if pg.evaluate("__T.S.winner!=null"): break
    play(1)
pg.wait_for_timeout(800); w=pg.evaluate("__T.S.winner"); click('#prompt [data-do=rogueEnd]'); pg.wait_for_timeout(1200)
r=pg.evaluate("(()=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue'));return [r.i,r.lives,r.log.length,!!r.reward]})()"); print('gagnant',w,'course',r,'combat gardé ?',pg.evaluate("!!localStorage.getItem('alt-bi-game-adv')")); pg.screenshot(path=f'out/keepadv_{kind}_4.png')
print(b.errs); b.close()
