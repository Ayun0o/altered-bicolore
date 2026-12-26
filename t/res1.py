import sys; sys.path.insert(0,'/home/claude/t')
from ed2 import F
R='/home/claude/altered-bicolore/'
f=F(R+'js/play.js')
# 1. la partie est notée à chaque action
f.r("  function push() {\n    foeBonus(); const fr = FR; FR = [];","  function push() {\n    foeBonus(); keepGame(); const fr = FR; FR = [];",1)
f.r("  let hist = [];\n","""  // ---------- Partie en cours, gardée sur l'appareil ----------
  // Un téléphone recharge souvent la page quand on change d'appli : la partie est notée à chaque action, et se reprend là où elle en était
  const GK = 'alt-bi-game'; let GCODE = '', TUTG = false, ADV = null;
  const gkey = () => GK + (ROGUE ? '-adv' : ''), dropGame = k => { try { localStorage.removeItem(k || gkey()); } catch (e) { } };
  function keepGame() {
    if (TUTG || !S || !['ai', 'solo', 'host'].includes(mode) || !S.players[1]) return; if (S.step === 'END') { dropGame(); return; }
    const uq = {}; for (const id in S.cards) { const r = S.cards[id].ref, d = DB[r]; if (d && d.u && !uq[r]) { uq[r] = {}; for (const k in d) if (k[0] !== '_') uq[r][k] = d[k]; } }
    store.set(gkey(), { v: 1, t: Date.now(), mode, me, names, S, uq, decks: decksUsed, art: ART, ail: AIL, lv: FOELV, bonus: FOEB, code: GCODE, fmt: HOSTF, adv: ROGUE ? ADV : null });
  }
  function savedGame(k) { const g = store.get(k, null); return g && g.v === 1 && g.S && g.S.players && g.S.players[1] && Date.now() - g.t < 4 * 864e5 ? g : null; }
  function resumeGame(k, onEnd) {
    const g = savedGame(k); if (!g) { renderResume(); return false; }
    try {
      for (const c of Object.values(g.uq || {})) if (/^ALT_[A-Z0-9]+_[AB]_[A-Z]{2}_\\d+_U_\\d+$/.test(c.r || '')) DB[c.r] = c;
      ROGUE = onEnd || null; ADV = g.adv; FOELV = g.lv; FOEB = g.bonus; AIL = g.ail; HOSTF = g.fmt || ''; GCODE = g.code || ''; TUTG = false; mode = g.mode; me = g.me; names = g.names; decksUsed = g.decks; addArt(g.art); S = g.S; V = null; sel = null; hist = []; FR = []; pick = new Set(); keep = { R: new Set(), L: new Set() };
      $('bSwitch').classList.toggle('hidden', mode !== 'solo'); setConn(ROGUE ? 'Aventure' : mode === 'ai' ? 'Contre l’ordinateur' : mode === 'solo' ? 'Partie d’essai' : 'En attente de l’adversaire…');
      if (mode === 'host') openHost(GCODE, 8); showGame(); push(); return true;
    } catch (e) { console.warn('reprise', e); dropGame(k); leave(); flash('Cette partie ne peut plus être reprise.'); return false; }
  }
  // Retour au salon : la partie reste gardée (en ligne aussi, avec le même code)
  function leave() {
    clearTimeout(aiT); clearTimeout(RJT); if (SEQ) { clearTimeout(SEQ.t); SEQ = null; } document.body.removeAttribute('data-seq'); document.body.classList.remove('sideopen', 'mixview', 'rsvview', 'arrows');
    const n = net; net = null; mode = null; S = null; V = null; sel = null; ASKM = null; ROGUE = null; hist = []; FR = []; if (n) try { n.close(); } catch (e) { }
    delete document.body.dataset.foe; $('game').classList.add('hidden'); $('lobby').classList.remove('hidden'); $('lobbyMsg').innerHTML = ''; window.scrollTo(0, 0); renderResume(); const sb = $('statsBox'); if (sb) sb.innerHTML = statsHtml();
  }
  function renderResume() {
    const box = $('resumeBox'); if (!box) return; const en = LANG === 'en', day = g => (en ? 'Day ' : 'Jour ') + Math.max(1, g.S.day), row = (k, t, s) => '<div class="rsm"><button type="button" class="pri" data-resume="' + k + '"><b>▶ ' + t + '</b><small>' + esc(s) + '</small></button><button type="button" data-resumex="' + k + '" aria-label="' + (en ? 'Forget this game' : 'Oublier cette partie') + '">✕</button></div>';
    let h = ''; const a = savedGame(GK + '-adv'), g = savedGame(GK), q = store.get(GK + '-guest', null);
    if (a && a.adv && window.AltRogue && AltRogue.canResume(a.adv)) h += row(GK + '-adv', en ? 'Resume your Adventure fight' : 'Reprendre ton combat d’Aventure', (en ? 'Fight ' : 'Combat ') + (a.adv.i + 1) + ' · ' + day(a) + ' · ' + (en ? 'vs ' : 'contre ') + a.names[1]);
    if (g) h += row(GK, en ? 'Resume your game' : 'Reprendre ta partie', day(g) + ' · ' + (g.mode === 'ai' ? (en ? 'vs the computer' : 'contre l’ordinateur') : g.mode === 'solo' ? (en ? 'both sides' : 'les deux côtés') : (en ? 'online vs ' : 'en ligne contre ') + g.names[1] + ' · code ' + g.code));
    if (q && q.code && Date.now() - q.t < 864e5) h += row(GK + '-guest', en ? 'Go back to your online game' : 'Revenir dans ta partie en ligne', 'Code ' + q.code);
    box.innerHTML = h; box.hidden = !h;
  }
  let hist = [];
""",1)
# 2. l'hôte rouvre avec le même code, l'invité revient tout seul
a=f.t.index("    net = NET.host(onHostMsg, (st, x) => {"); b=f.t.index("  function onHostMsg(m) {",a)
old=f.t[a:b]
new=old.replace("    net = NET.host(onHostMsg, (st, x) => {","    openHost();\n  }\n  // code : reprise d'une partie, avec le même code (le serveur peut mettre quelques secondes à le libérer)\n  function openHost(code, tries) {\n    net = NET.host(onHostMsg, (st, x, ty) => {",1)
assert new!=old
new=new.replace("      if (st === 'open') { const link","      if (st === 'open') { GCODE = x; if (code) { setConn('Partie reprise · code ' + x + ' : ton adversaire peut revenir.'); return; } const link",1)
new=new.replace("      else if (st === 'error') {","      else if (st === 'error' && code && tries > 0 && mode === 'host') { const n = net; clearTimeout(RJT); RJT = setTimeout(() => { if (mode !== 'host' || net !== n) return; try { n.close(); } catch (e) { } openHost(code, tries - 1); }, 2500); }\n      else if (st === 'error') {",1)
new=new.rstrip()
assert new.endswith("}\n    });\n  }") or new.endswith("});\n  }"), new[-60:]
new=new.replace("    });\n  }","    }, code);\n  }",1) if new.count("    });\n  }")==1 else new
f.t=f.t[:a]+new+"\n"+f.t[b:]
f.save()
