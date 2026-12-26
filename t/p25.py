import sys; sys.path.insert(0,'/home/claude/t'); from ed2 import *
R='/home/claude/altered-bicolore/'
h=F(R+'play.html')
h.r(" #game .actionbox:has(>.qks){flex-wrap:wrap}\n #game .actionbox>.qks{flex:1 0 100%;margin-left:-62px;width:calc(100% + 62px)}\n"," #game .actionbox:has(>.qks){display:grid!important;grid-template-columns:minmax(0,1fr) auto;gap:7px 8px;background:#1c180cf7}\n #game .actionbox>.qks{grid-column:1/-1;margin-left:-62px;width:calc(100% + 62px)}\n")
h.r(".sy{display:inline-grid;place-items:center;min-width:1.35em;height:1.35em;padding:0 .1em;font-style:normal;font-size:.86em;",".sy{display:inline-grid;place-items:center;min-width:1.35em;height:1.35em;padding:0 .1em;font-style:normal;font-size:.95em;")
h.r(".sy.co{border-radius:50%;background:#3f7fd6;font-weight:700}",".sy.co{border-radius:50%;background:#3f7fd6;font-weight:700;font-size:.84em}\n.spdrow button[data-spd=\"0\"].on{background:#3b3420!important;border-color:#f5c518!important;box-shadow:0 0 0 1px #f5c518}")
h.save()
