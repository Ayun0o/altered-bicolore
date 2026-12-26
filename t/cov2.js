require('/home/claude/altered-bicolore/js/engine.js');
const E=globalThis.AlteredEngine;const C=require('/home/claude/altered-bicolore/cards.json').filter(c=>c.y!=='U');
const db={};for(const c of C)db[c.r]=c;E.prep(db);
const st=require('/home/claude/altered-bicolore/starters.json');const inSt=new Set();for(const s of st){inSt.add(s.hero);Object.keys(s.cards).forEach(r=>inSt.add(r))}
let n=0;const u={};for(const c of C){let m;try{m=E.missing(c)}catch(e){m=['ERREUR '+e.message]}if(m.length)n++;for(const x of m)(u[x]=u[x]||[]).push(c.r+(inSt.has(c.r)?'*':''))}
console.log('cartes avec une phrase non automatique :',n,'sur',C.length,'— phrases',Object.keys(u).length);
for(const [k,r] of Object.entries(u).sort((a,b)=>b[1].length-a[1].length))console.log(r.length+'x',k.slice(0,300),'|',r[0].replace('ALT_',''));
