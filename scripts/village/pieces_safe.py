# did the cleanup touch any located piece? solid points within 5 cm of each, before and after
import json,numpy as np
from scipy.spatial import cKDTree
from lib import load
p=load(3)[1];i=p.index
def rd(f):
    b=open(f,'rb')
    while b.readline()!=b'end_header\n':pass
    a=np.fromfile(b,'<f4').reshape(-1,len(p));return a[np.exp(a[:,i('scale_0'):i('scale_0')+3]).max(1)<.012,:3]
P=json.load(open('../src/tour/village.json',encoding='utf8'))['pieces'];X=np.array([q['pos'] for q in P]);st=rd('out/standin_full.ply')
T=cKDTree(np.r_[rd('out/before.ply'),st]);U=cKDTree(np.r_[rd('out/twin4.ply'),st]);n=T.query_ball_point(X,.05,return_length=True);m=U.query_ball_point(X,.05,return_length=True)
L=[(round(100*(1-b/max(a,1))),q['name'],q['area'],int(a),int(b)) for q,a,b in zip(P,n,m) if b<.9*a];print(len(L),'pieces lost over 10%');[print(l) for l in sorted(L,reverse=True)[:25]]
