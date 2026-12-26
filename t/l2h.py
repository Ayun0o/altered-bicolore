# Main d'essai (téléphone, PC, anglais) et mots en anglais du catalogue et de l'image
from lib import *
SEED="()=>{const s=AltPlay.STARTERS[3];localStorage.setItem('alt-bi-decks',JSON.stringify({d1:{name:'Muna des bois',hero:s.hero,sec:'LY',cards:s.cards,uniques:[],updated:Date.now()}}));localStorage.setItem('alt-bi-cur','d1');localStorage.setItem('alt-bi-lastdeck','d1')}"
for kind,lg in (('ph','fr'),('ph','en'),('pc','fr')):
    b,pg=table(kind,lg); pg.evaluate(SEED); pg.goto(BASE+'/index.html',wait_until='domcontentloaded'); pg.wait_for_timeout(2600)
    pg.evaluate("document.getElementById('tryB').click()"); pg.wait_for_timeout(1500); a=pg.evaluate("[...document.querySelectorAll('#tryG img.art')].map(i=>i.alt)"); pg.screenshot(path=f'out/l2h_{kind}_{lg}_0.png')
    pg.click('#tryR'); pg.wait_for_timeout(1200); c=pg.evaluate("[...document.querySelectorAll('#tryG img.art')].map(i=>i.alt)"); over=pg.evaluate("(()=>{const g=document.getElementById('tryG');return [g.scrollHeight,g.clientHeight,document.getElementById('tryR').getBoundingClientRect().bottom|0,innerHeight]})()")
    print(kind,lg,a,'→',c,over,b.errs[:4]); pg.click('#tryG img.art'); pg.wait_for_timeout(500); print('  zoom',pg.evaluate("document.getElementById('zoom').open")); pg.evaluate("document.getElementById('zoom').close()"); pg.click('#tryX'); pg.evaluate("document.getElementById('tryB').scrollIntoView({block:'center'})") ; pg.wait_for_timeout(300)
    if kind=='pc' : pg.screenshot(path='out/l2h_pc_btn.png')
    if lg=='en': pg.evaluate("document.getElementById('addU').click()"); pg.wait_for_timeout(300); pg.screenshot(path='out/l2h_en_u0.png'); pg.click('#uSiteAll'); pg.wait_for_timeout(2500); pg.screenshot(path='out/l2h_en_u1.png'); pg.click('#uqxX'); pg.evaluate("document.getElementById('dimg').click()"); pg.wait_for_timeout(4000); pg.screenshot(path='out/l2h_en_u2.png'); pg.click('#dimgX')
    if kind=='ph' and lg=='fr':
        pg.evaluate("[...document.querySelectorAll('button')].find(b=>/Deck/.test(b.textContent)&&b.offsetParent&&b.getBoundingClientRect().top>560)?.click()"); pg.wait_for_timeout(700); pg.evaluate("document.getElementById('tryB').scrollIntoView({block:'center'})"); pg.wait_for_timeout(400); pg.screenshot(path='out/l2h_ph_btn.png')
    b.close()
strip(['out/l2h_ph_fr_0.png','out/l2h_ph_btn.png','out/l2h_en_u0.png','out/l2h_en_u1.png'],'out/l2ha.png')
