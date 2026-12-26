# Petites aides : assembler des captures, attendre la table, avancer une partie
from h import *
from PIL import Image
READY="window.AltPlay&&AltPlay.STARTERS.length>5&&Object.keys(AltPlay.DB).length>500"
def strip(L,out,w=None,cols=None):
    I=[Image.open(x).convert('RGB') for x in L]; I=[i.resize((w,int(i.height*w/i.width))) if w else i for i in I]; cols=cols or len(I); R=[I[k:k+cols] for k in range(0,len(I),cols)]
    o=Image.new('RGB',(max(sum(i.width for i in r)+10*(len(r)-1) for r in R),sum(max(i.height for i in r) for r in R)+10*(len(R)-1)),'white'); y=0
    for r in R:
        x=0
        for i in r: o.paste(i,(x,y)); x+=i.width+10
        y+=max(i.height for i in r)+10
    o.save(out)
def lang(lg): return "try{localStorage.setItem('alt-bi-lang','%s')}catch(e){}"%lg
def table(kind,lg='fr',**kw):
    b=B(kind,**kw); hook(b.ctx); pg=b.page('play.html',init=lang(lg)); pg.wait_for_function(READY); return b,pg
# Joue les deux camps jusqu'à la condition (S, T en portée), sans rien animer
RUN="""([a,b,cond,lv])=>{const T=__T;AltPlay.start(AltPlay.STARTERS[a],AltPlay.STARTERS[b],'Toi',['Axiom','Bravos','Lyra','Muna','Ordis','Yzmir'][b],()=>{},{lv:lv==null?2:lv});T.stopAI();const S=T.S,ok=new Function('S','T','return '+(cond||'false'));let n=0;while(S.winner==null&&n++<5000){if(ok(S,T))break;let d=false;for(const p of[0,1]){const x=AlteredAI.next(S,p,T.DB,{lv:2});if(x){const e=T.act(p,x);if(e)T.act(p,{type:'pass'});d=true;break}}if(!d)break}T.noFR();T.push();T.stopAI();return {jour:S.day,etape:S.step,tour:S.turn,gagne:S.winner}}"""
def run(pg,a=3,b=4,cond=None,lv=None): return pg.evaluate(RUN,[a,b,cond,lv])
MINE="S.step==='AFTERNOON'&&S.turn===0&&!S.choices.length"
