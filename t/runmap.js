// Aventures entières simulées avec le chemin (vrai code du site) : node runmap.js <stratégie> <aventures> <graine> ['{"TIER":{...},"ELITE":{...},"BOSS":{...}}']
// stratégies : combat (toujours se battre, élites comprises), mixte (élite si 3 cœurs, refuge si blessé, sinon au hasard), calme (jamais de combat évitable)
const fs=require('fs'),R0=process.env.SITE||'/home/claude/altered-bicolore/';
global.addEventListener=()=>{};global.window=global;const LS={};global.localStorage={getItem:k=>LS[k]??null,setItem:(k,v)=>{LS[k]=String(v)},removeItem:k=>{delete LS[k]}};
const el=()=>new Proxy(function(){},{get:(t,k)=>k==='classList'?{add(){},remove(){},toggle(){},contains(){return false}}:k==='style'?{setProperty(){}}:k==='dataset'?{}:k==='innerHTML'?'':()=>el(),set:()=>true,apply:()=>el()});
global.document={addEventListener(){},getElementById:()=>el(),createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:{dataset:{},appendChild(){},insertAdjacentHTML(){},classList:{add(){},remove(){},toggle(){}}},documentElement:el(),head:{insertAdjacentHTML(){},appendChild(){}}};global.matchMedia=()=>({matches:false,addEventListener(){}});global.MutationObserver=class{observe(){}};global.innerHeight=800;global.scrollY=0;
global.fetch=async u=>{const p=R0+String(u).replace(/\?.*$/,'');if(!fs.existsSync(p))return{ok:false};return{ok:true,json:async()=>JSON.parse(fs.readFileSync(p,'utf8'))}};
for(const f of ['engine','ai','uniques','voyage','rogue'])if(f!=='rogue')require(R0+'js/'+f+'.js');
const E=globalThis.AlteredEngine,A=globalThis.AlteredAI,VY=global.AltVoyage,st=require(R0+'starters.json'),DB={};for(const c of require(R0+'cards.json'))DB[c.r]=c;E.prep(DB);
global.AltPlay={DB,STARTERS:st,LANG:'fr',cardImg:()=>'',start(){}};require(R0+'js/rogue.js');const AR=global.AltRogue;
const STRAT=process.argv[2]||'mixte',N=+(process.argv[3]||20);let seed=+(process.argv[4]||1);const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};Math.random=rnd;
if(process.argv[5]){const o=JSON.parse(process.argv[5]);for(const k in o)Object.assign(AR._tiers[k],o[k])}
const LVME=process.env.LVME?+process.env.LVME:2,NOBL=process.env.NOBL,HEAT=+(process.env.HEAT||0);
const F=['AX','BR','LY','MU','OR','YZ'],pick=a=>a[Math.floor(rnd()*a.length)],add=(d,r,n=1)=>{d.cards[r]=(d.cards[r]||0)+n},del=(d,r)=>{if(--d.cards[r]<=0)delete d.cards[r]},num=v=>parseInt(String(v??'').replace(/#/g,''),10)||0,fam=r=>r.replace(/_(C|R\d|U_\d+)$/,'');
const val=c=>c.t!=='CHARACTER'?(c.y==='R'?1.2:0):(c.p||[]).reduce((a,b)=>a+num(b),0)/Math.max(1,num(c.c))+(c.y==='R'||c.u?1.2:0),cnt=d=>Object.values(d.cards).reduce((a,b)=>a+b,0);
const same=r=>{const f=DB[r].f;return ['_R1','_R2'].map(x=>fam(r)+x).find(x=>DB[x]&&DB[x].f===f)},worst=run=>Object.keys(run.deck.cards).filter(r=>DB[r].y==='C').sort((x,y)=>val(DB[x])-val(DB[y]))[0];
const take=(run,r)=>{add(run.deck,r.replace(/^\?U:/,''));if(cnt(run.deck)>39-(run.cut|0)){const w=worst(run);if(w)del(run.deck,w)}};
const bestUps=(run,n)=>{for(let k=0;k<n;k++){const u=Object.keys(run.deck.cards).filter(r=>/_C$/.test(r)&&same(r)).sort((x,y)=>val(DB[same(y)])-val(DB[y])-val(DB[same(x)])+val(DB[x]))[0];if(u){del(run.deck,u);add(run.deck,same(u))}}};
async function boon(run,n=1){for(let k=0;k<n;k++){const mu=Object.keys(run.deck.cards).filter(r=>DB[r].y==='R'&&DB[r].t==='CHARACTER'&&/^ALT_(CORE|ALIZE|BISE|CYCLONE|DUSTER|EOLE)_B_/.test(r));
  if(mu.length&&rnd()<.33){const r=pick(mu),L=await AltUniques.bank(DB[fam(r)+'_R1']||DB[r],DB[r].f);if(L.length){const u=pick(L);DB[u.r]=u;run.uq[u.r]=u;del(run.deck,r);add(run.deck,u.r);continue}}
  const up=AR._upOffer(run).sort((x,y)=>val(DB[y.to])-val(DB[x.to]))[0];if(up){del(run.deck,up.ref);add(run.deck,up.to)}}}
const uq3=async run=>{const L=await AR._uqOffer(run,3);const u=L.sort((x,y)=>val(DB[y])-val(DB[x]))[0];if(u)take(run,u)};
const draft=(run,fi,mini,lost)=>{const b=AR._draftOffer(run,fi,mini,lost).sort((x,y)=>val(DB[y.replace(/^\?U:/,'')])+(/^\?U/.test(y)?1:0)-val(DB[x.replace(/^\?U:/,'')])-(/^\?U/.test(x)?1:0))[0];if(b)take(run,b)};
function game(run,e){const me=AR._myDeck(run),b=AR._myEdge(run);for(const c of Object.values(me.uq))DB[c.r]=c;for(const c of Object.values(e.uq))DB[c.r]=c;const s=E.newGame({rnd});E.addPlayer(s,0,'Moi',me,DB,rnd);E.addPlayer(s,1,'Lui',e.d,DB,rnd);E.advance(s,DB);let n=0,done=false;
  while(s.winner==null&&n++<4000&&s.day<40){if(!done&&s.phase!=='SETUP'){done=true;for(const[p,B]of[[0,b],[1,e.bonus||{}]]){const X=s.players[p];for(let k=0;k<(B.mana|0);k++)X.mana.push({id:X.deck.shift(),ex:false});for(let k=0;k<(B.cards|0);k++)X.hand.push(X.deck.shift())}}
    let did=false;for(const p of[0,1]){let x;try{x=A.next(s,p,DB,{lv:p?e.lv:LVME})}catch(z){x={type:'pass'}}if(x){let r;try{r=E.act(s,p,x,DB)}catch(z){r='x'}if(r){try{E.act(s,p,{type:'pass'},DB)}catch(z){}}did=true;break}}if(!did)break}return s.winner}
const max=run=>3+((run.bl||[]).includes('souffle')?1:0);
function choose(run){const rs=AR._routes(run);if(rs.length===1)return rs[0];const k=r=>AR._nodeAt(run,run.i,r).k,has=x=>rs.find(r=>x.includes(k(r)));
  if(STRAT==='combat'){const e=has('e');return e!=null?e:has('f')!=null?has('f'):rs[0]}
  if(STRAT==='simple'){const f=has('f');return f!=null?f:rs[0]}   // se battre, mais jamais contre une élite si on peut l'éviter
  if(STRAT==='calme'){const q=rs.find(r=>!'fe'.includes(k(r)));return q!=null?q:has('f')!=null?has('f'):rs[0]}
  if(run.lives<3&&has('h')!=null)return has('h');if(run.lives>=3&&has('e')!=null)return has('e');if(run.lives===1){const q=rs.find(r=>!'fe'.includes(k(r)));if(q!=null)return q}return pick(rs)}
const S={ok:0,step:0,per:{},boss:{},mini:{},coins:0,fights:0,bl:{},lose:{},foe:{}};
(async()=>{const t0=Date.now();for(let g=0;g<N;g++){const f=F[g%6],s0=st.find(x=>x.id==='starter-'+f),run={v:2,f,sec:'',tal:false,t:{},heat:HEAT,seed:Math.floor(rnd()*1e9),i:0,lives:3,deck:{hero:s0.hero,cards:Object.assign({},s0.cards)},bench:{},uq:{},log:[],rr:0,ban:0,banned:[],rrn:0,queue:[],path:[],bl:[],cut:0};run.map=AR._makeMap(run);let over=0;
  while(!over){const i=run.i;run.path[i]=choose(run);if(process.env.DUMP&&i===9&&!run.dumped){run.dumped=1;fs.appendFileSync(process.env.DUMP,JSON.stringify(run)+'\n');if(process.env.STOP9)break}const nd=AR._nodeAt(run,i);
    if(VY.isFight(nd.k)){const e=await AR._enemyDeck(run,i),r=game(run,e),won=r===0,K=i+nd.k,p=S.per[K]=S.per[K]||[0,0];p[1]++;S.fights++;run.log.push({i,won,k:nd.k});delete run.nx;if(nd.k==='e'||nd.k==='f'){const q=S.foe[i+nd.k+nd.f+nd.lv]=S.foe[i+nd.k+nd.f+nd.lv]||[0,0];q[1]++;if(won)q[0]++}const Z=nd.k==='b'?S.boss:nd.k==='m'?S.mini:null;if(Z){const z=Z[nd.k==='m'?i+nd.f+nd.lv+':'+nd.p:nd.f]=Z[nd.k==='m'?i+nd.f+nd.lv+':'+nd.p:nd.f]||[0,0];z[1]++;if(won)z[0]++}
      if(won){p[0]++;S.coins+={f:1,e:2,m:2,b:3}[nd.k];if(nd.k==='b'){over='win';break}run.i++;if(nd.k==='e'){await uq3(run);await boon(run)}else if(nd.k==='m'){if(!NOBL){const o=VY.blessOffer(rnd,run.bl,nd.p),b=pick(o);run.bl.push(b);if(b==='souffle')run.lives++}draft(run,i,true);await boon(run)}else{draft(run,i,false);await boon(run)}}
      else{run.lives--;S.lose[K]=(S.lose[K]||0)+1;if(run.lives<=0){over='lose';break}run.path.length=i;draft(run,i,false,true);await boon(run)}}
    else{run.log.push({i,k:nd.k});run.i++;if(nd.k==='w')bestUps(run,2);else if(nd.k==='h'){if(run.lives<max(run))run.lives++;else bestUps(run,1)}
      else{const e=VY.EBY[nd.e];if(nd.e==='kit'){const L=[(await AR._uqOffer(run,1))[0]],pool=Object.values(DB).filter(c=>!c.u&&c.f===f&&c.t!=='HERO'&&c.v!=='E');L.push(pick(pool.filter(c=>c.y==='R')).r,pick(pool.filter(c=>c.y==='C')).r);const x=pick(L);if(x)take(run,x)}
        else if(nd.e==='baba'){const r=Object.keys(run.deck.cards).filter(r=>DB[r].y==='R').sort((x,y)=>val(DB[x])-val(DB[y]))[0];if(r){del(run.deck,r);await uq3(run)}}
        else if(nd.e==='roi'||nd.e==='merlin')draft(run,run.i+2,false);else if(nd.e==='doc'){const mu=Object.keys(run.deck.cards).filter(r=>DB[r].y==='C'&&DB[r].t==='CHARACTER').sort((x,y)=>val(DB[x])-val(DB[y]))[0],L=mu?await AltUniques.bank(DB[fam(mu)+'_R1']||DB[mu],f):[];if(L.length){const u=pick(L);DB[u.r]=u;run.uq[u.r]=u;del(run.deck,mu);add(run.deck,u.r)}}
        else if(nd.e==='jeanne'){if(run.lives<max(run))run.lives++;else run.nx={mana:1}}else if(nd.e==='sable')run.nx={cards:2};else if(nd.e==='loup'){if(run.lives>1){if(rnd()<.5)await uq3(run);else run.lives--}}}}}
  if(over==='win'){S.ok++;S.step+=10}else S.step+=run.i;for(const b of run.bl){const z=S.bl[b]=S.bl[b]||[0,0];z[1]++;if(over==='win')z[0]++}}
 const pc=z=>(100*z[0]/z[1]).toFixed(0)+'% ('+z[1]+')';
 console.log(STRAT,process.argv[4],'aventures',N,'| réussies',(100*S.ok/N).toFixed(0)+' %','| étapes',(S.step/N).toFixed(1),'| combats',(S.fights/N).toFixed(1),'| pièces',(S.coins/N).toFixed(1),'|',((Date.now()-t0)/1000).toFixed(0)+' s');
 console.log('  par étape',Object.keys(S.per).sort().map(k=>k+' '+pc(S.per[k])).join('  '));console.log('  mini-boss',Object.keys(S.mini).sort().map(k=>k+' '+pc(S.mini[k])).join('  '));console.log('  adversaires',Object.keys(S.foe).sort().map(k=>k+' '+pc(S.foe[k])).join('  '));console.log('  boss',Object.keys(S.boss).sort().map(k=>k+' '+pc(S.boss[k])).join('  '));console.log('  bénédictions',Object.keys(S.bl).sort().map(k=>k+' '+pc(S.bl[k])).join('  '));
 console.log('JSON',JSON.stringify(S))})();
