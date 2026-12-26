// Couverture : quelles phrases des cartes le moteur sait appliquer tout seul
require('/home/claude/altered-bicolore/js/engine.js');
const E=globalThis.AlteredEngine;const cards=require('/home/claude/altered-bicolore/cards.json');
const fs=require('fs');const src=fs.readFileSync('/home/claude/altered-bicolore/js/engine.js','utf8');
// récupère TRIG (têtes de déclencheurs)
const TR=[...src.matchAll(/\{ k: '(\w+)', re: (\/.*?\/), who/g)].map(m=>({k:m[1],re:eval(m[2])}));
const KW=/^\[+[a-z][a-z ]*(?: \d+)?\]+(?:,\s*\[+[a-z][a-z ]*(?: \d+)?\]+)*\.?$/i;
const st=require('/home/claude/altered-bicolore/starters.json');const inSt=new Set();for(const s of st){inSt.add(s.hero);Object.keys(s.cards).forEach(r=>inSt.add(r))}
const out=[];const by={};
for(const c of cards){ if(c.y==='U')continue; const T=(c.xe||''); const cls=E.clauses({xe:T}); const bad=[];
  for(let i=0;i<cls.length;i++){const cl=cls[i]; if(/^•/.test(cl)){const b=cl.replace(/^•\s*/,'');if(!E.parseBody(b))bad.push('• '+b);continue}
    const l=cl.toLowerCase().replace(/\.$/,'');
    if(KW.test(cl))continue;
    if(/^(?:((?:\{[jhr]\}\s*)+))?choose (one|two|up to one):?$/i.test(cl))continue;
    let m;
    if((m=cl.match(/^at (noon|dusk|night)\s*[—-]\s*(.*)$/i))){if(!E.parseBody(m[2]))bad.push(cl);continue}
    if((m=cl.replace(/^\{i\}\s*/i,'').match(/^(when[^—-]+?)\s*[—-]\s*(.*)$/i))){const h=m[1].toLowerCase().trim();if(!TR.some(t=>t.re.test(h)))bad.push('[décl.] '+cl);else if(!E.parseBody(m[2]))bad.push(cl);continue}
    if((m=cl.match(/^((?:\{[jhr]\}\s*)+)(.*)$/i))){if(!E.parseBody(m[2]))bad.push(cl);continue}
    if(/^\{d\}\s*:/i.test(cl)){if(!E.parseBody(cl.replace(/^\{d\}\s*:\s*/i,'')))bad.push(cl);continue}
    if(/^\{t\}/i.test(cl)){bad.push('[T] '+cl);continue}
    if(/^(?:i cost|play me for) \{\d+\} less/.test(l)||/^if .+, i cost \{\d+\} less$/.test(l)){bad.push('[coût] '+cl);continue}
    if(c.t==='SPELL'){if(!E.parseBody(cl))bad.push(cl);continue}
    bad.push('[statique] '+cl);
  }
  const ee=(c.ee||'').trim(); if(ee){ if(/^\[\[Completed\]\]/i.test(ee))bad.push('[prouesse] '+ee); else for(const cl of E.clauses({xe:ee})){ let m; if(/^\{d\}\s*:/i.test(cl)){if(!E.parseBody(cl.replace(/^\{d\}\s*:\s*/i,'')))bad.push('[sout] '+cl)} else if((m=cl.replace(/^\{i\}\s*/i,'').match(/^(when[^—-]+?)\s*[—-]\s*(.*)$/i))){const h=m[1].toLowerCase().trim();if(!TR.some(t=>t.re.test(h))||!E.parseBody(m[2]))bad.push('[sout] '+cl)} else bad.push('[sout?] '+cl)} }
  if(bad.length)out.push({r:c.r,n:c.n,s:c.s,t:c.t,y:c.y,st:inSt.has(c.r),bad});
}
const hard=out.filter(o=>o.bad.some(b=>!/^\[(coût|T|prouesse)\]/.test(b)));
console.log('cartes',cards.filter(c=>c.y!=='U').length,'avec au moins une phrase à vérifier',out.length,'dont non coûts',hard.length,'dans les starters',hard.filter(o=>o.st).length);
const uniq={};for(const o of out)for(const b of o.bad){(uniq[b]=uniq[b]||[]).push(o.r+(o.st?'*':''))}
fs.writeFileSync('out/cov.json',JSON.stringify({out,uniq},null,1));
const L=Object.entries(uniq).sort((a,b)=>b[1].length-a[1].length);console.log('phrases différentes',L.length);
for(const [b,r] of L.filter(([b])=>!/^\[(coût|T|prouesse)\]/.test(b)))console.log(r.length+'x',b.slice(0,230),'|',r.slice(0,3).join(' '));
