# Fausse base Supabase en mémoire (même langage que PostgREST), pour essayer le compte à deux appareils sans réseau
import json, re, time, base64, datetime, urllib.parse
REF='rwvrdaytkarbehcljicr'
PK={'decks':('user_id','id'),'profiles':('id',),'daily_runs':('day','user_id'),'games':('gid',),'admins':('user_id',)}
class Base:
    def __init__(s): s.t={k:[] for k in PK}; s.log=[]; s.down=False; s.off=set(); s.n=0; s.missing=set()
    def now(s): s.n+=1; return (datetime.datetime.utcnow()).strftime('%Y-%m-%dT%H:%M:%S.')+('%06d'%(s.n%1000000))+'+00:00'
    def user_of(s,req):
        m=re.match(r'Bearer (.+)',req.headers.get('authorization','')); 
        try: return json.loads(base64.urlsafe_b64decode(m.group(1).split('.')[1]+'==')).get('sub')
        except Exception: return None
    def handle(s,route):
        r=route.request; u=urllib.parse.urlparse(r.url); q=urllib.parse.parse_qsl(u.query); H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'}
        if r.method=='OPTIONS': return route.fulfill(status=200,headers=H,body='')
        if s.down: return route.abort()
        m=re.match(r'/rest/v1/(\w+)',u.path)
        if not m: return route.fulfill(status=200,headers=H,body='{}')
        tb=m.group(1); uid=s.user_of(r)
        if tb in s.missing: return route.fulfill(status=404,headers=H,body=json.dumps({'code':'PGRST205','message':'Could not find the table'}))
        s.log.append((r.method,tb,len(r.post_data or ''))); rows=s.t[tb]
        def ok(row):
            if tb!='daily_runs' and tb!='profiles' and row.get('user_id')!=uid: return False
            for k,v in q:
                if k in('select','order','limit','on_conflict','columns'): continue
                val=row.get(k.split('->>')[0]); 
                if '->>' in k: val=(row.get(k.split('->>')[0]) or {}).get(k.split('->>')[1])
                op,_,x=v.partition('.')
                if op=='eq' and str(val)!=x: return False
                if op=='in':
                    L=[a.strip('"') for a in re.findall(r'"[^"]*"|[^,()]+',x)]
                    if str(val) not in L: return False
            return True
        def out(L,code=200):
            sel=dict(q).get('select','*')
            if sel!='*': L=[{c:row.get(c) for c in sel.split(',')} for row in L]
            if 'pgrst.object' in r.headers.get('accept',''):
                return route.fulfill(status=code if L else 406,headers=H,body=json.dumps(L[0] if L else {'code':'PGRST116','message':'0 rows','details':'The result contains 0 rows'}))
            return route.fulfill(status=code,headers=H,body=json.dumps(L))
        if r.method=='GET':
            L=[x for x in rows if ok(x)]
            for k,v in q:
                if k=='order':
                    for part in reversed(v.split(',')): c,*d=part.split('.'); L.sort(key=lambda x:x.get(c),reverse='desc' in d)
                if k=='limit': L=L[:int(v)]
            return out(L)
        if r.method=='POST':
            D=json.loads(r.post_data); D=D if isinstance(D,list) else [D]; res=[]
            for d in D:
                d=dict(d); d.setdefault('user_id',uid); d.setdefault('created_at',s.now())
                if tb=='games': d['gid']=s.n
                if tb=='decks': d['updated_at']=s.now()
                key=[d.get(k) for k in PK[tb]]; old=[x for x in rows if [x.get(k) for k in PK[tb]]==key]
                if d['user_id']!=uid and tb!='profiles': return route.fulfill(status=403,headers=H,body=json.dumps({'code':'42501','message':'row-level security'}))
                if old:
                    if 'merge-duplicates' not in r.headers.get('prefer',''): return route.fulfill(status=409,headers=H,body=json.dumps({'code':'23505','message':'duplicate key'}))
                    old[0].update(d); res.append(old[0])
                else: rows.append(d); res.append(d)
            return out(res,201) if 'return=representation' in r.headers.get('prefer','') else route.fulfill(status=201,headers=H,body='')
        if r.method=='DELETE':
            gone=[x for x in rows if ok(x)]; s.t[tb]=[x for x in rows if x not in gone]; return route.fulfill(status=204,headers=H,body='')
        return route.fulfill(status=200,headers=H,body='[]')
def session(uid='11111111-1111-4111-8111-111111111111',email='joueur@exemple.fr'):
    b=lambda o: base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
    exp=int(time.time())+86400*30; jwt=b({'alg':'HS256','typ':'JWT'})+'.'+b({'sub':uid,'exp':exp,'role':'authenticated','aud':'authenticated','email':email})+'.x'
    return json.dumps({'access_token':jwt,'refresh_token':'r','token_type':'bearer','expires_in':86400*30,'expires_at':exp,'user':{'id':uid,'email':email,'aud':'authenticated','role':'authenticated','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'}})
def login(ctx,base,who='',**kw):
    ctx.route(re.compile(r'supabase\.co'),lambda r: r.abort() if who and who in base.off else base.handle(r))
    s=session(**kw); ctx.add_init_script("try{if(!sessionStorage.getItem('out')&&!localStorage.getItem('sb-%s-auth-token'))localStorage.setItem('sb-%s-auth-token',%s)}catch(e){}"%(REF,REF,json.dumps(s)))
