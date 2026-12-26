# Le panneau de droite au téléphone : ouvrir, lexique, jeton, défausse, langue
from h import *
b=B('ph'); hook(b.ctx)
pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','2')}catch(e){}"); pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500")
D=json.loads(subprocess.run(["node","rdeck.js","71","rnd"],capture_output=True,text=True).stdout)
pg.evaluate("d=>AltPlay.start(d[0],d[1],'Ana','Bob',()=>{},null)",D); pg.wait_for_timeout(900)
pg.evaluate("""()=>{const T=__T,S=T.S;T.stopAI();for(const p of[0,1]){const P=S.players[p];while(P.mana.length<6)P.mana.push({id:P.deck.pop(),ex:false});P.discard.push(P.deck.pop(),P.deck.pop())}
  S.day=3;S.step='AFTERNOON';S.phase='AFTERNOON';S.turn=0;S.passed=[false,false];S.ready=[false,false];S.choices=[];T.push()}"""); pg.wait_for_timeout(1500)
op=lambda: pg.evaluate("document.body.classList.contains('sideopen')")
pg.tap('#sideTab'); pg.wait_for_timeout(500); print('ouvert',op()); pg.screenshot(path='out/lex1.png')
print(pg.evaluate("[...document.querySelectorAll('#side button')].filter(e=>e.offsetParent).map(e=>(e.dataset.tool||e.dataset.do||e.id)+':'+e.innerText.trim()).join(' | ')"))
for k in ('lex','token','discard'):
    if not op(): pg.tap('#sideTab'); pg.wait_for_timeout(400)
    e=pg.query_selector(f'#side [data-tool={k}]')
    if not e or not e.is_visible(): print(k,'pas visible'); continue
    e.scroll_into_view_if_needed(); e.tap(); pg.wait_for_timeout(100); a=op(); pg.wait_for_timeout(500); print(k,'juste après',a,'après 0,6 s',op()); pg.screenshot(path=f'out/lex_{k}.png')
print(b.errs); b.close()
