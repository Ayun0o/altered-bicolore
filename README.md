# Altered bicolore

Outil de deckbuilding non officiel pour **Altered TCG**, avec un format maison « bicolore » (une faction principale + une faction voisine sur la roue).

- 2 277 cartes des 7 sets (héros, communes, rares et exaltées, hors uniques), en français et en anglais
- Vérification des règles du format en direct
- Decks enregistrés dans le navigateur (et dans le compte du joueur, facultatif), partage par copier/coller de la liste

## Table de jeu (`play.html`)
- Les 6 decks de départ officiels d'Au-delà des portes sont jouables directement
- Partie à deux à distance (connexion directe entre navigateurs, avec un code), contre l'ordinateur, ou des deux côtés
- Aventure : dix combats de plus en plus durs, un deck qui grandit, des talents
- Règles : le moteur (`js/engine.js`) lit le texte anglais de chaque carte et applique ses effets tout seul ; quand un choix revient au joueur, la table le lui demande
- Uniques : `uq/` contient 33 589 vraies uniques (sets 1 à 6), rangées par set et faction ; l'Aventure y pioche pour les mutations, et le moteur lit leurs effets comme ceux des autres cartes
- Partie en cours : notée à chaque action sur l'appareil (`alt-bi-game`, `alt-bi-game-adv` pour l'Aventure, `alt-bi-game-guest` pour l'invité). Page rechargée ou partie quittée : elle se reprend depuis le salon ; en ligne, l'hôte rouvre avec le même code et l'invité se reconnecte tout seul (`keepGame`, `resumeGame`, `joinGame` dans `js/play.js`).
- `essai.html`, `essai-deck.html`, `js/essai-*.js` : version d'essai des nouveautés proposées (données séparées, clés `essai-…`). À supprimer une fois les choix faits.

## Format bicolore (v1)
- Mono : règles officielles, 15 rares, 3 uniques
- Bicolore : 12 rares au total, 12 cartes secondaires max dont 3 rares max, 2 uniques (1 de chaque faction, ou 2 de la faction principale)
- Faction secondaire : voisine sur la roue Muna – Ordis – Yzmir – Axiom – Lyra – Bravos
- 3 exemplaires max par nom, toutes versions confondues

## Crédits
Altered, ses cartes, textes et illustrations sont la propriété d'**Equinox**. Projet de fan, non commercial, sans lien avec Equinox.
Données de cartes : base communautaire [AlteredCommunity/databases](https://github.com/AlteredCommunity/databases). Images : CDN communautaire alteredcore.org.
