// Couverture du moteur sur de vraies uniques : node uqcov.js <fichier.jsonl> [n phrases] [liste]
const fs=require('fs'),R='/home/claude/altered-bicolore/';global.localStorage={getItem:()=>'fr'};global.window=undefined;
require(R+'js/engine.js');const E=globalThis.AlteredEngine;const db={};for(const c of require(R+'cards.json'))db[c.r]=c;E.prep(db);
const clean=t=>String(t||'').replace(/\[\]/g,'').replace(/ /g,' ').trim();
const toCard=j=>{const fr=(j.translations&&j.translations['fr-fr'])||j,el=j.elements||{},efr=fr.elements||el;return{r:j.reference,u:true,n:fr.name||j.name,en:j.name,f:j.mainFaction&&j.mainFaction.reference,h:j.mainFaction&&j.mainFaction.reference,s:j.cardSet&&j.cardSet.reference,y:'U',v:'U',t:j.cardType&&j.cardType.reference,st:(fr.cardSubTypes||[]).map(x=>x.name),ste:(j.cardSubTypes||[]).map(x=>x.name),c:String(el.MAIN_COST??''),rc:String(el.RECALL_COST??''),p:[String(el.FOREST_POWER??'0'),String(el.MOUNTAIN_POWER??'0'),String(el.OCEAN_POWER??'0')],x:clean(efr.MAIN_EFFECT),e:clean(efr.ECHO_EFFECT),xe:clean(el.MAIN_EFFECT),ee:clean(el.ECHO_EFFECT)}};
if(require.main===module){const L=fs.readFileSync(process.argv[2],'utf8').trim().split('\n').map(l=>JSON.parse(l));const by={};let bad=0,noen=0,frdiff=0;const typ={};
for(const c of L){typ[c.t]=(typ[c.t]||0)+1;if(!c.xe&&!c.ee)noen++;const m=E.missing(c);if(m.length){bad++;for(const p of m){const k=String(p).replace(/#/g,'');by[k]=(by[k]||0)+1}}
 const P=t=>String(t||'').split(/\s{2,}/).filter(x=>x.trim()).length;if(P(c.x)!==P(c.xe)||P(c.e)!==P(c.ee))frdiff++}
const K=Object.entries(by).sort((a,b)=>b[1]-a[1]);console.log('uniques',L.length,JSON.stringify(typ),'| sans texte',noen,'| avec une phrase non lue',bad,(100*bad/L.length).toFixed(1)+' %','| phrases',K.length,'| nb de paragraphes FR≠EN',frdiff);for(const [k,v] of K.slice(0,+(process.argv[3]||60)))console.log(v+'x',k)}
module.exports={toCard,db,E};
