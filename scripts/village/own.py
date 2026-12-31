# decide which scan owns each spot, then look at the footprint from above
import numpy as np
from scipy.ndimage import gaussian_filter
from lib import *
from PIL import Image,ImageDraw
_,p,_=None,load(3)[1],None;ix=p.index;V=.06;lo=np.array([-3.6,-1.4,-4.4]);n=(np.array([4.6,2.4,3.8])-lo)/V;n=np.ceil(n).astype(int);K=[1,2,3,5,6,7,8,9,10,11,12];Q=[]
R=110;W=int((4.6+3.6)*R);H=int((3.8+4.4)*R);im=np.zeros((H,W,3));top=np.full((H,W),-9.)
for k in K:
    a=np.load(f'out/x/{k}.npy',mmap_mode='r');x=np.array(a[:,:3]);sc=np.exp(a[:,ix('scale_0'):ix('scale_0')+3]).max(1);op=1/(1+np.exp(-a[:,ix('opacity')]));m=(sc<.012)&(op>.4);i=np.floor((x[m]-lo)/V).astype(int);g=((i>=0)&(i<n)).all(1);d=np.bincount(np.ravel_multi_index(i[g].T,n),minlength=n.prod()).reshape(n).astype('f4')
    Q.append(gaussian_filter(d,2)*(.6 if k==1 else 1))
Q=np.stack(Q);np.save('out/x/Q.npy',Q);own=Q.argmax(0);mx=Q.max(0)
for z,k in enumerate(K):
    a=np.load(f'out/x/{k}.npy',mmap_mode='r');x=np.array(a[:,:3]);sc=np.exp(a[:,ix('scale_0'):ix('scale_0')+3]).max(1);op=1/(1+np.exp(-a[:,ix('opacity')]));i=np.floor((x-lo)/V).astype(int);g=((i>=0)&(i<n)).all(1)&(sc<.03)&(op>.4);i=i[g];keep=(own[tuple(i.T)]==z)&(mx[tuple(i.T)]>1.5)
    y=x[g][keep];c=np.clip(.5+.282*np.array(a[g][keep][:,ix('f_dc_0'):ix('f_dc_0')+3]),0,1);print(k,'kept',len(y),'of',len(a));o=np.argsort(y[:,1]);y=y[o];c=c[o];u=((y[:,0]+3.6)*R).astype(int);v=((y[:,2]+4.4)*R).astype(int)
    b=y[:,1]>top[v,u];im[v[b],u[b]]=c[b];np.maximum.at(top,(v,u),y[:,1])
def lab(I):
    g=ImageDraw.Draw(I)
    for q in range(-3,5): g.text(((q+3.6)*R,0),str(q),fill=(255,255,0),font_size=18)
    for q in range(-4,4): g.text((0,(q+4.4)*R),str(q),fill=(255,255,0),font_size=18)
    return I
hm=np.clip((top+1)/2.6,0,1);hc=np.stack([hm,1-np.abs(hm-.5)*2,1-hm],2)*(top>-9)[...,None]
oc=(np.random.default_rng(3).random((12,3))*.8+.2)
A=lab(Image.fromarray((im**.8*255).astype('u1')));B=lab(Image.fromarray((hc*255).astype('u1')));S=Image.new('RGB',(W*2,H));S.paste(A,(0,0));S.paste(B,(W,0));S.save('out/top/fused.jpg',quality=92)
