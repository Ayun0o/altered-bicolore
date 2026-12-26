require('/home/claude/altered-bicolore/js/engine.js');require('/home/claude/altered-bicolore/js/ai.js');
const E=globalThis.AlteredEngine,A=globalThis.AlteredAI;const cards=require('/home/claude/altered-bicolore/cards.json');const db={};for(const c of cards)db[c.r]=c;
const st=require('/home/claude/altered-bicolore/starters.json');
const T=[];let games=0,stuck=0;const t00=Date.now();
for(let g=0;g<12;g++){const a=st[g%6],b=st[(g*5+1)%6];const s=E.newGame({});E.addPlayer(s,0,'A',{hero:a.hero,cards:a.cards},db);E.addPlayer(s,1,'B',{hero:b.hero,cards:b.cards},db);E.advance(s,db);
 let n=0;while(s.winner==null&&n++<5000){let did=false;for(const p of[0,1]){const t0=process.hrtime.bigint();const act=A.next(s,p,db);const dt=Number(process.hrtime.bigint()-t0)/1e6;if(act){T.push([dt,act.type,s.step,s.players[p].hand.length]);const e=E.act(s,p,act,db);if(e&&act.type==='play')E.act(s,p,{type:'pass'},db);did=true;break}}if(!did){stuck++;break}}games++}
T.sort((a,b)=>a[0]-b[0]);const q=p=>T[Math.floor(p*(T.length-1))][0].toFixed(1);
console.log('parties',games,'bloquées',stuck,'actions',T.length,'temps ms médiane',q(.5),'p90',q(.9),'p99',q(.99),'max',q(1),'total s',(Date.now()-t00)/1000);
console.log(T.slice(-5));
