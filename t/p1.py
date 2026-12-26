import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
# ---------- moteur : points d'étape pour que la table montre la fin de journée pas à pas ----------
e=F('js/engine.js')
e.r("""  function log(s, m) { s.log.push({ d: s.day, m }); if (s.log.length > 300) s.log.splice(0, s.log.length - 300); }
""","""  function log(s, m) { s.log.push({ d: s.day, m }); if (s.log.length > 300) s.log.splice(0, s.log.length - 300); }
  // Étapes intermédiaires (carte posée, Crépuscule, Nuit, Matin) : l'interface peut les montrer une par une ; sans effet sur les règles
  const step = (s, l, x) => { const f = root.AlteredEngine && root.AlteredEngine.onStep; if (f) f(s, l, x); };
""")
e.r("""          log(s, 'Jour ' + s.day + ' — Matin : ' + s.players[s.first].name + ' devient premier joueur, tout se redresse, chacun pioche 2 cartes.');
          s.step = 'EXPAND'; s.ready = [false, false]; continue;""","""          log(s, 'Jour ' + s.day + ' — Matin : ' + s.players[s.first].name + ' devient premier joueur, tout se redresse, chacun pioche 2 cartes.');
          s.step = 'EXPAND'; s.ready = [false, false]; step(s, 'morning'); continue;""")
e.r("""          rest(s, db);
          if (s.afterRest""","""          rest(s, db); step(s, 'night');
          if (s.afterRest""")
e.r("""    for (let p = 0; p < 2; p++) for (const e of ['H', 'C']) if (!moves.some(m => m[0] === p && m[1] === e)) ev(s, { k: 'fail', p, e });
""","""    step(s, 'dusk', { moves: moves.map(m => m[0] + m[1]) });
    for (let p = 0; p < 2; p++) for (const e of ['H', 'C']) if (!moves.some(m => m[0] === p && m[1] === e)) ev(s, { k: 'fail', p, e });
""")
e.r("""        s.played = (s.played || 0) + 1;
        const fx = onPlay(s, p, a.id, fromRes, db);""","""        s.played = (s.played || 0) + 1; step(s, 'play', { id: a.id });
        const fx = onPlay(s, p, a.id, fromRes, db);""")
e.r("root.AlteredEngine = { playCost,","root.AlteredEngine = { onStep: null, playCost,")
e.save()
