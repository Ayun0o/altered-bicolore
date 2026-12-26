from h import *
import time
st=json.load(open('/home/claude/altered-bicolore/starters.json'))
decks={'d1':{'name':'Mon Lyra préféré','hero':st[2]['hero'],'sec':'','cards':st[2]['cards'],'updated':int(time.time()*1000)}}
init="try{localStorage.setItem('alt-bi-decks',%s);localStorage.setItem('alt-bi-cur','d1')}catch(e){}"%json.dumps(json.dumps(decks))
b=B('pc'); pg=b.page('index.html',init=init); pg.wait_for_timeout(2000); pg.screenshot(path='out/f1.png'); print(pg.evaluate("getComputedStyle(document.getElementById('mbar')).display"))
pg.click('#viewDeck'); pg.wait_for_timeout(900); pg.screenshot(path='out/f2.png'); print(b.errs); b.close()
b=B('ph',viewport={'width':667,'height':331}); pg=b.page('index.html',init=init); pg.wait_for_timeout(1500); pg.screenshot(path='out/f3.png'); b.close()
b=B('pc',viewport={'width':820,'height':1100}); pg=b.page('index.html',init=init); pg.wait_for_timeout(1500); pg.screenshot(path='out/f4.png'); b.close()
from PIL import Image
L=[Image.open(f'out/f{i}.png').convert('RGB') for i in (1,2,3,4)]
o=Image.new('RGB',(2900,870+1110)); o.paste(L[0],(0,0)); o.paste(L[1],(1450,0)); o.paste(L[2],(0,880)); o.paste(L[3],(1450,880)); o=o.resize((o.width*2//3,o.height*2//3),Image.LANCZOS); o.save('out/m1.png'); print(o.size)
