# place the two free-standing displays: hutch (12) directly on scan 1, blue display (11) through scan 4
import json,numpy as np,icp
from scipy.spatial.transform import Rotation as Ro
J=lambda p:json.load(open(p))
base=icp.cloud
def masked(boxes):  # boxes: {scan: fn(points)->mask}
    def c(k,r,v):
        x,co,s=icp.pts(k,.4,9,.09);x=x*icp.F;m=boxes[k](x) if k in boxes else np.ones(len(x),bool);return icp.ds(x[m],co[m],v)
    icp.cloud=c
def save(k,ref,r): s,M,t,q=r;json.dump(dict(s=s,M=np.array(M).tolist(),t=np.array(t).tolist(),**q),open(f'out/reg/f{k}_{ref}.json','w'));print(k,ref,round(s,3),np.round(t,3),{a:round(v,2) for a,v in q.items()})
box=lambda lo,hi:(lambda x:((x>lo)&(x<hi)).all(1))
masked({1:box([-3.6,-1.2,-1.6],[-2,1.6,.5]),12:box([-1.6,-1,-.4],[.5,1,.6])})
b=J('out/reg/c12_1.json')[0];save(12,1,icp.fit(12,1,b[1],b[2]))
masked({4:lambda x:np.ones(len(x),bool),11:box([-.6,-1,-1.4],[2.4,.6,1])})
b=J('out/reg/c11_4.json')[0];r=icp.fit(11,4,b[1],b[2]);save(11,4,r)
# scan 4 onto scan 1 using only its hutch and the near end of the main display
f=J('out/reg/f4_1.json');M4=np.array(f['M']);inv=lambda x:f['s']*x@M4.T+f['t']
near=lambda y:((y[:,0]>1.2)&(y[:,2]<-1.7)&(y[:,2]>-4.2))|((y[:,0]<-2)&(y[:,2]<.6)&(y[:,2]>-1.7))
masked({4:lambda x:near(inv(x)),1:near});g=icp.fit(4,1,f['yaw'],f['t']);save(4,'1n',g)
s,M,t,q=g;s2,M2,t2,_=r;out=dict(s=s*s2,M=(M@M2).tolist(),t=(s*M@t2+t).tolist());json.dump(out,open('out/reg/f11_1.json','w'))
print('blue display centre (new)',(out['s']*np.array(out['M'])@np.array([1,0,0])+out['t']).round(2),'via old scan-4 fit',(inv((s2*M2@np.array([1.,0,0])+t2)[None])[0]).round(2),'scale',round(out['s'],3))
