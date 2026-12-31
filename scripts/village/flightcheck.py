# is the drone clear of everything? distance to the nearest solid point along the path
import json,sys,numpy as np
from scipy.spatial import cKDTree
W=json.load(open(sys.argv[1]));P=np.array([w['from'] for w in W],float);L=np.array([w['pos'] for w in W],float);T=cKDTree(np.load('out/x/solid.npy')[::2])
def cr(P,u):
    n=len(P);i=min(int(u),n-2);t=u-i;g=lambda k:P[k] if 0<=k<n else (2*P[0]-P[1] if k<0 else 2*P[-1]-P[-2]);a,b,c,d=g(i-1),g(i),g(i+1),g(i+2);return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)
U=np.linspace(0,len(P)-1,len(P)*12);X=np.array([cr(P,u) for u in U]);d=T.query(X)[0];v=np.linalg.norm(np.diff(X,axis=0),axis=1)*12
for i in range(len(P)): s=slice(max(0,i*12-6),i*12+7);print(i,W[i]['from'],'clear cm',round(d[s].min()*100,1),'speed',round(float(v[s].mean()),2))
