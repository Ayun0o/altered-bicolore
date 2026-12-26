import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
h=F('play.html')
css=r"""
/* Téléphone : même table, tout est visible sans défiler */
@media(max-width:900px){
 #game{--side:0px;--hd:24px;--bar:26px;--th:calc((100vw - 22px)/7);
  --cw:clamp(38px,min(calc((100vh - var(--th) - 206px)/6.5),19vw),104px);
  --cw:clamp(38px,min(calc((100dvh - var(--th) - 206px)/6.5),19vw),104px);
  --sw:calc(var(--cw)*.68);--hw:calc(var(--cw)*1.3);display:block;height:100vh;height:100dvh;overflow:hidden}
 #game .main{padding:4px 6px calc(var(--hw)*var(--rat) + 72px)!important;gap:5px;overflow:hidden auto}
 .mat{inset:0}.mat i{background-size:190% auto;filter:blur(11px) saturate(1.25) brightness(.8)}
 #game .bar{padding:0 10px;height:var(--bar);min-height:0;border-radius:8px;gap:8px;font-size:12.5px}
 #game .bar .ph{font-size:13px}#game .bar .mood-ico{margin-right:4px}
 #game .bar #conn{display:none}#game.net .bar #conn{display:inline;max-width:40vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #game .bar #turnInfo{font-size:11.5px;color:#d6d2ca;margin-left:auto}
 #game .bar .sp{display:none}
 #game .exprow{grid-template-columns:minmax(0,1fr) calc(var(--cw) + 4px) minmax(0,1fr);gap:4px;max-width:none}
 #game .zone.exp{height:calc(var(--cw)*var(--rat) + var(--hd) + 8px);padding:2px 5px 4px;border-radius:10px}
 #game .zone.exp h3.xh{height:var(--hd);display:flex;align-items:center}
 #game .zone.exp.eH .xstats{margin:0!important}#game .zone.exp.eC .xstats{margin:0 0 0 auto!important}
 #game .tot{gap:3px!important}
 #game .tot .pill{width:22px;height:19px;border-radius:7px;line-height:19px!important;font-size:12px!important}
 body.arrows #game .zone.exp .xarr{display:flex!important;gap:2px;margin-left:auto}body.arrows #game .zone.exp.eC .xarr{margin:0 auto 0 0;order:-1}
 #game .herocol .c{width:calc(var(--cw) - 2px)}
 #game .herocol:not(.mine){justify-content:flex-end}
 #game .herocol:not(.mine) .ofan2{height:auto;margin:0 0 1px;position:absolute;top:-4px;z-index:3}
 #game .herocol:not(.mine) .ofan2 .fback{width:calc(var(--cw)*.27);margin-left:calc(var(--cw)*-.16)}#game .herocol:not(.mine) .ofan2 .fback:first-child{margin-left:0}
 #game .herocol.mine{justify-content:flex-start}
 #game .hname{font-size:11px;height:14px;line-height:14px;max-width:calc(var(--cw) + 14px);text-align:center}
 /* Réserve et repères : une ligne fine, pioche et défausse aux bouts */
 #game .strip2{grid-template-columns:minmax(0,1fr) 40px minmax(0,1fr);height:calc(var(--sw)*var(--rat) + 2px)}
 #game .strip2 .sL,#game .strip2 .sR{padding:0!important;gap:6px!important;justify-content:flex-start!important}
 #game .strip2 .sR{flex-direction:row-reverse}
 #game .strip2 .sres,#game .strip2 .slm{flex:1;height:100%;border-radius:8px;background:#00000024;padding:0 4px;justify-content:flex-start;gap:3px}
 #game .cards.rz{max-width:none;flex:1;justify-content:flex-start}#game .slm .cards.rz{justify-content:flex-end}
 #game .strip2 .sres .cards.rz{overflow:visible}
 #game .strip2 .lbl{font-size:8.5px;letter-spacing:.05em}
 #game .dchip,#game .discz .dico{font-size:12.5px;padding:2px 7px;background:#0007;border-radius:8px;height:26px;display:inline-flex;align-items:center}
 #game .strip2 .ofan{display:none}
 #game #oppMana{left:50%;transform:translate(-50%,-50%)}
 #game #oppMana .manaico{width:36px;height:36px}#game #oppMana .manaico b{font-size:15px}#game #oppMana .manaico span{font-size:9.5px}
 #game .adv{gap:2px;margin:3px 0;width:100%}#game .tcard .mk3{width:calc(var(--th)*.46);height:calc(var(--th)*.46)}
 #game .tcard{border-radius:5px}
 #game .tcard .reg .mko{margin-top:2%}#game .tcard .reg .mkm{margin-bottom:2%}
 .mk3 img{box-shadow:0 0 0 2px #22c3d6}.mk3.opp img{box-shadow:0 0 0 2px #e0413a}
 /* Main + consigne */
 #game .hand{right:0;padding:0 6px calc(6px + env(safe-area-inset-bottom));gap:6px;grid-template-rows:auto 54px;background:linear-gradient(transparent,#0b0d10b0 55%)}
 #game .hand .cards#hand{width:100%;max-width:none;justify-self:stretch;justify-content:center!important;overflow:visible;margin:0;padding:0!important}
 #game .hand .cards#hand.over{overflow-x:auto;overflow-y:hidden;justify-content:flex-start!important}
 #game .hand .c.sel{transform:translateY(-12px)}
 #game .actionbox{position:absolute;left:6px;right:6px;bottom:calc(6px + env(safe-area-inset-bottom));margin:0;min-height:54px;padding:6px 8px 6px 70px!important;font-size:13.5px}
 #game .actionbox button{min-height:38px;padding:5px 14px;font-size:14px}
 #game #myMana{left:15px!important;bottom:calc(11px + env(safe-area-inset-bottom))!important}
 #game .hand:has(#rsvTog){grid-template-columns:auto minmax(0,1fr)!important}
 #game .hand .handleft{align-self:center!important}
 #handMini{top:auto!important;bottom:calc(var(--hw)*.4 + 60px);right:4px}
}
@media(min-width:560px) and (max-width:900px){#game .hand .cards#hand{max-width:none}}
"""
h.r("</style>\n</head>", css+"</style>\n</head>")
h.save()
