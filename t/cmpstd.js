// Les cartes normales sont-elles lues exactement comme avant ? (moteur sans / avec les tournures des uniques)
const {execSync}=require('child_process');const fs=require('fs');
if(process.argv[2]==='dump'){require(process.argv[3]);const E=globalThis.AlteredEngine,db={},C=require('/home/claude/altered-bicolore/cards.json');for(const c of C)db[c.r]=c;E.prep(db);const o={};for(const c of C)o[c.r]=JSON.stringify(E.reading(c));fs.writeFileSync(process.argv[4],JSON.stringify(o));process.exit()}
execSync('NOUQ=1 python3 eng/build.py');execSync('python3 eng/build.py');execSync('node cmpstd.js dump /tmp/engine_nouq.js /tmp/r0.json');execSync('node cmpstd.js dump /home/claude/altered-bicolore/js/engine.js /tmp/r1.json');
const a=JSON.parse(fs.readFileSync('/tmp/r0.json')),b=JSON.parse(fs.readFileSync('/tmp/r1.json'));let n=0;const db={};for(const c of require('/home/claude/altered-bicolore/cards.json'))db[c.r]=c;
for(const k in a)if(a[k]!==b[k]){n++;if(n<=+(process.argv[2]||12))console.log(k,db[k].en,'\n  ',db[k].xe,'|',db[k].ee,'\n   AVANT',a[k].slice(0,900),'\n   APRÈS',b[k].slice(0,900))}console.log('cartes lues autrement',n)
