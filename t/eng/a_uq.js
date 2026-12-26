  // ---------- Tournures des cartes uniques ----------
  // Les uniques disent la même chose que les autres cartes, mais autrement (« other than me », « If … : », « …, otherwise … ») :
  // on ramène leur texte aux tournures habituelles avant de le lire. Le nombre de paragraphes ne change jamais.
  const UQR = [
    // « sinon il gagne 1 boost » : la cible se choisit aussi quand on ne paie pas
    [/\b([Tt]arget Character) gains (\d+ boosts?), otherwise it gains (\d+ boosts?)/g, '$1 gains $2, otherwise target Character gains $3'],
    // Quelques fiches de la base mélangent les langues
    [/\[Sabotez\]/g, '[Sabotage]'], [/\[Ravitaillez\]/g, '[Resupply]'], [/\[\[Endormi\]\]/g, '[[Asleep]]'], [/\[\[Ancré\]\]/g, '[[Anchored]]'], [/\[\[Fugace\]\]/g, '[[Fleeting]]'], [/\[\[Boostés?\]\]/g, '[[Boosted]]'], [/\[Défenseur\]/g, '[Defender]'], [/\[Aguerri\]/g, '[Seasoned]'], [/\[1\/1\/1 Recrue Ordis\]/g, '[Ordis Recruit 1/1/1]'],
    [/\bone or more of your \[\[Ascended\]\] Expeditions\b/g, 'one or more of your Ascended Expeditions'], [/\bWhen (an? \[\[(?:Boosted|Anchored)\]\] Character would leave my Expedition during the Afternoon), it loses its boosts instead\b/g, 'If $1, it loses all its boosts instead'], [/\bWhen (an? \[\[Anchored\]\] Character would leave my Expedition during the Afternoon, it loses)/g, 'If $1'],
    // « autre que moi »
    [/\bup to (one|two|three) target ((?:(?!\btarget\b)[^.,:;—])*?) other than me\b/gi, 'up to $1 other target $2'],
    [/\btarget (?!an? )((?:(?!\btarget\b|\beach\b|\band\b)[^.,:;—])*?) other than me\b/g, 'another target $1'], [/\bTarget (?!an? )((?:(?!\btarget\b|\beach\b)[^.,:;—])*?) other than me\b/g, 'Another target $1'],
    [/\b(another target .+?) in play or in reserve\b/gi, '$1 in play or in Reserve'],
    [/\b(one|two|three|four|five) or more ((?:(?!\bor\b)[^.,:;—])*?) other than me\b/gi, '$1 or more other $2'],
    [/\b(each|per|all) ((?:(?!\beach\b|\bper\b)[^.,:;—])*?) other than me\b/gi, '$1 other $2'],
    [/\b(a|an) ((?:(?!\ban?\b)[^.,:;—])*?) other than me\b/g, 'another $2'], [/\b(A|An) ((?:(?!\ban?\b)[^.,:;—])*?) other than me\b/g, 'Another $2'],
    [/\b((?:Characters|Plants|Robots|Animals|Artists|Bureaucrats|Soldiers|Permanents|Companions|Cards|[A-Z][a-z]+s)(?: (?!and\b|or\b)[^.,:;—]*?)?) other than me\b/g, 'other $1'],
    // « …, sinon … »
    [/\b((?:If|Unless|On an? \d\+)[^.:]*: [^.]*?), otherwise,? ([^.]+)/g, '$1. Otherwise, $2'],
    [/, draw it, otherwise /g, ', draw it. Otherwise, '], [/\bIf it's (an? [^.,]+), draw it; if not, \[Resupply\] it\b/gi, "If it's $1, draw it. If it's not $1, put it in Reserve"],
    // « Si… : »
    [/\b((?:If|Unless|On an? \d(?:\+|-\d)?|After Rest|For each)\b(?:(?!Signature)[^.:;"])*?): (?=[^\s•])/g, '$1, '],
    // « …, sinon n'en créez qu'un » : le jeton est nommé en toutes lettres
    [/\b(create (an? \[[^\]]+\](?: \w+)? token) in each of your Expeditions)\. Otherwise, create one in (?:mine|my Expedition)\b/gi, '$1. Otherwise, create $2 in my Expedition'],
    [/\b(create (an? \[[^\]]+\](?: \w+)? token) in your Landmarks)\. Otherwise, create one in each player's Landmarks\b/gi, "$1. Otherwise, create $2 in each player's Landmarks"],
    [/\b(create two (\[[^\]]+\](?: \w+)?) tokens in ([^.]+))\. Otherwise, create only one\b/gi, '$1. Otherwise, create a $2 token in $3'],
    // Cibles
    [/\btarget Permanent or target card in Reserve\b/g, 'target Permanent in play or target card in Reserve'], [/\ba Character or an Expedition Permanent\b/g, 'a Character or Expedition Permanent'],
    [/\b(Target a Character facing me\. I gain its) subtype and X\b/g, '$1 subtypes and X'],
    [/\b(Take control of target [^.]*?Permanent[^.]*?)\. If it's an Expedition Permanent, it joins my Expedition\b/g, "$1, putting it in my Expedition if it's an Expedition Permanent"],
    [/\bcreate (an? \[(?:Manaseed|Aerolith)\] token) in their Landmarks\b/g, "create $1 in its owner's Landmarks"], [/ in its owner's Companion Expedition\b/g, ' in the Companion Expedition of its owner'],
    [/\bAn Expedition facing mine moves backwards\b/g, 'The Expedition facing me moves backwards'], [/\bI activate its \{r\} abilities as if they were mine\b/g, 'I activate all of its {r} abilities as if they were mine'],
    [/\bput it into its owner's Mana zone\b/gi, "put it in its owner's Mana zone"],
    [/\b(sacrifice any number of Permanents), I gain that many boosts\b/g, '$1 to give me that many boosts'],
    [/\bTarget up to (one|two|three) Permanents you control, they activate their \{j\} abilities\b/g, 'Activate the {j} abilities of up to $1 target Permanents you control'], [/\bEach (other )?(Permanent|Character) you control may activate its \{j\} abilities\b/g, 'For each $1$2 you control, you may activate its {j} abilities'],
    // Capacités permanentes
    [/, Play me for \{(\d+)\} less(?=\.|$)/g, ', I cost {$1} less'], [/\binstead look at the top two cards of your deck\b/g, 'instead reveal the top two cards of your deck'],
    [/\bI am \[Tough X\], where X\b/g, '[Tough X], where X'], [/\bit can't move forward except due to\b/g, "it can't move forward during Dusk except due to"],
    [/\bCards in play or in Reserve that already have counters can't gain more\b/g, "Cards in play or in Reserve with counters can't gain counters"],
    [/\bother Cards cost \{(\d+)\} (more|less) to play from Reserve\b/gi, 'cards played from Reserve cost {$1} $2'], [/\bpay \{(\d+)\} less to play other (\w+) from your Reserve\b/gi, 'you may play $2 from your Reserve for {$1} less'],
    // Conditions
    [/\byou control no (\w+?)s\b/gi, "you don't control a $1"], [/\bone or more of your Expeditions (?:is|are) \[\[Ascended\]\]/gi, 'one or more of your Expeditions is Ascended'],
    [/\bother ([A-Z]\w+) cost \{(\d+)\} less to play from your Reserve\b/g, 'you may play $1 from your Reserve for {$2} less']
  ];
  const uqn = memo(t => { let x = t.replace(/\u00a0/g, ' '); if (!/other than me|otherwise|: |; if not|target card in|facing m|Tough X|except due|already have|control no|Ascended|sacrifice any|joins my|\bits \{r\}|• On|, it |their Landmarks|owner's|subtype and|less to play|\[Sabotez|\[Ravit|\[Endor|\[Ancr|\[Fugace|\[Boost|\[Défen|\[Aguerri|Recrue|would leave|create one|create only|instead look at|activate |Play me/.test(x)) return t; for (const [re, b] of UQR) x = x.replace(re, b); return x; });
