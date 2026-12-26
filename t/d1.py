# Aventure du jour : salon, écran, course, fin, envoi du score, classement, rejouer, hier
import sys
from lib import *
import fakesb
kind=sys.argv[1] if len(sys.argv)>1 else 'ph'; lg=sys.argv[2] if len(sys.argv)>2 else 'fr'
base=fakesb.Base(); b=B(kind); hook(b.ctx); fakesb.login(b.ctx,base); O=f'out/d1_{kind}_{lg}_'; shots=[]
import datetime
td=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=1))).strftime('%Y-%m-%d'); hier=(datetime.datetime.strptime(td,'%Y-%m-%d')-datetime.timedelta(days=1)).strftime('%Y-%m-%d')
for i,(n,s,d,w) in enumerate([('Mirabelle',185,61,1),('Tom le Brave',185,48,1),('Kael',95,40,0),('Un pseudo vraiment tres l',60,22,0),('Zou',45,18,0),('Ana',30,9,0),('B',20,9,0),('C',20,8,0),('D',15,8,0),('E',10,4,0),('F',5,4,0)]): base.t['daily_runs'].append({'day':td if i else td,'user_id':'u%d'%i,'name':n,'score':s,'data':{'days':d,'win':bool(w),'steps':10 if w else s//12},'created_at':'2026-12-26T0%d:00:00+00:00'%(i%10)})
pg=b.page('play.html',init=lang(lg)); pg.wait_for_function(READY); pg.wait_for_timeout(1200)
def snap(n,full=False): pg.wait_for_timeout(700); pg.screenshot(path=O+n+'.png',full_page=full); shots.append(O+n+'.png')
R=lambda k='alt-bi-rogue-jour': pg.evaluate("k=>JSON.parse(localStorage.getItem(k)||'null')",k)
pg.evaluate("document.querySelector('[data-rg=open]').scrollIntoView({block:'center'})"); snap('0_salon'); pg.click('[data-rg=open]'); snap('1_factions'); pg.click('#rogue [data-rg=home]')
pg.click('[data-rg=day]'); snap('2_jour',True)
pg.click('[data-rg=dstart]'); snap('3_depart'); r=R(); print('graine',r['seed'],r['f'],r['day'],r['ranked'],'aventure ordinaire intacte',R('alt-bi-rogue'))
pg.click('[data-rg=fight]'); pg.wait_for_timeout(2300); pg.evaluate("()=>{const T=__T;T.stopAI();T.S.winner=0;T.S.step='END';T.S.day=6;T.push()}"); pg.wait_for_timeout(1500); pg.evaluate("document.querySelector('#endBox .pri').click()"); pg.wait_for_timeout(700); print('après un combat',R()['i'],R()['days'],[x for x in R()['log']])
pg.evaluate("()=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue-jour'));r.reward=null;r.i=9;r.path=[0,0,0,0,0,0,0,0,0];r.lives=2;r.days=51;r.log=[{i:0,won:true,k:'f'},{i:1,k:'w'},{i:2,won:true,k:'e'},{i:3,won:true,k:'m'},{i:4,won:true,k:'f'},{i:5,k:'h'},{i:6,won:true,k:'m'},{i:7,won:false,k:'e'},{i:7,won:true,k:'e'},{i:8,won:true,k:'f'}];localStorage.setItem('alt-bi-rogue-jour',JSON.stringify(r));AltRogue._after(true,7)}")
snap('4_fin',True); print('score',pg.evaluate("document.querySelector('.rgpts').innerText"),R('alt-bi-day'))
pg.click('[data-rg=dsend]'); pg.wait_for_timeout(300); snap('5_pseudo'); pg.fill('.askDlg input','Geoffroy'); pg.click('.askDlg .askok'); pg.wait_for_timeout(1200); snap('6_classe',True); print('envoyé',[x for x in base.t['daily_runs'] if x['name']=='Geoffroy'],R('alt-bi-day'))
pg.click('[data-rg=bday][data-k="1"]'); pg.wait_for_timeout(600); snap('7_hier',True)
pg.click('[data-rg=new]'); snap('8_rejouer'); pg.click('[data-rg=dstart]'); pg.wait_for_timeout(300); print('classée ?',R()['ranked'],R()['seed'])
print(b.errs[:6]); b.close(); strip(shots,f'out/d1_{kind}_{lg}.png',375 if kind=='ph' else 640,5 if kind=='ph' else 3)
