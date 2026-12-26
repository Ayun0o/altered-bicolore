# Interface : zone d'instructions (phrase de la carte, façons de jouer, capacités), cartes révélées
import sys; sys.path.insert(0,'/home/claude/t'); from ed2 import *
R='/home/claude/altered-bicolore/'
f=F(R+'js/play.js')
f.r("'sacrifient': 'sacrifient', ","")
a=f.t.index("      if (ch.p !== me) h = 'L’adversaire fait un choix…';"); b=f.t.index("    else if (V.step === 'END') h = '<b>'",a)
f.t=f.t[:a]+"""      if (ch.p !== me) h = 'L’adversaire fait un choix…';
      else {
        const en = LANG === 'en', sn = LG.sentence(ch), src = card(ch.src), nm = src ? (src.tok ? tokName(src.tok.n) : NM(DB[src.ref])) : '', done = ch.multi && ch.multi.done > 1;
        const B = (v, t, pri, x) => '<button' + (pri ? ' class="pri"' : '') + ' data-choose="' + v + '"' + (x || '') + '>' + t + '</button>', two = (a, b) => '<div class="ch2">' + a + b + '</div>';
        h = '<b class="cht" data-noi18n>' + esc(LG.title(ch)) + '</b>' + (sn ? '<span class="chs" data-noi18n>' + (nm ? '<i>' + esc(nm) + '</i> ' : '') + sn + '</span>' : '');
        if (ch.kind === 'exp') h += '<div class="row">' + two(B('H', en ? 'Hero' : 'Héros', 1), B('C', en ? 'Companion' : 'Compagnon', 1)) + (ch.any ? '<span class="chfar">' + (en ? 'Opponent’s side:' : 'Chez l’adversaire :') + ' ' + B((1 - me) + 'H', en ? 'Hero' : 'Héros') + B((1 - me) + 'C', en ? 'Companion' : 'Compagnon') + '</span>' : '') + '</div>';
        else if (ch.kind === 'option') { const S = ch.opts.map((o, i) => [o, i]), yn = ch.opts.length === 2 && ch.opts.every(o => o.bi == null && String(o.label).length < 14);
          h += '<div class="row chopts' + (yn ? ' yn' : '') + '" data-noi18n>' + S.map(([o, i]) => B(i, LG.option(ch, o), !(ch.opts.length > 1 && i === ch.opts.length - 1 && !(o.acts || []).length))).join('') + '</div>'; }
        else if (ch.kind === 'anyexp') { const ok = k => !ch.only || ch.only.includes(k), q = 1 - me, L = [[me + 'H', en ? 'My Hero' : 'Mon Héros'], [me + 'C', en ? 'My Companion' : 'Mon Compagnon'], [q + 'H', en ? 'Opponent’s Hero' : 'Héros adverse'], [q + 'C', en ? 'Opponent’s Companion' : 'Compagnon adverse']].filter(x => ok(x[0]));
          h += '<div class="row chopts yn" data-noi18n>' + L.map(x => B(x[0], x[1], x[0][0] === String(me))).join('') + '</div>'; }
        else if (ch.kind === 'yesno') h += '<div class="row">' + B('yes', en ? 'Yes' : 'Oui', 1) + B('no', en ? 'No' : 'Non') + '</div>';
        else if (ch.opt) h += '<div class="row" data-noi18n>' + B('none', done ? (en ? 'Done' : 'Terminé') : en ? 'Skip' : 'Ne rien faire', done) + '</div>';
      }
    }
    else if (ASKM) { const en = LANG === 'en', T = m => m.m === 'scout' ? [en ? 'Scout' : 'Repérage', en ? 'then it goes to Reserve' : 'puis elle part en Réserve'] : m.m === 'temple' ? ['Temple', en ? 'as a Landmark' : 'comme Repère'] : m.pay ? [en ? 'Reduced cost' : 'Coût réduit', LG.payTxt(m.pay)] : m.only ? [en ? 'Reduced cost' : 'Coût réduit', en ? 'can only target a Gigantic Character' : 'ne peut cibler qu’un personnage Gigantesque'] : [en ? 'Normally' : 'Normalement', ''];
      h = '<b data-noi18n>' + (en ? 'How do you play it?' : 'Comment la jouer ?') + '</b><div class="row chopts" data-noi18n>' + ASKM.M.map(m => { const t = T(m); return '<button class="pri" data-mode="' + m.m + '"><b>' + t[0] + '</b> · ' + m.cost + ' mana' + (t[1] ? ' <small>' + t[1] + '</small>' : '') + '</button>'; }).join('') + '<button data-mode="no">' + (en ? 'Cancel' : 'Annuler') + '</button></div>'; }
"""+f.t[b:]
f.r("""    else if (V.step === 'AFTERNOON') h = V.turn === me ? '<b>À toi de jouer.</b><span class="hint"> Glisse une carte sur une expédition, ou clique-la puis clique l’expédition.</span><div class="row">' + (V.inRush === me ? '<button class="pri" data-act=\\'{"type":"skipRush"}\\'>Ne rien jouer de plus</button>' : '<button class="pri" data-do="pass">Passer</button>') + '</div>'""","""    else if (V.step === 'AFTERNOON') h = V.turn === me ? '<b>À toi de jouer.</b><span class="hint"> Glisse une carte sur une expédition, ou clique-la puis clique l’expédition.</span>' + quickBtns() + '<div class="row"><button class="pri" data-do="pass">Passer</button></div>'""")
f.r("    pr.innerHTML = h;\n","    pr.innerHTML = h; pr.classList.toggle('choosing', !!(ch && ch.p === me) || !!ASKM); renderPick(ch && ch.p === me && ch.kind === 'pick' ? ch : null);\n")
# --- capacités rapides
a=f.t.index("  function supTxt(d) {"); b=f.t.index("  function renderSide() {",a)
f.t=f.t[:a]+"""  // Texte d'une capacité activable, dans la langue choisie : « ⟳ : Je gagne 2 compteurs Kélon. »
  function quickTxt(q) { const c = card(q.id); if (!c) return ''; const r = c.tok ? '__' + c.tok.n : c.ref; return q.given ? (LANG === 'en' ? q.given : 'Piochez une carte, puis mettez une carte de votre main en Réserve.') : LG.ciText({ r, s: q.s, i: q.i }, LANG === 'en').replace(/^\\[\\[[^\\]]+\\]\\][,:]?\\s*/, '').replace(q.q === 'sup' ? /^\\{D\\}\\s*:\\s*/ : /^$/, ''); }
  const quickAct1 = q => JSON.stringify({ type: 'tap', id: q.id, i: q.i, s: q.s });
  // Capacités de la carte sélectionnée ({T}, {D}, compteurs…) : un bouton chacune, avec sa phrase
  function quickBtns() {
    if (!sel || !card(sel)) return ''; const L = locate(sel); if (!L || L.p !== me) return ''; const Q = E.quicks(V, me, sel, DB); if (!Q.length) return '';
    return '<div class="qks" data-noi18n>' + Q.map(q => '<button class="qkb" data-act=\\'' + esc(quickAct1(q)) + '\\'' + (q.err ? ' disabled title="' + esc(LANG === 'en' ? LG.tr(q.err) : q.err) + '"' : '') + '><b>▶</b><span>' + LG.rich(quickTxt(q)) + (q.err ? ' <em>' + esc(LANG === 'en' ? LG.tr(q.err) : q.err) + '</em>' : '') + '</span></button>').join('') + '</div>';
  }
  // Petit bouton ▶ sur la carte sélectionnée quand elle a une capacité à activer
  function quickAct() {
    document.querySelectorAll('.qact').forEach(x => x.remove());
    if (!sel || !V || !myTurn()) return; const L = card(sel) && locate(sel); if (!L || L.p !== me) return;
    const Q = E.quicks(V, me, sel, DB).filter(q => !q.err); if (Q.length !== 1) return;
    document.querySelectorAll('.c[data-id="' + sel + '"]').forEach(el => { const b = document.createElement('button'); b.className = 'qact'; b.title = quickTxt(Q[0]).replace(/[\\[\\]{}]/g, ''); b.textContent = '▶'; b.dataset.act = quickAct1(Q[0]); el.appendChild(b); });
  }
  // Cartes révélées parmi lesquelles choisir : montrées en grand au-dessus de la table
  function renderPick(ch) {
    let b = $('pickBox'); if (!ch) { if (b) b.remove(); return; } if (!b) { b = document.createElement('div'); b.id = 'pickBox'; $('game').appendChild(b); }
    const ids = ch.ids || [], can = new Set(ch.can || ids); b.dataset.n = ids.length; b.innerHTML = '<div class="pkc">' + ids.map(id => { const c = card(id); return c ? '<div class="c' + (can.has(id) ? ' tgt' : ' no') + '" data-id="' + esc(id) + '"' + (can.has(id) ? ' data-choose="' + esc(id) + '"' : '') + '>' + img(c) + '</div>' : ''; }).join('') + '</div>';
  }
"""+f.t[b:]
# --- menu de la carte (PC)
f.r("""      if (isBody) { b('Jouer → Héros', { type: 'play', id: sel, e: 'H' }, 1); b('Jouer → Compagnon', { type: 'play', id: sel, e: 'C' }, 1); }
      else b('Jouer', { type: 'play', id: sel }, 1);
    }
""","""      if (isBody) { b('Jouer → Héros', { type: 'play', id: sel, e: 'H' }, 1); b('Jouer → Compagnon', { type: 'play', id: sel, e: 'C' }, 1); }
      else b('Jouer', { type: 'play', id: sel }, 1);
    }
""")
a=f.t.index("    if (mine && L.z === 'hero' && d && /\\{T\\}"); b=f.t.index("    if (mine && L.z === 'hand') { b('Mettre en mana'",a)
f.t=f.t[:a]+f.t[b:]
f.r("(mine ? '' : ' · <i>carte adverse</i>') + '</p>' : '<p class=\"small\"><b>Jeton ' + esc(tokName(c.tok.n)) + '</b></p>';","(mine ? '' : ' · <i>carte adverse</i>') + '</p>' : '<p class=\"small\"><b>Jeton ' + esc(tokName(c.tok.n)) + '</b></p>';")
f.r("""D.innerHTML = '<div class="detimg">' + (c.tok ? img(c) : '<img alt="" src="' + IMG(c.ref, 1) + '">') + '</div>'""","""D.innerHTML = '<div class="detimg">' + (c.tok ? img(c) : d && d.sig ? sigCard(d, 1) : '<img alt="" src="' + IMG(c.ref, 1) + '">') + '</div>'""")
f.r("const d = DB[x.ref] || {}; if (!d.u) return","const d = DB[x.ref] || {}; if (d.sig) return sigCard(d, 1); if (!d.u) return")
# --- jouer une carte : si plusieurs façons sont possibles, on demande laquelle
a=f.t.index("  function playTo(id, zone) {"); b=f.t.index("  function bindDrag() {",a)
f.t=f.t[:a]+"""  let ASKM = null;   // { id, e, M } : carte lâchée sur la table qui peut se jouer de plusieurs façons (Repérage, Temple, coût réduit)
  function playTo(id, zone, mode) {
    const c = card(id), d = c && DB[c.ref]; if (!d) return; ASKM = null;
    if (!playable(id)) { flash(V.step === 'AFTERNOON' ? 'Ce n’est pas ton tour.' : 'On joue les cartes l’après-midi.'); return; }
    const body = d.t === 'CHARACTER' || d.t === 'EXPEDITION_PERMANENT', a = { type: 'play', id };
    if (body) a.e = zone === 'C' ? 'C' : 'H';
    const ci = $('costIn'); if (ci && sel === id) { const v = parseInt(ci.value, 10); if (Number.isFinite(v)) a.cost = v; }
    if (a.cost == null) { const M = E.modes(V, me, id, DB).filter(m => !m.err); if (mode != null) a.m = mode; else if (M.length > 1) { ASKM = { id, e: a.e, M }; sel = id; render(); return; } else if (M.length === 1 && M[0].m) a.m = M[0].m; }
    sel = null; dispatch(a);
  }
"""+f.t[b:]
# --- clics
f.r("""if (a.type === 'play') { const v = parseInt(($('costIn') || {}).value, 10); if (Number.isFinite(v)) a.cost = v; } dispatch(a); if (a.type === 'play' || a.type === 'toMana' || (a.type === 'move')) sel = null; return; }""","""if (a.type === 'play') { playTo(a.id, a.e); return; } if (a.type === 'toMana' || a.type === 'move') sel = null; dispatch(a); return; }
      const mdB = t.closest('[data-mode]'); if (mdB) { const q = ASKM; ASKM = null; if (!q || mdB.dataset.mode === 'no') { sel = null; render(); return; } playTo(q.id, q.e, mdB.dataset.mode); return; }""")
