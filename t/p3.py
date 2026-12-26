import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
p=F('js/play.js')
p.r("""  let PRE = null;
  function preSnap() { if (!SPD) { PRE = null; return; } const m = {}; document.querySelectorAll('#hand .c[data-id], #game .main .c[data-id]').forEach(e => { const r = e.getBoundingClientRect(); if (r.width) m[e.dataset.id] = { r, el: e.cloneNode(true) }; });
    const of = document.querySelector('.herocol:not(.mine) .ofan2'); PRE = { m, of: of ? of.getBoundingClientRect() : null }; }
""","""  // ---------- Glissements : d'où vient une carte qui apparaît, où part une carte qui disparaît ----------
  const FX = window.AltFx, FXS = '#game .main .c[data-id], #hand .c[data-id], #adv .mk3[data-k]';
  let DROP = null, PREZ = {};    // DROP : endroit où une carte vient d'être lâchée ; PREZ : zones avant ce rendu
  const vis = (...L) => { for (const s of L) for (const e of document.querySelectorAll(s)) { const r = e.getBoundingClientRect(); if (r.width > 4 && getComputedStyle(e).visibility !== 'hidden') return r; } return null; };
  const spot = (r, back) => r && { x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.max(22, Math.min(r.width, r.height / 1.3944)), back };
  const deckAt = q => { const b = q === me ? '#myStrip' : '#oppStrip'; return spot(vis(b + ' .deckpile', b + ' .dchip'), true); };
  const discAt = q => { const b = q === me ? '#myStrip' : '#oppStrip'; return spot(vis(b + ' .dpile', b + ' .dico')); };
  const oppHandAt = () => spot(vis('.ofan', '.ofan2'), true);
  const zones = () => { const m = {}; for (const id in V.cards) { const L = locate(id); if (L) m[id] = L.z + L.p + (L.e || ''); } V.players.forEach((X, p) => X && X.mana.forEach(o => { if (o && o.id != null && !m[o.id]) m[o.id] = 'mana' + p; })); return m; };
  function flights(before) {
    const now = zones(), old = PREZ; PREZ = now; if (!SPD || !Object.keys(old).length) { FX.stop(); return; }
    FX.run(FXS, before, { ms: 520 * AS(),
      from(id, el) { if (el.dataset.k) return null; const z = now[id] || '', o = old[id], c = V.cards[id]; if (!z || o === z) return null; const q = c.owner;
        if (c.tok) return { pop: 1 }; if (z.startsWith('hero')) return null;
        if (z.startsWith('hand')) return o ? null : deckAt(q);
        if (z.startsWith('reserve') || z.startsWith('discard')) return o ? null : (q !== me && z.startsWith('discard') ? oppHandAt() : deckAt(q));
        return q === me ? deckAt(q) : oppHandAt() || deckAt(q); },
      to(id, a) { if (id.startsWith('mk')) return null; const z = now[id], o = old[id]; if (z === o) return null; const q = +(String(o || '').match(/\\d/) || [me])[0];
        if (!z) return /^[ct]/.test(id) && a.el.querySelector('.tokst') ? { x: a.x, y: a.y + 10, w: a.w * .55 } : (q !== me ? oppHandAt() : null);
        if (z.startsWith('discard')) return discAt(+z.slice(7)); if (z.startsWith('deck')) return deckAt(q); return null; } });
  }
  // Rangées de cartes : elles se chevauchent quand il y en a trop, au lieu de passer à la ligne ou de déborder
  function fitRows() {
    const L = [...document.querySelectorAll('#game .zone.exp>.cards, #game .cards.rz:not(.dpile), #hand')].map(r => { const cs = getComputedStyle(r); return { r, n: r.children.length, w: r.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), c: r.children[0] ? r.children[0].offsetWidth : 0 }; });
    for (const { r, n, w, c } of L) { if (n < 2 || !c) { r.style.removeProperty('--g'); r.classList.remove('tight'); continue; }
      const g = Math.min(r.id === 'hand' ? 7 : 5, (w - n * c) / (n - 1)), k = Math.max(g, -(c - (r.id === 'hand' ? 36 : 20))); r.style.setProperty('--g', k.toFixed(1) + 'px'); r.classList.toggle('tight', g < -6); r.classList.toggle('over', g < k - .5); }
  }
  let fitT; window.addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(() => { if (V && !$('game').classList.contains('hidden')) fitRows(); }, 60); });
""")
p.r("""  function manaFly(id, p, d) { if (!SPD || !PRE) return; const box""","""  function manaFly(id, p, d, before) { if (!SPD) return; const box""")
p.r("""    const src = PRE.m[id]; let r, g;
    if (src) { r = src.r; g = src.el; g.classList.remove('sel', 'drawn', 'landed'); }
    else if (p !== me && PRE.of) { r = { left: PRE.of.left + PRE.of.width / 2 - 30, top: PRE.of.top, width: 60, height: 84 }; g = document.createElement('div'); g.className = 'mflyb'; }
    else return;""","""    const src = before && before.get(id), oh = !src && p !== me ? oppHandAt() : null; let r, g;
    if (src) { r = { left: src.x - src.w / 2, top: src.y - src.w * .697, width: src.w, height: src.w * 1.3944 }; g = src.el.cloneNode(true); g.classList.remove('sel', 'can'); g.style.visibility = ''; g.removeAttribute('data-id'); }
    else if (oh) { r = { left: oh.x - 30, top: oh.y - 42, width: 60, height: 84 }; g = document.createElement('div'); g.className = 'mflyb'; }
    else return;""")
