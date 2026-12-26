import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
h=F('play.html')
h.r(""" #game .strip2 .sR{flex-direction:row-reverse}
""",""" #game #myStrip .sR{padding-right:26px!important}
 #sideTab{top:var(--tabY,58%)!important;width:26px;height:46px;font-size:20px;background:#000a;border-color:#fff3;color:#fff;opacity:1}
""")
h.r(""" #game .hand .handleft{align-self:center!important}""",""" #game .hand .handleft{align-self:center!important}#game #rsvTog{padding:5px 5px;width:42px}""")
h.save()
p=F('js/play.js')
p.r("""r.classList.toggle('over', g < k - .5); }
  }""","""r.classList.toggle('over', g < k - .5); }
    // Téléphone : la languette « Outils et journal » se place au bout de ma ligne de Réserve, sans rien couvrir
    if (MOB()) { const s = document.querySelector('#myStrip .strip2'); if (s) { const b = s.getBoundingClientRect(); document.documentElement.style.setProperty('--tabY', Math.round(b.top + b.height / 2) + 'px'); } }
  }""")
p.save()