f.r("      if (chB) { const v = chB.dataset.choose; dispatch({ type: 'choose', target: v === 'none' ? null : v }); return; }","      if (chB) { const v = chB.dataset.choose; sel = null; dispatch({ type: 'choose', target: v === 'none' ? null : v }); return; }\n      if (t.closest('#pickBox')) return;")
f.r("        if (isTarget(id)) { dispatch({ type: 'choose', target: id }); return; }","        if (isTarget(id)) { sel = null; dispatch({ type: 'choose', target: id }); return; }\n        if (ASKM && ASKM.id !== id) ASKM = null;")
f.r("  // ---------- Rendu ----------\n","  // ---------- Rendu ----------\n")
# les messages du moteur suivent la langue
f.r("document.body.appendChild(t); } t.textContent = m;","document.body.appendChild(t); } t.textContent = LANG === 'en' ? LG.tr(m) : m;")
f.save()
g=F(R+'js/lang.js')
g.r("  const known = m =>","  const PAY = { 'discard a card from your reserve': ['by discarding a card from your Reserve', 'en défaussant une carte de ta Réserve'], 'exhaust a card from your reserve': ['by exhausting a card from your Reserve', 'en épuisant une carte de ta Réserve'], 'sacrifice a permanent': ['by sacrificing a Permanent', 'en sacrifiant un permanent'], 'sacrifice a character': ['by sacrificing a Character', 'en sacrifiant un personnage'], 'spend 2 boosts from characters in your expeditions': ['by spending 2 boosts', 'en dépensant 2 boosts'] };\n  const payTxt = p => { const x = PAY[p]; return x ? x[EN() ? 0 : 1] : ''; };\n  const known = m =>")
g.r("nameEn, subFr, EN };","nameEn, subFr, EN, payTxt };")
g.save()
h=F(R+'play.html')
import re
m=re.search(r'<script src="js/engine\.js\?v=\w+"></script>',h.t); print(m.group(0))
