// États de partie préparés pour photographier l'interface
const {G,db,die}=require('./scn.js');const fs=require('fs');const O={};const fill=(g,n=5)=>{for(const p of[0,1]){for(let i=0;i<n;i++)g.put(p,['CORE_B_AX_04_C','CORE_B_BR_10_C','CORE_B_LY_06_C','CORE_B_BR_21_C','CORE_B_AX_15_C'][i%5],'hand')}return g};
const base=(o)=>{const g=fill(G(Object.assign({h0:'CORE_B_AX_01_C',h1:'CORE_B_BR_03_C',day:4},o||{})).mana(0,6).mana(1,6),4);g.put(0,'CORE_B_BR_10_C','exp','H',{boost:1});g.put(0,'CORE_B_AX_09_C','exp','C');g.put(1,'CORE_B_BR_21_C','exp','H');g.put(1,'CORE_B_LY_06_C','exp','C',{boost:2,anchored:true});g.put(0,'CORE_B_BR_05_C','reserve');g.put(1,'CORE_B_AX_06_C','reserve');g.put(1,'CORE_B_AX_15_C','reserve');g.put(0,'CORE_B_AX_26_C','lm',null,{ctr:{kelon:2}});g.s.players[0].pos={H:2,C:6};g.s.players[1].pos={H:1,C:5};return g};
let g;const save=(k)=>{O[k]={s:JSON.stringify(g.s),log:g.log(3)}};
g=base();save('tour');
g=base();{const a=g.put(0,'CORE_B_AX_15_C','hand');g.play(0,a,'H')}save('sabotage');
g=base();{const a=g.put(0,'CORE_B_BR_26_C','hand');g.play(0,a)}save('boost');
g=base();{const a=g.put(0,'CYCLONE_A_MU_79_C','hand');g.play(0,a)}save('puces');
g=base();{const a=g.put(0,'CORE_B_YZ_23_R1','hand');g.mana(0,3);const b=g.put(0,'DUSTER_B_YZ_100_C','hand');g.play(0,b)}save('jeton');
g=base();g.mana(0,3);{for(const r of['CORE_B_BR_21_C','CORE_B_AX_29_C','CORE_B_BR_10_C','CORE_B_BR_26_C'])g.put(1,r,'deck');const a=g.put(0,'DUSTER_B_LY_100_C','hand');g.play(0,a)}save('pick4');
g=base();g.mana(0,3);{for(const r of['EOLE_B_MU_111_C','EOLE_B_MU_112_C','EOLE_B_MU_113_C','CORE_B_BR_10_C','CORE_B_BR_26_C'])try{g.put(0,r,'deck')}catch(e){}const a=g.put(0,'EOLE_B_MU_119_C','hand');g.play(0,a)}save('pick5');
g=base();{g.put(0,'BISE_B_AX_54_C','hand')}save('modes');
g=base({h0:'FUGUE_B_AX_130_C'});{g.s.players[0].reserve=[];const id='c'+(g.s.nid++);g.s.cards[id]={id,ref:'SIG_AX',owner:0,boost:0,ex:false};g.s.players[0].reserve.push(id);const id2='c'+(g.s.nid++);g.s.cards[id2]={id:id2,ref:'SIG_YZ',owner:0,boost:3,ex:false};g.s.players[0].exp.H.push(id2);g.s.cards[g.s.players[0].hero].ctr={scrap:3}}save('signature');
g=base({h0:'EOLE_B_LY_105_C'});{g.c(g.s.players[0].hero).ctr={luck:2};die(3);g.act(0,{type:'heroT'})}save('de');
g=base();{const a=g.put(0,'CYCLONE_B_BR_67_C','hand');g.play(0,a,'C')}save('ruee');
g=base();{const a=g.put(0,'EOLE_B_MU_118_C','hand');g.play(0,a)}save('deuxtemps');
g=base();{const x=g.put(0,'BISE_B_AX_54_R1','hand');g.mana(0,2);g.play(0,x,'C');g.ch(g.s.players[0].exp.H[0])}save('plusieurs');
g=base();{g.s.players[0].hand=[];for(let i=0;i<9;i++)g.put(0,'CORE_B_AX_04_C','hand');const a=g.put(0,'ALIZE_B_LY_39_C','hand');g.play(0,a)}save('reserve');
fs.writeFileSync('out/states.json',JSON.stringify(O));for(const k in O){const s=JSON.parse(O[k].s);console.log(k,'|',s.choices.length?s.choices[0].kind+' '+(s.choices[0].label||''):'—','|',O[k].log.slice(0,160))}
