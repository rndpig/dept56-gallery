# move scan k into the shared frame (positions, orientation, size, view-dependent colour) and colour-match to scan 1
import sys,json,numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Ro
from lib import *
k=int(sys.argv[1]);h,p,a=load(k);f=dict(s=1,M=np.eye(3),t=np.zeros(3)) if k==1 else json.load(open(f'out/reg/f{k}_1.json'))
R=np.array(f['M'])@np.diag([1,-1,-1]);s=f['s'];ix=p.index
def sh(d):
    x,y,z=d.T;c=np.sqrt;P=np.pi
    return [np.c_[-y,z,-x]*c(3/4/P),np.c_[x*y*c(15/P)/2,-y*z*c(15/P)/2,(3*z*z-1)*c(5/P)/4,-x*z*c(15/P)/2,(x*x-y*y)*c(15/P)/4],
     np.c_[-y*(3*x*x-y*y)*c(35/2/P)/4,x*y*z*c(105/P)/2,-y*(5*z*z-1)*c(21/2/P)/4,z*(5*z*z-3)*c(7/P)/4,-x*(5*z*z-1)*c(21/2/P)/4,z*(x*x-y*y)*c(105/P)/4,-x*(x*x-3*y*y)*c(35/2/P)/4]]
d=np.random.default_rng(0).normal(size=(200,3));d/=np.linalg.norm(d,axis=1,keepdims=True);A=sh(d);B=sh(d@R)  # new coeffs seen from d == old coeffs seen from R^T d
o=0;r=a[:,ix('f_rest_0'):ix('f_rest_0')+45].reshape(-1,3,15).copy()
for X,Y in zip(A,B): n=X.shape[1];D=np.linalg.lstsq(X,Y,rcond=None)[0];assert np.abs(X@D-Y).max()<1e-6;r[:,:,o:o+n]=r[:,:,o:o+n]@D.T.astype('f4');o+=n
a[:,:3]=s*a[:,:3]@R.T+np.array(f['t']);a[:,ix('scale_0'):ix('scale_0')+3]+=np.log(s)
q=a[:,ix('rot_0'):ix('rot_0')+4];q=(Ro.from_matrix(R)*Ro.from_quat(q[:,[1,2,3,0]])).as_quat()[:,[3,0,1,2]];a[:,ix('rot_0'):ix('rot_0')+4]=q
i=ix('f_dc_0');C=.28209479
if 0:  # colour matching to scan 1 only dulled the close-ups
    x1,c1,_=pts(1,.5,9,.02);x1=x1*[1,-1,-1];m=(1/(1+np.exp(-a[:,ix('opacity')]))>.5)&(np.exp(a[:,ix('scale_0'):ix('scale_0')+3]).max(1)<.02);dd,j=cKDTree(x1).query(a[m][:,:3],distance_upper_bound=.02,workers=4);w=np.isfinite(dd)
    c=.5+C*a[m][w][:,i:i+3];g=np.clip(np.median(c1[j[w]],0)/np.median(c,0),.8,1.25);print(k,'colour gain',g.round(3))
    a[:,i:i+3]=((.5+C*a[:,i:i+3])*g-.5)/C;r*=g[None,:,None].astype('f4')
a[:,ix('f_rest_0'):ix('f_rest_0')+45]=r.reshape(-1,45);np.save(f'out/x/{k}.npy',a)
