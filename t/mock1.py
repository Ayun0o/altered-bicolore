# Maquettes : chemin à embranchements, pouvoir de boss, bénédiction (images seulement, rien de codé)
from he import *
CSS="""
.mmap{position:relative;height:172px;margin:4px 0 10px}.mmap svg{position:absolute;inset:0;width:100%;height:100%}.mmap i{position:absolute;transform:translate(-50%,-50%);width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:14px;background:#0c1130;border:2px solid #ffffff3a;color:#ddd}
.mmap i.d{background:#2e6b4e;border-color:#5fd39a;color:#fff}.mmap i.o{border-color:#f5cf6b;box-shadow:0 0 0 3px #e8c46a55,0 0 18px #e8c46aaa;width:34px;height:34px;font-size:17px}.mmap i.m{border-color:#b08cff}.mmap i.b{border-color:#e0546a;width:34px;height:34px;font-size:17px}.mmap i.x{opacity:.38}
.mopt{display:grid;gap:9px}.mopt>div{display:grid;grid-template-columns:86px minmax(0,1fr);border-radius:14px;overflow:hidden;border:1.5px solid var(--fc);background:linear-gradient(100deg,color-mix(in srgb,var(--fc) 34%,#0d1020),#0d1020 75%);min-height:92px}.mopt span.a{background:center 33%/200% no-repeat;-webkit-mask-image:linear-gradient(90deg,#000 65%,transparent)}
.mopt .t{padding:9px 12px 9px 6px;display:grid;align-content:center;gap:2px;color:#fff}.mopt .t small{font-size:12px;color:#ffffffb8}.mopt .t b{font:600 17px/1.15 Spectral,Georgia,serif}.mopt .t em{font-style:normal;font-size:13px;font-weight:600;color:#ffe3a0}
.mopt>div.w{--fc:#b98a3a;grid-template-columns:86px 1fr}.mopt .ic{display:grid;place-items:center;font-size:38px}
.mbl{display:grid;gap:9px}.mbl button{display:grid;grid-template-columns:52px minmax(0,1fr);gap:10px;align-items:center;text-align:left;padding:10px 12px;border-radius:14px;background:linear-gradient(100deg,#3a3017,#14172b 80%);border:1.5px solid #c9a24a;color:#fff;min-height:92px}.mbl button>span:first-child{font-size:34px;text-align:center}.mbl b{font:600 18px/1.2 Spectral,Georgia,serif;display:block;color:#ffe3a0}.mbl small{font-size:14px;line-height:1.35;color:#ffffffd9}
.mpw{grid-column:1/-1;padding:9px 13px;border-top:1px solid #f5c51844;background:#00000038;color:#fff;font-size:14px;line-height:1.35}.mpw b{color:#ffe3a0}
"""
b=B('ph'); hook(b.ctx); pg=b.page('play.html'); pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500"); pg.add_style_tag(content=CSS)
# 1. la carte à embranchements
start_run(pg,'BR',4); pg.wait_for_timeout(700)
pg.evaluate("""()=>{const X=c=>5+c*10,Y=[26,86,146];const N=[[0,1,'⚔','d'],[1,0,'⚔','d'],[1,2,'❓','x'],[2,0,'🔥','x'],[2,1,'🔨','d'],[3,1,'★','d'],[4,0,'🔥','o'],[4,2,'🔨','o'],[5,0,'❓',''],[5,1,'⚔',''],[5,2,'❤️',''],[6,1,'★','m'],[7,0,'⚔',''],[7,2,'🔥',''],[8,0,'🔨',''],[8,1,'❓',''],[8,2,'⚔',''],[9,1,'👑','b']];
 const E=[[0,1,1,0,1],[0,1,1,2],[1,0,2,0],[1,0,2,1,1],[1,2,2,1],[2,0,3,1],[2,1,3,1,1],[3,1,4,0,2],[3,1,4,2,2],[4,0,5,0],[4,0,5,1],[4,2,5,1],[4,2,5,2],[5,0,6,1],[5,1,6,1],[5,2,6,1],[6,1,7,0],[6,1,7,2],[7,0,8,0],[7,0,8,1],[7,2,8,1],[7,2,8,2],[8,0,9,1],[8,1,9,1],[8,2,9,1]];
 const t=document.querySelector('#rogue .rgtrack');const m=document.createElement('div');m.className='mmap';m.innerHTML='<svg viewBox="0 0 100 172" preserveAspectRatio="none">'+E.map(e=>'<line x1="'+X(e[0])+'" y1="'+Y[e[1]]+'" x2="'+X(e[2])+'" y2="'+Y[e[3]]+'" stroke="'+(e[4]===1?'#5fd39a':e[4]===2?'#f5cf6b':'#ffffff38')+'" stroke-width="'+(e[4]?2.4:1.5)+'" vector-effect="non-scaling-stroke"'+(e[4]?'':' stroke-dasharray="4 4"')+'/>').join('')+'</svg>'+N.map(n=>'<i class="'+n[3]+'" style="left:'+X(n[0])+'%;top:'+Y[n[1]]+'px">'+n[2]+'</i>').join('');t.replaceWith(m);
 const f=document.querySelector('#rogue .rgfoe');const o=document.createElement('div');o.className='mopt';o.innerHTML='<div style="--fc:#2f6fb5"><span class="a" style="background-image:url(img/fr-hd/ALT_CORE_B_OR_01_C.webp)"></span><span class="t"><small>🔥 Élite</small><b>Sigismar & Wingspan</b><small>18 rares · 6 uniques</small><em>Gagne une vraie unique</em></span></div><div class="w"><span class="ic">🔨</span><span class="t"><small>Pas de combat</small><b>Atelier</b><em>Améliore 2 cartes, ou retires-en 3</em></span></div>';f.replaceWith(o);
 const r=document.querySelector('#rogue .rgmain');r.querySelector('.pri').textContent='Choisir ce chemin';const n=document.querySelector('#rogue .note');if(n)n.remove()}"""); pg.wait_for_timeout(600); pg.screenshot(path='out/m_map.png')
