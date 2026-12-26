# Outils de contrôle d'Altered bicolore

Cette branche n'est pas servie par le site. Elle garde ce qui sert à fabriquer et à contrôler le site d'une session à l'autre.

- `t/eng/` : morceaux du moteur. `js/engine.js` en est fabriqué par `python3 t/eng/build.py` (modifier les morceaux, jamais `js/engine.js`).
- `t/ai/final.js` : l'ordinateur (copie de `js/ai.js`) ; les autres versions servent aux comparaisons (`duel2.js`, `matrix.js`).
- `t/h.py` : lance le site dans un vrai navigateur (Playwright) ; `bot2.py`, `adv.py`, `tuto.py`, `online.py`, `keep.py`, `keepadv.py`, `keepnet.py`, `netcast.py` jouent de vraies parties.
- `t/sim.js`, `scn1.js` à `scn3.js`, `trigtest.js`, `langtest.js`, `fuzz.js`, `pure.js` : contrôles du moteur sans navigateur. `runsim.js` : difficulté de l'Aventure.
- `t/chkhtml.js` puis `t/ver.py` avant chaque mise en ligne.
- À deux et compte, sans toucher au vrai serveur : `t/fakert.py` (faux temps réel), `t/fakesb.py` (fausse base) ; `r1.py` (liaison de secours ; `sans` = sans liaison directe), `q1.py` (trouver un adversaire, minuteur), `se1.py` (scellé, meilleur des trois, pages rechargées), `j1.py`, `j2.py`, `w1.py` (rejoindre, refus, lien, attente), `s4.py`, `s5.py` (compte sur plusieurs appareils), `d1.py` (aventure du jour).
- Aventure : `singe.py ph|pc fr|en N graine` parcourt N aventures par les vrais écrans, au hasard ; `runmap.js combat|mixte|calme|simple N graine` mesure la réussite, `bosssim.js` la force de chaque boss. Mesuré le 26 décembre (l'ordinateur au niveau 2 à ma place) : 36 % en prenant toutes les élites, 40 % en variant, 46 % en évitant les combats.
- `t/enmiss.js` : textes de l'interface restés sans anglais.

Les chemins sont ceux de l'espace de travail : `/home/claude/altered-bicolore` pour le site, `/home/claude/t` pour ces outils (`npm install` dans `t/` pour les dépendances).
