import sys; sys.path.insert(0,'/home/claude/t')
from ed2 import F
R='/home/claude/altered-bicolore/'
f=F(R+'js/play.js')
f.r("    if (!m || typeof m !== 'object') return;\n    if (m.type === 'hello') {","    if (!m || typeof m !== 'object' || !S || mode !== 'host') return;\n    if (m.type === 'hello') {",1)
# invité : se reconnecte tout seul
f.r("    mode = 'guest'; me = 1; $('lobbyMsg').textContent = 'Connexion…';\n    net = NET.join(code, m => {\n      if (!m) return;\n      if (m.type === 'state') {","""    mode = 'guest'; me = 1; ROGUE = null; $('lobbyMsg').textContent = 'Connexion…'; joinGame(code.toUpperCase(), d, 0);
  }
  // Connexion perdue (page rechargée d'un côté, téléphone en veille…) : l'invité réessaie tout seul pendant quelques minutes
  let RJT = null;
  function joinGame(code, d, tries) {
    const again = () => { if (mode !== 'guest' || !V || V.step === 'END' || tries > 60) return false; clearTimeout(RJT); setConn('Connexion perdue : je réessaie…'); RJT = setTimeout(() => { if (mode !== 'guest') return; if (net) try { net.close(); } catch (e) { } joinGame(code, d, tries + 1); }, 3000); return true; };
    const n = net = NET.join(code, m => {
      if (!m || net !== n) return;
      if (m.type === 'state') { clearTimeout(RJT); tries = 0; if (m.v && m.v.step === 'END') dropGame(GK + '-guest'); else store.set(GK + '-guest', { code, t: Date.now() });""",1)
