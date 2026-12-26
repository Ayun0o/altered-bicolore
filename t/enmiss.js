// Textes français de l'interface sans traduction anglaise : node enmiss.js
const fs=require('fs'),R='/home/claude/altered-bicolore/';
let src=fs.readFileSync(R+'js/i18n.js','utf8');const i=src.indexOf('var ORIG=new WeakMap()'),h=src.indexOf('(function');
const code=src.slice(0,i)+';return tr;})();';
global.localStorage={getItem:()=>'en'};global.window=global;global.document={};
let body=code.replace(/^[\s\S]*?\(function\s*\(\)\s*\{/,'(function(){');const tr=eval(body);
const FRW=/[àâçéèêëîïôûùœÀÉÈ]|\b(le|la|les|des|une?|du|ton|ta|tes|son|sa|ses|et|ou|est|sont|pas|pour|avec|dans|sur|qui|que|ce|cette|carte|joueur|partie|deck de|il|elle|tu)\b/i;
const out=new Set();
for(const f of ['js/play.js','js/cloud.js','js/sync.js','js/net.js','js/dlg.js']){const s=fs.readFileSync(R+f,'utf8').replace(/^\s*\/\/.*$/gm,'').replace(/\s\/\/ .*$/gm,'').replace(/\/\*[\s\S]*?\*\//g,'');
  const re=/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;let m;while(m=re.exec(s)){let t=(m[1]??m[2]??m[3]).replace(/\\'/g,"'").replace(/<[^>]*>/g,'\n');
    const before=s.slice(Math.max(0,m.index-260),m.index);
    // partie française d'un « en ? … : … » ou d'un L(fr, en)
    if(/(\ben|LANG === 'en'|EN\(\))\s*\?\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|\([^()]*\)|[^:?;]{0,160})\s*(\+[^:?;]*)?:\s*$/.test(before))continue;
    if(/\bL\(\s*$/.test(before))continue;
    for(const p of t.split('\n')){const q=p.trim();if(q.length<4||!/\s/.test(q)||!FRW.test(q))continue;const v=tr(q,true);if(FRW.test(v.replace(/\b(on|or|a|an|sur)\b/gi,''))&&v.replace(/\W/g,'').length>4)out.add(f+' | '+q+'  =>  '+v)}}}
for(const x of out)console.log(x);
