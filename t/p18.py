import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
h=F('index.html')
h.r("""function bundle(r){const p=r.split('_')""","""function bundle(r){if(window.AltUniques)return Promise.resolve({}); // sur le site les images sont des fichiers : plus de demande perdue avant chaque série
 const p=r.split('_')""")
h.save()
