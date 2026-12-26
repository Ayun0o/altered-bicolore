import sys; sys.path.insert(0,'/home/claude/t')
from ed2 import F
R='/home/claude/altered-bicolore/'
f=F(R+'js/i18n.js')
i=f.t.index('var D={')+len('var D={')
f.t=f.t[:i]+'"Partie gardée : tu peux la reprendre au salon.": "Game saved: you can resume it from the lobby.", "Combat gardé : tu peux le reprendre quand tu veux.": "Fight saved: you can resume it any time.", "Cette partie ne peut plus être reprise.": "This game can no longer be resumed.", "Partie reprise · code": "Game resumed · code", ": ton adversaire peut revenir.": ": your opponent can come back.", "Connexion perdue : je réessaie…": "Connection lost: trying again…", '+f.t[i:]
f.save()
