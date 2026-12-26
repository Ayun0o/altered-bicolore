import sys; sys.path.insert(0,'/home/claude/t')
from ed2 import F
R='/home/claude/altered-bicolore/'
f=F(R+'js/rogue.js')
f.r("    for (const c of Object.values(run.uq)) P().DB[c.r] = c; document.body.classList.remove('rgon'); $('rogue').classList.add('hidden');","    screen(); $('rogue').classList.add('hidden');",1)
f.save()
f=F(R+'js/play.js')
f.r("    const n = net; net = null; mode = null; S = null; V = null; sel = null; ASKM = null; ROGUE = null; hist = []; FR = []; if (n) try { n.close(); } catch (e) { }\n    delete document.body.dataset.foe; $('game').classList.add('hidden');","    const n = net, adv = ROGUE && ADV; net = null; mode = null; S = null; V = null; sel = null; ASKM = null; ROGUE = null; hist = []; FR = []; if (n) try { n.close(); } catch (e) { }\n    delete document.body.dataset.foe; $('game').classList.add('hidden'); if (adv && window.AltRogue) return AltRogue.screen();   // l'Aventure revient à sa carte\n   ",1)
f.r("leave(); if (on) flash('Partie gardée : tu peux la reprendre au salon.'); }","const a = !!ROGUE; leave(); if (on) flash(a ? 'Combat gardé : tu peux le reprendre quand tu veux.' : 'Partie gardée : tu peux la reprendre au salon.'); }",1)
f.save()
f=F(R+'play.html')
f.r(".spdrow{display:flex;",".quitrow{display:flex;gap:6px;margin:8px 0 2px}.quitrow button{flex:1 1 0;min-width:0}\n#resumeBox{display:grid;gap:8px;margin:0 0 14px}#resumeBox[hidden]{display:none}.rsm{display:grid;grid-template-columns:minmax(0,1fr) 48px;gap:8px}.rsm button{min-height:56px;border-radius:12px}.rsm .pri{display:grid;gap:1px;text-align:left;padding:8px 16px;justify-items:start;background:linear-gradient(180deg,#e8bf5a,#b98a24);border-color:#e8c878;color:#221a08}.rsm .pri b{font-size:17px}.rsm .pri small{font-size:13px;opacity:.85}\n.spdrow{display:flex;",1)
f.save()
f=F(R+'js/i18n.js')
i=f.t.index('var D={')+len('var D={')
f.t=f.t[:i]+'"↩ Quitter la partie": "↩ Leave the game", '+f.t[i:]
f.save()
