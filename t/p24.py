import sys; sys.path.insert(0,'/home/claude/t'); from ed2 import *
R='/home/claude/altered-bicolore/'
f=F(R+'js/play.js')
f.r("  const card = id => V.cards[id];\n","  // Noms de jetons : le moteur les garde en anglais, on les affiche dans la langue choisie\n  const tokTx = t => LANG === 'en' ? t : TOKENS.reduce((m, x) => m.includes(x.en) ? m.split(x.en).join(x.fr) : m, String(t)).replace(/\\bAerolith\\b/g, 'Aérolithe').replace(/\\bManaseed\\b/g, 'Graine de Mana');\n  const card = id => V.cards[id];\n")
f.r("' mana</span><b class=\"cht\" data-noi18n>' + esc(LG.title(ch)) + '</b>'","' mana</span><b class=\"cht\" data-noi18n>' + esc(tokTx(LG.title(ch))) + '</b>'")
f.r("B(i, LG.option(ch, o),","B(i, tokTx(LG.option(ch, o)),")
f.r("if (LANG !== 'en') for (const t of TOKENS) if (m.includes(t.en)) m = m.split(t.en).join(t.fr);","m = tokTx(m);")
f.r("ch.kind === 'flt' && P && P.hand.some(isTarget)));","ch.kind === 'flt' && P && (P.hand.some(isTarget) || (HV === 'R' && P.reserve.some(isTarget)))));")
f.save()
h=F(R+'play.html')
h.r(" #pickBox .pkc{gap:8px;padding:6px}"," #pickBox .pkc{gap:9px;padding:6px 9px}")
h.r("#pickBox .c{width:min(calc((100vw - 28px)/var(--co,2))","#pickBox .c{width:min(calc((100vw - 48px)/var(--co,2))")
h.save()
