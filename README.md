# Altered bicolore

Outil de deckbuilding non officiel pour **Altered TCG**, avec un format maison « bicolore » (une faction principale + une faction voisine sur la roue).

- 2 277 cartes des 7 sets (héros, communes, rares et exaltées, hors uniques), en français et en anglais
- Vérification des règles du format en direct
- Decks enregistrés dans le navigateur (et dans le compte du joueur, facultatif), partage par copier/coller de la liste

## Table de jeu (`play.html`)
- Les 6 decks de départ officiels d'Au-delà des portes sont jouables directement
- Partie à deux à distance, contre l'ordinateur, ou des deux côtés
  - Avec un code, ou sans (« Trouver un adversaire » : ceux qui cherchent se retrouvent dans une même salle)
  - Liaison directe entre navigateurs (PeerJS) ; si elle ne passe pas en 7 secondes, la partie passe par Supabase Realtime (`js/net.js`)
  - Au choix de celui qui crée : format imposé, minuteur (temps de réflexion par joueur), meilleur des trois, scellé (`js/sealed.js` : six boosters chacun, 30 cartes héros compris, trois factions au plus)
- Aventure (`js/rogue.js`, contenu dans `js/voyage.js`) : dix étapes, deux routes à presque chaque étape (combat, élite, atelier, rencontre, refuge), deux mini-boss et un boss avec un pouvoir, bénédictions, un deck qui grandit, des talents
- Aventure du jour : même graine pour tout le monde (date de Paris), sans talents, classement dans la table `daily_runs`
- Compte (facultatif) : decks, uniques, pièces, talents, aventure et combat en cours suivent d'un appareil à l'autre (`js/sync.js`, tout passe par la table `decks`, lignes réservées `__…`)
- Règles : le moteur (`js/engine.js`) lit le texte anglais de chaque carte et applique ses effets tout seul ; quand un choix revient au joueur, la table le lui demande
- Uniques : `uq/` contient 33 589 vraies uniques (sets 1 à 6), rangées par set et faction ; l'Aventure y pioche pour les mutations, et le moteur lit leurs effets comme ceux des autres cartes
- Partie en cours : notée à chaque action sur l'appareil (`alt-bi-game`, `alt-bi-game-adv` pour l'Aventure, `alt-bi-game-guest` pour l'invité). Page rechargée ou partie quittée : elle se reprend depuis le salon ; en ligne, l'hôte rouvre avec le même code et l'invité se reconnecte tout seul (`keepGame`, `resumeGame`, `joinGame` dans `js/play.js`).

## Format bicolore (v1)
- Mono : règles officielles, 15 rares, 3 uniques
- Bicolore : 12 rares au total, 12 cartes secondaires max dont 3 rares max, 2 uniques (1 de chaque faction, ou 2 de la faction principale)
- Faction secondaire : voisine sur la roue Muna – Ordis – Yzmir – Axiom – Lyra – Bravos
- 3 exemplaires max par nom, toutes versions confondues

## Crédits
Altered, ses cartes, textes et illustrations sont la propriété d'**Equinox**. Projet de fan, non commercial, sans lien avec Equinox.
Données de cartes : base communautaire [AlteredCommunity/databases](https://github.com/AlteredCommunity/databases). Images : CDN communautaire alteredcore.org.
