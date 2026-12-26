import sys; sys.path.insert(0,'/home/claude/t'); from ed2 import *
f=F(E+'b_abil.js')
f.r("    s.players.forEach((P, p) => {\n      if (P.rl0 == null)","    // Sam & Spook : dès six cartes en défausse, la capacité est acquise pour de bon\n    for (const a of L) if (a.d.k === 'six' && !s.cards[a.id].six && s.players[a.p].discard.length >= 6) { s.cards[a.id].six = true; log(s, '→ ' + cname(s, a.id, DBX) + ' : six cartes en défausse, nouvelle capacité acquise pour toute la partie.'); }\n    s.players.forEach((P, p) => {\n      if (P.rl0 == null)")
f.save()
