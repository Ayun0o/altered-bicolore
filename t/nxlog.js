// Toutes les formes « prochaine carte » lues sur les cartes : ce que dit le journal
const {G,db,E,cards}=require('./scn.js');const fs=require('fs');const out={};
const U=fs.readFileSync('uqall.jsonl','utf8').trim().split('\n').slice(0,6000).map(JSON.parse);
const seen=new Set();let k=0;
for(const c of cards.concat(U)){for(const src of [c.xe||'',c.ee||''])for(const p of src.split('  ')){if(!/next (?:non-)?\S.* you play|next \w+ you play/i.test(p))continue;const m=p.replace(/#/g,'').match(/(pay \{\d+\} less for the next .+|the next .+? you play .+|reduce the cost .+|your next .+)$/i);if(!m)continue;const q=m[1].replace(/\s*\(.*$/,'');if(seen.has(q))continue;seen.add(q);
 const r='NX'+(++k);db[r]={r,u:true,y:'U',v:'U',t:'CHARACTER',f:'AX',h:'AX',n:'Essai',en:'Essai',c:'1',rc:'1',p:['1','1','1'],st:['Aventurier'],ste:['Adventurer'],xe:'{J} '+q[0].toUpperCase()+q.slice(1),x:'',ee:'',e:''};
 let g;try{g=G().mana(0,8);const a=g.put(0,r,'hand');g.play(0,a);const l=g.s.log.map(x=>x.m).filter(x=>/^→/.test(x)).join(' / ');(out[l||('RIEN '+(g.err||''))]=out[l||('RIEN '+(g.err||''))]||[]).push(q)}catch(e){(out['ERR '+e.message]=out['ERR '+e.message]||[]).push(q)}}}
for(const l in out)console.log(out[l].length,l,'\n     ',out[l].slice(0,3).join('\n      '));
