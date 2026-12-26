from h import *
import time, sys
st=json.load(open('/home/claude/altered-bicolore/starters.json'))
decks={'d1':{'name':'Mon Lyra préféré','hero':st[2]['hero'],'sec':'','cards':dict(list(st[2]['cards'].items())[:9]),'updated':int(time.time()*1000)}}
def go(lang,k):
    init="try{localStorage.setItem('alt-bi-decks',%s);localStorage.setItem('alt-bi-cur','d1');localStorage.setItem('alt-bi-lang','%s')}catch(e){}"%(json.dumps(json.dumps(decks)),lang)
    b=B('ph'); pg=b.page('index.html',init=init); pg.wait_for_timeout(2000); pg.screenshot(path=f'out/e{k}1.png')
    pg.click('#mbDeck'); pg.wait_for_timeout(900); pg.screenshot(path=f'out/e{k}2.png'); pg.click('#mbFil'); pg.wait_for_timeout(900); pg.screenshot(path=f'out/e{k}3.png'); pg.click('#mbDeck'); pg.wait_for_timeout(600)
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(300); pg.click('#dpkBtn'); pg.wait_for_timeout(500); pg.screenshot(path=f'out/e{k}4.png'); pg.click('#dpkBtn'); pg.wait_for_timeout(200)
    pg.click('#heroX'); pg.wait_for_timeout(1200); pg.screenshot(path=f'out/e{k}5.png'); print(lang,b.errs[:5]); b.close()
go('fr','f'); go('en','e')
from PIL import Image
L=[Image.open(f'out/e{k}{i}.png').convert('RGB') for k in 'fe' for i in (1,2,3,4,5)]
o=Image.new('RGB',(5*760,2*1338))
for i,x in enumerate(L): o.paste(x,(i%5*760,i//5*1338))
o=o.resize((o.width//2,o.height//2),Image.LANCZOS); o.save('out/m1.png'); print(o.size)
