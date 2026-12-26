import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
i=F('js/i18n.js')
i.r("""try{fetch('cards.json').then(function(r){return r.json()}).then(function(C){""","""try{(function(){
 // Les cartes sont déjà chargées par la page : on les reprend au lieu de télécharger le fichier une deuxième fois
 return {then:function(cb){var n=0;(function w(){var L=null;try{if(window.AltPlay){var o=AltPlay.DB,k=Object.keys(o);if(k.length>500)L=k.map(function(x){return o[x]})}else if(typeof CARDS!=='undefined'&&CARDS&&CARDS.length>500)L=CARDS}catch(e){}if(L){cb(L);return}if(n++<80)setTimeout(w,150)})();return {catch:function(){}}}}
})().then(function(C){""")
i.save()
