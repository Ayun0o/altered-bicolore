import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
p=F('js/play.js')
p.r("""    $('turnInfo').textContent = !O ? 'En attente du deuxième joueur…' : 'Premier joueur : ' + V.players[V.first].name + (V.step === 'AFTERNOON' ? ' · au tour de ' + V.players[V.turn].name : '');""",
"""    { const nm = q => q === me ? (LANG === 'en' ? 'you' : 'toi') : V.players[q].name;
      $('turnInfo').textContent = !O ? 'En attente du deuxième joueur…' : (LANG === 'en' ? 'First player: ' : 'Premier joueur : ') + nm(V.first) + (V.step === 'AFTERNOON' && !MOB() ? (LANG === 'en' ? (V.turn === me ? ' · your turn' : ' · ' + nm(V.turn) + '’s turn') : (V.turn === me ? ' · à toi de jouer' : ' · au tour de ' + nm(V.turn))) : ''); }""")
p.r("""    else if (V.step === 'EXPAND') h = r ? 'En attente de l’adversaire…' : 'Matin : <b>clique une carte de ta main</b> pour la mettre en mana (facultatif).<div""",
"""    else if (V.step === 'EXPAND') h = r ? 'En attente de l’adversaire…' : (MOB() ? (LANG === 'en' ? '<b>A card into mana?</b><br><span class="note">optional: tap a card</span><div' : '<b>Une carte en mana ?</b><br><span class="note">facultatif : touche une carte</span><div') : 'Matin : <b>clique une carte de ta main</b> pour la mettre en mana (facultatif).<div') + '""")
p.r("""        else h += '<div class="note">Clique une carte en surbrillance.</div>'""","""        else h += (MOB() ? '' : '<div class="note">Clique une carte en surbrillance.</div>')""")
p.r("""(CH() && CH().p === me && P.reserve.some(id => isTarget(id)) && !P.hand.some(id => isTarget(id))));""","""(CH() && CH().p === me && ['myres', 'reschar'].includes(CH().kind) && P.reserve.some(id => isTarget(id)) && !(V.players[1 - me] || { reserve: [] }).reserve.some(id => isTarget(id))));""")
p.save()
