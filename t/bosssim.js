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

const L0=fs.readFileSync(process.env.POOL,'utf8').trim().split('\n').map(JSON.parse);
(async()=>{const C=JSON.parse(process.argv[5]||'{}');for(const f of (process.argv[6]||'AX,BR,LY,MU,OR,YZ').split(',')){for(const o of C[f]||[AR._tiers.BOSS[f]]){Object.assign(AR._tiers.BOSS[f],o);if(o.pw)VY.POWER[f]=Object.assign({},VY.POWER[f],{xe:o.pw});let w=0,n=0;const t=Date.now();const P=L0.filter(r=>r.f!==f);for(let g=0;g<N;g++){const run=JSON.parse(JSON.stringify(P[g%P.length]));for(const c of Object.values(run.uq))DB[c.r]=c;run.seed=Math.floor(rnd()*1e9);run.map.c[9][0]={k:'b',f,lv:o.lv};run.path[9]=0;const e=await AR._enemyDeck(run,9);const r=game(run,e);if(r===0||r===1){n++;if(!r)w++}}
 console.log(f,JSON.stringify(o),'joueur gagne',(100*w/n).toFixed(0)+' % ('+n+')',((Date.now()-t)/n).toFixed(0)+' ms')}}})();
