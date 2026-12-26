# Outils de contrôle d'Altered bicolore

Cette branche n'est pas servie par le site. Elle garde ce qui sert à fabriquer et à contrôler le site d'une session à l'autre.

- `t/eng/` : morceaux du moteur. `js/engine.js` en est fabriqué par `python3 t/eng/build.py` (modifier les morceaux, jamais `js/engine.js`).
- `t/ai/final.js` : l'ordinateur (copie de `js/ai.js`) ; les autres versions servent aux comparaisons (`duel2.js`, `matrix.js`).
- `t/h.py` : lance le site dans un vrai navigateur (Playwright) ; `bot2.py`, `adv.py`, `tuto.py`, `online.py`, `keep.py`, `keepadv.py`, `keepnet.py`, `netcast.py` jouent de vraies parties.
- `t/sim.js`, `scn1.js` à `scn3.js`, `trigtest.js`, `langtest.js`, `fuzz.js`, `pure.js` : contrôles du moteur sans navigateur. `runsim.js` : difficulté de l'Aventure.
- `t/chkhtml.js` puis `t/ver.py` avant chaque mise en ligne.
- `essais.patch` : la version d'essai (`essai.html`), à appliquer sur `main`, puis `python3 t/mkessai.py`.

Les chemins sont ceux de l'espace de travail : `/home/claude/altered-bicolore` pour le site, `/home/claude/t` pour ces outils (`npm install` dans `t/` pour les dépendances).
