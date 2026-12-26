from he import *
for kind,want in (('ph',0),('ph',1),('pc',0)):
    b=B(kind); hook(b.ctx); pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','2')}catch(e){}"); pg.wait_for_function("window.AltPlay&&AltPlay.STARTERS.length>5")
    for k in range(12):
        pg.evaluate("()=>AltPlay.start(AltPlay.STARTERS[1],AltPlay.STARTERS[4],'Toi','Ordis',()=>{},null)"); pg.wait_for_timeout(300)
        w=pg.evaluate("""()=>{const T=__T,S=T.S;T.stopAI();let n=0,d=0;const R=[];const g=p=>S.players[p].pos.H+(S.adv.length-1-S.players[p].pos.C);const cnt={};
          while(S.winner==null&&n++<3000){if(S.day!==d){d=S.day;if(d>1)R.push([g(0),g(1)])}for(const e of['H','C'])for(const id of S.players[0].exp[e])if(!S.cards[id].tok)cnt[S.cards[id].ref]=(cnt[S.cards[id].ref]||0)+T.E.statsOf(S,id,T.DB).reduce((a,b)=>a+b,0);
           let did=false;for(const p of[0,1]){const a=AlteredAI.next(S,p,T.DB);if(a){if(T.E.act(S,p,a,T.DB))T.E.act(S,p,{type:'pass'},T.DB);did=true;break}}if(!did)break}
          R.push([g(0),g(1)]);window.__race=R;const m=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];window.__mvp=m&&m[0];window.__mvpt='Elle a pesé dans 3 avancées';return S.winner}""")
        if w==want: break
    pg.evaluate("__T.push()"); pg.wait_for_timeout(3000); pg.evaluate("__T.seqEnd()"); pg.wait_for_timeout(3500); pg.screenshot(path=f'out/e5_{kind}_{want}.png'); print(kind,want,w,pg.evaluate("JSON.stringify(window.__race)"),b.errs); b.close()
