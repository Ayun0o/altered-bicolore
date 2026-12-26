// Aventure simulée : le deck du joueur grandit comme dans une vraie aventure (draft, amélioration), l'ordinateur joue les deux côtés.
// node runsim.js <variante> <parties par combat> <graine> [combats 0-9 séparés par des virgules]
const fs=require('fs'),R0='/home/claude/altered-bicolore/';
global.addEventListener=()=>{};
global.window=global;global.addEventListener=()=>{};const LS={};global.localStorage={getItem:k=>LS[k]??null,setItem:(k,v)=>{LS[k]=String(v)},removeItem:k=>{delete LS[k]}};
const el=()=>new Proxy(function(){},{get:(t,k)=>k==='classList'?{add(){},remove(){},toggle(){},contains(){return false}}:k==='style'?{setProperty(){}}:k==='dataset'?{}:k==='innerHTML'?'':()=>el(),set:()=>true,apply:()=>el()});
global.document={addEventListener(){},getElementById:()=>el(),createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:{dataset:{},appendChild(){},insertAdjacentHTML(){},classList:{add(){},remove(){},toggle(){}}},documentElement:el(),head:{insertAdjacentHTML(){},appendChild(){}}};global.matchMedia=()=>({matches:false,addEventListener(){}});global.MutationObserver=class{observe(){}};global.innerHeight=800;global.scrollY=0;
global.fetch=async u=>{const p=R0+String(u).replace(/\?.*$/,'');if(!fs.existsSync(p))return{ok:false};return{ok:true,json:async()=>JSON.parse(fs.readFileSync(p,'utf8'))}};
require(R0+'js/engine.js');require(R0+'js/ai.js');require(R0+'js/uniques.js');
const loadAI=f=>{const p='/home/claude/t/ai/'+f+'.js';delete require.cache[p];require(p);return globalThis.AlteredAI};const AIP=loadAI(process.env.AIP||'v0'),AIE=loadAI(process.env.AIE||'v0');
const E=globalThis.AlteredEngine,cards=require(R0+'cards.json'),st=require(R0+'starters.json');const DB={};for(const c of cards)DB[c.r]=c;E.prep(DB);
global.AltPlay={DB,STARTERS:st,LANG:'fr',cardImg:()=>'',start(){}};require(R0+'js/rogue.js');const AR=global.AltRogue;
const V=process.argv[2]||'now',N=+(process.argv[3]||40);let seed=+(process.argv[4]||1);const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};Math.random=rnd;const FI=process.argv[5]?process.argv[5].split(',').map(Number):[0,1,2,3,4,5,6,7,8,9];
const F=['AX','BR','LY','MU','OR','YZ'],pick=a=>a[Math.floor(rnd()*a.length)],add=(d,r,n=1)=>{d.cards[r]=(d.cards[r]||0)+n},del=(d,r)=>{if(--d.cards[r]<=0)delete d.cards[r]};
const num=v=>parseInt(String(v??'').replace(/#/g,''),10)||0,fam=r=>r.replace(/_(C|R\d|U_\d+)$/,'');
// Valeur simple d'une carte : stats pour son coût, rareté
const val=c=>c.t!=='CHARACTER'?(c.y==='R'?1.2:0):(c.p||[]).reduce((a,b)=>a+num(b),0)/Math.max(1,num(c.c))+(c.y==='R'||c.u?1.2:0);
const mini=[3,6];
async function player(f,upto,run){ // deck du joueur avant le combat « upto »
  for(let i=0;i<upto;i++){run.i=i;run.log.push({i,won:true});const off=AR._draftOffer(run,i,mini.includes(i)).map(r=>r.replace(/^\?U:/,''));const b=off.sort((x,y)=>val(DB[y])-val(DB[x]))[0];
    if(b){add(run.deck,b);const w=Object.keys(run.deck.cards).filter(r=>DB[r].y==='C').sort((x,y)=>val(DB[x])-val(DB[y]))[0];if(w)del(run.deck,w)}
    // amélioration, et une mutation une fois sur trois quand une rare s'y prête
    const mu=Object.keys(run.deck.cards).filter(r=>DB[r].y==='R'&&DB[r].t==='CHARACTER'&&/^ALT_(CORE|ALIZE|BISE|CYCLONE|DUSTER|EOLE)_B_/.test(r));
    if(mu.length&&rnd()<.33){const r=pick(mu),L=await AltUniques.bank(DB[fam(r)+'_R1']||DB[r],DB[r].f);if(L.length){const u=pick(L);DB[u.r]=u;run.uq[u.r]=u;del(run.deck,r);add(run.deck,u.r);continue}}
    const up=AR._upOffer(run).sort((x,y)=>val(DB[y.to])-val(DB[x.to]))[0];if(up){del(run.deck,up.ref);add(run.deck,up.to)}}
  run.i=upto;return run.deck}
// Paliers proposés : rares, vraies uniques, sans avantage de départ
const P27={r:[0,3,6,9,10,12,14,16,18,20],u:[0,0,0,2,2,3,5,6,8,12],b:Array(10).fill({})};
const VAR={p27:P27,p27b:{r:P27.r,u:P27.u,b:[{},{},{},{mana:1},{},{},{mana:1},{},{},{mana:1,cards:1}]}};
// Valeur d'une carte pour l'ordinateur : stats pour son coût, petits bonus d'effets
const vu=c=>{const S=(c.p||[]).reduce((a,b)=>a+num(b),0),k=Math.max(1,num(c.c)),rk=Math.max(1,num(c.rc)),x=String(c.xe||'');return S/(k+.8)+.35*S/(rk+.8)+(/Draw a card|draw a card/.test(x)?.7:0)+(/I gain (\d) boosts?/.test(x)?.35*+x.match(/I gain (\d)/)[1]:0)+(/Resupply/.test(x)?.35:0)+(/Create/.test(x)?.5:0)+(/At Noon/.test(x)?.3:0)-(/I lose|sacrifice me|Discard a card from your hand|You must/.test(x)?.4:0)};
const VX={
 G:{r:[0,3,6,12,10,12,15,16,18,20],u:[0,0,0,2,2,3,5,6,8,12],kr:1,ku:1,sp:[0,0,0,0,0,0,0,0,0,0]},
 a:{r:[0,3,6,9,10,12,14,16,18,20],u:[0,0,0,2,2,3,5,6,8,12],kr:1,ku:1,sp:[0,0,0,0,0,0,0,0,0,0]},
 b:{r:[0,3,6,12,10,12,15,16,18,20],u:[0,0,1,3,2,4,6,6,8,12],kr:3,ku:4,sp:[0,0,0,0,0,0,0,0,0,0]},
 c:{r:[0,3,6,12,10,12,15,16,18,20],u:[0,0,1,3,2,4,6,6,8,12],kr:3,ku:4,sp:[0,1,2,4,4,5,6,6,7,8]},
 d:{r:[0,3,6,12,10,12,15,16,18,20],u:[0,0,1,3,2,4,6,6,8,12],kr:3,ku:12,sp:[0,1,2,4,4,5,6,6,7,8]}};
Object.assign(VX,{e:Object.assign({},VX.d,{b:[{},{},{},{cards:1},{},{},{mana:1},{},{},{mana:1,cards:2}]}),f:Object.assign({},VX.d,{b:[{},{},{},{mana:1},{},{},{mana:1,cards:1},{},{},{mana:2,cards:2}]})});
const best=(L,k,f)=>{let b=null,v=-1e9;for(let i=0;i<k&&L.length;i++){const x=pick(L),y=f(x);if(y>v){v=y;b=x}}return b};
async function enemy(run,i){
  if(V==='site')return await AR._enemyDeck(run,i);
  if(/^one:/.test(V)){const [,x]=V.split(':');const o=AR._foeOf;const e=await AR._enemyDeck(run,i);return e}
  if(V==='nob'){const e=AR._enemyDeck(run,i);e.bonus={};return e}
  const T=VX[V]||JSON.parse(V),f=pick(F.filter(x=>x!==run.f)),s=st.find(x=>x.id==='starter-'+f),d={hero:s.hero,cards:Object.assign({},s.cards)};
  // sorts que l'ordinateur joue mal → personnages de même coût
  for(let k=0;k<(T.sp?T.sp[i]:0);k++){const L=Object.keys(d.cards).filter(r=>DB[r].t==='SPELL');if(!L.length)break;const r=pick(L),c=num(DB[r].c),pool=cards.filter(x=>x.t==='CHARACTER'&&x.y==='C'&&x.f===f&&num(x.c)===c&&(d.cards[x.r]||0)<3);if(!pool.length)continue;del(d,r);add(d,best(pool,3,vu===0?0:x=>vu(x)).r)}
  for(let k=0;k<T.r[i];k++){const L=Object.keys(d.cards).filter(r=>DB[r].y==='C'&&['_R1','_R2'].some(x=>DB[fam(r)+x]&&DB[fam(r)+x].f===f));if(!L.length)break;
    const r=best(L,T.kr,r=>{const o=['_R1','_R2'].map(x=>DB[fam(r)+x]).find(x=>x&&x.f===f);return vu(o)-vu(DB[r])}),o=['_R1','_R2'].map(x=>fam(r)+x).filter(x=>DB[x]&&DB[x].f===f);del(d,r);add(d,o[0])}
  for(let k=0;k<T.u[i];k++){const L=Object.keys(d.cards).filter(r=>DB[r].t==='CHARACTER'&&!DB[r].u&&/^ALT_(CORE|ALIZE|BISE|CYCLONE|DUSTER|EOLE)_B_/.test(r));if(!L.length)break;const r=pick(L),U=await AltUniques.bank(DB[fam(r)+'_R1']||DB[r],f);if(!U.length)continue;const u=best(U,T.ku,vu);DB[u.r]=u;del(d,r);add(d,u.r)}
  return{d,f,bonus:(T.b||[])[i]||{}}}
const POW={AX:'At Noon — Create a [Brassbug 2/2/2] Robot token in your Companion Expedition.',BR:'When you play a Character from your Reserve — It gains 2 boosts.',LY:'At Noon — Roll a die. On a 4+, draw a card. On a 1-3, [Resupply].',MU:'At Noon — Target Character you control gains 1 boost and [[Anchored]].',OR:'At Noon — Create an [Ordis Recruit 1/1/1] Soldier token in each of your Expeditions.',YZ:'At Noon — [Sabotage].'};
if(process.env.POW)try{Object.assign(POW,JSON.parse(process.env.POW))}catch(e){}
const BYP={},BYF={},BYX={},FIN=loadAI('final');
function power(e){const h=DB[e.d.hero],r='ALT_BOSS_'+e.f;if(!DB[r]){DB[r]=Object.assign({},h,{r,xe:(h.xe?h.xe+'  ':'')+POW[e.f],x:''});const m=E.missing(DB[r]);if(m.length)console.error('PAS LU',e.f,m)}e.d.hero=r;return e}
function game(a,b,bonus,lv){const s=E.newGame({rnd});E.addPlayer(s,0,'Moi',{hero:a.hero,cards:a.cards},DB,rnd);E.addPlayer(s,1,'Lui',{hero:b.hero,cards:b.cards},DB,rnd);
  const X=s.players[1];for(let k=0;k<(bonus.cards|0);k++)X.hand.push(X.deck.pop());let mana=bonus.mana|0;E.advance(s,DB);let n=0;
  while(s.winner==null&&n++<4000&&s.day<40){let did=false;for(const p of[0,1]){let act;try{act=lv!=null?FIN.next(s,p,DB,{lv:p?lv:2}):(p?AIE:AIP).next(s,p,DB)}catch(e){act={type:'pass'}}if(act){let e;try{e=E.act(s,p,act,DB)}catch(x){e='x'}if(e){try{E.act(s,p,{type:'pass'},DB)}catch(x){}}did=true;break}}
    if(mana&&s.step!=='SETUP_MANA'&&X.mana.length>=3){for(let k=0;k<mana;k++)X.mana.push({id:X.deck.pop(),ex:false});mana=0}
    if(!did)break}
  return s.winner}
(async()=>{const out=[];for(const i of FI){let w=0,n=0,t=Date.now();for(let g=0;g<N;g++){const f=F[g%6],run={v:2,f,sec:'',tal:false,t:{},heat:0,seed:Math.floor(rnd()*1e9),i:0,lives:3,deck:{hero:st.find(x=>x.id==='starter-'+f).hero,cards:Object.assign({},st.find(x=>x.id==='starter-'+f).cards)},bench:{},uq:{},log:[],rr:0,ban:0,banned:[],rrn:0,queue:[]};
    const me=await player(f,i,run),e=await enemy(run,i);if(process.env.PW)power(e);const r=game(me,e.d,e.bonus||{},V==='site'?e.lv:null);const PX=BYP[f]=BYP[f]||[0,0];if(r===0||r===1){PX[1]++;if(r===0)PX[0]++}const kk=e.f+(e.lv==null?'':e.lv);const BX=BYX[kk]=BYX[kk]||[0,0];if(r===0||r===1){BX[1]++;if(r===0)BX[0]++};if(r===0||r===1){n++;if(r===0)w++;const B=BYF[e.f]=BYF[e.f]||[0,0];B[1]++;if(r===0)B[0]++}}
  out.push((100*w/n).toFixed(0));if(V==='site'){console.log('combat',i+1,(100*w/n).toFixed(0)+' %','|',Object.entries(BYX).map(([k,x])=>k+' '+(100*x[0]/x[1]).toFixed(0)+' ('+x[1]+')').join('  '));for(const k in BYX)delete BYX[k]}console.error(V,'combat',i+1,w+'/'+n,((Date.now()-t)/1000).toFixed(0)+' s')}
 console.log('par faction du joueur',F.map(f=>f+' '+(BYP[f]?(100*BYP[f][0]/BYP[f][1]).toFixed(0):'-')).join(' '));console.log(V,'| victoires du joueur par combat (%) :',out.join(' '),1?'| par faction adverse '+F.map(f=>f+' '+(BYF[f]?(100*BYF[f][0]/BYF[f][1]).toFixed(0):'-')).join(' '):'')})();
