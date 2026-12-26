# Capacités activées par l'interface : soutien de la Réserve, {T} du héros
from h import *
for kind in ('ph','pc'):
    b=B(kind); hook(b.ctx)
    pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','2')}catch(e){}"); pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500")
    D=json.loads(subprocess.run(["node","rdeck.js","71","rnd"],capture_output=True,text=True).stdout); D[0]['hero']='ALT_CORE_B_LY_01_C'
    pg.evaluate("d=>AltPlay.start(d[0],d[1],'Ana','Bob',()=>{},null)",D); pg.wait_for_timeout(900)
    pg.evaluate("""()=>{const T=__T,S=T.S;T.stopAI();for(const p of[0,1]){const P=S.players[p];while(P.mana.length<6)P.mana.push({id:P.deck.pop(),ex:false})}
      const mk=(id,ref)=>{S.cards[id]={id,ref,owner:0,boost:0,ex:false,fleeting:false,anchored:false,asleep:false};return id};
      const sup=Object.values(T.DB).filter(c=>c.y==='C'&&/^\\{D\\} ?: (Draw|The next card|Create|Target Character gains 1 boost)/.test(c.ee||''));
      S.players[0].reserve.push(mk('q1',sup[0].r),mk('q2',(sup.find(c=>/gains 1 boost/.test(c.ee))||sup[1]).r));S.players[0].exp.H.push(mk('q3','ALT_CORE_B_LY_06_C'));
      S.day=3;S.step='AFTERNOON';S.phase='AFTERNOON';S.turn=0;S.passed=[false,false];S.ready=[false,false];S.choices=[];T.push()}"""); pg.wait_for_timeout(1500)
    MOB=kind=='ph'
    def hit(e): 
        bb=e.bounding_box(); x,y=bb['x']+min(12,bb['width']/3),bb['y']+bb['height']*.45
        pg.touchscreen.tap(x,y) if MOB else pg.mouse.click(x,y)
    for id in ('q1','q2',pg.evaluate("__T.S.players[0].hero")):
        e=pg.query_selector(f'#game .main .c[data-id="{id}"]'); hit(e); pg.wait_for_timeout(500)
        q=pg.query_selector_all('#prompt .qkb'); print(kind,id,'boutons',[x.inner_text().replace('\n',' ')[:90] for x in q],'éteint' if q and q[0].is_disabled() else '')
        pg.screenshot(path=f'out/cap_{kind}_{id}.png')
        if q and not q[0].is_disabled(): hit(q[0]); pg.wait_for_timeout(900); print('   après',pg.evaluate("__T.S.choices.map(c=>c.kind+':'+(c.label||'')).join()"),'| réserve',pg.evaluate("__T.S.players[0].reserve.length"),'|',pg.evaluate("__T.S.log.slice(-2).map(l=>l.m).join(' / ')")[:200])
        while pg.evaluate("__T.S.choices.length"):
            t=pg.evaluate("JSON.stringify((AlteredAI.next(__T.S,0,__T.DB)||{}))"); pg.evaluate("a=>{__T.act(0,JSON.parse(a));__T.push()}",t); pg.wait_for_timeout(500)
    print(b.errs); b.close()
