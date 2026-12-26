from h import *
import sys
COND="S.day>=3&&S.step==='AFTERNOON'&&S.turn===0&&!(S.choices||[]).length&&S.players[0].hand.length>=3&&S.players[0].exp.H.length+S.players[0].exp.C.length>=2&&S.players[0].reserve.length>=2&&S.players[1].exp.H.length+S.players[1].exp.C.length>=2"
for seed in range(30,60):
    b=B('pc'); hook(b.ctx)
    s="(()=>{let a=%d;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();try{localStorage.setItem('alt-bi-speed','0')}catch(e){}"%seed
    pg=b.page('play.html',init=s); start_run(pg,'OR',2); fight(pg); r=auto(pg,COND); b.close()
    if r['win'] is None: print('graine',seed,r); break
