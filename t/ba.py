# Avant / après de la table, même genre de situation
from h import *
import h as H
from PIL import Image, ImageDraw, ImageFont
def shot(kind,base,out):
    H.BASE=base; b=B(kind)
    def mk(base):
        def f(route):
            old='8767' in base
            src=open(('/home/claude/t/old' if old else '/home/claude/altered-bicolore')+'/js/play.js',encoding='utf-8').read()
            hk=H.HOOK.replace("noFR(){FR=[]},seqEnd(){while(SEQ)skipSeq()},","noFR(){},seqEnd(){},") if old else H.HOOK
            route.fulfill(body=src.replace('window.AltPlay = {',hk),content_type='text/javascript; charset=utf-8')
        return f
    b.ctx.route(re.compile(r'/js/play\.js'),mk(base))
    seed="(()=>{let a=%d;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();try{localStorage.setItem('alt-bi-speed','0')}catch(e){}"%SEED
    pg=b.page('play.html',init=seed); start_run(pg,'OR',2); fight(pg)
    print(kind,base[-4:],auto(pg,"S.day>=3&&S.step==='AFTERNOON'&&S.turn===0&&!(S.choices||[]).length&&S.players[0].hand.length>=3&&S.players[0].exp.H.length+S.players[0].exp.C.length>=2&&S.players[0].reserve.length>=2&&S.players[1].exp.H.length+S.players[1].exp.C.length>=2")); pg.wait_for_timeout(3200)
    pg.evaluate("document.querySelectorAll('.diefx').forEach(e=>e.remove())"); pg.screenshot(path=out); b.close()
import sys
SEED=int(sys.argv[1]) if len(sys.argv)>1 else 7
for kind in ('ph','pc'):
    shot(kind,'http://localhost:8767',f'out/ba_{kind}_0.png'); shot(kind,'http://localhost:8766',f'out/ba_{kind}_1.png')
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',30)
def comp(a,b,out,h):
    A,B_=[Image.open(x).convert('RGB') for x in(a,b)]; A,B_=[i.resize((int(i.width*h/i.height),h),Image.LANCZOS) for i in(A,B_)]
    o=Image.new('RGB',(A.width+B_.width+24,h+54),(20,22,26)); d=ImageDraw.Draw(o); d.text((14,10),'Avant',font=F,fill=(200,200,200)); d.text((A.width+38,10),'Après',font=F,fill=(245,197,24)); o.paste(A,(0,54)); o.paste(B_,(A.width+24,54)); o.save(out); print(o.size)
comp('out/ba_ph_0.png','out/ba_ph_1.png','out/avant_apres_telephone.png',1328)
def compv(a,b,out,w):
    A,B_=[Image.open(x).convert('RGB') for x in(a,b)]; A,B_=[i.resize((w,int(i.height*w/i.width)),Image.LANCZOS) for i in(A,B_)]
    o=Image.new('RGB',(w,A.height+B_.height+108),(20,22,26)); d=ImageDraw.Draw(o); d.text((14,10),'Avant',font=F,fill=(200,200,200)); o.paste(A,(0,54)); d.text((14,A.height+64),'Après',font=F,fill=(245,197,24)); o.paste(B_,(0,A.height+108)); o.save(out); print(o.size)
compv('out/ba_pc_0.png','out/ba_pc_1.png','out/avant_apres_pc.png',1300)
