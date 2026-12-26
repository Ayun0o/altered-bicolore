import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
i=F('js/i18n.js')
i.r("""D['🗡️ Aventure (roguelike, contre l’ordinateur)']=""","""D['Vitesse']='Speed';D['🏳️ Abandonner le combat']='🏳️ Give up this fight';D['Accélère les animations et le jeu de l’adversaire (les effets d’ambiance ne changent pas)']='Speeds up animations and the opponent’s play (ambient effects do not change)';D['Sans animation, l’adversaire joue tout de suite']='No animation, the opponent plays right away';D['les expéditions avancent']='expeditions move forward';D['les personnages rentrent en Réserve']='characters go back to Reserve';D['Réserve (max 2)']='Reserve (max 2)';D['Repères (max 2)']='Landmarks (max 2)';D['Condition remplie.']='Condition met.';D['Condition non remplie.']='Condition not met.';
D['🗡️ Aventure (roguelike, contre l’ordinateur)']=""")
i.save()
