# Lit les fichiers JSON demandés (oid chemin) dans le clone partiel et écrit une fiche compacte par unique
import subprocess,sys,json,threading,re
src,out=sys.argv[1],sys.argv[2]
L=[l.rstrip('\n').split(' ',1) for l in open(src) if l.strip()]
p=subprocess.Popen(['git','-C','/home/claude/t/uqdb','cat-file','--batch'],stdin=subprocess.PIPE,stdout=subprocess.PIPE)
def w():
    for o,_ in L: p.stdin.write((o+'\n').encode())
    p.stdin.close()
threading.Thread(target=w).start()
clean=lambda t:re.sub(' ',' ',str(t or '').replace('[]','')).strip()
n=0
with open(out,'w',encoding='utf8') as f:
    for o,path in L:
        h=p.stdout.readline().split()
        if len(h)<3: print('manque',path); continue
        j=json.loads(p.stdout.read(int(h[2]))); p.stdout.read(1)
        fr=(j.get('translations') or {}).get('fr-fr') or j; el=j.get('elements') or {}; ef=fr.get('elements') or el; mf=(j.get('mainFaction') or {}).get('reference')
        c={'r':j['reference'],'u':True,'n':fr.get('name') or j['name'],'en':j['name'],'f':mf,'h':mf,'s':(j.get('cardSet') or {}).get('reference'),'y':'U','v':'U','t':(j.get('cardType') or {}).get('reference'),'st':[x['name'] for x in fr.get('cardSubTypes') or []],'ste':[x['name'] for x in j.get('cardSubTypes') or []],'c':str(el.get('MAIN_COST','')),'rc':str(el.get('RECALL_COST','')),'p':[str(el.get(k+'_POWER','0')) for k in ('FOREST','MOUNTAIN','OCEAN')],'x':clean(ef.get('MAIN_EFFECT')),'e':clean(ef.get('ECHO_EFFECT')),'xe':clean(el.get('MAIN_EFFECT')),'ee':clean(el.get('ECHO_EFFECT'))}
        if j.get('isSuspended'): c['sus']=1
        f.write(json.dumps(c,ensure_ascii=False)+'\n'); n+=1
print(n)