# 2. le pouvoir du boss
start_run(pg,'BR',9); pg.wait_for_timeout(1200)
pg.evaluate("""()=>{const f=document.querySelector('#rogue .rgfoe');const p=document.createElement('div');p.className='mpw';p.innerHTML='<b>Pouvoir :</b> à Midi, il crée une Recrue Ordis 1/1/1 dans son Expédition Compagnon.';f.appendChild(p)}"""); pg.wait_for_timeout(500); pg.screenshot(path='out/m_boss.png')
# 3. la bénédiction
pg.evaluate("""()=>{const x=document.querySelector('#rogue .rgbox');x.innerHTML='<div class="rgtop"><b>Mini-boss vaincu !</b> <span class="rgcoin">+2 🪙</span></div><p style="margin:14px 0 12px;font-size:16px">Choisis une bénédiction, jusqu’à la fin de l’aventure :</p><div class="mbl"><button><span>🌅</span><span><b>Lever du jour</b><small>Le premier jour, tu commences avec un Orbe de mana de plus.</small></span></button><button><span>🎒</span><span><b>Besace</b><small>Tu gardes 3 cartes en Réserve la nuit au lieu de 2.</small></span></button><button><span>🥾</span><span><b>Bonnes bottes</b><small>Ton premier Personnage de chaque jour gagne 1 boost.</small></span></button></div>'}"""); pg.wait_for_timeout(400); pg.screenshot(path='out/m_bless.png'); print(b.errs); b.close()
from PIL import Image
ims=[Image.open(f'out/{k}.png').convert('RGB') for k in ('m_map','m_boss','m_bless')]
W=sum(i.width for i in ims)//2+40; s=Image.new('RGB',(W,664),(90,90,90)); x=0
for i in ims:
    j=i.resize((i.width//2,i.height//2),Image.LANCZOS); s.paste(j,(x,0)); x+=j.width+20
s.save('out/m_all.png')
