import sys; sys.path.insert(0,'/home/claude/t')
from ed2 import F
A='/home/claude/altered-essais/'
# --- Aventure : adversaire annoncé
f=F(A+'js/rogue.js')
i=f.t.index("  // L'adversaire du prochain combat, annoncé avant de se battre"); j=f.t.index("  function screen() {",i)
f.t=f.t[:i]+r"""  // L'adversaire du prochain combat, annoncé avant de se battre (rares et uniques comptées dès que son deck est prêt)
  function foeBox(run) {
    const DB = P().DB, w = foeOf(run, run.i), h = DB[starter(w.f).hero], boss = run.i === FIGHTS - 1, mini = MINI.includes(run.i), b = bonusTxt(edge(run, run.i)), em = x => '<em>' + x + '</em>';
    enemyDeck(JSON.parse(JSON.stringify(run)), run.i).then(e => {
      const el = document.querySelector('#rogue .rgfoec'); if (!el) return; const n = t => Object.entries(e.d.cards).reduce((a, [r, k]) => a + (DB[r] && DB[r].y === t ? k : 0), 0), nr = n('R'), nu = n('U');
      el.innerHTML = [nr ? nr + ' ' + L(nr > 1 ? 'rares' : 'rare', nr > 1 ? 'rares' : 'rare') : L('deck de départ', 'starter deck'), nu ? nu + ' ' + L(nu > 1 ? 'uniques' : 'unique', nu > 1 ? 'uniques' : 'unique') : '', b].filter(Boolean).map(em).join('');
    });
    return '<div class="rgfoe' + (boss ? ' boss' : mini ? ' mini' : '') + '" style="--fc:' + FC[w.f] + '"><span class="rgfoea" style="background-image:url(\'img/' + P().LANG + '-hd/' + esc(h.r) + '.webp\')"></span><span class="rgfoet"><small>' + (boss ? '👑 ' + L('Le boss', 'The boss') : mini ? '★ ' + L('Mini-boss', 'Mini-boss') : L('Prochain adversaire', 'Next opponent')) + '</small><b>' + esc(NM(h)) + '</b><i>' + FN[w.f] + '</i><span class="rgfoec">' + (b ? em(b) : '<em>…</em>') + '</span></span></div>';
  }
"""+f.t[j:]
f.save()
# --- Table : course et carte du match tenues pour de vrai
f=F(A+'js/play.js')
f.r("E.onStep = (s, l, x) => { if (s === S && SPD) fr.push({ l, x, s: JSON.stringify(s) }); };","E.onStep = (s, l, x) => { if (s !== S) return; if (l === 'dusk') raceNote(s, (x && x.moves) || {}); if (SPD) fr.push({ l, x, s: JSON.stringify(s) }); };",1)
i=f.t.index("  // Essai : écran de fin. RACE"); j=f.t.index("  function clearPreview()",i)
f.t=f.t[:i]+r"""  // ---------- Écran de fin ----------
  // À chaque Crépuscule : les régions franchies par chaque camp, et les cartes présentes dans une expédition qui avance (avec ce qu'elles y apportent)
  function raceNote(s, moves) {
    const far = p => s.players[p].pos.H + (s.adv.length - 1 - s.players[p].pos.C), T = { F: 0, M: 1, W: 2 }; (s.race = s.race || []).push([far(0), far(1)]); s.mv = s.mv || {};
    for (const k in moves) { const p = +k[0], e = k[1]; for (const x of ['H', 'C']) for (const id of s.players[p].exp[x]) { const c = s.cards[id]; if (!c || !DB[c.ref] || DB[c.ref].t !== 'CHARACTER' || (x !== e && !E.hasKw(s, id, 'gigantic', DB))) continue; const t = E.statsOf(s, id, DB) || [], v = (moves[k] || []).reduce((a, z) => a + (+t[T[z]] || 0), 0); if (v > 0) { const m = s.mv[p + c.ref] = s.mv[p + c.ref] || [0, 0]; m[0]++; m[1] += v; } } }
  }
  let endOff = false;
  function endScreen() {
    let b = $('endBox'); if (!V || V.step !== 'END' || SEQ) { if (b) b.remove(); if (V && V.step !== 'END') endOff = false; return; } if (b || endOff || V.winner == null) return;
    const en = LANG === 'en', solo = mode === 'solo', w = V.winner, win = solo || w === me, P = V.players[me], O = V.players[1 - me], hero = X => DB[card(X.hero).ref], mix = (c, k) => 'color-mix(in srgb,' + c + ' ' + k + '%,#fff)', cm = FC[hero(P).f], co = FC[hero(O).f];
    const R = [[0, 0]].concat(V.race || []), n = R.length, W = 300, H = 92, mx = Math.max(4, ...R.flat()), px = i => 12 + i * (W - 24) / Math.max(1, n - 1), py = v => H - 16 - v / mx * (H - 34), last = R[n - 1];
    const line = (k, c, dy) => '<polyline points="' + R.map((r, i) => px(i).toFixed(1) + ',' + (py(r[k]) + dy).toFixed(1)).join(' ') + '" fill="none" stroke="' + c + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>' + R.map((r, i) => i ? '<circle cx="' + px(i).toFixed(1) + '" cy="' + (py(r[k]) + dy).toFixed(1) + '" r="3.4" fill="' + c + '"/>' : '').join('');
    const best = Object.entries(V.mv || {}).filter(([k]) => +k[0] === w).sort((a, z) => z[1][0] - a[1][0] || z[1][1] - a[1][1])[0], B = best && best[1][0] > 1 ? DB[best[0].slice(1)] : null;
    b = document.createElement('div'); b.id = 'endBox'; b.className = win ? 'win' : 'lose'; b.dataset.noi18n = '';
    b.innerHTML = '<div class="eb"><div class="ehero"><span class="eray"></span><i style="background-image:url(\'' + IMG(hero(V.players[w]).r, 1) + '\');--fc:' + FC[hero(V.players[w]).f] + '"></i></div><h2>' + (win ? (en ? 'Victory' : 'Victoire') : (en ? 'Defeat' : 'Défaite')) + '</h2><p>' + (solo ? esc(V.players[w].name) : (en ? 'vs ' : 'contre ') + esc(O.name)) + ' · ' + (en ? 'day ' : 'jour ') + V.day + '</p>' +
      (n > 2 ? '<div class="erace"><span><b style="color:' + mix(cm, 55) + '">' + esc(P.name) + ' ' + last[me] + '</b><small>' + (en ? 'regions crossed' : 'régions franchies') + '</small><b style="color:' + mix(co, 55) + '">' + last[1 - me] + ' ' + esc(O.name) + '</b></span><svg viewBox="0 0 ' + W + ' ' + H + '">' + line(1 - me, mix(co, 70), 1.2) + line(me, mix(cm, 70), -1.2) + R.map((r, i) => i ? '<text x="' + px(i).toFixed(1) + '" y="' + (H - 2) + '" text-anchor="middle">' + i + '</text>' : '').join('') + '</svg></div>' : '') +
      (B ? '<div class="emvp"><img alt="" src="' + IMG(B.r, 1) + '"><span><small>' + (en ? 'Card of the match' : 'La carte du match') + '</small><b>' + esc(NM(B)) + '</b><em>' + (en ? best[1][0] + ' moves forward with it' : best[1][0] + ' avancées avec elle') + '</em></span></div>' : '') +
      '<div class="ebt"><button data-endv="1">' + (en ? 'See the table' : 'Voir la table') + '</button><button class="pri" data-do="' + (ROGUE ? 'rogueEnd' : 'rematch') + '">' + (ROGUE ? (en ? 'Continue' : 'Continuer l’aventure') : (en ? 'Rematch' : 'Revanche')) + '</button></div></div>';
    $('game').appendChild(b); b.querySelector('[data-endv]').onclick = e => { e.stopPropagation(); endOff = true; b.remove(); };
  }
"""+f.t[j:]
f.save()
# --- styles
f=F(A+'play.html')
import re
f.t=re.sub(r"\.tot\.prev\.ph::after\{[^}]*\}\n","",f.t)
f.r("background:radial-gradient(circle at 50% 30%,#1b2350ee,#060814f5 70%)","background:radial-gradient(circle at 50% 30%,#1b2350fa,#060814fd 70%)",1)
f.r("#endBox.lose{background:radial-gradient(circle at 50% 30%,#2b2f3cee,#07080cf5 70%)}","#endBox.lose{background:radial-gradient(circle at 50% 30%,#2b2f3cfa,#07080cfd 70%)}",1)
f.save()
