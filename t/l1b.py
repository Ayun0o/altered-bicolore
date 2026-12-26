# Lot 1, deckbuilder : catalogue des vraies uniques (chercher, ajouter, retirer), deck en image ; table : total au doigt
from h import *
SEED="()=>{const s=AltPlay.STARTERS[3];localStorage.setItem('alt-bi-decks',JSON.stringify({d1:{name:'Muna des bois',hero:s.hero,sec:'LY',cards:s.cards,uniques:[],updated:Date.now()}}));localStorage.setItem('alt-bi-cur','d1');localStorage.setItem('alt-bi-lastdeck','d1')}"
for kind in ('ph','pc'):
    b=B(kind); hook(b.ctx); pg=b.page('play.html'); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5"); pg.evaluate(SEED)
    pg.goto(BASE+'/index.html',wait_until='domcontentloaded'); pg.wait_for_timeout(2600)
    pg.evaluate("document.getElementById('addU').click()"); pg.wait_for_timeout(500); pg.screenshot(path=f'out/l1b_{kind}_0.png')
    pg.click('#uSiteAll'); pg.wait_for_timeout(3500); n0=pg.inner_text('#uqxN'); pg.screenshot(path=f'out/l1b_{kind}_1.png')
    pg.fill('#uqxQ','ancré'); pg.wait_for_timeout(600); n1=pg.inner_text('#uqxN'); pg.evaluate("document.querySelector('[data-uqxa]').click()"); pg.wait_for_timeout(400)
    u=pg.evaluate("JSON.parse(localStorage.getItem('alt-bi-decks')).d1.uniques.map(u=>[u.r,u.n])"); on=pg.evaluate("document.querySelectorAll('.uqxc>button.on').length"); pg.click('#uqxX'); pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('dimg').click()"); pg.wait_for_function("document.getElementById('dimgI').src&&document.getElementById('dimgI').naturalWidth>0",timeout=60000); pg.wait_for_timeout(500); pg.screenshot(path=f'out/l1b_{kind}_2.png')
    print(kind,n0,'| ancré :',n1,'| ajoutée',u,on,'| image',pg.evaluate("[document.getElementById('dimgI').naturalWidth,document.getElementById('dimgI').naturalHeight,document.getElementById('dimgP').textContent]"),b.errs[:5]); pg.click('#dimgX')
    # le deck avec son unique se joue contre l'ordinateur
    pg.goto(BASE+'/play.html',wait_until='domcontentloaded'); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5&&Object.keys(AltPlay.DB).length>500"); pg.wait_for_timeout(700); pg.evaluate("document.getElementById('bSolo').click()"); pg.wait_for_timeout(500)
    r=pg.evaluate("()=>{const T=__T;T.stopAI();const S=T.S;const has=Object.values(S.cards).filter(c=>c.owner===0&&T.DB[c.ref]&&T.DB[c.ref].u).length;let n=0;while(S.winner==null&&n++<4000){if(S.day>=3&&S.step==='AFTERNOON'&&S.turn===0&&!S.choices.length&&S.players[0].hand.some(id=>(T.DB[S.cards[id].ref]||{}).t==='CHARACTER'&&T.E.playCost(S,0,id,T.DB)<=S.players[0].mana.filter(m=>!m.ex).length))break;let d=false;for(const p of[0,1]){const a=AlteredAI.next(S,p,T.DB,{lv:1});if(a){const e=T.act(p,a);if(e)T.act(p,{type:'pass'});d=true;break}}if(!d)break}T.noFR();T.push();T.stopAI();return [has,S.day,S.turn]}"); pg.wait_for_timeout(700)
    if kind=='ph':
        c=pg.evaluate("(()=>{const e=[...document.querySelectorAll('#hand .c.can')].find(x=>(__T.DB[__T.S.cards[x.dataset.id].ref]||{}).t==='CHARACTER');return e&&e.dataset.id})()"); bb=pg.query_selector(f'#hand .c[data-id="{c}"]').bounding_box(); pg.touchscreen.tap(bb['x']+14,bb['y']+50); pg.wait_for_timeout(700)
    pg.screenshot(path=f'out/l1b_{kind}_3.png'); print('  unique en jeu',r,'totaux au doigt',pg.evaluate("document.querySelectorAll('.tot.prev.ph').length"),b.errs[:5]); b.close()
from PIL import Image
I=[Image.open(f'out/l1b_ph_{k}.png').convert('RGB') for k in range(4)]; W=sum(i.width for i in I)+30; o=Image.new('RGB',(W,I[0].height),'white'); x=0
for i in I: o.paste(i,(x,0)); x+=i.width+10
o.save('out/l1b.png')