p.r("""    if (!V) return; preSnap(); { const q = $('rgQuit'); if (q) q.hidden = !ROGUE; }""","""    if (!V) return; clearPreview(); const before = FX.snap(FXS); if (DROP && before.has(DROP.id)) Object.assign(before.get(DROP.id), DROP); DROP = null; { const q = $('rgQuit'); if (q) q.hidden = !ROGUE; }""")
p.r("""    $('phase').innerHTML = '<span class="mood-ico">' + ICO[md] + '</span>Jour ' + V.day + ' · ' + (PH[V.step] || V.step) + (V.tie ? ' · Arène' : '');""","""    FX.patch($('phase'), '<span class="mood-ico">' + ICO[md] + '</span>Jour ' + V.day + ' · ' + (PH[V.step] || V.step) + (V.tie ? ' · Arène' : ''));""")
p.r("""    $('oppInfo').innerHTML = O ? '<b style""","""    const put = (id, h) => FX.patch($(id), h);
    $('oppInfo').innerHTML = O ? '<b style""")
for a in ["""    $('oppMana').innerHTML = O ? manaIcon(O, false) : '';""","""    $('oppStrip').innerHTML = O ? strip(O, 1 - me) : '';""","""    $('oppExps').innerHTML = O ? expRow(1 - me) : '';""","""    $('adv').innerHTML = track();""","""    $('myExps').innerHTML = P ? expRow(me) : '';""","""    $('myStrip').innerHTML = P ? strip(P, me) : '';""","""    $('myMana').innerHTML = P ? manaIcon(P, true) : '';"""]:
    i=a.index("$('")+3; j=a.index("')"); ident=a[i:j]; expr=a[a.index('.innerHTML = ')+13:-1]
    p.r(a, "    put('"+ident+"', "+expr+");")
p.r("""    $('hand').innerHTML = P ? cardsEl(HV === 'R' && MOB() ? P.reserve : P.hand) : '';""","""    put('hand', P ? cardsEl(HV === 'R' && MOB() ? P.reserve : P.hand) : '');""")
p.r("""    if (LASTHV !== HV) { if (LASTHV !== null && MOB()) document.querySelectorAll('#hand .c').forEach((el, i) => { el.style.animationDelay = (i * 60) + 'ms'; el.classList.add('swapin'); }); LASTHV = HV; }
    $('log').innerHTML = V.log.slice().reverse().slice(0, 80).map(l => logLine(l.m)).join('');""","""    LASTHV = HV;
    put('log', V.log.slice().reverse().slice(0, 80).map(l => logLine(l.m)).join(''));""")
p.r("""    document.body.style.background = 'var(--bg)';
    const mainEl = document.querySelector('#game .main'); if (mainEl) mainEl.style.background = 'linear-gradient(to bottom,' + (fo ? FC[fo] + '30' : 'transparent') + ' 0%,' + (fo ? FC[fo] + '99' : 'transparent') + ' 26%,transparent 46%,transparent 54%,' + (fm ? FC[fm] + '99' : 'transparent') + ' 74%,' + (fm ? FC[fm] + '30' : 'transparent') + ' 100%),var(--bg)';
    renderPrompt(P, O); renderSide();""","""    { const G = $('game'), art = X => X && card(X.hero) ? 'url("' + IMG(card(X.hero).ref) + '")' : 'none', k = [fo, fm, art(O), art(P)].join('|');
      if (G.__bg !== k) { G.__bg = k; document.body.style.background = 'var(--bg)'; G.style.setProperty('--fo', FC[fo] || '#444'); G.style.setProperty('--fm', FC[fm] || '#444'); G.style.setProperty('--ao', art(O)); G.style.setProperty('--am', art(P)); } }
    renderPrompt(P, O); renderSide(); fitRows();""")
