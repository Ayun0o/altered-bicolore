  // ---------- Phrases particulières ----------
  const ATS = { 'target expedition': 'choose', 'my expedition': 'mine', 'each of your expeditions': 'both', 'your expeditions': 'both', 'your other expedition': 'other', 'another target expedition': 'elsewhere', 'another expedition': 'elsewhere', 'each expedition': 'all4', 'the expedition facing me': 'face', 'each of your [[ascended]] expeditions': 'asc', 'each of your ascended expeditions': 'asc', "each of your expeditions that's behind or tied": 'late', 'a companion expedition': 'C', 'your companion expedition': 'C', 'a hero expedition': 'H', 'your hero expedition': 'H', "an opponent's expedition": 'opp', "target opponent's companion expedition": 'oppC', "target opponent's hero expedition": 'oppH', 'target expedition controlled by an opponent': 'opp', "target expedition i'm not in": 'elsewhere', 'that expedition': 'mine', 'it': 'mine', 'each of them': 'choose' };
  const SPEC = [
    // Effets propres aux uniques
    [/^\[sabotage\] any number of characters with total \{([vmo])\} less than or equal to my \{[vmo]\} stat$/, m => ({ k: 'multi', n: 12, any: true, bud: { k: TERK[m[1]], me: 1 }, a: { k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], ty: 'C' }, act: { k: 'discard' }, sab: 1 } })],
    [/^the expedition facing me \[ascends\]$/, () => ({ k: 'ascendFace' })],
    [/^discard all other cards from your reserve$/, () => ({ k: 'all', f: { z: ['reserve'], who: 'me', other: true }, acts: [{ k: 'itOut' }] })],
    [/^characters you control lose their boosts$/, () => ({ k: 'all', f: { z: ['exp'], ty: 'C', who: 'me' }, acts: [{ k: 'itB', n: -99 }] })],
    [/^target opponent may put a card from their reserve in their mana zone$/, () => ({ k: 'asOpp', acts: [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], who: 'me' }, act: { k: 'toMana' } }] })],
    [/^each player \[resupplies\]$/, () => ({ k: 'seq', list: [{ k: 'resupply' }, { k: 'oppResupply' }] })],
    [/^create an? \[(aerolith|manaseed)\] token in each player's landmarks$/, m => ({ k: 'seq', list: [{ k: 'lmTok', n: cap(m[1]), q: 1, opp: 0 }, { k: 'lmTok', n: cap(m[1]), q: 1, opp: 1 }] })],
    [/^target opponent may have me switch expeditions$/, () => ({ k: 'asOpp', acts: [ask([{ k: 'selfSwitch' }])] })],
    [/^target opponent may ready a mana orb$/, () => ({ k: 'asOpp', acts: [{ k: 'readyOrbs', n: 1 }] })],
    [/^target opponent may return a card from their reserve to their hand$/, () => ({ k: 'asOpp', acts: [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], who: 'me' }, act: { k: 'toHand' } }] })],
    [/^target player puts a card from their hand in reserve$/, () => ({ k: 'options', n: 1, opts: [{ label: 'Moi', acts: [{ k: 'choose', kind: 'flt', f: { z: ['hand'], who: 'me' }, act: { k: 'toReserve' } }] }, { label: 'L’adversaire', acts: [{ k: 'chooseOpp', kind: 'hand', act: { k: 'toReserve' }, label: 'Mets une carte de ta main en réserve (effet adverse)' }] }] })],
    [/^discard a card from your hand or sacrifice a character$/, () => ({ k: 'choose', kind: 'flt', f: { or: [{ z: ['hand'], who: 'me' }, { z: ['exp'], ty: 'C', who: 'me' }] }, act: { k: 'discard', sac: true } })],
    [/^discard target card in play with equal or lower hand cost$/, () => ({ k: 'choose', kind: 'flt', f: { z: PLAY, maxPer: 'LI' }, act: { k: 'discard' } })],
    [/^exchange its boosts with target character in play or in reserve$/, () => ({ k: 'choose', kind: 'flt', f: { z: ['exp', 'reserve'], ty: 'C' }, act: { k: 'swapLi' } })],
    [/^move a \{v\}, \{m\},? or \{o\} terrain marker from any region to my region$/, () => ({ k: 'moveMk' })],
    [/^each player may \[resupply\]$/, () => ({ k: 'seq', list: [ask([{ k: 'resupply' }]), { k: 'oppMayResup', n: 1, full: 1 }] })],
    [/^each player exhausts a card in their reserve$/, () => ({ k: 'eachChoose', f: { z: ['reserve'], who: 'me', nex: 1 }, act: { k: 'flag', f: 'ex' } })],
    [/^each player discards their reserve, then \[resupplies\]$/, () => ({ k: 'resetRes', n: 1 })],
    [/^draw (?:one|a) card per (.+)$/, m => perKnown(m[1]) ? { k: 'perN', per: m[1], acts: [{ k: 'draw', n: 'N' }] } : null],
    [/^i gain (\d+) boosts? per other character in my expedition, then send them to reserve$/, m => ({ k: 'seq', list: [{ k: 'boostPer', n: +m[1], per: 'other characters in my expedition', max: null }, { k: 'all', f: { z: ['exp'], ty: 'C', myexp: true, other: true }, acts: [{ k: 'itRes' }] }] })],
    [/^discard all other cards from play and reserve$/, () => ({ k: 'all', f: { z: ['exp', 'lm', 'reserve'], other: true }, acts: [{ k: 'itOut' }] })],
    [/^discard the top (\w+) cards of your deck$/, m => ({ k: 'mill', n: nw(m[1]) })],
    [/^exhaust (one|two|three|\d+) of your mana orbs$/, m => ({ k: 'exOrbs', n: nw(m[1]) })],
    [/^(?:have )?target opponent draws? a card$/, () => ({ k: 'drawOpp' })],
    [/^create an? \[(aerolith|manaseed)\] token in target player's landmarks$/, m => ({ k: 'options', n: 1, opts: [{ label: 'Moi', acts: [{ k: 'lmTok', n: cap(m[1]), q: 1, opp: 0 }] }, { label: 'L’adversaire', acts: [{ k: 'lmTok', n: cap(m[1]), q: 1, opp: 1 }] }] })],
    // Jouer une carte tout de suite
    [/^(?:(target opponent|each player|target player|starting with you, each player) may |you may )?(?:immediately )?play (for free )?((?:another |an? |up to (?:two|three) )[^:]+?)(?: for (?:(free)|\{(\d+)\} less(?:, down to a minimum of \{(\d+)\})?))?(?: in (?:your|their) (companion) expedition)?$/, (m, b) => {
      const o = np(m[3]) || np(m[3] + ' from your hand or your reserve'); if (!o) return null; const f = Object.assign({}, o.f); if (!/ from your /.test(m[3])) { f.z = ['hand', 'reserve']; f.who = 'me'; }
      const a = { k: 'playNow', f, n: o.n }; if (/^you may |may immediately|may play/.test(b)) a.opt = true; if (m[2] || m[4]) a.free = 1; if (m[5]) a.less = +m[5]; if (m[6]) a.min = +m[6]; if (m[7]) a.at = 'C';
      if (o.opt) a.opt = true; if (m[1]) a.who = /opponent/.test(m[1]) ? 'opp' : /each/.test(m[1]) ? 'each' : 'ask'; return a;
    }],
    [/^play for free a landmark permanent with a max hand cost of \{2\} more than the sacrificed card$/, () => ({ k: 'playNow', f: { z: ['hand', 'reserve'], who: 'me', ty: 'L', maxPer: 'LI', maxAdd: 2 }, free: 1, n: 1 })],
    [/^(you may )?\[rush\]( a character)?$/, m => ({ k: 'playNow', rush: 1, n: 1, opt: true, f: Object.assign({ z: ['hand', 'reserve'], who: 'me' }, m[2] ? { ty: 'C' } : {}) })],
    [/^if played from your hand, it activates one of its \{r\} abilities$/, () => ({ k: 'if', c: 'played from your hand', t: [{ k: 'itJ', tr: 'r', one: 1 }], o: [] })],
    [/^if you would play a card from reserve this way, you may pay its hand cost instead of its reserve cost$/, () => ({ k: 'noop', handCost: 1 })],
    [/^play me for free$/, () => ({ k: 'playMe' })], [/^also receive it$/, () => ({ k: 'giftMe' })],
    [/^reduce the cost of the next (.+?) you play this (turn|afternoon) by \{(\d+)\}$/, m => { const o = np(m[1] + ' from your hand'); return o && { k: 'next', f: fil(o.f), turn: m[2] === 'turn', less: +m[3], min: 0 }; }],
    [/^exchange (an?|another|target) (?:other )?(card|character|spell|permanent) (?:from|in) your reserve with a card from your hand$/, m => ({ k: 'choose', kind: 'flt', f: Object.assign({ z: ['reserve'], who: 'me' }, m[1] === 'another' ? { other: true } : {}, m[2] === 'card' ? {} : { ty: TYW[m[2]] }), act: { k: 'toHand', then: [{ k: 'choose', kind: 'flt', f: { z: ['hand'], who: 'me' }, act: { k: 'toReserve' } }] } })],
    // Dés et révélations
    [/^roll a die$/, () => ({ k: 'roll' })],
    [/^roll a die and reveal the top card of your deck$/, () => ({ k: 'roll', rev: 1 })],
    [/^reveal the top card of your deck$/, () => ({ k: 'revTop' })],
    [/^i gain x boosts, where x is the result$/, () => ({ k: 'selfRoll', add: 0 })],
    [/^you may discard a card from your reserve to increase the result by (\d+)$/, m => ({ k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], who: 'me' }, act: { k: 'discard', then: [{ k: 'rollAdd', n: +m[1] }] } })],
    [/^spend any number of my luck counters to increase the result by that much$/, () => ({ k: 'rollSpend', name: 'luck' })],
    [/^send target character to the xth position of its owner's deck, where x is the result$/, () => ({ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C' }, act: { k: 'toDeckX' } })],
    [/^on a (\d)(?:(\+)|-(\d))?[,:]? (.+)$/, m => { const y = part(m[4]); return y ? { k: 'ifR', lo: +m[1], hi: m[2] ? 99 : +(m[3] || m[1]), t: y } : null; }],
    [/^you may also (.+)$/, m => { const y = sentence('you may ' + m[1]); return y && y.length === 1 ? y[0] : null; }], [/^i also (.+)$/, m => { const y = sentence('i ' + m[1]); return y && y.length === 1 ? y[0] : null; }], [/^also (.+)$/, m => { const y = sentence(m[1]); return y && y.length === 1 ? y[0] : null; }],
    // Jetons
    [new RegExp('^(?:my owner )?creates? ' + TOKRE + ' in (.+?)( after rest)?(?: per (.+))?$'), (m, b) => { const at = ATS[m[7]] || ATS[m[7].replace(/their/, 'your')]; if (!at) return null; const q = b.match(/^(?:my owner )?creates? (an?|one|two|three|four|\d+) /); const a = { k: 'tok', tok: TOK(m[2], m[3], m[4], m[5], (m[6] || '').replace(/ tokens?$/, '')), n: q ? nw(q[1]) || 1 : 1, at }; if (/^my owner/.test(b)) a.own = 1; if (m[9]) { if (!perKnown(m[9])) return null; a.per = m[9]; } return m[8] ? { k: 'afterRest', act: a } : a; }],
    [new RegExp('^create ' + TOKRE + ',? distributed (?:as you choose )?among any(?: number of)?(?: target)? expeditions$'), (m, b) => ({ k: 'tok', tok: TOK(m[2], m[3], m[4], m[5], m[6]), n: QTY(b.replace(/^create /, '')), at: 'each1' })],
    [new RegExp('^target an expedition, then create one ' + TOKRE.replace(/^\(\?:.*?\)\?/, '') + ' in it per card in your landmarks, up to three per activation$'), m => ({ k: 'tok', tok: TOK(m[1], m[2], m[3], m[4], m[5]), n: 1, per: 'card in your landmarks', max: 3, at: 'choose' })],
    [new RegExp('^target (two|three) expeditions and create ' + TOKRE + ' in each one$'), m => ({ k: 'tok', tok: TOK(m[3], m[4], m[5], m[6], m[7]), n: nw(m[1]), at: 'any4' })],
    [/^create your hero's signature token in your reserve$/, () => ({ k: 'sig' })], [/^create my \[?signature token\]?(?:: \[[^\]]+\])? in your reserve$/, () => ({ k: 'sig' })],
    [/^create (an?|one|two|three) \[(aerolith|manaseed)\] tokens? in (your|target opponent's|another target player's|target player's) landmarks$/, m => ({ k: 'lmTok', n: cap(m[2]), q: nw(m[1]) || 1, opp: m[3] === 'your' ? 0 : 1 })],
    [/^create an? \[(aerolith|manaseed)\] token there$/, m => ({ k: 'lmTok', n: cap(m[1]), q: 1, opp: 0 })],
    [/^create another one in the same place$/, () => ({ k: 'tokAgain' })],
    // « Le prochain… »
    [/^the next (.+?) (?:you play|played) (?:(from your (?:hand|reserve))? ?(in my expedition|in \{[vmo]\})? ?)?this (turn|afternoon)(?: with (hand|base) cost \{(\d+)\} or less)? (.+)$/, m => nextFx(m[1], m[2], m[3], m[4], m[5], m[6], m[7])],
    [/^the next (.+?) that you play this turn (.+)$/, m => nextFx(m[1], null, null, 'turn', null, null, m[2])],
    [/^the next character that joins my expedition this turn (.+)$/, m => nextFx('character', null, 'in my expedition', 'turn', null, null, m[1])],
    [/^pay \{(\d+)\} less for the next (.+?) you play this (turn|afternoon)(?:, down to a minimum of \{(\d+)\})?$/, m => { const o = np(m[2] + ' from your hand'); return o && { k: 'next', f: fil(o.f), turn: m[3] === 'turn', less: +m[1], min: +(m[4] || 0) }; }],
    [/^if you play it from your hand, it loses \[\[fleeting\]\]$/, () => ({ k: 'nextAlso', noFleet: 1 })],
    [/^the next time a \{([dt])\} ability is activated this turn, (.+)$/, m => { const y = sentence(m[2]); return y && { k: 'nextAb', w: m[1], acts: y }; }],
    // Groupes de cartes
    [/^(?:each |all )?((?:other )?(?:\[\[\w+\]\] )?(?:characters?|companions?|soldiers?|animals?|artists?|robots?|bureaucrats?)(?: .+?)?) (?:also )?(gains?|loses?|switch(?:es)? expeditions)(?: (.+))?$/, m => {
      const own = /controlled by target player/.test(m[1]); const nob = / with no boost/.test(m[1]); let x = m[1].replace(/ controlled by target player/, '').replace(/ with no boost/, ''); const inX = x.match(/^(.+?) in target expedition$/); if (inX) x = inX[1];
      const o = np(x.replace(/^other /, 'other ')); if (!o) return null; if (nob) o.f.nst = ['boosted'];
      const y = /^switch/.test(m[2]) ? [{ k: 'itSwitch' }] : /^gain/.test(m[2]) ? gain(m[3] || '', 'it') : lose(m[3] || '', 'it'); if (!y) return null;
      return { k: 'all', f: o.f, acts: y, ask: own ? 'player' : inX ? 'exp' : null };
    }],
    [/^send to reserve each (.+)$/, m => { const o = np(m[1]); return o && { k: 'all', f: o.f, acts: [{ k: 'itRes' }] }; }],
    [/^each of its characters gains (.+)$/, m => { const y = gain(m[1], 'it'); return y && { k: 'all', f: { z: ['exp'], ty: 'C' }, acts: y, ask: 'li' }; }],
    [/^discard each character from target expedition$/, () => ({ k: 'all', f: { z: ['exp'], ty: 'C' }, acts: [{ k: 'itOut' }], ask: 'exp' })],
    [/^that expedition moves backwards one region$/, () => ({ k: 'liExp', d: -1 })],
    [/^each player chooses a character they control$/, () => ({ k: 'eachChoose', f: { z: ['exp'], ty: 'C', who: 'me' }, act: { k: 'noop' } })],
    [/^each player exhausts a permanent they control or a card in their reserve$/, () => ({ k: 'eachChoose', f: { or: [{ z: PLAY, ty: 'P', who: 'me', nex: 1 }, { z: ['reserve'], who: 'me', nex: 1 }] }, act: { k: 'flag', f: 'ex' } })],
    [/^each player sacrifices a character$/, () => ({ k: 'eachChoose', f: { z: ['exp'], ty: 'C', who: 'me' }, act: { k: 'discard', sac: true } })],
    [/^each player may put a card from their hand in reserve(?: to draw a card)?$/, (m, b) => ({ k: 'eachChoose', opt: true, f: { z: ['hand'], who: 'me' }, act: { k: 'toReserve', then: / to draw/.test(b) ? [{ k: 'draw', n: 1 }] : [] } })],
    [/^each player discards their hand( and their reserve)?,? then draws (\w+) cards$/, m => ({ k: 'wheelR', res: m[1] ? 1 : 0, n: nw(m[2]) })],
    [/^each player with more than (\w+) cards in their (hand|reserve) discards down to \w+ cards in (?:hand|reserve)$/, m => ({ k: 'downTo', n: nw(m[1]), z: m[2] })],
    [/^each player passes$/, () => ({ k: 'allPass' })],
    [/^starting with you, each player discards their reserve, \[resupplies\], then \[resupplies\] again$/, () => ({ k: 'resetRes', n: 2 })],
    [/^target (player|opponent) sacrifices a character(?: that it was facing)?$/, (m, b) => ({ k: 'oppSac', ask: m[1] === 'player' ? 1 : 0, face: /facing/.test(b) ? 1 : 0 })],
    [/^target opponent sacrifices the character( or permanent)? they control with the highest base cost$/, m => ({ k: 'oppSac', top: 1, perm: m[1] ? 1 : 0 })],
    [/^target player chooses their hero or companion expedition, then sacrifices all characters in it$/, () => ({ k: 'oppSacExp' })],
    [/^target opponent puts a card from their hand in reserve$/, () => ({ k: 'chooseOpp', kind: 'hand', act: { k: 'toReserve' }, label: 'Mets une carte de ta main en réserve (effet adverse)' })],
    [/^target opponent becomes first player$/, () => ({ k: 'setFirst', rel: 1 })],
    [/^target opponent may \[exhausted resupply\], then may do it again$/, () => ({ k: 'oppMayResup', n: 2 })],
    [/^have target opponent \[resupply\]$/, () => ({ k: 'oppResupply' })], [/^target opponent \[?resupply\]?$/, () => ({ k: 'oppResupply' })],
    [/^target player \[(exhausted )?resupplies\]$/, m => ({ k: 'options', n: 1, opts: [{ label: 'Moi', acts: [{ k: 'resupply', ex: !!m[1] }] }, { label: 'L’adversaire', acts: [{ k: 'oppResupply', ex: !!m[1] }] }] })],
    [/^that opponent targets a card in your reserve$/, () => ({ k: 'chooseOpp', kind: 'flt', f: { z: ['reserve'], who: 'opp' }, act: { k: 'noop' } })],
    [/^target opponent reveals a random card from their hand$/, () => ({ k: 'oppHandRev' })],
    // Expéditions
    [/^the expedition facing me moves backwards one region$/, () => ({ k: 'oppBack' })],
    [/^target expedition moves backwards one region$/, () => ({ k: 'expMove', d: -1, any: 1 })],
    [/^(?:target expedition you control|one of your expeditions) moves backwards one region$/, () => ({ k: 'expMove', d: -1 })],
    [/^(?:move your other expedition|your other expedition moves) forward one region$/, () => ({ k: 'otherFwd' })],
    [/^target an expedition(?: that's ahead)?$/, (m, b) => ({ k: 'chooseExp', ahead: /ahead/.test(b) ? 1 : 0 })],
    [new RegExp('^create x ' + TOKRE.replace(/^\(\?:.*?\)\?/, '') + ' in it, where x is the number of (.+)$'), m => perKnown(m[6]) ? { k: 'tok', tok: TOK(m[1], m[2], m[3], m[4], m[5]), n: 1, per: m[6], at: 'li' } : null],
    // La carte elle-même
    [/^i defect$/, () => ({ k: 'selfDefect' })], [/^(?:i switch expeditions|switch my expedition)$/, () => ({ k: 'selfSwitch' })],
    [/^i (?:activate|gain and activate) my \{d\} ability$/, () => ({ k: 'selfD' })], [/^have me activate my \{d\} ability$/, () => ({ k: 'selfD' })], [/^me activates my \{d\} ability$/, () => ({ k: 'selfD' })],
    [/^i gain (.+)$/, m => { const y = gain(m[1], 'me'); return y && (y.length === 1 ? y[0] : { k: 'seq', list: y }); }], [/^i lose (.+)$/, m => { const y = lose(m[1], 'me'); return y && (y.length === 1 ? y[0] : { k: 'seq', list: y }); }],
    [/^give me (.+)$/, m => { const y = gain(m[1], 'me'); return y && (y.length === 1 ? y[0] : { k: 'seq', list: y }); }],
    [/^put me in (?:your|my owner's) mana zone$/, () => ({ k: 'selfMana' })],
    [/^create an? (.+)$/, () => null],
    // Mana, deck, main
    [/^ready (?:up to )?(one|two|three|eight|\d+) mana orbs?$/, m => ({ k: 'readyOrbs', n: nw(m[1]) })],
    [/^discard one of your mana orbs$/, () => ({ k: 'dropOrb' })],
    [/^put the top card of your deck in your mana zone(, exhausted)?$/, () => ({ k: 'manaTop' })],
    [/^discard the top card of your deck$/, () => ({ k: 'mill', n: 1 })],
    [/^discard any number of cards from your reserve to draw that many cards$/, () => ({ k: 'multi', n: 12, any: true, a: { k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], who: 'me' }, act: { k: 'discard', then: [{ k: 'draw', n: 1 }] } } })],
    [/^sacrifice any number of permanents to give me that many boosts$/, () => ({ k: 'multi', n: 12, any: true, a: { k: 'choose', kind: 'flt', opt: true, f: { z: PLAY, ty: 'P', who: 'me' }, act: { k: 'discard', sac: true, then: [{ k: 'selfBoostN', n: 1 }] } } })],
    [/^spend (\w+) of my (\w+) counters$/, m => /boost/.test(m[2]) ? null : { k: 'spendCtr', n: nw(m[1]), name: m[2] }],
    [/^spend 1 of my boosts$/, () => ({ k: 'spendBoost', n: 1 })],
    [/^play another turn$/, () => ({ k: 'again' })], [/^\[after you\]$/, () => ({ k: 'afterYou' })],
    // Répartir, échanger, viser plusieurs cartes
    [/^distribute (\d+) boosts among any (.+)$/, m => { const o = np('any number of ' + m[2]); return o && { k: 'multi', n: +m[1], any: true, rep: true, a: { k: 'choose', kind: 'flt', opt: true, f: o.f, act: { k: 'boost', n: 1 } } }; }],
    [/^send to reserve (up to \w+|any number of) target characters with (?:a )?total (?:(hand cost) \{(\d+)\}|\{([vmo])\}(?: of)? (\d+)) or less$/, m => ({ k: 'multi', n: m[1] === 'any number of' ? 12 : nw(m[1].slice(6)), any: true, bud: { k: m[2] ? 'hand' : TERK[m[4]], n: +(m[3] || m[5]) }, a: { k: 'choose', kind: 'flt', opt: true, f: { z: ['exp'], ty: 'C' }, act: { k: 'toReserve' } } })],
    [/^target two (\[\[boosted\]\] )?characters in play or in reserve and exchange their boosts$/, m => ({ k: 'swapBoost', st: m[1] ? ['boosted'] : null })],
    [/^choose one card in each player's reserve$/, () => ({ k: 'keepOne' })], [/^discard all other cards in reserve$/, () => ({ k: 'noop' })],
    [/^remove all boosts from characters in play and in reserve$/, () => ({ k: 'rmAllBoost' })],
    [/^(?:this day, )?characters with hand cost \{(\d+)\} or more (?:you control|that they control) are \[tough (\d+)\]$/, m => ({ k: 'dayTough', min: +m[1], n: +m[2] })], [/^this day, characters with hand cost \{(\d+)\} or more (?:you control|that they control) are \[tough (\d+)\]$/, m => ({ k: 'dayTough', min: +m[1], n: +m[2] })],
    [/^target a player$/, () => ({ k: 'noop' })],
    [/^your opponents can't play cards with that name this day$/, () => ({ k: 'itBan' })],
    [/^put an? \{v\}, \{m\},? or \{o\} terrain marker on target visible region$/, () => ({ k: 'options', n: 1, opts: ['F', 'M', 'W'].map(t => ({ label: ({ F: 'Marqueur Forêt', M: 'Marqueur Montagne', W: 'Marqueur Océan' })[t], acts: [{ k: 'markerChoice', t }] })) })],
    [/^the controller of the expedition facing that (?:illusion|token|character) draws a card$/, () => ({ k: 'drawFace' })],
    [/^each permanent you control activates its \{j\} abilities$/, () => ({ k: 'eachJ', ty: 'P' })], [/^for each (?:other )?(permanent|character) you control, you may activate its \{j\} abilities$/, m => ({ k: 'eachJ', ty: TYW[m[1]], ask: 1 })],
    [/^i activate (?:one|up to two) of (?:its|their) \{r\} abilities as if (?:it was|they were) mine$/, () => ({ k: 'asMine' })],
    [/^(?:target|choose) (.+)$/, m => { const o = np(m[1]); return o && TG(o, { k: 'noop' }); }],
    [/^exhaust me and spend (\d+) of my (\w+) counters$/, m => ({ k: 'spendCtr', n: +m[1], name: m[2], ex: 1 })],
    [/^pay \{(\d+)\} and put a card from your hand in reserve$/, m => ({ k: 'payMana', n: +m[1], then: [{ k: 'choose', kind: 'flt', f: { z: ['hand'], who: 'me' }, act: { k: 'toReserve' } }] })],
    [/^put one card from (?:them|these) in your hand$/, () => null]
  ];
  // Filtre d'une carte « à jouer » : on oublie la zone
  const fil = f => { const g = Object.assign({}, f); delete g.z; delete g.who; return g; };
  function nextFx(noun, from, where_, span, cw, cn, eff) {
    const o = np(noun + ' from your hand'); if (!o) return null; const a = { k: 'next', f: fil(o.f), turn: span === 'turn' }; let m;
    if (cn) { a.f.max = +cn; if (cw === 'base') a.f.bc = true; } if (from) a.from = /hand/.test(from) ? 'hand' : 'reserve';
    if (where_) { const t = where_.match(/\{([vmo])\}/); if (t) a.terr = TERK[t[1]]; else a.my = 1; }
    if ((m = eff.match(/^costs \{(\d+)\} less(?:, down to a minimum of \{(\d+)\})?$/))) { a.less = +m[1]; a.min = +(m[2] || 0); return a; }
    if (/^is free$/.test(eff)) { a.free = 1; return a; }
    if (/^loses \[\[fleeting\]\]$/.test(eff)) { a.noFleet = 1; return a; }
    if ((m = eff.match(/^activates (one of )?its \{r\} abilities(?:, then (gains .+))?$/))) { a.r = m[1] ? 1 : 2; if (m[2]) { const y = itActs('it ' + m[2]); if (!y) return null; a.acts = y; } return a; }
    if ((m = eff.match(/^gains (.+?) and you may have it gain (.+)$/))) { const y = gain(m[1], 'it'), z = gain(m[2], 'it'); if (!y || !z) return null; a.acts = y.concat(ask(z)); return a; }
    if ((m = eff.match(/^gains (.+)$/))) { const y = gain(m[1], 'it'); if (!y) return null; a.acts = y; return a; }
    return null;
  }
  // Textes à lire en entier (plusieurs phrases qui n'ont de sens qu'ensemble)
  const WHOLE = [
    [/^my expedition moves backwards one region\. if it does, your other expedition moves forward one region$/, () => [{ k: 'mineBack', then: [{ k: 'otherFwd' }] }]],
    [/^the expedition facing me moves backwards one region\. if it does, its controller moves their other expedition forward one region$/, () => [{ k: 'oppBack', swap: 1 }]],
    [/^do this once for each card with my name in your discard pile: (.+)$/, m => { const y = chain(m[1]); return y && [{ k: 'times', per: 'cards with my name in your discard pile', acts: y }]; }],
    [/^sacrifice (another robot or permanent|a plant or permanent)\. if you can't, (.+)$/, m => { const o = np(m[1]), y = chain(m[2]); return o && y && [{ k: 'choose', kind: 'flt', f: Object.assign({}, o.f, { z: PLAY, who: 'me' }), act: { k: 'discard', sac: true }, els: y }]; }],
    [/^roll a die, then target a character\. on a 4\+, it gains \[\[(\w+)\]\]\. on a 1-3, it gains \[\[(\w+)\]\]$/, m => [{ k: 'roll', then: [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C' }, act: { k: 'noop', then: [{ k: 'ifR', lo: 4, hi: 99, t: [{ k: 'itF', f: m[1] }] }, { k: 'ifR', lo: 1, hi: 3, t: [{ k: 'itF', f: m[2] }] }] } }] }]],
    [/^if (.+?), target character gains (\d+) boosts?\. otherwise, it gains (\d+) boosts?$/, m => condKnown(m[1]) ? [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C' }, act: { k: 'boost', n: +m[3], then: [{ k: 'if', c: m[1], t: [{ k: 'itB', n: m[2] - m[3] }], o: [] }] } }] : null],
    [/^reveal the top (\w+) cards of your deck\. choose up to two characters from these cards and put them in your expeditions\. they gain \[\[fleeting\]\]\. discard the other cards$/, m => [{ k: 'revPick', n: nw(m[1]), pick: 2, f: { ty: 'C' }, fl: 1 }]],
    [/^(?:target opponent|that player) reveals the top (\w+) cards of their deck\. you may play a character(?: with base cost \{(\d+)\} or less)? from these cards for free and it gains \[\[fleeting\]\], then discard the rest$/, (m, b) => [{ k: 'revPick', n: nw(m[1]), pick: 1, who: /^that/.test(b) ? 'that' : 'opp', f: Object.assign({ ty: 'C' }, m[2] ? { max: +m[2] } : {}), fl: 1 }]],
    [/^reveal the top (\w+) cards of your deck\. choose (\w+)(?: and (\w+))? from them with total hand cost \{(\d+)\} or less and play them for free( as if from hand)?\. discard the rest$/, m => [{ k: 'revPick', n: nw(m[1]), pick: 9, bud: +m[4], hand: m[5] ? 1 : 0, f: { sub: [SING(m[2])].concat(m[3] ? [SING(m[3])] : []) } }]],
    [/^target opponent reveals a random card from their hand\. if i'm \[in contact\], you may immediately play it for free and it gains \[\[fleeting\]\]\. if you don't, discard it$/, () => [{ k: 'oppHandRev' }]],
    [/^(?:you may )?discard (?:up to two characters|a character) from your reserve\. if you do, i activate (?:up to two|one) of (?:their|its) \{r\} abilities as if (?:they were|it was) mine$/, (m, b) => /up to two/.test(b) ? [{ k: 'multi', n: 2, any: true, a: { k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], who: 'me', ty: 'C' }, act: { k: 'discard', then: [{ k: 'asMine' }] } } }] : [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], who: 'me', ty: 'C' }, act: { k: 'discard', then: [{ k: 'asMine' }] } }]],
    [/^if there are four or more exhausted cards among permanents you control and cards in your reserve, ready up to two of them$/, () => [{ k: 'if', c: 'there are four or more exhausted cards among permanents you control and cards in your reserve', o: [], t: [{ k: 'multi', n: 2, any: true, a: { k: 'choose', kind: 'flt', opt: true, f: { or: [{ z: PLAY, ty: 'P', who: 'me', ex: true }, { z: ['reserve'], who: 'me', ex: true }] }, act: { k: 'flag', f: 'ex', ready: true } } }] }]],
    [/^send to reserve target character with base cost less than or equal to the number of cards in your landmarks\. if there are three or more cards in your landmarks, discard it instead$/, () => [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C', bc: true, maxPer: 'cards in your landmarks' }, act: { k: 'noop', then: [{ k: 'if', c: 'there are three or more cards in your landmarks', t: [{ k: 'itOut' }], o: [{ k: 'itRes' }] }] } }]],
    [/^if you control a feat, (.+?)\. if it's \[\[completed\]\], (.+?) instead$/, m => { const a = chain(m[1]), b = chain(m[2]); return a && b && [{ k: 'if', c: "it's [[completed]]", t: b, o: [{ k: 'if', c: 'you control a feat', t: a, o: [] }] }]; }],
    [/^(.+?)\. if both of your expeditions failed to move forward, create two instead$/, m => { const a = chain(m[1]); return a && a.concat([{ k: 'if', c: 'both of your expeditions failed to move forward', t: JSON.parse(JSON.stringify(a)), o: [] }]); }],
    [/^if (.+?), create two \[(.+?)\] (.+?) tokens in target expedition\. otherwise, create only one$/, m => { const a = chain('create two [' + m[2] + '] ' + m[3] + ' tokens in target expedition'), b = chain('create a [' + m[2] + '] ' + m[3] + ' token in target expedition'); return condKnown(m[1]) && a && b && [{ k: 'if', c: m[1], t: a, o: b }]; }],
    [/^sacrifice another robot or permanent\. (?:if its hand cost was \{3\} or more, i gain 3 boosts\. )?if you can't, sacrifice me$/, (m, b) => [{ k: 'choose', kind: 'flt', f: { z: PLAY, sub: ['robot'], ortype: 'P', who: 'me', other: true }, act: { k: 'discard', sac: true, then: /3 boosts/.test(b) ? [{ k: 'if', c: 'its hand cost was {3} or more', t: [{ k: 'selfBoostN', n: 3 }], o: [] }] : [] }, els: [{ k: 'selfDiscard' }] }]],
    [/^you may spend 1 boost from a character you control to give it 1 boost$/, () => [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['exp'], ty: 'C', who: 'me', bmin: 1 }, act: { k: 'boost', n: -1, then: [{ k: 'itB', n: 1, org: 1 }] } }]],
    [/^if i'm facing one or more characters, target one of them and we both gain \[\[anchored\]\]$/, () => [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C', fac: true }, act: { k: 'flag', f: 'anchored', then: [{ k: 'selfFlag', f: 'anchored', v: true }] } }]],
    [/^(create .+?)\. then, if i'm facing one or more characters, target one of them and we both gain \[\[anchored\]\]$/, m => { const a = chain(m[1]); return a && a.concat([{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C', fac: true }, act: { k: 'flag', f: 'anchored', then: [{ k: 'selfFlag', f: 'anchored', v: true }] } }]); }],
    [/^target character you control gains 1 boost\. then, target another character with equal or lower \{v\} and send it to reserve$/, () => [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C', who: 'me' }, act: { k: 'boost', n: 1, then: [{ k: 'lowerV' }] } }]],
    [/^choose an? (.+?) you control, then target another character with equal or lower \{v\} and send it to reserve$/, m => { const o = np(m[1] + ' you control'); return o && [{ k: 'choose', kind: 'flt', f: o.f, act: { k: 'noop', then: [{ k: 'lowerV' }] } }]; }],
    [/^(.+?)\. then, target a character facing it with no statistic higher than the number of soldiers in your expeditions\. send it to reserve$/, m => { const a = chain(m[1]); return a && attachAll(a, [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C', who: 'opp', smaxPer: 'soldiers in your expeditions', eLi: 1 }, act: { k: 'toReserve' } }]); }],
    [/^target (.+?)\. your opponents can't play cards with that name this day$/, () => null],
    [/^draw two cards, then you may put a card from your hand in your mana zone, as a ready mana orb$/, () => [{ k: 'draw', n: 2 }, { k: 'choose', kind: 'flt', opt: true, f: { z: ['hand'], who: 'me' }, act: { k: 'toMana', ready: 1 } }]],
    [/^if there are three or more cards in your landmarks, you may sacrifice one\. if you do, play for free a landmark permanent with a max hand cost of \{2\} more than the sacrificed card$/, () => [{ k: 'if', c: 'there are three or more cards in your landmarks', o: [], t: [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['lm'], who: 'me' }, act: { k: 'discard', sac: true, then: [{ k: 'playNow', n: 1, free: 1, opt: true, f: { z: ['hand', 'reserve'], who: 'me', ty: 'L', maxPer: 'LI', maxAdd: 2 } }] } }] }]],
    [/^look at the top four cards of your deck\. put one in your hand and discard the others$/, () => [{ k: 'revPick', n: 4, pick: 1, hidden: 1, f: {}, toHand: 1 }]],
    [/^if it's in an ascended expedition, you may exhaust me to give it 1 boost$/, () => [{ k: 'if', c: "it's in an ascended expedition", o: [], t: [ask([{ k: 'selfFlag', f: 'ex', v: true }, { k: 'itB', n: 1 }])] }]],
    [/^you may exhaust target card in any player's reserve\. if it was the only card in their reserve, they \[resupply\]$/, () => [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], nex: 1 }, act: { k: 'flag', f: 'ex', then: [{ k: 'if', c: 'it was the only card in their reserve', t: [{ k: 'whoResup' }], o: [] }] } }]],
    [/^you may give me \[\[fleeting\]\] to give 1 boost to another target character$/, () => [ask([{ k: 'selfFlag', f: 'fleeting', v: true }, { k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C', other: true }, act: { k: 'boost', n: 1 } }])]],
    [/^you may have target character gain (\[\[\w+\]\])\. if you do, i gain \1$/, () => null],
    [/^you may have target character facing me gain \[\[anchored\]\]\. if you do, i gain \[\[anchored\]\]$/, () => [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['exp'], ty: 'C', fac: true }, act: { k: 'flag', f: 'anchored', then: [{ k: 'selfFlag', f: 'anchored', v: true }] } }]],
    [/^you may pay \{1\} to have target character gain 1 boost or lose \[\[fleeting\]\]$/, () => [ask([{ k: 'payMana', n: 1, then: [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C' }, act: { k: 'noop', then: [{ k: 'options', n: 1, opts: [{ label: 'Gagne 1 boost', acts: [{ k: 'itB', n: 1 }] }, { label: 'Perd Fugace', acts: [{ k: 'itUnflag', f: 'fleeting' }] }] }] } }] }])]],
    [/^target player may immediately play a character for free in their companion expedition\. it gains \[\[anchored\]\]$/, () => [{ k: 'playNow', n: 1, free: 1, opt: true, at: 'C', f: { z: ['hand', 'reserve'], who: 'me', ty: 'C' }, then: [{ k: 'itF', f: 'anchored' }] }]],
    [/^(you may )?reveal an? (spell|permanent) with hand cost \{(\d+)\} or more from your hand\. if you don't, i gain \[\[fleeting\]\]\. if the hand cost is \{(\d+)\} or more, draw a card$/, m => [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['hand'], who: 'me', ty: TYW[m[2]], min: +m[3] }, act: { k: 'reveal', then: [{ k: 'if', c: 'its hand cost is {' + m[4] + '} or more', t: [{ k: 'draw', n: 1 }], o: [] }] }, els: [{ k: 'selfFlag', f: 'fleeting', v: true }] }]],
    [/^i gain (\d+) (\w+) counters?\. then, you may exhaust me and spend (\d+) of my \w+ counters to (create .+)$/, m => { const y = chain(m[4]); return y && [{ k: 'ctr', n: +m[1], name: m[2] }, { k: 'if', c: 'i have ' + m[3] + ' or more ' + m[2] + ' counters', o: [], t: [ask([{ k: 'spendCtr', n: +m[3], name: m[2], ex: 1, then: y }])] }]; }],
    [/^if i have no boosts, i gain 1 boost and you create an \[aerolith\] token in your landmarks$/, () => [{ k: 'if', c: 'i have no boosts', o: [], t: [{ k: 'selfBoostN', n: 1 }, { k: 'lmTok', n: 'Aerolith', q: 1, opp: 0 }] }]],
    [/^if the result is 6\+, i gain 1 boost\. if the result is 1, send me to reserve$/, () => [{ k: 'if', c: 'the result is 6+', t: [{ k: 'selfBoostN', n: 1 }], o: [] }, { k: 'if', c: 'the result is 1', t: [{ k: 'selfReserve' }], o: [] }]],
    [/^\[sabotage\]\. if you discarded a character this way, i gain 2 boosts, otherwise i gain 1 boost$/, () => [{ k: 'choose', kind: 'flt', opt: true, sab: 1, f: { z: ['reserve'] }, act: { k: 'discard', then: [{ k: 'if', c: 'you discarded a character this way', t: [{ k: 'selfBoostN', n: 2 }], o: [{ k: 'selfBoostN', n: 1 }] }] }, els: [{ k: 'selfBoostN', n: 1 }] }]],
    [/^you may sacrifice a token or discard a token from your reserve to \[sabotage\]$/, () => [{ k: 'choose', kind: 'flt', opt: true, f: { or: [{ z: PLAY, tok: true, who: 'me' }, { z: ['reserve'], tok: true, who: 'me' }] }, act: { k: 'discard', sac: true, then: [{ k: 'choose', kind: 'flt', opt: true, sab: 1, f: { z: ['reserve'] }, act: { k: 'discard' } }] } }]]
  ];
  const attachAll = (a, y) => { const l = a[a.length - 1]; if (l.k === 'tok') { l.then = (l.then || []).concat(y); return a; } attach(l, y); return a; };
