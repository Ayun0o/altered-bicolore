# Une partie quittée ou rechargée se reprend au même point
from h import *
import sys
kind=sys.argv[1] if len(sys.argv)>1 else 'ph'
b=B(kind); hook(b.ctx); pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','0')}catch(e){}"); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5")
click=lambda s:(pg.query_selector(s).tap() if kind=='ph' else pg.click(s))
def ready(): pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5&&Object.keys(AltPlay.DB).length>500"); pg.wait_for_timeout(500)
STATE="JSON.stringify(__T.S)"
def play(n):
    for _ in range(n):
        pg.evaluate("()=>{const T=__T,S=T.S;if(!S||S.winner!=null)return;const a=AlteredAI.next(S,0,T.DB);if(a){const e=T.act(0,a);if(e)T.act(0,{type:'pass'});T.push()}}"); pg.wait_for_timeout(260)
print('bandeau au départ',pg.evaluate("document.getElementById('resumeBox').hidden"))
# 1. contre l'ordinateur, rechargement
pg.evaluate("document.getElementById('bSolo').click()"); pg.wait_for_timeout(700); play(9)
s1=pg.evaluate("(()=>{const S=__T.S;return [S.day,S.step,S.players.map(p=>[p.hand.length,p.mana.length,p.deck.length,p.pos.H,p.pos.C]),S.log.length]})()"); print('avant',s1, 'poids',pg.evaluate("localStorage.getItem('alt-bi-game').length"))
pg.reload(wait_until='domcontentloaded'); ready(); print('bandeau',pg.evaluate("document.getElementById('resumeBox').innerText.replace(/\\n/g,' | ')")); pg.screenshot(path=f'out/keep_{kind}_1.png')
click('[data-resume]'); pg.wait_for_timeout(900)
s2=pg.evaluate("(()=>{const S=__T.S;return [S.day,S.step,S.players.map(p=>[p.hand.length,p.mana.length,p.deck.length,p.pos.H,p.pos.C]),S.log.length]})()"); print('après',s2)
play(3); pg.screenshot(path=f'out/keep_{kind}_2.png')
# 2. quitter par le bouton, puis reprendre
if kind=='ph': pg.query_selector('#sideTab').tap(); pg.wait_for_timeout(500)
pg.screenshot(path=f'out/keep_{kind}_3.png')
click('[data-do=leave]'); pg.wait_for_timeout(700); print('au salon',pg.evaluate("[!document.getElementById('lobby').classList.contains('hidden'),document.getElementById('game').classList.contains('hidden'),document.getElementById('toast')&&document.getElementById('toast').textContent]")); pg.screenshot(path=f'out/keep_{kind}_4.png')
click('[data-resume]'); pg.wait_for_timeout(900); print('repris jour',pg.evaluate("__T.S.day"))
# 3. finir : plus de bandeau, bouton Salon
for _ in range(400):
    if pg.evaluate("__T.S.winner!=null"): break
    play(1)
pg.wait_for_timeout(900); print('fin',pg.evaluate("__T.S.winner"),'gardée ?',pg.evaluate("!!localStorage.getItem('alt-bi-game')")); pg.screenshot(path=f'out/keep_{kind}_5.png')
click('#prompt [data-do=leave]'); pg.wait_for_timeout(500); print('salon, bandeau caché',pg.evaluate("document.getElementById('resumeBox').hidden"))
# 4. les deux côtés
pg.evaluate("()=>{const r=document.querySelectorAll('input[name=solom]');const x=document.getElementById('soloAI');for(const i of document.querySelectorAll('input[type=radio]'))if(i.name===x.name&&i!==x)i.click();document.getElementById('bSolo').click()}"); pg.wait_for_timeout(600); print('mode',pg.evaluate("__T.mode||''"))
pg.evaluate("()=>{const T=__T,S=T.S;for(let k=0;k<12;k++){for(const p of[0,1]){const a=AlteredAI.next(S,p,T.DB);if(a){T.act(p,a);break}}}T.push()}"); pg.wait_for_timeout(500); pg.reload(wait_until='domcontentloaded'); ready(); print('bandeau',pg.evaluate("document.getElementById('resumeBox').innerText.replace(/\\n/g,' | ')")); click('[data-resume]'); pg.wait_for_timeout(700); print('changer de côté visible',pg.evaluate("!document.getElementById('bSwitch').classList.contains('hidden')"))
pg.reload(wait_until='domcontentloaded'); ready(); click('[data-resumex]'); pg.wait_for_timeout(300); print('oubliée',pg.evaluate("[document.getElementById('resumeBox').hidden,localStorage.getItem('alt-bi-game')]"))
print(b.errs); b.close()