p.r("""    animate(); recordStats(); selPreview(); quickAct();""","""    flights(before); animate(before); recordStats(); selPreview(); quickAct();""")
# animations : plus de « landed » / « drawn » (remplacés par les glissements)
p.r("""  let SNAP = null, LOGN = 0, POSS = null, HANDN = null;
  function animate() {""","""  let SNAP = null, LOGN = 0, POSS = null, HANDN = null;
  function animate(before) {""")
p.r("""        const id = el.dataset.id, n = cur[id], o = SNAP[id]; if (n && el.closest('.hand')) { if (!o || o.z !== n.z) { el.style.animationDelay = Math.round(nDrawn++ * 150 * (SPD ? 1 / SPD : 0)) + 'ms'; el.classList.add('drawn'); } return; } if (!n) return;
        if ((!o && (n.z === 'exp' || n.z === 'lm')) || (o && o.z !== n.z && ['exp', 'lm', 'reserve'].includes(n.z))) { el.classList.add('landed'); sCard = true; }""","""        const id = el.dataset.id, n = cur[id], o = SNAP[id]; if (!n) return;
        if ((!o && (n.z === 'exp' || n.z === 'lm')) || (o && o.z !== n.z && ['exp', 'lm', 'reserve'].includes(n.z))) sCard = true;""")
p.r("""    document.querySelectorAll('#hand .c[data-id]').forEach(el => { const id = el.dataset.id, n = cur[id], o = SNAP && SNAP[id]; if (n && n.z === 'hand' && (!o || o.z !== 'hand')) { el.style.animationDelay = Math.round(nDrawn++ * 150 * (SPD ? 1 / SPD : 0)) + 'ms'; el.classList.add('drawn'); } });
    if (SNAP) { let k = 0; for (const id in cur) { const n = cur[id], o = SNAP[id]; if (n.z === 'mana' && o && o.z !== 'mana') manaFly(id, n.p, k++); } }""","""    if (SNAP) { let k = 0; for (const id in cur) { const n = cur[id], o = SNAP[id]; if (n.z === 'mana' && o && o.z !== 'mana') manaFly(id, n.p, k++, before); } }""")
p.r("let sCard = false, sTok = false, nDrawn = 0;","let sCard = false, sTok = false;")
# lâcher une carte : elle part de l'endroit où on l'a lâchée
p.r("""SUPCLICK = Date.now(); if (drop && m.z) playTo(m.id, m.z.dataset.drop); };""","""SUPCLICK = Date.now(); if (drop && m.z) { DROP = { id: m.id, x: m.lx - m.ox + m.w / 2, y: m.ly - m.oy + m.h / 2, w: m.w }; playTo(m.id, m.z.dataset.drop); DROP = null; } };""")
p.r("""MD.oy = e.clientY - r.top; document.body.appendChild(g);""","""MD.oy = e.clientY - r.top; MD.w = r.width; MD.h = r.height; document.body.appendChild(g);""")
p.r("""      MD.g.style.transform = 'translate('""","""      MD.lx = e.clientX; MD.ly = e.clientY; MD.g.style.transform = 'translate('""")
# prompt pendant les étapes
p.r("""    const pr = $('prompt'); let h = '';
    if (!O || !P)""","""    const pr = $('prompt'); let h = '';
    if (SEQ && SEQ.l) { if (SEQ.l === 'play') return; pr.innerHTML = '<b>' + ({ dusk: 'Crépuscule', night: 'Nuit', morning: 'Matin' })[SEQ.l] + '</b><span class="note"> ' + ({ dusk: 'les expéditions avancent', night: 'les personnages rentrent en Réserve', morning: '' })[SEQ.l] + '</span>'; return; }
    if (!O || !P)""")
# un clic pendant les étapes passe à la suite
p.r("""    document.addEventListener('click', e => {
      const t = e.target;
      // Téléphone""","""    document.addEventListener('click', e => { if (SEQ && !(e.target.closest && e.target.closest('.side'))) { e.stopPropagation(); e.preventDefault(); skipSeq(); } }, true);
    document.addEventListener('click', e => {
      const t = e.target;
      // Téléphone""")
p.r("""    if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat || !V) return;""","""    if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat || !V) return; if (SEQ) { e.preventDefault(); skipSeq(); return; }""")
t=p.t.replace("return '<img loading=\"lazy\" draggable=\"false\" alt=\"' + esc(tokName(c.tok.n))","return '<img draggable=\"false\" alt=\"' + esc(tokName(c.tok.n))")
assert t!=p.t; p.t=t
i=p.t.index('    function imgOld(c)'); j=p.t.index('\n',i); L=p.t[i:j]; assert L.count('loading="lazy" ')==2; p.t=p.t[:i]+L.replace('loading="lazy" ','')+p.t[j:]
p.save()
