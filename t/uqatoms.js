// Petits morceaux distincts des uniques : déclencheurs, conditions, effets. node uqatoms.js <trig|cond|fx> <début> <n>
const fs=require('fs');const {E}=require('./uqcov.js');const L=fs.readFileSync('uqall.jsonl','utf8').trim().split('\n').map(l=>JSON.parse(l));
const sp=t=>String(t||'').replace(/#/g,'').split(/\s{2,}(?!•)/).map(x=>x.trim()).filter(Boolean);
const shape=t=>t.replace(/\{\d\}/g,'{N}').replace(/\b\d\b/g,'N').replace(/\b(one|two|three|four|five|six|seven|eight|nine)\b/gi,'N').replace(/\{[VMO]\}/g,'{V}').replace(/\[\[(Fleeting|Anchored|Asleep|Boosted)\]\]/g,'[[S]]').replace(/\[(Ordis Recruit|Brassbug|Mana Moth|Woollyback|Booda|Maw)[^\]]*\] \w+ token/g,'[TOK]').replace(/\b(Robot|Animal|Soldier|Plant|Mage|Engineer|Artist|Bureaucrat|Citizen|Spirit|Deity|Adventurer|Messenger|Noble|Companion|Apprentice|Trainer|Scholar|Fairy|Dragon|Elemental|Illusion|Construction|Gear)s?\b/g,'TYPE').replace(/\ban TYPE\b/g,'a TYPE');
const W=process.argv[2],S={};const add=(k,t,c)=>{k=shape(k);(S[k]=S[k]||{n:0,t}).n++};
const cut=t=>{ // retire déclencheur, puis conditions, puis « vous pouvez payer… : »
  let m;t=t.replace(/^(?:\{[JHRTDI]\}\s*)+(?::\s*)?/,'');if((m=t.match(/^((?:When|At|After|If)[^—]*?)\s—\s(.*)$/))){if(W==='trig')add(m[1],m[1]);t=m[2]}
  for(let k=0;k<4;k++){if((m=t.match(/^(If|Unless) (.+?)(?:: |, )(.*)$/))&&!/^If (I|you|it) would/.test(t)){if(W==='cond')add(m[1]+' '+m[2],m[1]+' '+m[2]);t=m[3]}else if((m=t.match(/^(.+?\. )(If you do: |Otherwise, |If it does, |If .+?: )(.*)$/))){if(W==='fx')add(m[1].trim(),m[1].trim());if(W==='cond'&&!/^(If you do|Otherwise)/.test(m[2]))add(m[2],m[2]);t=m[3]}else break}
  if(W==='fx')add(t,t)};
for(const c of L)for(const s of['xe','ee'])for(const p of sp(c[s]))cut(p);
const K=Object.values(S).sort((a,b)=>b.n-a.n);const a=+process.argv[3]||0,n=+process.argv[4]||60;console.log(W,'distincts',K.length);
const short=o=>JSON.stringify(o).replace(/"(\w+)":/g,'$1:').replace(/"/g,"'").replace(/kind:'flt',/g,'').replace(/null/g,'∅').replace(/,label:'[^']*'/g,'').replace(/,opt:true/g,',opt').replace(/,notSelf:false|,max:∅|,opt:false/g,'');
for(const x of K.slice(a,a+n))if(W!=='fx')console.log(x.n+'× '+x.t);else{const r=E.reading({r:'ZZ',t:'CHARACTER',xe:'{J} '+x.t[0].toUpperCase()+x.t.slice(1),ee:'',x:'',e:'',c:'1',rc:'1',p:['1','1','1'],ste:[]});const q=r.map(S=>S.a.map(a=>a.y?short(a.y):'∅').join(' ; ')+(S.st.length?' ST '+short(S.st):'')).filter(Boolean).join(' ');console.log(x.n+'× '+x.t+' ⇒ '+q.slice(0,360))}
