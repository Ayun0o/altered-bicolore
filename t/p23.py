import sys; sys.path.insert(0,'/home/claude/t'); from ed2 import *
R='/home/claude/altered-bicolore/'
h=F(R+'play.html')
CSS = r"""
/* ---------- Choix en cours, façons de jouer, capacités (26/12) ---------- */
.sy{display:inline-grid;place-items:center;min-width:1.35em;height:1.35em;padding:0 .1em;font-style:normal;font-size:.86em;line-height:1;vertical-align:-.22em;border-radius:.4em;background:#ffffff1f;color:#fff}
.sy.co{border-radius:50%;background:#3f7fd6;font-weight:700}
.sy.te{background:#ffffff1a center/72% no-repeat}
#prompt .cht{display:block;line-height:1.3;font-size:14px}
#prompt .chs{display:block;margin-top:3px;font-size:12.5px;line-height:1.45;color:#ddd3b8;overflow-wrap:anywhere}
#prompt .chs>i:first-child{font-style:normal;font-weight:600;color:#f0cf7a}
#prompt .chs>i:first-child::after{content:' ·'}
#prompt .ch2{display:grid;grid-template-columns:1fr 1fr;gap:6px;flex:1}
#prompt .chfar{display:flex;flex-wrap:wrap;gap:5px;align-items:center;width:100%;font-size:12px;color:#c9c0a6}
#prompt .chfar button{min-height:28px;padding:2px 10px;font-size:12px}
#prompt .chopts{display:grid;gap:6px;width:100%}
#prompt .chopts button{text-align:left;line-height:1.35;height:auto;min-height:36px;padding:7px 11px;font-weight:500}
#prompt .chopts.yn{grid-template-columns:1fr 1fr}#prompt .chopts.yn button{text-align:center}
#prompt .chopts button .sy{background:#0000002b;color:inherit}#prompt .chopts button .sy.co{background:#3f7fd6;color:#fff}
#prompt .chopts small{opacity:.75;font-size:.88em}
#prompt.choosing .pbtn{width:100%}
.qks{display:grid;gap:5px;width:100%}
.qkb{display:flex;align-items:flex-start;gap:8px;text-align:left;height:auto!important;min-height:34px;padding:6px 9px!important;line-height:1.35!important;font-size:12.5px!important;font-weight:500;background:#f5c51820;border-color:#d9b25a88}
.qkb>b{flex:none;width:20px;height:20px;border-radius:50%;background:#f5c518;color:#1a1400;display:grid;place-items:center;font-size:10px;margin-top:-1px}
.qkb em{font-style:normal;opacity:.75}.qkb:disabled{opacity:.55}.qkb:disabled>b{background:#8c8468}
.c.qk::before{content:'▶';position:absolute;right:-4px;top:-4px;z-index:4;width:16px;height:16px;border-radius:50%;display:grid;place-items:center;background:#f5c518;color:#1a1400;font-size:8px;box-shadow:0 0 0 1.5px #fff,0 1px 4px #000a;pointer-events:none}
.c.qk:has(.qact)::before{display:none}
.c .tcost{position:absolute;right:-5px;bottom:-5px;z-index:5;min-width:22px;height:22px;border-radius:11px;padding:0 4px;display:grid;place-items:center;background:#2f6fce;color:#fff;font-size:12px;font-weight:800;box-shadow:0 0 0 2px #fff,0 2px 6px #000a}
.c .pw b.dn{opacity:.75;box-shadow:inset 0 0 0 1.5px #ff8d7a}
/* Jeton Signature : illustration du héros, nom, coût de Réserve et texte */
.sigc{display:block;position:relative;aspect-ratio:360/502;border-radius:6px;overflow:hidden;container-type:inline-size;background:linear-gradient(#0000 38%,#0b0d10e6 62%),var(--art,none) 50% 22%/190% auto no-repeat,var(--fc);box-shadow:inset 0 0 0 2px #0b0d10;color:#fff;line-height:1.2}
.sigc.big{border-radius:14px}
.sigc .sgc{position:absolute;left:4%;top:3%;width:19cqw;height:19cqw;border-radius:50%;display:grid;place-items:center;background:#2f6fce;box-shadow:0 0 0 1.6cqw #fff;font-size:12cqw}
.sigc .sgn{position:absolute;left:29%;right:3%;top:5%;font-size:9.5cqw;font-weight:800;text-shadow:0 1px 3px #000,0 0 6px #000}
.sigc .sgt{position:absolute;left:5%;right:5%;bottom:5%;font-size:7.4cqw}.sigc .sgt i:first-child{display:block;font-style:normal;opacity:.8;font-size:.86em;margin-bottom:.25em}
.sigc .sgp{position:absolute;left:0;top:27%;display:grid;gap:1.6cqw}.sigc .sgp b{width:19cqw;height:16cqw;display:grid;place-items:center;font-size:11cqw;border-radius:0 3cqw 3cqw 0}
.sigc .sgp .pF{background:var(--F)}.sigc .sgp .pM{background:var(--M)}.sigc .sgp .pW{background:var(--W)}
/* Cartes révélées : en grand au-dessus de la table */
#pickBox{position:fixed;left:0;right:290px;top:0;bottom:var(--handh,170px);z-index:42;display:grid;place-items:center;pointer-events:none;background:radial-gradient(closest-side,#0b0d10d9,#0b0d1080 70%,#0b0d1000)}
#pickBox .pkc{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;padding:14px;pointer-events:auto;max-width:100%}
#pickBox .c{width:min(210px,calc((100vw - 400px)/var(--n,4)));flex:none;animation:pkin .28s ease-out both;border-radius:10px}
#pickBox .c img{border-radius:10px}
#pickBox .c.tgt:hover{transform:translateY(-6px)}#pickBox .c{transition:transform .15s}
#pickBox .c.no{filter:grayscale(.7) brightness(.6);cursor:default}
@keyframes pkin{from{opacity:0;translate:0 18px}}
@media(max-width:900px){
 #game .actionbox.choosing{display:block!important;padding:8px 10px!important;max-height:calc(100dvh - 56px);overflow:auto;background:#1c180cf7}
 #game:has(.actionbox.choosing) #myMana{visibility:hidden}
 #game .actionbox.choosing .pbtn{display:block;margin-top:7px}
 #game .actionbox.choosing .pbtn .row{justify-content:stretch;display:flex}#game .actionbox.choosing .pbtn .row.chopts{display:grid}
 #game .actionbox.choosing .pbtn .row>button{flex:1}
 #game .actionbox.choosing .chs{max-height:5.9em;overflow:auto}
 #game .actionbox.choosing .chm{float:right;margin:0 0 2px 8px;padding:1px 8px;border-radius:9px;background:#2f6fce;color:#fff;font-size:12px;font-weight:700;line-height:1.5}
 #game.tgh .hand{grid-template-rows:auto calc(var(--prh,54px) + 4px)!important}
 #game .actionbox:has(>.qks){flex-wrap:wrap}
 #game .actionbox>.qks{flex:1 0 100%;margin-left:-62px;width:calc(100% + 62px)}
 #pickBox{right:0;top:44px;bottom:calc(var(--prh,54px) + 14px);background:#0b0d10e8}
 #pickBox .pkc{gap:8px;padding:6px}
 #pickBox .c{width:min(calc((100vw - 28px)/var(--co,2)),calc((100dvh - 72px - var(--prh,54px))/var(--ro,2)/1.3944 - 6px))}
}
@media(min-width:901px){#prompt .chm{display:none}}
"""
i=h.t.index("</style>\n</head>"); h.t=h.t[:i]+CSS.lstrip('\n')+h.t[i:]
h.save()
f=F(R+'js/play.js')
# phrase sans les puces quand elles sont déjà les boutons ; mana disponible rappelé sur téléphone
f.r("const en = LANG === 'en', sn = LG.sentence(ch), src = card(ch.src),","const en = LANG === 'en', sn = LG.sentence(ch, ch.kind === 'option' && ch.opts.some(o => o.bi != null)), src = card(ch.src),")
f.r("h = '<b class=\"cht\" data-noi18n>' + esc(LG.title(ch)) + '</b>'","h = '<span class=\"chm\" data-noi18n>' + E.readyMana(P) + ' mana</span><b class=\"cht\" data-noi18n>' + esc(LG.title(ch)) + '</b>'")
f.r("[...pr.childNodes].forEach(n => (rows.includes(n) ? bt : tx).appendChild(n)); pr.append(tx, bt); } }","[...pr.childNodes].forEach(n => (rows.includes(n) ? bt : tx).appendChild(n)); pr.append(tx, bt); } const q = pr.querySelector('.qks'); if (q) pr.prepend(q); }\n    // Téléphone : hauteur de la consigne, et main remontée quand les cartes à choisir y sont\n    document.documentElement.style.setProperty('--prh', pr.offsetHeight + 'px'); $('game').classList.toggle('tgh', !!(ch && ch.p === me && ch.kind === 'flt' && P && P.hand.some(isTarget)));")
f.r("b.dataset.n = ids.length; b.innerHTML =","const n = ids.length, co = n <= 4 ? 2 : 3; b.style.setProperty('--n', Math.max(3, n)); b.style.setProperty('--co', co); b.style.setProperty('--ro', Math.max(1, Math.ceil(n / co))); b.innerHTML =")
# pendant un choix à moi, on ne dit pas « au tour de… »
f.r("(V.step === 'AFTERNOON' && !MOB() ? (LANG === 'en'","(CH() && CH().p === me && !MOB() ? (LANG === 'en' ? ' · your choice' : ' · à toi de choisir') : V.step === 'AFTERNOON' && !MOB() ? (LANG === 'en'")
f.save()
g=F(R+'js/lang.js')
g.r("  function ciText(ci, en) {\n    if (!ci) return ''; let t = ciPara(ci, ci.i, en); if (!t) return ''; for","  function ciText(ci, en, head) {\n    if (!ci) return ''; let t = ciPara(ci, ci.i, en); if (!t || head) return t || ''; for")
g.r("function sentence(ch) { return rich(ciText(ch.ci, EN())); }","function sentence(ch, head) { return rich(ciText(ch.ci, EN(), head)); }")
g.r("Choisis une carte à jouer gratuitement (les autres sont défaussées)=>Choose a card to play for free (the others are discarded)","Choisis un personnage à jouer gratuitement=>Choose a Character to play for free\nChoisis un personnage à jouer gratuitement (encore {n})=>Choose a Character to play for free ({1} left)")
g.save()
