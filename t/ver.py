# Nouveau numéro de version sur chaque fichier js modifié depuis le dernier envoi
import re,subprocess,time,sys
R='/home/claude/altered-bicolore/'
ch=subprocess.run(['git','-C',R,'status','--porcelain'],capture_output=True,text=True).stdout
v=str(int(time.time())); n=[]
for f in ('play.html','index.html'):
    t=open(R+f,encoding='utf-8').read(); o=t
    for m in set(re.findall(r'(js/[\w.]+\.js)\?v=\d+',t)):
        if m in ch: t=re.sub(re.escape(m)+r'\?v=\d+',m+'?v='+v,t); n.append(f+':'+m)
    if t!=o: open(R+f,'w',encoding='utf-8').write(t)
if 'cards.json' in ch or '--cards' in sys.argv:
    for f in ('js/play.js','index.html','js/i18n.js'):
        t=open(R+f,encoding='utf-8').read(); o=t; t=re.sub(r"cards\.json(\?v=\d+)?(?=['\"])",'cards.json?v='+v,t)
        if t!=o: open(R+f,'w',encoding='utf-8').write(t); n.append(f+':cards.json')
print(v,n)
