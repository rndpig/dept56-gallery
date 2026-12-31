# fine fit: colour-aware point-to-plane ICP, 7 DOF (rotation, shift, scale)
import sys,json,numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Ro
from lib import *
F=np.array([1,-1,-1])
def ds(x,c,v):
    q=np.floor(x/v).astype(np.int64);_,i,n=np.unique(q@np.array([1,100003,100003**2]),return_inverse=True,return_counts=True)
    a=np.stack([np.bincount(i,z)/n for z in np.c_[x,c].T],1);return a[:,:3],a[:,3:]
def cloud(k,r,v): x,c,s=pts(k,.5,r,.03);return ds(x*F,c,v)
def fit(k,ref,yaw,t,verbose=1):
    A,ca=cloud(ref,12,.008);B,cb=cloud(k,3.5,.012);cb=cb+np.median(ca,0)-np.median(cb,0)
    tr=cKDTree(A);_,nn=tr.query(A,12,workers=4);D=A[nn]-A[nn].mean(1,keepdims=True);_,U=np.linalg.eigh(np.einsum('nki,nkj->nij',D,D));N=U[:,:,0]
    w=.12;tc=cKDTree(np.c_[A,ca*w]);a=np.radians(yaw)
    M=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]);t=np.array(t,float);s=1.
    for it,g in enumerate([.12]*8+[.07]*10+[.04]*15+[.025]*15):
        P=s*B@M.T+t;d,i=tc.query(np.c_[P,cb*w],distance_upper_bound=g*1.3,workers=4);m=np.isfinite(d);p=P[m];q=A[i[m]];n=N[i[m]];r=((q-p)*n).sum(1);c0=p.mean(0)
        W=1/(1+(r/(g/4))**2);J=np.c_[np.cross(p-c0,n),n,((p-c0)*n).sum(1)]
        J2=np.concatenate([np.c_[np.cross(p-c0,e),np.tile(e,(len(p),1)),((p-c0)*e).sum(1)] for e in np.eye(3)]);r2=(q-p).T.ravel();W2=np.tile(W*.1,3)
        H=(J*W[:,None]).T@J+(J2*W2[:,None]).T@J2;b=(J*W[:,None]).T@r+(J2*W2[:,None]).T@r2;x=np.linalg.solve(H,b)
        if it<8:x[6]=0
        R=Ro.from_rotvec(x[:3]).as_matrix();e=1+x[6];M=R@M;t=e*R@(t-c0)+c0+x[3:6];s*=e
    P=s*B@M.T+t;d,_=tr.query(P,workers=4);near=d<.05
    return s,M,t,dict(inl=float((d<.02).mean()),med_mm=float(np.median(d[near])*1000),tilt=float(np.degrees(np.arccos(M[1,1]))),yaw=float(np.degrees(np.arctan2(M[0,2],M[0,0]))%360))
if __name__=='__main__':
    k=int(sys.argv[1]);ref=int(sys.argv[2]);b=json.load(open(f'out/reg/c{k}_{ref}.json'))[0]
    s,M,t,q=fit(k,ref,b[1],b[2]);json.dump(dict(s=s,M=M.tolist(),t=t.tolist(),**q),open(f'out/reg/f{k}_{ref}.json','w'))
    print(k,'->',ref,'scale',round(s,4),'t',t.round(3),{a:round(v,2) for a,v in q.items()})
