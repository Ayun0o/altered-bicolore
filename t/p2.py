import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
p=F('js/play.js')
# --- étapes intermédiaires ---
p.r("""  function applyAct(p, a) { const snap = JSON.stringify(S); const err = E.act(S, p, a, DB); if (!err) { hist.push({ s: snap, by: p }); if (hist.length > 40) hist.shift(); } return err; }""",
"""  let FR = [];   // étapes de la dernière action (carte posée, Crépuscule, Nuit, Matin), montrées une par une
  function applyAct(p, a) { const snap = JSON.stringify(S), fr = []; E.onStep = (s, l, x) => { if (s === S && SPD) fr.push({ l, x, s: JSON.stringify(s) }); };
    let err; try { err = E.act(S, p, a, DB); } finally { E.onStep = null; }
    if (!err) { FR.push(...fr); hist.push({ s: snap, by: p }); if (hist.length > 40) hist.shift(); } return err; }""")
p.r("""      if (m.type === 'state') { addArt(m.art); if (m.uq && window.AltUniques) for (const v of Object.values(m.uq)) { const c = AltUniques.sanitize(v); if (c) DB[c.r] = c; } V = m.v; showGame(); render(); }""",
"""      if (m.type === 'state') { addArt(m.art); if (m.uq && window.AltUniques) for (const v of Object.values(m.uq)) { const c = AltUniques.sanitize(v); if (c) DB[c.r] = c; } if (!V) V = m.v; showGame(true); present(Array.isArray(m.seq) ? m.seq.slice(0, 6) : [], m.v); }""")
p.r("""  function push() {
    foeBonus();
    if (mode === 'host' && net && S.players[1]) { const uq = {}; for (const k in DB) if (DB[k].u) uq[k] = DB[k]; net.send({ type: 'state', v: E.view(S, 1), uq, art: ART }); }
    V = E.view(S, me); render();
    if (mode === 'ai') aiTick();
  }""",
"""  function push() {
    foeBonus(); const fr = FR; FR = [];
    const mk = q => fr.map(f => { const s = JSON.parse(f.s); s.choices = []; const v = E.view(s, q); v.log = v.log.slice(-80); return { l: f.l, x: f.x, v }; });
    if (mode === 'host' && net && S.players[1]) { const uq = {}; for (const k in DB) if (DB[k].u) uq[k] = DB[k]; net.send({ type: 'state', v: E.view(S, 1), uq, art: ART, seq: mk(1) }); }
    present(mk(me), E.view(S, me));
  }
  // Montre les étapes l'une après l'autre (carte posée → effets ; Crépuscule → Nuit → Matin), puis l'état final. Un clic n'importe où passe à la suite.
  let SEQ = null;
  const sigV = v => JSON.stringify([v.players.map(X => X && [X.hand, X.reserve, X.lm, X.discard.length, X.exp, X.pos, X.mana.length, X.asc]), Object.values(v.cards).map(c => [c.boost, c.ex, c.fleeting, c.anchored, c.asleep, c.completed, c.ctr])]);
  const STEPMS = { play: 620, dusk: 1500, night: 1150, morning: 500 };
  function present(frames, fin) {
    if (SEQ) { clearTimeout(SEQ.t); SEQ = null; }
    const L = !SPD || document.hidden || !fin || !Array.isArray(frames) ? [] : frames.filter(f => f && f.v);
    // une étape qui ne montre rien de nouveau par rapport à la suivante est sautée (sauf le Crépuscule et la Nuit)
    const K = L.filter((f, i) => { if (f.l === 'dusk' || f.l === 'night') return true; if (f.l === 'morning') return false; const n = L[i + 1] ? L[i + 1].v : fin; return sigV(f.v) !== sigV(n); });
    const end = () => { SEQ = null; document.body.removeAttribute('data-seq'); V = fin; render(); if (mode === 'ai') aiTick(); };
    if (!K.length) { end(); return; }
    clearTimeout(aiT); SEQ = { end };
    const go = i => { if (!K[i]) { end(); return; } V = K[i].v; SEQ.l = K[i].l; SEQ.x = K[i].x; document.body.dataset.seq = K[i].l; render(); SEQ.t = setTimeout(() => go(i + 1), STEPMS[K[i].l] * AS()); };
    go(0);
  }
  function skipSeq() { if (!SEQ) return false; clearTimeout(SEQ.t); SEQ.end(); return true; }""")
# --- ordinateur : un seul calcul par coup, une fois les cartes posées ---
p.r("""    const a = AlteredAI.next(S, 1, DB); if (!a) return;
    aiT = setTimeout(() => { if (mode !== 'ai') return; const b = AlteredAI.next(S, 1, DB); if (!b) return; const err = applyAct(1, b); if (err) { console.warn('IA', err, b); if (b.type === 'play') applyAct(1, { type: 'pass' }); } push(); }, SPD ? Math.round((a.type === 'play' ? 1400 : 750) * AS()) : (a.type === 'play' ? 120 : 60));
  }""","""    if (!(S.choices.length ? S.choices[0].p === 1 : S.step === 'AFTERNOON' ? S.turn === 1 : S.winner == null)) return;
    // Il réfléchit après l'arrivée des cartes (l'animation n'est jamais coupée), puis joue au même rythme qu'avant
    const t0 = Date.now(), w = SPD ? 520 * AS() : 40;
    aiT = setTimeout(() => { if (mode !== 'ai') return; const b = AlteredAI.next(S, 1, DB); if (!b) return;
      aiT = setTimeout(() => { if (mode !== 'ai') return; const err = applyAct(1, b); if (err) { console.warn('IA', err, b); if (b.type === 'play') applyAct(1, { type: 'pass' }); } push(); }, Math.max(0, (SPD ? Math.round((b.type === 'play' ? 1400 : 750) * AS()) : 60) - (Date.now() - t0))); }, w);
  }""")
