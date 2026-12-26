import sys,time; sys.path.insert(0,'/home/claude/t')
from ed import F
h=F('play.html')
h.r("""<div class="row oppinfo"><span id="oppInfo" class="small"></span><span class="sp"></span><div id="oppMana"></div></div>
<div id="oppStrip"></div>""","""<span id="oppInfo" class="hidden"></span>
<div class="ostrip"><div id="oppStrip"></div><div id="oppMana"></div></div>""")
h.r("""<section id="game" class="hidden">
<div class="main">""","""<section id="game" class="hidden">
<div class="mat" aria-hidden="true"><i class="mo"></i><i class="mm"></i></div>
<div class="main">""")
h.r("""<script src="js/play.js?v=""","""<script src="js/fx.js?v=1"></script>
<script src="js/play.js?v=""")
css = r"""
/* ===== 26/12 : la table tient toujours entière dans la fenêtre =====
   La main ne recouvre plus rien, les cartes grandissent avec l'écran, une rangée trop pleine se chevauche au lieu de passer à la ligne. */
#game{--rat:1.3944;--bar:34px;--hd:26px;--side:290px;
 --th:min(calc((100vw - var(--side) - 28px)/7),17vh);
 --cw:clamp(42px,calc((100vh - var(--th) - 178px)/7.25),134px);
 --sw:calc(var(--cw)*.9);--hw:calc(var(--cw)*1.4);--fo:#444;--fm:#444;
 grid-template-columns:minmax(0,1fr) var(--side);position:relative;background:#16181c}
#game .main{position:relative;z-index:1;height:100vh;height:100dvh;padding:6px 10px calc(var(--hw)*var(--rat) + 18px)!important;gap:6px;overflow:hidden auto;scrollbar-width:none}
#game .main::-webkit-scrollbar{display:none}
/* Tapis : l'illustration des deux héros, floue, aux couleurs des factions */
.mat{position:absolute;inset:0 var(--side) 0 0;overflow:hidden;z-index:0;background:linear-gradient(180deg,color-mix(in srgb,var(--fo) 62%,#0d0f12),color-mix(in srgb,var(--fo) 30%,#0d0f12) 44%,color-mix(in srgb,var(--fm) 30%,#0d0f12) 56%,color-mix(in srgb,var(--fm) 62%,#0d0f12))}
.mat i{position:absolute;left:-5%;right:-5%;height:58%;background-repeat:no-repeat;background-size:122% auto;background-position:50% 24%;filter:blur(16px) saturate(1.25) brightness(.85);opacity:.5}
.mat .mo{top:-5%;background-image:var(--ao);-webkit-mask-image:linear-gradient(#000 35%,transparent 96%);mask-image:linear-gradient(#000 35%,transparent 96%)}
.mat .mm{bottom:-5%;background-image:var(--am);-webkit-mask-image:linear-gradient(transparent 4%,#000 65%);mask-image:linear-gradient(transparent 4%,#000 65%)}
#game .bar{min-height:var(--bar);padding:3px 12px;background:#14161ab8;border-color:#ffffff1c;flex-wrap:nowrap;gap:12px}
#game .bar #turnInfo{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#game .bar .ph{white-space:nowrap;font-weight:600}
/* Cartes et rangées */
#game .c{width:var(--cw)}
#game .cards{gap:0;flex-wrap:nowrap;min-height:0}
#game .cards>*+*{margin-left:var(--g,5px)}
#game .exprow{grid-template-columns:minmax(0,1fr) calc(var(--cw) + 22px) minmax(0,1fr);gap:8px;width:100%;max-width:calc(var(--th)*7 + 60px);margin:0 auto}
#game .zone.exp{min-height:0;height:calc(var(--cw)*var(--rat) + var(--hd) + 14px);padding:4px 8px;background:#15171bb5;border:1px solid #ffffff17;border-radius:12px;box-shadow:inset 0 1px 0 #ffffff0d,0 4px 14px #0003;transition:border-color .4s,box-shadow .4s}
#game .zone.exp h3.xh{height:var(--hd);margin:0}
#game .zone.exp .cards{justify-content:center;width:100%}
#game .zone.exp .c{flex:none}
#game .zone.exp .c:hover{z-index:4}
#game .zone.willz{border-color:#f5c51888;box-shadow:inset 0 0 22px #f5c51814,0 4px 14px #0003}
#game .zone.goes{border-color:#f5c518;box-shadow:0 0 0 1px #f5c518,0 0 26px #f5c51866}
#game .herocol{justify-content:center;gap:2px}
#game .herocol .c{width:calc(var(--cw) + (var(--hd) - 8px)/var(--rat))}
#game .hname{line-height:16px;height:16px;white-space:nowrap;max-width:calc(var(--cw) + 60px);overflow:hidden;text-overflow:ellipsis}
#game .strip2{grid-template-columns:minmax(0,1fr) calc(var(--cw) + 22px) minmax(0,1fr);height:calc(var(--sw)*var(--rat));padding:0;align-items:center}
#game .strip2 .sL{padding:0 14px 0 26px;align-items:center;justify-content:space-between}
#game .strip2 .sR{padding:0 26px 0 14px;align-items:center;justify-content:space-between}
#game .cards.rz .c,#game .cards.rz .slot,#game .strip2 .deckz .deckpile{width:var(--sw);margin-top:0}
#game .cards.rz{height:calc(var(--sw)*var(--rat));max-width:calc(var(--sw)*4.4)}
#game .sres,#game .slm{display:flex;align-items:center;gap:5px;min-width:0;flex:0 1 auto}
#game .slm{flex-direction:row-reverse}
#game .strip2 .lbl{writing-mode:vertical-rl;transform:rotate(180deg);height:auto;margin:0;line-height:1;font-size:10px;font-weight:600;letter-spacing:.09em;text-transform:uppercase;color:#ffffff8c;flex:none}
#game .slm .lbl{transform:none}
#game .deckz>.lbl,#game .discz>.lbl{display:none}
#game .slot{border-color:#ffffff2e;background:#0000001a;border-width:1.5px}
#game .discz .dpile .slot{border-style:solid;border-color:#ffffff1f}
#game .strip2 .ofan{align-items:center;padding:0;min-height:0}
#game .ofan .fback{width:calc(var(--sw)*.66);margin-left:calc(var(--sw)*-.3)}#game .ofan .fback:first-child{margin-left:0}
/* Orbe adverse : à côté de sa pioche */
#game .ostrip{position:relative}
#game #oppMana{position:absolute;left:calc(var(--sw) + 50px);top:50%;transform:translateY(-50%)}
/* Piste : hauteur plafonnée, centrée */
#game .adv{width:min(100%,calc(var(--th)*7 + 8px));margin:4px auto;gap:2px}
#game .tcard{overflow:visible}#game .tcimg{border-radius:inherit}
#game .tcard .mk3{width:calc(var(--th)*.25);height:calc(var(--th)*.25)}
/* Main : éventail serré, jamais coupé */
#game .hand{right:var(--side);background:linear-gradient(transparent,#0b0d10a6 60%);padding:0 10px 8px;grid-template-columns:150px minmax(0,1fr) 270px;gap:12px;z-index:4}
#game .hand .cards#hand{padding:0!important;margin:0;height:calc(var(--hw)*var(--rat));overflow:visible;justify-content:center;align-items:flex-end}
#game .hand .c{width:var(--hw);flex:none}
#game .hand .cards#hand.over{overflow-x:auto;overflow-y:hidden;justify-content:flex-start}
#game .hand .c:hover{z-index:5;transform:translateY(-10px)}
#game .hand .c.sel{z-index:4}
#game .actionbox{background:#211d10ed;border-color:#8a7328;border-radius:12px;box-shadow:0 6px 20px #0006;margin-bottom:4px}
#game .actionbox button.pri{font-weight:600}
/* Statuts lisibles même quand les cartes se chevauchent */
#game .cards.tight .c .st{right:auto;left:-2px;top:-3px}
#game .cards.tight .c .pw{left:-1px}
/* Cartes en vol */
#flyLayer{position:fixed;inset:0;z-index:64;pointer-events:none;overflow:hidden}
.fly{position:absolute;will-change:transform}
.fly.flip{perspective:900px}.fly .flyin{position:absolute;inset:0}.fly.flip .flyin{transform-style:preserve-3d}
.fly .flyin>*{width:100%!important;margin:0!important;position:absolute!important;inset:0;transition:none!important}
.fly .flyin>.c{box-shadow:0 14px 30px #0009!important;border-radius:6px;opacity:1}
.fly .flyin>.mk3{height:100%!important;display:block}
.fly.flip .flyin>*{-webkit-backface-visibility:hidden;backface-visibility:hidden}
.fly .flybk{border-radius:6px;background:url(img/ui/scan/cardback.webp) center/cover;transform:rotateY(180deg);box-shadow:0 14px 30px #0009}
/* Message court (pas assez de mana…) */
#toast{position:fixed;left:50%;bottom:calc(var(--handh,190px) + 14px);transform:translate(-50%,8px);z-index:95;background:#2a1614;color:#ffd9d3;border:1px solid #b0483e;border-radius:12px;padding:8px 14px;font-weight:600;font-size:14px;max-width:min(92vw,460px);text-align:center;box-shadow:0 8px 26px #000a;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s}
#toast.on{opacity:1;transform:translate(-50%,0)}
@media(min-width:901px){#toast{left:calc(50% - 145px)}
 #game .zone.exp.eH .xname,#game .zone.exp.eC .xname{color:#ffffff8c;font-size:11px;letter-spacing:.05em}
 #game #myMana{left:34px!important;bottom:26px!important}
 #game .actionbox{max-height:none;align-self:end}
}
@media(min-width:901px) and (max-height:700px){#game{--hd:22px;--bar:28px}#game .actionbox .hint{display:none}}
"""
h.r("</style>\n</head>", css+"</style>\n</head>")
h.save()
