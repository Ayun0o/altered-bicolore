// Montre ce que le moteur comprend de chaque phrase (forme courte)
const R='/home/claude/altered-bicolore';const fs=require('fs');let src=fs.readFileSync(R+'/js/engine.js','utf8').replace("root.AlteredEngine = api;","api._={abil,actsOf,statics,headOf,parseCost,quickBody,bullets,isStat,statOne,parseBody,parseBodyOld,evalCond,countPer,np};root.AlteredEngine = api;");
eval(src);const E=globalThis.AlteredEngine,X=E._;const C=require(R+'/cards.json').filter(c=>c.y!=='U');const db={};for(const c of C)db[c.r]=c;E.prep(db);
const F=f=>{if(!f)return '';if(f.or)return '('+f.or.map(F).join(' OU ')+')';const o=[];const z={exp:'E',lm:'L',reserve:'R',hand:'H'};o.push((f.z||[]).map(x=>z[x]).join('')+(f.ty?':'+f.ty:''));for(const k in f){if(['z','ty'].includes(k)||f[k]===false&&k!=='tok')continue;o.push(k+(f[k]===true?'':'='+(typeof f[k]==='object'?JSON.stringify(f[k]).replace(/"/g,''):f[k])))}return '['+o.join(' ')+']'};
const S=a=>{if(!a)return 'Ø';if(Array.isArray(a))return a.map(S).join(' ; ');const o=Object.assign({},a);const k=o.k;delete o.k;let r=k;
 if(k==='choose'||k==='chooseOpp'||k==='eachChoose'){r=(k==='choose'?'':k+' ')+(o.opt?'?':'')+(o.kind==='flt'||o.f?F(o.f):o.kind+JSON.stringify(Object.fromEntries(Object.entries(o).filter(([q])=>!['kind','act','label','opt','els','f'].includes(q)))).replace(/"/g,''))+'→'+S(o.act);if(o.els)r+=' SINON '+S(o.els);return r}
 if(k==='multi'){return 'multi'+o.n+(o.rep?'rep':'')+(o.min?'min'+o.min:'')+(o.bud?'bud'+JSON.stringify(o.bud).replace(/"/g,''):'')+' '+S(o.a)+(o.fin?' FIN '+S(o.fin):'')}
 if(k==='options'){return (o.ask?'Q(':'opt'+(o.n||'')+(o.per?'per '+o.per+'+'+o.add:'')+(o.rep?'rep':'')+(o.upto?'upto':'')+'(')+(o.ask?S(o.opts[0].acts)+(o.opts[1].acts.length?' | non:'+S(o.opts[1].acts):''):o.opts.map(x=>S(x.acts)).join(' | '))+')'}
 if(k==='if')return 'SI('+o.c+'){'+S(o.t)+'}'+(o.o&&o.o.length?' SINON{'+S(o.o)+'}':'');
 if(k==='dice')return 'dé{'+o.outs.map(x=>x.lo+'-'+x.hi+':'+S(x.acts)).join(' | ')+'}';if(k==='sw'||k==='cum')return k+'{'+o.outs.map(x=>x.lo+'-'+(x.hi||'')+':'+S(x.acts)).join(' | ')+'}';if(k==='ifR')return 'R'+o.lo+'-'+o.hi+'{'+S(o.t)+'}';
 const t=o.then;delete o.then;const ac=o.acts;delete o.acts;const li=o.list;delete o.list;const f=o.f;if(f&&typeof f==='object')delete o.f;const e=o.els;delete o.els;if(o.tok)o.tok=o.tok.n+o.tok.p.join('')+(o.tok.type?'·'+o.tok.type:'');if(o.act){o.act=S(o.act)}
 const p=Object.entries(o).filter(([q,v])=>v!==undefined&&v!==null&&v!==0&&q!=='label').map(([q,v])=>q==='n'||q==='f'||q==='tok'||q==='name'?v:q+'='+(typeof v==='object'?JSON.stringify(v).replace(/"/g,''):v)).join(' ');
 r=k+(p?'<'+p+'>':'')+(f&&typeof f==='object'?F(f):'')+(li?'{'+S(li)+'}':'')+(ac?'{'+S(ac)+'}':'')+(t?' ➜ '+S(t):'')+(e?' SINON '+S(e):'');return r};
module.exports={E,X,S,F,C,db};
if(require.main===module){
 const cov=require('./out/cov.json');const old=new Set(Object.keys(cov.uniq).map(b=>b.replace(/^\[[^\]]+\] /,'')));
 const seen=new Set(),out=[];
 for(const c of C){for(const [sec,t] of [['x',c.xe],['e',c.ee]]){if(!t)continue;for(const A of X.abil(t)){const key=A.t+A.bl.map(b=>'•'+b.t).join('');if(seen.has(key))continue;seen.add(key);
   const isNew=old.has(A.t)||old.has(A.t.replace(/\.$/,''))||[...A.bl].some(b=>old.has('• '+b.t+'.')||old.has('• '+b.t))||(A.k==='txt'&&!A.bl.length&&X.isStat(A));
   let d='';if(A.k==='txt'&&(c.t!=='SPELL'||X.isStat(A))){const l=X.statics(A.t);d='STAT '+(l.length?l.map(x=>{const y=Object.assign({},x);const f=y.f&&typeof y.f==='object'?F(y.f):'';if(f)delete y.f;return JSON.stringify(y).replace(/"/g,'')+f}).join(' '):'mot-clé/ok')}
   else if(A.k==='tap'){const B=X.quickBody(A.b);const C2=X.parseCost(A.cost);d='COÛT '+C2.map(k=>k.k+(k.n||'')+(k.name||'')+(k.acts?S(k.acts):'')).join('+')+' : '+S(A.bl.length?X.bullets(Object.assign({},A,{b:B.t})):X.parseBody(B.t.replace(/\bcreate X \[/i,'create 2 [').replace(/\bthe same number of target\b/i,'up to 2 target').replace(/\bX\b/g,2)))+(B.first?' (premier joueur)':'')+(B.more?' (+'+B.more+')':'')+(B.xtra?JSON.stringify(B.xtra):'')}
   else d=S(X.actsOf(A));
   out.push({isNew,k:A.k,t:key,d,r:c.r})}}}
 fs.writeFileSync('/home/claude/t/out/dump.json',JSON.stringify(out));console.log('phrases',out.length,'nouvelles',out.filter(o=>o.isNew).length);
}
