import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
h=F('play.html')
h.r("""(MOB()?'Le bouton <b>Rés.</b> à gauche de ta main affiche ta Réserve à la place de ta main.':'Ta Réserve est juste sous ton expédition Héros.')""","""(MOB()?'Ta Réserve est la petite ligne sous ton expédition Héros ; le bouton <b>Rés.</b> l’affiche en grand.':'Ta Réserve est juste sous ton expédition Héros.')""")
h.r("""(MOB()?'The <b>Res.</b> button on the left of your hand shows your Reserve instead of your hand.':'Your Reserve is just below your Hero expedition.')""","""(MOB()?'Your Reserve is the small row below your Hero expedition; the <b>Res.</b> button shows it larger.':'Your Reserve is just below your Hero expedition.')""")
h.r("""/* Statuts lisibles même quand les cartes se chevauchent */""","""#game:has(#prompt.tut-hl) #myMana{z-index:71}
/* Statuts lisibles même quand les cartes se chevauchent */""")
h.save()
