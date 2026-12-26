// Chaque condition des uniques (et des cartes normales), recalculée à part et comparée au moteur sur des tables tirées au hasard
const fs=require('fs');const {G,E,db,cards}=require('./scn.js');const src=fs.readFileSync('uqall.jsonl','utf8').trim().split('\n').map(l=>JSON.parse(l)).concat(cards);
let seed=+(process.argv[3]||11);const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};Math.random=rnd;const pick=a=>a[Math.floor(rnd()*a.length)],R=n=>Math.floor(rnd()*n);
const num=v=>parseInt(String(v??'').replace(/#/g,''),10)||0;const NW={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};const nw=x=>NW[String(x).toLowerCase()]||+x;
// Toutes les conditions telles qu'écrites
const C={};for(const c of src)for(const t of[c.xe,c.ee])for(const m of String(t||'').replace(/#/g,'').replace(/\u00a0/g,' ').replace(/ — .*?(?=  |$)/g,x=>x).matchAll(/(?:^|[ —:.] ?)(If|Unless|if|unless) ((?:(?!: |, )[^.])+)(?=: |, |\.|$)/g)){const k=m[2].replace(/^(?:it|you) (?:do|does|did|don't)$/,'').trim();if(k)C[k]=(C[k]||0)+1}
// Cartes neutres pour remplir : aucun effet permanent ni déclencheur
const quiet=cards.filter(c=>c.y!=='U'&&c.t!=='HERO'&&!/TOKEN|FOIL/.test(c.t)&&!E.missing(c).length).filter(c=>{const r=E.reading(c);return r.every(S=>!S.st.length&&!S.a.some(a=>a.k==='when'||a.k==='tap'))&&!/\[Gigantic\]|\[\[Gigantic/.test(c.xe||'')});
const Q=f=>quiet.filter(f).map(c=>c.r);const CH=Q(c=>c.t==='CHARACTER'),SP=Q(c=>c.t==='SPELL'),LM=cards.filter(c=>c.y!=='U'&&c.t==='LANDMARK_PERMANENT').map(c=>c.r),EP=cards.filter(c=>c.t==='EXPEDITION_PERMANENT').filter(c=>{const r=E.reading(c);return !r.some(S=>S.st.length)&&!r[0].a.some(a=>a.k==='when')}).map(c=>c.r),FE=cards.filter(c=>(c.ste||[]).includes('Feat')).map(c=>c.r);
const lmQ=cards.filter(c=>/PERMANENT/.test(c.t)&&!/EXPED/.test(c.t)).filter(c=>{const r=E.reading(c);return !r.some(S=>S.st.length)&&!r[0].a.some(a=>a.k==='when')}).map(c=>c.r);
const AN=Q(c=>c.t==='CHARACTER'&&(c.ste||[]).includes('Animal')),PL=Q(c=>c.t==='CHARACTER'&&(c.ste||[]).includes('Plant')),Z0=Q(c=>c.t==='CHARACTER'&&c.p.some(v=>num(v)===0));
// Références : s = état, me = ma carte ; p = 0
const D=(s,id)=>s.cards[id].tok?{t:'CHARACTER',ste:[s.cards[id].tok.type],p:s.cards[id].tok.p.map(String),xe:'',ee:''}:db[s.cards[id].ref]||{t:'LANDMARK_PERMANENT',ste:[],p:['0','0','0'],xe:'',ee:''};
const H={isC:(s,id)=>/CHARACTER/.test(D(s,id).t),isP:(s,id)=>/PERMANENT/.test(D(s,id).t),sub:(s,id,x)=>(D(s,id).ste||[]).some(y=>String(y).toLowerCase()===x.toLowerCase()),
 ex:(s,p,e)=>s.players[p].exp[e],all:(s,p)=>s.players[p].exp.H.concat(s.players[p].exp.C),chars:(s,p)=>H.all(s,p).filter(i=>H.isC(s,i)),perms:(s,p)=>s.players[p].lm.concat(H.all(s,p).filter(i=>H.isP(s,i))),
 ab:(s,id,k)=>new RegExp('\\{'+k+'\\}','i').test((D(s,id).ee||'')+(k==='D'?'':' '+(D(s,id).xe||''))),ter:(s,p,e)=>s.adv[s.players[p].pos[e]].terr,beh:(s,p,e)=>e==='H'?s.players[p].pos.H-s.players[1-p].pos.H:s.players[1-p].pos.C-s.players[p].pos.C,z:(s,id)=>D(s,id).p.filter(v=>num(v)===0).length};
const TR={V:'F',M:'M',O:'W'};const S1=[
 [/^you control (one|two|three|four|five|six) or more (\w+?)s$/,(s,me,m)=>{const n=nw(m[1]),w=m[2];if(w==='Landmark')return s.players[0].lm.length>=n;if(w==='Permanent')return H.perms(s,0).length>=n;if(w==='Character')return H.chars(s,0).length>=n;return H.all(s,0).concat(s.players[0].lm).filter(i=>H.sub(s,i,w)).length>=n}],
 [/^you control (one|two|three) or more \[\[Boosted\]\] Characters$/,(s,me,m)=>H.chars(s,0).filter(i=>s.cards[i].boost>0).length>=nw(m[1])],
 [/^you control (one|two|three) or more (\w+?)s other than me$/,(s,me,m)=>H.all(s,0).concat(s.players[0].lm).filter(i=>i!==me&&(m[2]==='Character'?H.isC(s,i):H.sub(s,i,m[2]))).length>=nw(m[1])],
 [/^you control an? (token|Feat|Landmark|Permanent|Robot|Animal|Plant|Spirit|Mage|Artist|Bureaucrat|Engineer|Soldier|Construction|Gear|Illusion|Companion)$/,(s,me,m)=>m[1]==='token'?H.all(s,0).concat(s.players[0].lm).some(i=>s.cards[i].tok||s.cards[i].lmt||/^__/.test(s.cards[i].ref||'')):m[1]==='Landmark'?s.players[0].lm.length>0:m[1]==='Permanent'?H.perms(s,0).length>0:H.all(s,0).concat(s.players[0].lm).some(i=>H.sub(s,i,m[1]))],
 [/^you control no (Feats|Permanents)$/,(s,me,m)=>m[1]==='Feats'?!H.perms(s,0).some(i=>H.sub(s,i,'Feat')):!H.perms(s,0).length],
 [/^you control a \[\[Completed\]\] Feat$/,(s)=>H.perms(s,0).some(i=>H.sub(s,i,'Feat')&&s.cards[i].completed)],
 [/^you control a \[\[Fleeting\]\] Character$/,(s)=>H.chars(s,0).some(i=>s.cards[i].fleeting)],
 [/^you control a \[\[Boosted\]\] Character other than me$/,(s,me)=>H.chars(s,0).some(i=>i!==me&&s.cards[i].boost>0)],
 [/^I'm the only Character in my Expedition$/,(s,me)=>H.ex(s,0,'H').filter(i=>H.isC(s,i)).length===1],
 [/^my Expedition is (behind|ahead|tied)$/,(s,me,m)=>{const b=H.beh(s,0,'H');return m[1]==='behind'?b<0:m[1]==='ahead'?b>0:b===0}],
 [/^your (Hero|Companion) Expedition is (behind|ahead)$/,(s,me,m)=>{const b=H.beh(s,0,m[1][0]==='H'?'H':'C');return m[2]==='behind'?b<0:b>0}],
 [/^both of your Expeditions are behind or tied$/,(s)=>H.beh(s,0,'H')<=0&&H.beh(s,0,'C')<=0],
 [/^there's a Character in each of your Expeditions$/,(s)=>['H','C'].every(e=>H.ex(s,0,e).some(i=>H.isC(s,i)))],
 [/^there's a Character other than me in each of your Expeditions$/,(s,me)=>['H','C'].every(e=>H.ex(s,0,e).some(i=>i!==me&&H.isC(s,i)))],
 [/^your Reserve is empty$/,(s)=>!s.players[0].reserve.length],[/^your hand is empty$/,(s)=>!s.players[0].hand.length],
 [/^there's a card in your Landmarks$/,(s)=>s.players[0].lm.length>0],
 [/^there are (one|two|three|four|five|six|seven) or more cards in your (Landmarks|Reserve|discard pile|hand)$/,(s,me,m)=>s.players[0][{Landmarks:'lm',Reserve:'reserve','discard pile':'discard',hand:'hand'}[m[2]]].length>=nw(m[1])],
 [/^there(?:'s| are) at most (one|two|three|four|five|six) cards? in your (Landmarks|Reserve|discard pile|hand)$/,(s,me,m)=>s.players[0][{Landmarks:'lm',Reserve:'reserve','discard pile':'discard',hand:'hand'}[m[2]]].length<=nw(m[1])],
 [/^you have (one|two|three|four) or more cards in (Reserve|hand)$/,(s,me,m)=>s.players[0][m[2].toLowerCase()].length>=nw(m[1])],
 [/^you have (\w+) or more Mana Orbs$/,(s,me,m)=>s.players[0].mana.length>=nw(m[1])],[/^you have at most (\w+) Mana Orbs$/,(s,me,m)=>s.players[0].mana.length<=nw(m[1])],
 [/^I'm in \{([VMO])\}$/,(s,me,m)=>H.ter(s,0,'H').includes(TR[m[1]])],
 [/^(?:I'm|my Expedition is) \[In Contact\]$/,(s)=>['H','C'].some(e=>s.players[1].pos[e]===s.players[0].pos.H)],
 [/^I'm in a single-terrain region$/,(s)=>H.ter(s,0,'H').length===1],
 [/^I'm in an (?:\[\[)?Ascended(?:\]\])? Expedition$/,(s)=>!!(s.players[0].asc||{}).H],
 [/^one or more of your Expeditions is (?:\[\[)?Ascended(?:\]\])?$/,(s)=>{const a=s.players[0].asc||{};return !!(a.H||a.C)}],
 [/^both of your Expeditions are (?:\[\[)?Ascended(?:\]\])?$/,(s)=>{const a=s.players[0].asc||{};return !!(a.H&&a.C)}],
 [/^none of your Expeditions are (?:\[\[)?Ascended(?:\]\])?$/,(s)=>{const a=s.players[0].asc||{};return !(a.H||a.C)}],
 [/^I'm facing a Character$/,(s)=>H.ex(s,1,'H').some(i=>H.isC(s,i))],[/^I'm facing zero or one Character$/,(s)=>H.ex(s,1,'H').filter(i=>H.isC(s,i)).length<=1],
 [/^I'm facing an Expedition in \{([VMO])\}$/,(s,me,m)=>H.ter(s,1,'H').includes(TR[m[1]])],
 [/^I have (\d+) or more boosts$/,(s,me,m)=>s.cards[me].boost>=+m[1]],[/^I'm (not )?\[\[Fleeting\]\]$/,(s,me,m)=>!!s.cards[me].fleeting!==!!m[1]],
 [/^an opponent's (hand|Reserve) contains more cards than yours$/,(s,me,m)=>s.players[1][m[1].toLowerCase()].length>s.players[0][m[1].toLowerCase()].length],
 [/^you have less cards in Reserve than target opponent$/,(s)=>s.players[0].reserve.length<s.players[1].reserve.length],
 [/^you are first player$/,(s)=>s.first===0],[/^an opponent is first player$/,(s)=>s.first===1],
 [/^there are (\w+) or more base statistics of 0 among Characters you control$/,(s,me,m)=>H.chars(s,0).reduce((a,i)=>a+H.z(s,i),0)>=nw(m[1])],
 [/^there are (\w+) or more base statistics of 0 among Characters you control and in your Reserve$/,(s,me,m)=>H.chars(s,0).concat(s.players[0].reserve.filter(i=>H.isC(s,i))).reduce((a,i)=>a+H.z(s,i),0)>=nw(m[1])],
 [/^there are (\d+) or more boosts among Characters you control and in your Reserve$/,(s,me,m)=>H.chars(s,0).concat(s.players[0].reserve.filter(i=>H.isC(s,i))).reduce((a,i)=>a+s.cards[i].boost,0)>=+m[1]],
 [/^there are two or more exhausted cards in Reserve$/,(s)=>s.players[0].reserve.concat(s.players[1].reserve).filter(i=>s.cards[i].ex).length>=2],[/^there's an exhausted card in Reserve$/,(s)=>s.players[0].reserve.concat(s.players[1].reserve).some(i=>s.cards[i].ex)],
 [/^there's an exhausted card in your Reserve or you control an exhausted Permanent$/,(s)=>s.players[0].reserve.some(i=>s.cards[i].ex)||H.perms(s,0).some(i=>s.cards[i].ex)],
 [/^there's a Spell in your Reserve$/,(s)=>s.players[0].reserve.some(i=>D(s,i).t==='SPELL')],[/^there's an? (Animal|Robot|Plant|Permanent|Character) in your Reserve$/,(s,me,m)=>s.players[0].reserve.some(i=>m[1]==='Permanent'?H.isP(s,i):m[1]==='Character'?H.isC(s,i):H.sub(s,i,m[1]))],
 [/^there's a Spell with Reserve Cost \{(\d)\} or more in your Reserve$/,(s,me,m)=>s.players[0].reserve.some(i=>D(s,i).t==='SPELL'&&num(D(s,i).rc)>=+m[1])],
 [/^there's an Animal other than me in your Expeditions or your Reserve$/,(s,me)=>H.all(s,0).concat(s.players[0].reserve).some(i=>i!==me&&H.sub(s,i,'Animal'))],
 [/^a card other than me in your Expeditions or your Reserve has a \{D\} ability$/,(s,me)=>H.all(s,0).concat(s.players[0].reserve).some(i=>i!==me&&H.ab(s,i,'D'))],
 [/^there's a card with no \{D\} ability in your Reserve$/,(s)=>s.players[0].reserve.some(i=>!H.ab(s,i,'D'))],
 [/^(?:three|(\w+)) or more single-terrain regions are visible$/,(s,me,m)=>s.adv.filter(r=>r.up&&r.terr.length===1).length>=nw(m[1]||'three')],
 [/^an opponent controls three Characters or more$/,(s)=>H.chars(s,1).length>=3],[/^an opponent controls an? (Animal|Robot|Plant)$/,(s,me,m)=>H.all(s,1).concat(s.players[1].lm).some(i=>H.sub(s,i,m[1]))],
];
S1.push(
 [/^you have less than (\w+) Mana Orbs$/,(s,me,m)=>s.players[0].mana.length<nw(m[1])],
 [/^there are no Characters in the Expedition facing me$/,(s)=>!H.ex(s,1,'H').some(i=>H.isC(s,i))],
 [/^I have no boosts$/,(s,me)=>!s.cards[me].boost],[/^I'm \[\[Boosted\]\]$/,(s,me)=>s.cards[me].boost>0],[/^I have (\w+) boosts? or less$/,(s,me,m)=>s.cards[me].boost<=nw(m[1])],
 [/^(\w+) or more cards are in your (Landmarks|Reserve|discard pile|hand)$/,(s,me,m)=>s.players[0][{Landmarks:'lm',Reserve:'reserve','discard pile':'discard',hand:'hand'}[m[2]]].length>=nw(m[1])],
 [/^(\w+) cards or more are in your (Landmarks|Reserve|discard pile|hand)$/,(s,me,m)=>s.players[0][{Landmarks:'lm',Reserve:'reserve','discard pile':'discard',hand:'hand'}[m[2]]].length>=nw(m[1])],
 [/^you're first player$/,(s)=>s.first===0],[/^you are the first player$/,(s)=>s.first===0],[/^your opponent is first player$/,(s)=>s.first===1],
 [/^you control (\w+) or more other (\w+?)s$/,(s,me,m)=>H.all(s,0).concat(s.players[0].lm).filter(i=>i!==me&&(m[2]==='Character'?H.isC(s,i):H.sub(s,i,m[2]))).length>=nw(m[1])],
 [/^you control another (\w+)$/,(s,me,m)=>H.all(s,0).concat(s.players[0].lm).filter(i=>i!==me&&(m[1]==='Character'?H.isC(s,i):H.sub(s,i,m[1]))).length>=1],
 [/^there's another Character in each of your Expeditions$/,(s,me)=>['H','C'].every(e=>H.ex(s,0,e).some(i=>i!==me&&H.isC(s,i)))],
 [/^your Reserve isn't empty$/,(s)=>s.players[0].reserve.length>0],[/^another player's Expedition is in my region$/,(s)=>['H','C'].some(e=>s.players[1].pos[e]===s.players[0].pos.H)],
 [/^you control an? (\w+)$/,(s,me,m)=>H.all(s,0).concat(s.players[0].lm).some(i=>m[1]==='Character'?H.isC(s,i):H.sub(s,i,m[1]))],
 [/^you control (?:an? )?\[?\[?(Fleeting|Anchored|Asleep|Boosted)\]?\]? Character$/,(s,me,m)=>H.chars(s,0).some(i=>m[1]==='Boosted'?s.cards[i].boost>0:s.cards[i][m[1].toLowerCase()])],
 [/^you control an exhausted Permanent$/,(s)=>H.perms(s,0).some(i=>s.cards[i].ex)],[/^there's an exhausted card in your Reserve$/,(s)=>s.players[0].reserve.some(i=>s.cards[i].ex)],
 [/^there are no tokens in your Landmarks$/,(s)=>!s.players[0].lm.some(i=>s.cards[i].tok)],
 [/^I'm facing only one Character$/,(s)=>H.ex(s,1,'H').filter(i=>H.isC(s,i)).length===1],
 [/^an opponent controls (\w+) or more Characters$/,(s,me,m)=>H.chars(s,1).length>=nw(m[1])],
 [/^you control an? \[\[(Anchored|Asleep|Fleeting)\]\] Character$/,(s,me,m)=>H.chars(s,0).some(i=>s.cards[i][m[1].toLowerCase()])],
 [/^(?:one or more|at least one|any) of your Expeditions (?:is|are) \[In Contact\]$/,(s)=>['H','C'].some(a=>['H','C'].some(b=>s.players[0].pos[a]===s.players[1].pos[b]))],
 [/^each of your Expeditions is \[In Contact\]$/,(s)=>['H','C'].every(a=>['H','C'].some(b=>s.players[0].pos[a]===s.players[1].pos[b]))],
 [/^you have (\w+) or more base statistics of 0 among Characters you control$/,(s,me,m)=>H.chars(s,0).reduce((a,i)=>a+H.z(s,i),0)>=nw(m[1])],
 [/^you have (\w+) or more cards in your (Reserve|hand|Landmarks)$/,(s,me,m)=>s.players[0][{Landmarks:'lm',Reserve:'reserve',hand:'hand'}[m[2]]].length>=nw(m[1])],
 [/^there are (\w+) or more Mana Orbs in your Mana zone$/,(s,me,m)=>s.players[0].mana.length>=nw(m[1])],
 [/^one of your Expeditions is (?:\[\[)?Ascended(?:\]\])?$/,(s)=>{const a=s.players[0].asc||{};return !!(a.H||a.C)}],[/^my Expedition is (?:\[\[)?Ascended(?:\]\])?$/,(s)=>!!(s.players[0].asc||{}).H],
 [/^neither of my Expeditions is in \{([VMO])\}$/,(s,me,m)=>!['H','C'].some(e=>H.ter(s,0,e).includes(TR[m[1]]))]);
const N=+(process.argv[2]||160);let tested=0,ok=0;const skip=[];const badL=[];
for(const [k,n] of Object.entries(C).sort((a,b)=>b[1]-a[1])){let ref=null,mm=null;for(const [re,f] of S1){const m=k.match(re);if(m){ref=f;mm=m;break}}if(!ref){skip.push(n+'× '+k);continue}
  const r='CTX';db[r]={r,u:true,y:'U',v:'U',t:'CHARACTER',f:'AX',h:'AX',n:'Testeur',en:'Tester',c:'1',rc:'1',p:['1','0','2'],st:['Aventurier'],ste:['Adventurer'],xe:'{J} If '+k+': Draw a card.',x:'',ee:'',e:''};if(E.missing(db[r]).length){skip.push('NON LUE '+n+'× '+k);continue}
  let T=0,F=0,bad=0,ex='';for(let i=0;i<N;i++){const g=G({day:2,adv:Array.from({length:8},()=>pick([['F'],['M'],['W'],['F','M'],['M','W'],['F','W'],['F','M','W']]))}),s=g.s;const few=rnd()<.5;
    g.mana(0,1+R(12));for(const p of[0,1]){for(let j=R(few?2:4);j>0;j--)g.put(p,pick([pick(CH),pick(SP),pick(lmQ)]),'hand');for(let j=R(few?2:4);j>0;j--)g.put(p,pick([pick(CH),pick(SP),pick(lmQ),pick(AN),pick(PL)]),'reserve',null,{ex:rnd()<.35,boost:rnd()<.3?1+R(3):0});for(let j=R(few?2:4);j>0;j--)g.put(p,pick(rnd()<.3?FE:lmQ),'lm',null,{ex:rnd()<.3,completed:rnd()<.5});
      for(const e of['H','C'])for(let j=R(few?2:3);j>0;j--)g.put(p,rnd()<.12?pick(EP):pick([pick(CH),pick(AN),pick(PL),pick(Z0)]),'exp',e,{boost:rnd()<.4?1+R(4):0,fleeting:rnd()<.2,ex:rnd()<.2,anchored:rnd()<.12,asleep:rnd()<.12});for(let j=R(8);j>0;j--)g.put(p,pick(CH),'discard');s.players[p].pos={H:R(7),C:1+R(7)};s.players[p].asc={H:rnd()<.3,C:rnd()<.3}}
    s.first=rnd()<.5?0:1;s.adv.forEach(x=>{x.up=rnd()<.8});for(const p of[0,1])for(const e of['H','C'])s.adv[s.players[p].pos[e]].up=true;
    if(rnd()<.35)try{const q=g.put(0,'CORE_B_OR_04_C','hand');void q;s.players[0].hand.pop()&&delete s.cards[q]}catch(e){}
    const from=rnd()<.4?'reserve':'hand';const me=g.put(0,r,from);const w=[0,1].map(()=>g.put(0,CH[0],'deck'));const dk=s.players[0].deck.length;const er=g.play(0,me);if(er)continue;const got=s.players[0].deck.length<dk;
    // le tirage a changé la main : on la remet comme avant pour la référence
    if(got){const id=s.players[0].hand.pop();s.players[0].deck.unshift(id)}
    const want=!!ref(s,me,mm);want?T++:F++;if(want!==got){bad++;if(!ex)ex='attendu '+want+' obtenu '+got+' | exp '+JSON.stringify(s.players.map(P=>['H','C'].map(e=>P.exp[e].map(i=>(D(s,i).en||s.cards[i].ref)+(s.cards[i].boost?'+'+s.cards[i].boost:'')))))+' rés '+s.players[0].reserve.map(i=>D(s,i).en+(s.cards[i].ex?'(ép)':''))+' lm '+s.players[0].lm.map(i=>D(s,i).en)+' pos '+JSON.stringify(s.players.map(P=>P.pos))+' '+s.log.slice(-3).map(x=>x.m).join(' / ')}void w}
  tested++;if(bad)badL.push([bad,k,ex]);else ok++;if(!T||!F)console.log('jamais '+(T?'faux':'vrai')+' : '+k)}
console.log('conditions vérifiées',tested,'justes',ok);for(const b of badL)console.log('DIFFÉRENTE',b[0]+'×',b[1],'\n    ',b[2].slice(0,700));console.log('pas vérifiées ici',skip.length);for(const x of skip.filter(x=>!/I was |^NON LUE.* — /.test(x)).slice(0,170))console.log('  ',x)
