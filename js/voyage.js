/* Aventure : le chemin à embranchements, les pouvoirs des boss, les bénédictions et les rencontres.
   Ici, seulement les données et les tirages ; les écrans et la partie sont dans rogue.js.
   Tous les noms, les effets et les chiffres de ce fichier se règlent sans toucher au reste. */
(function (root) {
  'use strict';
  // ---- Le chemin ----
  // Une étape est une colonne de 1, 2 ou 3 cases : 1, 2, 3, mini-boss, 2, 3, mini-boss, 2, 3, boss
  const ROWS = [1, 2, 3, 1, 2, 3, 1, 2, 3, 1];
  // f combat · e élite · w atelier · q rencontre · h refuge · m mini-boss · b boss
  const KIND = {
    f: ['⚔️', 'Combat', 'Fight'], e: ['🔥', 'Élite', 'Elite'], w: ['🔨', 'Atelier', 'Workshop'], q: ['❓', 'Rencontre', 'Encounter'],
    h: ['❤️', 'Refuge', 'Shelter'], m: ['★', 'Mini-boss', 'Mini-boss'], b: ['👑', 'Le boss', 'The boss']
  };
  const isFight = k => 'femb'.includes(k);
  // Lignes où l'on peut aller à l'étape i + 1 depuis la ligne r de l'étape i
  const next = (i, r) => i >= ROWS.length - 1 ? [] : ROWS[i + 1] === 1 ? [0] : ROWS[i] === 1 ? [0, 1] : [r, r + 1];
  // Les deux routes d'un embranchement sont toujours différentes, et il y a au moins un combat entre deux boss : après une halte, on se bat (normal ou élite)
  function make(R) {
    const p = a => a[Math.floor(R() * a.length)], flip = a => R() < .5 ? a : a.slice().reverse(), oth = k => k === 'w' ? 'q' : 'w', a = p(['w', 'q']), b = p(['w', 'q']);
    const two = (A, B) => R() < .5 ? [A, B] : [A.slice().reverse(), B.slice().reverse()], [c1, c2] = two(['f', a], [oth(a)].concat(flip(['f', 'e']))), [c4, c5] = two([p(['e', 'f']), b], [R() < .65 ? 'h' : oth(b)].concat(flip(['f', 'e'])));
    return [['f'], c1, c2, ['m'], c4, c5, ['m'], flip(['f', 'e']), flip(p([['w', 'q', 'f'], ['q', 'w', 'f'], ['h', 'f', 'q'], ['h', 'f', 'w']])), ['b']]
      .map(c => c.map(k => ({ k })));
  }

  // ---- Bénédictions : un bonus parmi trois après un mini-boss battu, jusqu'à la fin de l'aventure ----
  // xe / x : phrase ajoutée au texte du héros (le moteur la lit comme n'importe quelle carte) ; mana, cards : au début de chaque combat ;
  // him : la même règle dans les mains d'un mini-boss
  const BLESS = [
    { id: 'aube', ic: '🌅', fr: 'Lever du jour', en: 'Daybreak', d: ['Le premier jour, tu commences avec un Orbe de mana de plus.', 'On the first day, you start with one more Mana Orb.'], mana: 1 },
    { id: 'besace', ic: '🎒', fr: 'Besace', en: 'Satchel', d: ['Tu gardes 3 cartes en Réserve la nuit au lieu de 2.', 'You keep 3 cards in Reserve at night instead of 2.'], xe: 'Your Reserve limit is increased by one.', x: 'La limite de votre Réserve est augmentée d’une carte.', him: ['il garde 3 cartes en Réserve la nuit au lieu de 2.', 'they keep 3 cards in Reserve at night instead of 2.'] },
    { id: 'bottes', ic: '🥾', fr: 'Bonnes bottes', en: 'Good boots', d: ['Ton premier Personnage de chaque jour gagne 1 boost.', 'Your first Character each day gains 1 boost.'], xe: 'The first Character you play each Afternoon gains 1 boost.', x: 'Le premier Personnage que vous jouez chaque Après-midi gagne 1 boost.', him: ['son premier Personnage de chaque jour gagne 1 boost.', 'their first Character each day gains 1 boost.'] },
    { id: 'oeil', ic: '🦉', fr: 'Œil vif', en: 'Sharp eye', d: ['Tu commences chaque combat avec une carte de plus en main.', 'You start each fight with one more card in hand.'], cards: 1 },
    { id: 'mots', ic: '📜', fr: 'Mémoire des mots', en: 'Memory of words', d: ['Tes Sorts coûtent 1 mana de moins, avec un minimum de 1.', 'Your Spells cost 1 less mana, down to a minimum of 1.'], xe: 'You play Spells for {1} less, down to a minimum of {1}.', x: 'Vous jouez vos Sorts pour {1} de moins, avec un minimum de {1}.', him: ['ses Sorts coûtent 1 mana de moins, avec un minimum de 1.', 'their Spells cost 1 less mana, down to a minimum of 1.'] },
    { id: 'vivres', ic: '🥖', fr: 'Provisions', en: 'Provisions', d: ['À Midi, si ta Réserve est vide, tu te ravitailles.', 'At Noon, if your Reserve is empty, you Resupply.'], xe: 'At Noon — If your Reserve is empty: [Resupply].', x: 'À Midi — Si votre Réserve est vide : [Ravitaillez].', him: ['à Midi, si sa Réserve est vide, il se ravitaille.', 'at Noon, if their Reserve is empty, they Resupply.'] },
    { id: 'cuir', ic: '🛡️', fr: 'Peau dure', en: 'Thick skin', d: ['Tes Personnages sont Coriaces 1 : l’adversaire paie 1 mana de plus pour les cibler.', 'Your Characters are Tough 1: your opponent pays 1 more mana to target them.'], xe: 'Characters you control are [Tough 1].', x: 'Les Personnages que vous contrôlez sont [Coriace 1].', him: ['ses Personnages sont Coriaces 1 : tu paies 1 mana de plus pour les cibler.', 'their Characters are Tough 1: you pay 1 more mana to target them.'] },
    { id: 'amis', ic: '🏕️', fr: 'Vieux amis', en: 'Old friends', d: ['Tu joues tes Personnages depuis la Réserve pour 1 mana de moins, avec un minimum de 1.', 'You play Characters from your Reserve for 1 less mana, down to a minimum of 1.'], xe: 'You may play Characters from your Reserve for {1} less, down to a minimum of {1}.', x: 'Vous pouvez jouer vos Personnages depuis votre Réserve pour {1} de moins, avec un minimum de {1}.' },
    { id: 'souffle', ic: '💗', fr: 'Second souffle', en: 'Second wind', d: ['Tu récupères un cœur, et tu peux en avoir quatre.', 'You recover a heart, and you can now have four.'], heart: 1 },
    { id: 'chance', ic: '🍀', fr: 'Bonne étoile', en: 'Lucky star', d: ['Tu gagnes 2 jetons de relance maintenant, puis 1 après chaque combat gagné.', 'You gain 2 reroll tokens now, then 1 after each fight you win.'], rr: 1 }
  ];
  const BBY = Object.fromEntries(BLESS.map(b => [b.id, b]));
  // Trois bénédictions au choix ; la première est toujours le pouvoir du mini-boss qu'on vient de battre
  function blessOffer(R, had, first) {
    const L = BLESS.filter(b => !had.includes(b.id) && b.id !== first), out = first && BBY[first] && !had.includes(first) ? [first] : [];
    while (out.length < 3 && L.length) out.push(L.splice(Math.floor(R() * L.length), 1)[0].id); return out;
  }

  // ---- Pouvoirs du boss final, un par faction ----
  const POWER = {
    AX: { him: ['à Midi, il crée un Scarabot 2/2/2 dans son Expédition Compagnon ; quand il joue en premier, il pioche aussi une carte.', 'at Noon, they create a Brassbug 2/2/2 in their Companion Expedition; when they go first, they also draw a card.'], xe: 'At Noon — Create a [Brassbug 2/2/2] Robot token in your Companion Expedition.  At Noon — If you are the first player, draw a card.', x: 'À Midi — Créez un jeton Robot [2/2/2 Scarabot] dans votre Expédition Compagnon.  À Midi — Si vous êtes le premier joueur, piochez une carte.' },
    BR: { him: ['ses Personnages joués depuis la Réserve gagnent 1 boost.', 'Characters they play from Reserve gain 1 boost.'], xe: 'When you play a Character from your Reserve — It gains 1 boost.', x: 'Lorsque vous jouez un Personnage depuis votre Réserve — Il gagne 1 boost.' },
    LY: { him: ['à Midi, il lance un dé : sur 4 ou plus il pioche trois cartes, sinon une seule.', 'at Noon, they roll a die: on 4 or more they draw three cards, otherwise one.'], xe: 'At Noon — Roll a die. On a 4+, draw three cards. On a 1-3, draw a card.', x: 'À Midi — Lancez un dé. Sur 4+, piochez trois cartes. Sur 1-3, piochez une carte.' },
    MU: { him: ['au Crépuscule, un de ses Personnages gagne Ancré : il reste en jeu le lendemain.', 'at Dusk, one of their Characters gains Anchored: it stays in play the next day.'], xe: 'At Dusk — Target Character you control gains [[Anchored]].', x: 'Au Crépuscule — Un Personnage ciblé que vous contrôlez gagne [[Ancré]].' },
    OR: { him: ['à Midi, il crée une Recrue Ordis 1/1/1 dans son Expédition Compagnon.', 'at Noon, they create an Ordis Recruit 1/1/1 in their Companion Expedition.'], xe: 'At Noon — Create an [Ordis Recruit 1/1/1] Soldier token in your Companion Expedition.', x: 'À Midi — Créez un jeton Soldat [1/1/1 Recrue Ordis] dans votre Expédition Compagnon.' },
    YZ: { him: ['à Midi, il sabote (il défausse une carte d’une Réserve) ; quand il joue en premier, il pioche aussi une carte.', 'at Noon, they Sabotage (they discard a card from a Reserve); when they go first, they also draw a card.'], xe: 'At Noon — [Sabotage].  At Noon — If you are the first player, draw a card.', x: 'À Midi — [Sabotez].  À Midi — Si vous êtes le premier joueur, piochez une carte.' }
  };

  // ---- Rencontres : un personnage du jeu, deux choix ----
  // do : ce que fait le choix (voir « event » dans rogue.js) ; need : le choix n'est possible que si…
  const EVENT = [
    { id: 'baba', ref: 'ALT_CORE_B_YZ_11_C', fr: 'Baba Yaga', en: 'Baba Yaga', t: ['« Une rare contre bien mieux. Marché conclu ? »', '“One rare for something far better. Deal?”'], o: [
      { fr: 'Donner une rare', en: 'Give a rare', d: ['En échange, choisis une vraie unique parmi trois.', 'In exchange, choose a real unique out of three.'], do: 'swap', need: 'rare' },
      { fr: 'Refuser poliment', en: 'Politely decline', d: ['Elle te laisse 2 jetons de relance.', 'She leaves you 2 reroll tokens.'], do: 'rr', n: 2 }] },
    { id: 'kit', ref: 'ALT_CORE_B_MU_05_C', fr: 'Kitsune', en: 'Kitsune', t: ['Trois cartes retournées : une unique, une rare, une commune. Une seule est à toi.', 'Three face-down cards: a unique, a rare, a common. Only one is yours.'], o: [{ do: 'flip' }] },
    { id: 'roi', ref: 'ALT_CORE_B_OR_09_C', fr: 'Le Roi-Grenouille', en: 'The Frog Prince', t: ['« J’achète les vieilleries. Au poids. »', '“I buy old junk. By the pound.”'], o: [
      { fr: 'Lui vendre 2 cartes', en: 'Sell him 2 cards', d: ['+2 🪙, et ton deck peut descendre à 2 cartes de moins.', '+2 🪙, and your deck can go 2 cards lower.'], do: 'sell', n: 2 },
      { fr: 'Fouiller dans son tas', en: 'Dig through his pile', d: ['Choisis une carte parmi quatre.', 'Choose a card out of four.'], do: 'draft', n: 4 }] },
    { id: 'doc', ref: 'ALT_CORE_B_AX_17_C', fr: 'Dr Frankenstein', en: 'Dr. Frankenstein', t: ['« Il me faut un volontaire. Vous, là-bas ! »', '“I need a volunteer. You, over there!”'], o: [
      { fr: 'Se porter volontaire', en: 'Volunteer', d: ['Une carte de ton choix, même commune, devient une vraie unique au hasard.', 'A card of your choice, even a common, becomes a random real unique.'], do: 'mut' },
      { fr: 'Emprunter ses outils', en: 'Borrow his tools', d: ['Améliore une carte en rare.', 'Upgrade a card to rare.'], do: 'up', n: 1 }] },
    { id: 'jeanne', ref: 'ALT_CORE_B_OR_17_C', fr: 'Jeanne d’Arc', en: 'Jeanne d’Arc', t: ['« Relève-toi. Encore une fois. »', '“Get up. One more time.”'], o: [
      { fr: 'Reprendre courage', en: 'Take heart', d: ['Tu récupères un cœur.', 'You recover a heart.'], do: 'heart', need: 'hurt' },
      { fr: 'S’entraîner jusqu’à l’aube', en: 'Train until dawn', d: ['Au prochain combat, tu commences avec un Orbe de mana de plus.', 'In your next fight, you start with one more Mana Orb.'], do: 'next', mana: 1 }] },
    { id: 'sable', ref: 'ALT_CORE_B_LY_15_C', fr: 'Le Marchand de Sable', en: 'The Sandman', t: ['Il te propose de dormir un peu. Tu rêves déjà de la suite.', 'He offers you a little sleep. You are already dreaming of what comes next.'], o: [
      { fr: 'Rêver de l’adversaire', en: 'Dream of your opponent', d: ['Au prochain combat, tu commences avec 2 cartes de plus en main.', 'In your next fight, you start with 2 more cards in hand.'], do: 'next', cards: 2 },
      { fr: 'Rêver de ton deck', en: 'Dream of your deck', d: ['Améliore une carte en rare.', 'Upgrade a card to rare.'], do: 'up', n: 1 }] },
    { id: 'merlin', ref: 'ALT_BISE_B_YZ_54_C', fr: 'Merlin', en: 'Merlin', t: ['« Un seul livre, et refermez bien la porte. »', '“One book only, and mind the door on your way out.”'], o: [
      { fr: 'Le livre des sorts', en: 'The book of spells', d: ['Choisis un Sort rare parmi trois.', 'Choose a rare Spell out of three.'], do: 'draft', n: 3, only: 'SPELL' },
      { fr: 'Le livre des héros', en: 'The book of heroes', d: ['Choisis un Personnage rare parmi trois.', 'Choose a rare Character out of three.'], do: 'draft', n: 3, only: 'CHARACTER' }] },
    { id: 'loup', ref: 'ALT_EOLE_B_MU_120_C', fr: 'Le Grand Méchant Loup', en: 'The Big Bad Wolf', t: ['« Pile, tu passes. Face, c’est moi qui choisis. »', '“Heads, you pass. Tails, I choose.”'], o: [
      { fr: 'Tenter ta chance', en: 'Take the gamble', d: ['Une chance sur deux : une vraie unique au choix parmi trois. Sinon, tu perds un cœur.', 'One chance in two: a real unique of your choice out of three. Otherwise, you lose a heart.'], do: 'coin', need: 'two' },
      { fr: 'Faire un détour', en: 'Take a detour', d: ['Tu trouves 1 🪙 en chemin.', 'You find 1 🪙 on the way.'], do: 'gold', n: 1 }] }
  ];
  const EBY = Object.fromEntries(EVENT.map(e => [e.id, e]));

  root.AltVoyage = { ROWS, KIND, isFight, next, make, BLESS, BBY, blessOffer, POWER, EVENT, EBY };
})(typeof window !== 'undefined' ? window : globalThis);
