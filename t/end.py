# À quoi ressemble la fin d'une partie aujourd'hui
import sys
exec(open('/home/claude/t/h.py' if len(sys.argv)<2 else '/home/claude/t/he.py').read())
for kind in ('ph','pc'):
    b=B(kind); hook(b.ctx); pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','2')}catch(e){}"); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5")
    pg.evaluate("()=>AltPlay.start(AltPlay.STARTERS[1],AltPlay.STARTERS[4],'Toi','Ordis',()=>{},null)"); pg.wait_for_timeout(900)
    # l'ordinateur joue les deux côtés jusqu'à la fin, sans animation
    pg.evaluate("""()=>{const T=__T,S=T.S;T.stopAI();let n=0;while(S.winner==null&&n++<3000){let did=false;for(const p of[0,1]){const a=AlteredAI.next(S,p,T.DB);if(a){if(T.E.act(S,p,a,T.DB))T.E.act(S,p,{type:'pass'},T.DB);did=true;break}}if(!did)break}window.__noanim=1;T.push()}"""); pg.wait_for_timeout(3500)
    pg.evaluate("__T.seqEnd()"); pg.wait_for_timeout(2500); pg.screenshot(path=f'out/end_{kind}.png'); print(kind,pg.evaluate("[__T.S.winner,__T.S.day,__T.S.step]"),b.errs); b.close()