f.r("      if (st === 'connected') { net.send({ type: 'hello'","      if (net !== n) return;\n      if (st === 'connected') { net.send({ type: 'hello'",1)
f.r("      else if (st === 'left') setConn('Connexion perdue avec l’hôte.');\n      else if (st === 'error') { $('lobbyMsg')","      else if (st === 'left') { if (!again()) setConn('Connexion perdue avec l’hôte.'); }\n      else if (st === 'error' && again()) return;\n      else if (st === 'error') { if (!V && mode === 'guest') { mode = null; if (/introuvable/.test(x)) { dropGame(GK + '-guest'); renderResume(); } } $('lobbyMsg')",1)
# tutoriel jamais noté ; codes
f.r("mode = vsAI ? 'ai' : 'solo'; AIL = tuto === true ? 0 : AILV; me = 0;","ROGUE = null; TUTG = tuto === true; GCODE = ''; mode = vsAI ? 'ai' : 'solo'; AIL = TUTG ? 0 : AILV; me = 0;",1)
f.r("    mode = 'host'; me = 0; decksUsed[0] = d;","    ROGUE = null; TUTG = false; mode = 'host'; me = 0; decksUsed = [d];",1)
f.r("start(a, b, na, nb, onEnd, foeBonus) { ROGUE = onEnd;","start(a, b, na, nb, onEnd, foeBonus) { ROGUE = onEnd; TUTG = false; ADV = foeBonus && foeBonus.adv || null;",1)
f.r("$('bSwitch').classList.add('hidden'); setConn('Aventure'); showGame(); push(); } };","$('bSwitch').classList.add('hidden'); setConn('Aventure'); showGame(); push(); },\n    // Combat d'Aventure gardé en cours de route\n    saved: () => { const g = savedGame(GK + '-adv'); return g && g.adv ? g.adv : null; }, resume: onEnd => resumeGame(GK + '-adv', onEnd) };",1)
# boutons
f.r("        else if (k === 'rematch') rematch();","        else if (k === 'rematch') rematch();\n        else if (k === 'leave') { const on = V && V.step !== 'END' && !TUTG && (mode === 'guest' || (S && S.players[1])); leave(); if (on) flash('Partie gardée : tu peux la reprendre au salon.'); }",1)
f.r("ROGUE = null; mode = null; S = null; V = null; $('game').classList.add('hidden'); cb(false); }); }","dropGame(); ROGUE = null; mode = null; S = null; V = null; $('game').classList.add('hidden'); cb(false); }); }",1)
f.r("""'<button class="pri" data-do="rematch">Revanche</button>') + '</div>';""","""'<button class="pri" data-do="rematch">Revanche</button><button data-do="leave">' + (LANG === 'en' ? 'Lobby' : 'Salon') + '</button>') + '</div>';""",1)
f.r("{ const q = $('rgQuit'); if (q) q.hidden = !ROGUE; }","{ const q = $('rgQuit'); if (q) q.hidden = !ROGUE || V.step === 'END'; }",1)
# rejoindre / salon
f.r("    const q = new URLSearchParams(location.search).get('join'); if (q) $('jcode').value = q;","    const q = new URLSearchParams(location.search).get('join'); if (q) $('jcode').value = q; renderResume();\n    $('resumeBox').addEventListener('click', e => { const x = e.target.closest('[data-resumex]'), b = e.target.closest('[data-resume]'); if (x) { dropGame(x.dataset.resumex); renderResume(); return; } if (!b) return; const k = b.dataset.resume;\n      if (k === GK + '-guest') { const g = store.get(k, null); if (g) { $('jcode').value = g.code; startJoin(g.code); } } else if (k === GK + '-adv') AltRogue.resumeFight(); else resumeGame(k); });\n    document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'guest' && net && V && V.step !== 'END' && net.alive && !net.alive()) { const c = (store.get(GK + '-guest', null) || {}).code; if (c) { const n = net; try { n.close(); } catch (e) { } setConn('Connexion perdue : je réessaie…'); joinGame(c, needDeck(true), 0); } } });",1)
f.save()
f=F(R+'js/net.js')
f.r("peer.on('error', e => onStatus('error', e && e.type === 'unavailable-id' ? 'Ce code est déjà pris, crée une nouvelle partie.' : nice(e)));","peer.on('error', e => onStatus('error', e && e.type === 'unavailable-id' ? 'Ce code est déjà pris, crée une nouvelle partie.' : nice(e), e && e.type));",1)
f.r("    return { send: d => { if (conn && conn.open) conn.send(d); }, close: () => peer.destroy() };","    return { send: d => { if (conn && conn.open) conn.send(d); }, alive: () => !!(conn && conn.open), close: () => peer.destroy() };",1)
f.save()
f=F(R+'js/rogue.js')
f.r("    const run = load(); if (!run || FIGHTING) return; FIGHTING = true;","    const run = load(); if (!run || FIGHTING) return; if (canResume(P().saved && P().saved())) return resumeFight(); FIGHTING = true;",1)
f.r("Object.assign({ lv: e.lv }, e.bonus));\n  }","Object.assign({ lv: e.lv, adv: { seed: run.seed, i: run.i, lives: run.lives, foe: document.body.dataset.foe, foef: e.f } }, e.bonus));\n  }\n  // Un combat quitté en cours de route (page rechargée, retour au salon) se reprend là où il en était\n  function canResume(a) { const run = load(); return !!(a && run && !run.over && !run.reward && a.seed === run.seed && a.i === run.i && a.lives === run.lives); }\n  function resumeFight() {\n    const run = load(), a = P().saved(); if (!canResume(a)) return screen();\n    for (const c of Object.values(run.uq)) P().DB[c.r] = c; document.body.classList.remove('rgon'); $('rogue').classList.add('hidden'); document.body.dataset.foe = a.foe || ''; document.body.dataset.foef = a.foef || '';\n    if (!P().resume(won => after(won))) screen();\n  }",1)
f.r("'>⚔️ ' + L('Combattre', 'Fight') + '</button>","'>⚔️ ' + (canResume(P().saved && P().saved()) ? L('Reprendre le combat', 'Resume the fight') : L('Combattre', 'Fight')) + '</button>",1)
f.r("  window.AltRogue = { screen,","  window.AltRogue = { screen, canResume, resumeFight,",1)
f.save()
f=F(R+'play.html')
f.r('<button id="rgQuit" data-do="rogueQuit" hidden style="margin:8px 0 2px;width:100%">🏳️ Abandonner le combat</button>','<div class="quitrow"><button data-do="leave">↩ Quitter la partie</button><button id="rgQuit" data-do="rogueQuit" hidden>🏳️ Abandonner le combat</button></div>',1)
f.r('<div class="lcols">\n<div class="lcol">','<div id="resumeBox" hidden data-noi18n></div>\n<div class="lcols">\n<div class="lcol">',1)
f.save()
