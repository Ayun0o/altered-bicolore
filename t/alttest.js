// Les phrases ajoutées aux cartes adverses (Aventure) sont-elles toutes lues par le moteur ?
const fs=require('fs'),R='/home/claude/altered-bicolore/';global.localStorage={getItem:()=>null};
const E=require(R+'js/engine.js')||global.AlteredEngine,eng=global.AlteredEngine||E;const s=fs.readFileSync(R+'js/rogue.js','utf8');
const L=[...s.matchAll(/fx\('[^']*', '[^']*', '([^']*)', '([^']*)'\)/g)].map(m=>m[1]);
for(const x of L)console.log(x,'→',JSON.stringify((eng.missing?eng.missing({r:'X_U_1',t:'CHARACTER',xe:x,x,ee:'',e:'',p:['1','1','1'],c:'3',rc:'3',f:'AX',st:[],ste:[]}):'?')));
