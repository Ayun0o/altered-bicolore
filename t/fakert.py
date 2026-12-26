# Faux serveur temps réel (protocole Phoenix de Supabase), pour essayer la liaison de secours et la recherche d'adversaire
import json, re, struct
class RT:
    def __init__(s): s.top={}; s.n=0; s.off=set(); s.msg=0; s.oct=0; s.big=0
    def attach(s,ctx,who=''):
        def h(ws):
            if who and who in s.off: ws.close(); return
            me={'ws':ws,'join':{},'pres':{},'who':who}
            def tell(topic,event,payload,skip=None):
                for m in list(s.top.get(topic,[])):
                    if m is skip: continue
                    try: m['ws'].send(json.dumps([None,None,topic,event,payload]))
                    except Exception: pass
            def bye(topic):
                L=s.top.get(topic,[]); 
                if me in L: L.remove(me)
                k=me['pres'].pop(topic,None)
                if k: tell(topic,'presence_diff',{'joins':{},'leaves':{k[0]:{'metas':[k[1]]}}})
            def msg(d):
                if who and who in s.off: return
                if isinstance(d,(bytes,bytearray)):
                    b=bytes(d); kind,jl,rl,tl,el,ml,enc=struct.unpack('7B',b[:7]); o=7; jr=b[o:o+jl].decode(); o+=jl; ref=b[o:o+rl].decode(); o+=rl; topic=b[o:o+tl].decode(); o+=tl; ev=b[o:o+el].decode(); o+=el+ml; raw=b[o:]
                    s.msg+=1; s.oct+=len(raw); s.big=max(s.big,len(raw))
                    if len(raw)>256*1024: ws.send(json.dumps([jr,ref,topic,'phx_reply',{'status':'error','response':{'reason':'payload too big'}}])); return
                    tell(topic,'broadcast',{'type':'broadcast','event':ev,'payload':json.loads(raw)},skip=me); ws.send(json.dumps([jr,ref,topic,'phx_reply',{'status':'ok','response':{}}])); return
                jr,ref,topic,ev,p=json.loads(d); rep=lambda r={}: ws.send(json.dumps([jr,ref,topic,'phx_reply',{'status':'ok','response':r}]))
                if ev=='heartbeat': return rep()
                if ev=='phx_join':
                    me['join'][topic]=((p.get('config') or {}).get('presence') or {}).get('key') or 'x'; s.top.setdefault(topic,[]).append(me); rep({'postgres_changes':[]})
                    st={}; 
                    for m in s.top[topic]:
                        if topic in m['pres']: k,v=m['pres'][topic]; st.setdefault(k,{'metas':[]})['metas'].append(v)
                    ws.send(json.dumps([jr,None,topic,'presence_state',st])); return
                if ev=='phx_leave': rep(); return bye(topic)
                if ev=='presence':
                    k=me['join'].get(topic); s.n+=1
                    if p.get('event')=='track':
                        old=me['pres'].get(topic); v=dict(p.get('payload') or {}); v['phx_ref']='r%d'%s.n; me['pres'][topic]=(k,v); rep(); tell(topic,'presence_diff',{'joins':{k:{'metas':[v]}},'leaves':{k:{'metas':[old[1]]}} if old else {}})
                    else: rep(); 
                    return
                rep()
            ws.on_message(msg)
            ws.on_close(lambda c,r: [bye(t) for t in list(me['join'])])
        ctx.route_web_socket(re.compile(r'supabase\.co/realtime'),h)
