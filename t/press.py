# Téléphone : appui long pour lire une carte pendant un choix, sans la choisir
from h import *
b=B('ph'); hook(b.ctx)
pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','2')}catch(e){}"); pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500")
D=json.loads(subprocess.run(["node","rdeck.js","71","rnd"],capture_output=True,text=True,env=dict(os.environ,UQ='12')).stdout)
pg.evaluate("d=>AltPlay.start(d[0],d[1],'Ana','Bob',()=>{},null)",D); pg.wait_for_timeout(900)
pg.evaluate("""()=>{const T=__T,S=T.S;T.stopAI();for(const p of[0,1]){const P=S.players[p];while(P.mana.length<9)P.mana.push({id:P.deck.pop(),ex:false})}
  S.players[1].exp.C.push(S.players[1].deck.find(i=>T.DB[S.cards[i].ref].t==='CHARACTER'));S.players[1].deck=S.players[1].deck.filter(i=>i!==S.players[1].exp.C[0]);
  S.day=3;S.step='AFTERNOON';S.phase='AFTERNOON';S.turn=0;S.ready=[false,false];S.choices=[];
  const L=Object.values(T.DB).find(c=>c.t==='CHARACTER'&&/You may \\[?Rush/i.test(c.xe||'')&&c.y==='C');const id='zz1';S.cards[id]={id,ref:L.r,owner:0,boost:0,ex:false,fleeting:false,anchored:false,asleep:false};S.players[0].hand.push(id);T.push();T.act(0,{type:'play',id,e:'H'});T.push()}"""); pg.wait_for_timeout(1700)
c=b.ctx.new_cdp_session(pg)
def press(sel,ms,name=None):
    bb=pg.query_selector(sel).bounding_box(); x,y=bb['x']+bb['width']/3,bb['y']+bb['height']/3
    c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]}); pg.wait_for_timeout(ms)
    z=pg.evaluate("[getComputedStyle(document.querySelector('#zoomCard')).display,document.querySelector('#zoomCard').className]")
    if name: pg.screenshot(path=name)
    c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); pg.wait_for_timeout(350)
    return z,pg.evaluate("[getComputedStyle(document.querySelector('#zoomCard')).display,document.querySelector('#zoomCard').className]"),pg.evaluate("__T.S.choices.length+' choix, main '+__T.S.players[0].hand.length+', sélection '+__T.sel")
print('appui long carte de la main',press('#hand .c.tgt',600,'out/press1.png'))
print('appui long carte adverse',press('#oppExps .c',600,'out/press2.png'))
bb=pg.query_selector('#hand .c.tgt').bounding_box(); pg.touchscreen.tap(bb['x']+12,bb['y']+40); pg.wait_for_timeout(500)
print('toucher bref = la choisir',pg.evaluate("__T.S.choices.length+' choix, main '+__T.S.players[0].hand.length+', sélection '+__T.sel"),pg.evaluate("__T.S.choices.map(c=>c.kind+' '+c.label).join()"))
print(b.errs); b.close()
