// Scénarios de règles : chaque mécanique posée à la main, puis vérifiée. node scn.js [filtre]
const R=process.env.REPO||'/home/claude/altered-bicolore';require(R+'/js/engine.js');require(R+'/js/ai.js');
const E=globalThis.AlteredEngine,cards=require(R+'/cards.json'),st=require(R+'/starters.json');const db={};for(const c of cards)db[c.r]=c;E.prep(db);
let seed=5;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};let forced=[];Math.random=()=>forced.length?forced.shift():rnd();
const die=n=>forced.push((n-.5)/6);
const ref=r=>db['ALT_'+r]?'ALT_'+r:r;
function G(o={}){const s=E.newGame({rnd});const H=[o.h0||'CORE_B_AX_01_C',o.h1||'CORE_B_BR_01_C'];const fill=o.fill||{'ALT_CORE_B_AX_04_C':3,'ALT_CORE_B_AX_05_C':3,'ALT_CORE_B_AX_06_C':3,'ALT_CORE_B_AX_07_C':3,'ALT_CORE_B_AX_08_C':3};
  for(const p of[0,1])E.addPlayer(s,p,p?'Bob':'Ana',{hero:ref(H[p]),cards:fill},db,rnd);E.advance(s,db);
  for(const P of s.players){P.deck.push(...P.hand.splice(0));P.mana.forEach(m=>P.deck.push(m.id));P.mana=[]}
  s.day=o.day||2;s.first=0;s.turn=0;s.step='AFTERNOON';s.phase='AFTERNOON';s.passed=[false,false];s.choices=[];s.ready=[false,false];s.noonDay=s.day;s.nt=false;s.tn=1;s.log=[];
  if(o.adv)s.adv.forEach((r,i)=>{r.terr=o.adv[i]||['F','M','W'];r.b=r.terr.slice();r.up=true});else s.adv.forEach(r=>{r.up=true});
  const g={s,put(p,r,z,e,x){const id='c'+(s.nid++);s.cards[id]=Object.assign({id,ref:ref(r),owner:p,boost:0,ex:false,fleeting:false,anchored:false,asleep:false},x||{});if(!db[ref(r)])throw new Error('carte inconnue '+r);const P=s.players[p];if(z==='exp')P.exp[e||'H'].push(id);else if(z==='mana')P.mana.push({id,ex:false});else if(z==='deck')P.deck.unshift(id);else P[z].push(id);return id},
    mana(p,n){for(let i=0;i<n;i++){const id=s.players[p].deck.pop();s.players[p].mana.push({id,ex:false})}return g},
    act(p,a){const e=E.act(s,p,a,db);if(e)g.err=e;else g.err=null;return e},play(p,id,e,m){return g.act(p,{type:'play',id,e:e||'H',m})},ch(t){const c=s.choices[0];if(!c)throw new Error('aucun choix ; journal '+g.log());return g.act(c.p,{type:'choose',target:t})},
    c(id){return s.cards[id]},z(id){for(const[p,P]of s.players.entries()){for(const z of['hand','deck','reserve','lm','discard','limbo'])if((P[z]||[]).includes(id))return p+z;for(const e of['H','C'])if(P.exp[e].includes(id))return p+'exp'+e;if(P.mana.some(m=>m.id===id))return p+'mana'}return'?'},
    free(p){return s.players[p].mana.filter(m=>!m.ex).length},log(n){return s.log.slice(-(n||12)).map(x=>x.m).join(' / ')},pass(p){return g.act(p,{type:'pass'})},st(id){return E.statsOf(s,id,db)},
    // Va jusqu'au prochain après-midi en répondant « rien » / premier choix aux questions
    next(){let n=0;const d=s.day;while((s.day===d||s.step!=='AFTERNOON')&&s.winner==null&&n++<200){const A=globalThis.AlteredAI;let did=false;if(s.choices.length&&s.day===d){const c=s.choices[0];const t=c.opt?null:c.kind==='exp'?'H':c.kind==='option'?c.opts.length-1:c.kind==='yesno'?'no':c.kind==='anyexp'?(c.only?c.only[0]:'0H'):null;if(t===null&&!c.opt){const a=A.next(s,c.p,db);if(E.act(s,c.p,a,db))throw new Error('bloqué '+g.log())}else if(g.ch(t))throw new Error('refus '+g.err+' '+JSON.stringify(c).slice(0,200));continue}
      if(s.day!==d&&s.choices.length)return g;for(const p of[0,1]){if(s.step==='AFTERNOON'&&s.turn===p&&!s.passed[p]){g.pass(p);did=true;break}const a=A.next(s,p,db);if(a){const e=E.act(s,p,a,db);if(e)throw new Error('IA '+e);did=true;break}}if(!did)break}return g}};return g}
const T=[];const t=(n,f)=>T.push([n,f]);const eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw new Error((m||'')+' : attendu '+JSON.stringify(b)+', obtenu '+JSON.stringify(a))};const ok=(a,m)=>{if(!a)throw new Error(m||'faux')};
module.exports={G,t,eq,ok,E,db,cards,die,ref,run(){const re=process.argv[2]&&new RegExp(process.argv[2],'i');let bad=0,n=0;for(const[k,f]of T){if(re&&!re.test(k))continue;n++;forced=[];try{f();if(re)console.log('ok  ',k)}catch(e){bad++;console.log('RATÉ',k,'→',e.message.slice(0,600),/attendu|aucun choix|refus/.test(e.message)?'':(e.stack.split('\n')[1]||'').trim())}}console.log(n+' scénarios, '+bad+' ratés')}};
