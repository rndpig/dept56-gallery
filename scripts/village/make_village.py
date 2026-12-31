import re
# loc/*.json (who is where) + catalog.json -> src/tour/village.json
import json,glob,os,numpy as np
S=2**-.5;C={x['id']:x for x in json.load(open('catalog.json',encoding='utf8'))}
def zone(p):  # name of the area, and the direction its houses face
    x,y,z=p
    if x<-2.2 and z>-1.3: return 'The North Pole cabinet',(1,0)
    if z<-2.2 and x<1.1: return 'Santa Claus mountain',(0,1)
    if x>2.75 and z<-2.2 and y>.15 and x-z>5.7: return 'Toy tower',(-S,S)
    if x>2.75 and z>1.95 and y>.15 and x+z>5.4: return 'Weather tower',(-S,-S)
    if z<-1.75: return 'Toyland',(-.35,.94)
    if x>2.3 and z<.6 and y<-.18: return 'Sweets corner',(-1,0)
    if x>2.75 and z>1.3: return 'Pub corner',(-.85,-.53)
    if x>2.95: return 'Train loop',(-1,0)
    if x>2.3 and z<.6: return 'Sweets corner',(-1,0)
    if z>1.95 and x>1.5: return 'Reindeer Ridge',(0,-1)
    if z>1.95: return 'Christmas tree corner',(.5,-.87)
    if np.hypot(x-1.25,z)<.42 and x>.95: return 'Coca-Cola corner',(.8,-.6)
    if z>.42: return 'Village lane',(1,0)
    return 'Village steps',(0,-1)
from scipy.spatial import cKDTree
CL=np.load('out/x/solid.npy')[::6];TR=cKDTree(CL)
def stand(p,n,d,h):  # the clearest place to look from: swing left or right, rise, or step in until little is in the way
    N=CL[TR.query_ball_point(p,.75)]-p;best=None
    for turn in (0,20,-20,40,-40,60,-60):
        for up in (h,h+.1,h+.22):
            for r_ in (d,d*.75,d*1.25):
                t=np.radians(turn);f=np.array([(n[0]*np.cos(t)-n[1]*np.sin(t))*r_,up,(n[0]*np.sin(t)+n[1]*np.cos(t))*r_]);L=np.linalg.norm(f);u=f/L;a=N@u;off=np.linalg.norm(N-a[:,None]*u,axis=1)
                wall=((a>.07)&(a<L)&(off<.045*(1-.5*a/L))).sum()*2;close=(np.linalg.norm(N-f,axis=1)<.09).sum();cost=wall+6*close+abs(turn)*.9+(up-h)*160+abs(r_-d)*90
                if best is None or cost<best[0]: best=(cost,f)
    return p+best[1],best[0]
P=[];R=[]
FIX=json.load(open('fixes.json',encoding='utf8')) if os.path.exists('fixes.json') else {}   # "name": {"drop":1} or changed fields, decided after looking at both pictures
for f in ('west','nw','north','east','south','missing'):
    if not os.path.exists(f'loc/{f}.json'): continue
    for r in json.load(open(f'loc/{f}.json',encoding='utf8')):
        r=dict(r,by=f);x=FIX.get(f+': '+r['name'],{})
        if x.get('drop') or r['confidence']=='unsure' and not x: continue
        r.update(x)
        if any(q['by']!=f and q['kind']==r['kind'] and (q['id'] or 0)==(r['id'] or 0) and np.linalg.norm(np.subtract(q['pos'],r['pos']))<(.17 if r['id'] else .06) for q in R): continue  # same piece reported from two districts
        R.append(r)
for r in R:
    p=np.array(r['pos'],float);a,n=zone(p);c=C.get(r.get('id'));cab=a=='The North Pole cabinet'
    d=.5 if r['kind']=='house' else .44
    P.append(dict(id=r.get('id'),name=(c['name'] if c else re.sub(r' \(.*','',r['name'])).replace('\ufffd',"'"),kind=r['kind'],area=a,pos=p.round(3).tolist(),**{'from':stand(p,n,d,.06 if cab else .15)[0].round(3).tolist()},confidence=r['confidence'],photo=(c or {}).get('photoUrl') or ''))
P.sort(key=lambda p:p['name'].lower())
A=[('Whole village',[1.3,-.2,-.3],[-2.2,2.6,.9]),('Cabinet',[-2.75,.33,-.42],[-1.35,.45,-.42]),('Santa Claus mountain',[-.6,0,-3],[-.6,.6,-1.25]),('Toyland',[2.1,0,-2.75],[1.9,.65,-1.2]),('Toy tower',[3.3,.75,-2.8],[2.3,.95,-1.8]),
('Train loop',[3.3,-.1,-.4],[1.9,.6,-.4]),('Sweets corner',[2.75,-.42,-.5],[1.85,.2,-.55]),('Weather tower',[3.35,.7,2.45],[2.35,.9,1.45]),('Pub corner',[3.35,-.05,1.65],[2.45,.5,1.1]),('Reindeer Ridge',[2.1,.25,2.5],[2.1,.65,1.05]),('Coca-Cola corner',[1.2,0,0],[2.05,.45,-.65]),('Village lane',[1.1,0,1.1],[2.3,.6,1.1]),('Village steps',[.25,-.15,-.35],[.25,.75,-1.75])]
u=json.load(open('models.json'));TALL={'Whole village':dict(tall=[3.1,6.9,6.2])}  # a phone held upright sees more from the east end
json.dump(dict(**u,bounds=[[-3,-.7,-3.6],[3.8,1.6,2.9]],areas=[dict(name=n,pos=p,**{'from':f},wide=True,**TALL.get(n,{})) for n,p,f in A],pieces=P),open('../src/tour/village.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
seen={p['id'] for p in P};print(len(P),'pieces placed; catalog houses placed',sum(C[i]['kind']=='house' for i in seen if i),'of',sum(c['kind']=='house' for c in C.values()));from collections import Counter;print(Counter(p['area'] for p in P));print('twice:',[C[i]['name'] for i,n in Counter(p['id'] for p in P if p['id']).items() if n>1])
