// Force d'un adversaire (faction, niveau, rares, uniques, pouvoir) contre un deck de joueur arrivé à l'étape i, avec ou sans bénédiction
// node powsim.js '<[{i,f,lv,nr,nu,pw,me,dr,up,bm:{mana,cards},bf:{mana,cards},n}]>' [graine]
const fs=require('fs'),R0='/home/claude/altered-bicolore/';
global.addEventListener=()=>{};global.window=global;const LS={};global.localStorage={getItem:k=>LS[k]??null,setItem:(k,v)=>{LS[k]=String(v)},removeItem:k=>{delete LS[k]}};
const el=()=>new Proxy(function(){},{get:(t,k)=>k==='classList'?{add(){},remove(){},toggle(){},contains(){return false}}:k==='style'?{setProperty(){}}:k==='dataset'?{}:k==='innerHTML'?'':()=>el(),set:()=>true,apply:()=>el()});
global.document={addEventListener(){},getElementById:()=>el(),createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:{dataset:{},appendChild(){},insertAdjacentHTML(){},classList:{add(){},remove(){},toggle(){}}},documentElement:el(),head:{insertAdjacentHTML(){},appendChild(){}}};global.matchMedia=()=>({matches:false,addEventListener(){}});global.MutationObserver=class{observe(){}};
global.fetch=async u=>{const p=R0+String(u).replace(/\?.*$/,'');if(!fs.existsSync(p))return{ok:false};return{ok:true,json:async()=>JSON.parse(fs.readFileSync(p,'utf8'))}};
require(R0+'js/engine.js');require(R0+'js/uniques.js');require(R0+'js/ai.js');const E=globalThis.AlteredEngine,A=globalThis.AlteredAI,cards=require(R0+'cards.json'),st=require(R0+'starters.json');const DB={};for(const c of cards)DB[c.r]=c;E.prep(DB);
let seed=+(process.argv[3]||1);const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};Math.random=rnd;const F=['AX','BR','LY','MU','OR','YZ'],pick=a=>a[Math.floor(rnd()*a.length)],add=(d,r,n=1)=>{d.cards[r]=(d.cards[r]||0)+n},del=(d,r)=>{if(--d.cards[r]<=0)delete d.cards[r]},num=v=>parseInt(String(v??'').replace(/#/g,''),10)||0,fam=r=>r.replace(/_(C|R\d|U_\d+)$/,'');
const val=c=>c.t!=='CHARACTER'?(c.y==='R'?1.2:0):(c.p||[]).reduce((a,b)=>a+num(b),0)/Math.max(1,num(c.c))+(c.y==='R'||c.u?1.2:0),rare=(r,f)=>['_R1','_R2'].map(x=>fam(r)+x).find(x=>DB[x]&&DB[x].f===f),hasUq=c=>c.t==='CHARACTER'&&/^ALT_(CORE|ALIZE|BISE|CYCLONE|DUSTER|EOLE)_B_/.test(c.r);
const S0=f=>{const s=st.find(x=>x.id==='starter-'+f);return{hero:s.hero,cards:Object.assign({},s.cards)}};
const bank=async(r,f)=>{const L=await AltUniques.bank(DB[fam(r)+'_R1']||DB[r],f);for(const u of L)DB[u.r]=DB[u.r]||u;return L};
async function mine(f,q){ // dr : cartes draftées [part de rares], up : améliorations, uq : uniques choisies parmi 3
  const d=S0(f),pool=Object.values(DB).filter(c=>!c.u&&c.t!=='HERO'&&c.f===f&&(c.y==='C'||c.y==='R')&&c.v!=='E'),C=pool.filter(c=>c.y==='C'),R=pool.filter(c=>c.y==='R');
  const cut=()=>{const w=Object.keys(d.cards).filter(r=>DB[r].y==='C').sort((x,y)=>val(DB[x])-val(DB[y]))[0];if(w)del(d,w)};
  for(let k=0;k<(q.dr|0);k++){const pr=.15+.6*Math.min(1,k/9);const b=[0,1,2].map(()=>pick(rnd()<pr?R:C)).sort((x,y)=>val(y)-val(x))[0];add(d,b.r);cut()}
  for(let k=0;k<(q.up|0);k++){const o=Object.keys(d.cards).filter(r=>/_C$/.test(r)&&rare(r,f));const T=[0,1,2].map(()=>pick(o)).filter(Boolean).sort((x,y)=>val(DB[rare(y,f)])-val(DB[rare(x,f)]))[0];if(T){del(d,T);add(d,rare(T,f))}}
  for(let k=0;k<(q.uq|0);k++){const L=[];for(let j=0;j<3;j++){const b=pick(C.filter(hasUq)),U=await bank(b.r,f);if(U.length)L.push(pick(U))}const u=L.sort((x,y)=>val(y)-val(x))[0];if(u){DB[u.r]=u;add(d,u.r);cut()}}
  return d}
async function foe(q){const f=q.f,d=S0(f);for(let k=0;k<(q.nr|0);k++){const L=Object.keys(d.cards).filter(r=>/_C$/.test(r)&&rare(r,f));if(!L.length)break;const r=pick(L);del(d,r);add(d,rare(r,f))}
  for(let k=0;k<(q.nu|0);k++){const L=Object.keys(d.cards).filter(r=>hasUq(DB[r])&&!DB[r].u);if(!L.length)break;const r=pick(L),U=await bank(r,f);if(U.length){const u=pick(U);DB[u.r]=u;del(d,r);add(d,u.r)}}return d}
let PN=0;const withText=(d,t)=>{if(!t)return d;const h=DB[d.hero],r=h.r+'+'+t;if(!DB[r])DB[r]=Object.assign({},h,{r,xe:(h.xe?h.xe+'  ':'')+t,x:''});return{hero:r,cards:d.cards}};
function game(a,b,q){const s=E.newGame({rnd});E.addPlayer(s,0,'Moi',a,DB,rnd);E.addPlayer(s,1,'Lui',b,DB,rnd);E.advance(s,DB);let n=0,done=false;const B=[q.bm||{},q.bf||{}];
  while(s.winner==null&&n++<4000&&s.day<40){let did=false;for(const p of[0,1]){let x;try{x=A.next(s,p,DB,{lv:p?q.lv:2})}catch(e){x={type:'pass'}}if(x){let e;try{e=E.act(s,p,x,DB)}catch(z){e='x'}if(e){try{E.act(s,p,{type:'pass'},DB)}catch(z){}}did=true;break}}
    if(!done&&s.phase!=='SETUP'&&s.step!=='SETUP_MANA'){done=true;for(const p of[0,1]){const X=s.players[p];for(let k=0;k<(B[p].mana|0);k++)X.mana.push({id:X.deck.shift(),ex:false});for(let k=0;k<(B[p].cards|0);k++)X.hand.push(X.deck.shift())}}
    if(!did)break}return s.winner}
(async()=>{for(const q of JSON.parse(process.argv[2])){let w=0,n=0;const t=Date.now(),N=q.n||120;for(let g=0;g<N;g++){const fm=F.filter(x=>x!==q.f)[g%5],a=withText(await mine(fm,q),q.me),b=withText(await foe(q),q.pw),r=game(a,b,q);if(r===0||r===1){n++;if(r===0)w++}}console.log(JSON.stringify(Object.assign({},q,{win:Math.round(100*w/n)})),((Date.now()-t)/N).toFixed(0)+' ms/partie')}})();
