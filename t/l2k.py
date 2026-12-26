# Mots-clés reçus : cartes serrées, plusieurs mots-clés, les deux camps ; toutes les lignes du journal qui nomment une carte sont-elles touchables ?
from lib import *
if __name__=='__main__':
    for kind in ('ph','pc'):
        b=B(kind); hook(b.ctx); pg=b.page('play.html'); pg.wait_for_function(READY)
        for g in range(30):
            r=run(pg,1,4,MINE+"&&S.day>=4&&S.players[0].exp.H.length>=1&&S.players[1].exp.H.length>=3")
            if r['gagne'] is None: break
        print(r,pg.evaluate("""()=>{const T=__T,S=T.S,P=S.players[0],a=P.hand.shift()||P.deck.shift();S.cards[a].ref='ALT_CORE_B_MU_30_C';P.lm=[a];const Q=S.players[1];S.cards[Q.hero].ref='ALT_CORE_B_OR_03_C';for(let k=0;k<4;k++){const c=P.deck.find(x=>T.DB[S.cards[x].ref].t==='CHARACTER');P.deck.splice(P.deck.indexOf(c),1);P.exp.H.push(c)}T.noFR();T.push();T.stopAI();return JSON.stringify(T.E.given(T.V,T.DB))}""")); pg.wait_for_timeout(2500); pg.screenshot(path=f'out/l2k_{kind}.png')
        print(b.errs[:4]); b.close()
    strip(['out/l2k_ph.png'],'out/l2k_a.png')
