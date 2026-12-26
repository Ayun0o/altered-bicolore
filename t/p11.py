import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
h=F('play.html')
h.r("""#game .zone.exp .c:hover{z-index:4}
""","")
h.r("""#game .hand .c:hover{z-index:5;transform:translateY(-10px)}
#game .hand .c.sel{z-index:4}
""","""/* La carte visée monte sans passer devant ses voisines : on peut toujours toucher la suivante */
#game .hand .c:hover{transform:translateY(-12px)}
#game .hand .c.sel{transform:translateY(-14px);z-index:auto}
""")
h.r(""" #game .hand .c.sel{transform:translateY(-12px)}
""","")
h.save()
p=F('js/play.js')
p.r('''h = r ? 'En attente de l’adversaire…' : 'Mise en place : <b>clique ' + need + ' cartes de ta main</b> pour ton mana (' + pick.size + '/' + need + ').<div''','''h = r ? 'En attente de l’adversaire…' : (LANG === 'en' ? 'Setup: <b>' + (MOB() ? 'tap ' : 'click ') + need + ' cards</b> for your mana (' : 'Mise en place : <b>' + (MOB() ? 'touche ' + need + ' cartes' : 'clique ' + need + ' cartes de ta main') + '</b> pour ton mana (') + pick.size + '/' + need + ').<div''')
p.save()
