// node find.js "<regex>" [n] : cartes dont le texte anglais correspond
const cards=require('/home/claude/altered-bicolore/cards.json').filter(c=>c.y!=='U');const re=new RegExp(process.argv[2],'i');let n=+(process.argv[3]||12);
for(const c of cards){const t=(c.xe||'')+(c.ee?' ◆ '+c.ee:'');if(re.test(t)){console.log(c.r.replace('ALT_',''),'|',c.ne||c.n,'|',c.t,c.c+'/'+c.rc,(c.p||[]).join('.'),'|',t.replace(/#/g,'').slice(0,300));if(!--n)break}}
