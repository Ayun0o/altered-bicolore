# Tire n uniques par famille et va chercher leurs fichiers : uqfetch.py <graine> <n> <sortie.txt>
import random,sys,collections,subprocess
random.seed(int(sys.argv[1])); n=int(sys.argv[2]); fam=collections.defaultdict(list)
for l in open('/home/claude/t/uqtree.txt'):
    if '_U_' not in l or not l.rstrip().endswith('.json'): continue
    if "FAMS" in __import__("os").environ and not any(k in l for k in __import__("os").environ["FAMS"].split(",")): continue
    a,p=l.rstrip('\n').split('\t'); fam['/'.join(p.split('/')[:3])].append((a.split()[2],p))
S=[]
for k,L in sorted(fam.items()): S+=random.sample(L,min(n,len(L)))
open(sys.argv[3],'w').write('\n'.join(o+' '+p for o,p in S)); B=2000
for i in range(0,len(S),B):
    r=subprocess.run(['git','-C','/home/claude/t/uqdb','-c','fetch.negotiationAlgorithm=noop','fetch','-q','origin','--no-tags','--no-write-fetch-head','--filter=blob:none','--stdin'],input='\n'.join(o for o,_ in S[i:i+B])+'\n',text=True,capture_output=True)
    if r.returncode: print('KO',i,r.stderr[:200])
print(len(S))