p.r("""  function showGame() { $('lobby').classList.add('hidden'); $('game').classList.remove('hidden'); if (!V && S) V = E.view(S, me); render(); }""",
"""  function showGame(quiet) { $('lobby').classList.add('hidden'); $('game').classList.remove('hidden'); if (!V && S) V = E.view(S, me); if (!quiet) render(); preload(); }
  // Images des decks chargées d'avance : une carte piochée ou posée s'affiche tout de suite
  let PREL = null;
  function preload() { if (PREL || !V) return; PREL = 1; const refs = new Set(); for (const d of mode === 'ai' || mode === 'solo' ? decksUsed : [decksUsed[me]]) if (d) { refs.add(d.hero); Object.keys(d.cards || {}).forEach(r => refs.add(r)); }
    const L = [...refs].filter(r => DB[r]).map(r => IMG(DB[r].u ? uqBase(AltUniques.familyOf(r), DB[r].f, DB) : r)).concat(['img/ui/scan/cardback.webp']); let i = 0; const nx = () => { const u = L[i++]; if (!u) { setTimeout(() => PREL = null, 1000); return; } const m = new Image(); m.onload = m.onerror = nx; m.src = u; }; for (let k = 0; k < 4; k++) nx(); }""")
p.r("""  let flashT; function flash(m) { const p = $('prompt'); p.classList.remove('hidden'); p.innerHTML = '<span class="err">' + esc(m) + '</span>'; clearTimeout(flashT); flashT = setTimeout(render, 2500); }""",
"""  // Petit message au-dessus de la zone de jeu (« Pas assez de mana »…)
  let flashT; function flash(m) { let t = $('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = m; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); clearTimeout(flashT); flashT = setTimeout(() => t.classList.remove('on'), 2600); }""")
# --- cartes : zone d'appartenance, statuts ---
p.r("""    return '<div class="c' + (c.ex ? ' ex' : '') + (sel === id || k ? ' sel' : '') + (tossed ? ' toss' : '') + (isTarget(id) ? ' tgt' : '') + (GLOW.has(id) ? ' trig' : '') + '" data-id="' + esc(id) + '"'""",
"""    const Z = locate(id);
    return '<div class="c' + (c.ex ? ' ex' : '') + (sel === id || k ? ' sel' : '') + (tossed ? ' toss' : '') + (isTarget(id) ? ' tgt' : '') + (GLOW.has(id) ? ' trig' : '') + '" data-id="' + esc(id) + '" data-z="' + (Z ? Z.z + Z.p + (Z.e || '') : '') + '"'""")
p.r("""  const cardsEl = ids => ids.map(cardEl).join('') || '<span class="note empty">—</span>';""","""  const cardsEl = ids => ids.map(cardEl).join('');""")
p.r("""      return '<div class="zone exp e' + e + (mine ? ' mine' : '') + (will ? ' willz' : '') + '"' + (mine ? ' data-drop="' + e + '"' : '') + '>""",
"""      const adv2 = SEQ && SEQ.l === 'dusk' && SEQ.x && (SEQ.x.moves || []).includes(p + e);
      return '<div class="zone exp e' + e + (mine ? ' mine' : '') + (will ? ' willz' : '') + (adv2 ? ' goes' : '') + '"' + (mine ? ' data-drop="' + e + '"' : '') + '>""")
p.r("""    const res = '<div class="sres"><span class="lbl">Réserve<span class="mx"> (max ' + X.rl + ')</span></span><div class="cards rz">'""","""    const res = '<div class="sres" title="Réserve (max ' + X.rl + ')"><span class="lbl">Réserve</span><div class="cards rz">'""")
p.r("""    const lm = '<div class="slm"><span class="lbl">Repères<span class="mx"> (max ' + X.ll + ')</span></span><div class="cards rz">'""","""    const lm = '<div class="slm" title="Repères (max ' + X.ll + ')"><span class="lbl">Repères</span><div class="cards rz">'""")
p.r("""    if (MK_SCAN[f]) return '<span class="mk3 ' + (p === me ? 'me' : 'opp') + '" title""","""    if (MK_SCAN[f]) return '<span class="mk3 ' + (p === me ? 'me' : 'opp') + '" data-k="mk' + p + e + '" title""")
p.r("""'" loading="lazy" draggable="false" alt="' + esc(NM(DB[c.ref])) + '" src="' + IMG(c.ref) + '">'); }""","""'" loading="lazy" draggable="false" alt="' + esc(NM(DB[c.ref])) + '" src="' + IMG(c.ref) + '">'); }""",0)
p.save()
