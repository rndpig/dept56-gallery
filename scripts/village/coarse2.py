# coarse 4-DOF fit (yaw + shift) of scan k onto scan ref by colour-voxel cross-correlation
import ast,sys,numpy as np,json
from scipy import fft
from lib import *
k=int(sys.argv[1]);ref=int(sys.argv[2]) if len(sys.argv)>2 else 1
V=.06;F=np.array([1,-1,-1]) # y-down to y-up
def get(k,r):
    x,c,s=pts(k,.4,r,.08 if len(sys.argv)>3 else .04);return x*F,c
def grid(x,c,lo,n):
    i=np.floor((x-lo)/V).astype(int);m=((i>=0)&(i<n)).all(1);i=i[m];q=np.ravel_multi_index(i.T,n);N=np.prod(n)
    w=np.bincount(q,minlength=N);occ=w>=2;out=[occ.astype('f4')*.35]
    for j in range(3):
        g=np.bincount(q,c[m,j],minlength=N)/np.maximum(w,1);out.append(np.where(occ,g-mean[j],0).astype('f4')*2)
    return np.stack(out).reshape(4,*n)
xr,cr=get(ref,9);xk,ck=get(k,3.2);mean=cr.mean(0);ck=ck-ck.mean(0)+mean
if len(sys.argv)>3:
    b=np.array(ast.literal_eval(sys.argv[3]));m=((xr>b[0])&(xr<b[1])).all(1);xr=xr[m];cr=cr[m];mean=cr.mean(0)
    b=np.array(ast.literal_eval(sys.argv[4]));m=((xk>b[0])&(xk<b[1])).all(1);xk=xk[m];ck=ck[m];ck=ck-ck.mean(0)+mean;print(len(xr),len(xk))
lo=np.percentile(xr,.2,0)-.3;hi=np.percentile(xr,99.8,0)+.3
rad=np.percentile(np.linalg.norm(xk[:,[0,2]],axis=1),97);h=np.percentile(xk[:,1],[1,99])
xk=xk[(np.linalg.norm(xk[:,[0,2]],axis=1)<rad)&(xk[:,1]>h[0])&(xk[:,1]<h[1])]if 0 else xk
size=np.array([2*rad,h[1]-h[0]+.2,2*rad]);n=tuple(fft.next_fast_len(int(v),real=True) for v in np.ceil((hi-lo+size)/V))
R=fft.rfftn(grid(xr,cr,lo-size/2,n),axes=(1,2,3),workers=3);best=[]
for a in np.arange(0,360,4):
    t=np.radians(a);M=np.array([[np.cos(t),0,np.sin(t)],[0,1,0],[-np.sin(t),0,np.cos(t)]])
    y=xk@M.T;o=np.array([-rad,h[0]-.1,-rad]);K=fft.rfftn(grid(y,ck,o,n),axes=(1,2,3),workers=3)
    C=fft.irfftn((R*K.conj()).sum(0),n,workers=3);j=np.unravel_index(C.argmax(),n);j2=np.where(np.array(j)>np.array(n)*.999,np.array(j)-n,j)
    best.append((float(C.max()),float(a),((lo-size/2)+np.array(j2)*V-o).round(3).tolist(),float(C.std())))
best.sort(reverse=True);json.dump(best[:6],open(f'out/reg/c{k}_{ref}.json','w'))
print(k,'->',ref,[(round(b[0]),b[1],np.round(b[2],2).tolist()) for b in best[:5]],'grid',n)
