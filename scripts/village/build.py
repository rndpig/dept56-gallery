# merge: sharpest scan per spot, cropped to the display footprint with feathered edges
import numpy as np,sys
from scipy.ndimage import distance_transform_edt as edt,gaussian_filter,percentile_filter,maximum_filter,map_coordinates
from PIL import Image,ImageDraw
from lib import *
import slab
hdr,p,_=load(3);ix=p.index;K=[1,2,3,5,6,7,8,9,10,11,12];V=.06;lo=np.array([-3.6,-1.4,-4.4]);Q=np.load('out/x/Q.npy');n=np.array(Q.shape[1:]);mx=Q.max(0)
A=[(1.36,-3.16),(3.70,-3.16),(3.76,2.84),(.60,2.84),(.60,.42),(-.42,.42),(-.45,-1.0),(-.25,-1.28),(.1,-1.38),(.5,-1.36),(.9,-1.1),(.96,-.45),(1.3,-.48),(1.55,-.3),(1.63,0),(1.55,.35),(1.56,1.84),(2.55,1.84),(2.96,1.4),(2.96,.5),(2.7,.25),(2.52,-.1),(2.52,-.4),(2.68,-.7),(2.84,-.82),(2.46,-.82),(2.42,-1.65),(1.36,-1.65)]
B=[(-1.98,-3.58),(.76,-3.58),(.74,-2.9),(.1,-2.9),(.1,-2.27),(-1.28,-2.27),(-1.28,-2.9),(-1.95,-2.9)]
C=[(-2.98,-.95),(-2.44,-.95),(-2.44,.1),(-2.98,.1)]
G=.02;W,H=int(8.2/G),int(8.2/G);ar=[]
for P in(A,B,C): I=Image.new('L',(W,H));ImageDraw.Draw(I).polygon([((x+3.6)/G,(z+4.4)/G) for x,z in P],fill=1);ar.append(np.array(I)>0)
foot=np.any(ar,0);dist=edt(foot)*G-edt(~foot)*G+.04   # metres inside the footprint
top=np.full((H,W),-9.,'f4');D=[]
for z,k in enumerate(K):
    a=np.load(f'out/x/{k}.npy');sc=np.exp(a[:,ix('scale_0'):ix('scale_0')+3]).max(1);op=1/(1+np.exp(-a[:,ix('opacity')]));x=a[:,:3];u=(x-lo)/V-.5
    m=((u>1)&(u<n-2)).all(1);i=((x[:,[2,0]]-[lo[2],lo[0]])/G).astype(int);m&=(i>=0).all(1)&(i<[H,W]).all(1);i=np.clip(i,0,H-1);m&=dist[i[:,0],i[:,1]]>-.06
    a=a[m];u=u[m];i=i[m];q=map_coordinates(Q[z],u.T,order=1);best=map_coordinates(mx,u.T,order=1);keep=(q>.93*best)&(best>3)&(sc[m]<.06)&(op[m]>.03);keep&=(sc[m]<.02)|(best>12)
    a=a[keep];i=i[keep];D.append((k,a,i,sc[m][keep],best[keep]));g=(D[-1][3]<.012)&(best[keep]>4);np.maximum.at(top,(i[g,0],i[g,1]),a[g,1])
t=np.where(top>-9,top,np.nan);fill=np.where(np.isnan(t),np.inf,t)
def pct(v,mask,q,r):  # local percentile on a 6 cm grid, ignoring empty cells
    s=3;out=np.full((H//s+1,W//s+1),np.nan);yy,xx=np.nonzero(mask&(top>-9))
    ys,xs=yy//s,xx//s;key=ys*out.shape[1]+xs;o=np.argsort(key);uq,st=np.unique(key[o],return_index=True)
    for kk,vv in zip(uq,np.split(v[yy,xx][o],st[1:])): out.flat[kk]=np.percentile(vv,q)
    R=int(r/(G*s));pad=np.pad(out,R,constant_values=np.nan);res=out.copy()
    for a_,b_ in np.argwhere(~np.isnan(out)|True):
        w=pad[a_:a_+2*R+1,b_:b_+2*R+1];w=w[~np.isnan(w)];res[a_,b_]=np.percentile(w,q) if len(w)>4 else np.nan
    j=edt(np.isnan(res),return_indices=True)[1];res=res[tuple(j)];return np.kron(gaussian_filter(res,1.2),np.ones((s,s)))[:H,:W]
base=np.full((H,W),-9.);ceil=np.full((H,W),9.)
for m in ar: b=pct(top,m,8,.24);c=pct(top,m,97,.18);base[m]=b[m];ceil[m]=c[m]
j=edt(~foot,return_indices=True)[1];base=base[tuple(j)];ceil=ceil[tuple(j)]
b=ar[2];zz=edt(~b)*G<.1;base[zz]=-.33;ceil[zz]=1.05
# the windows and the wall above the mountains go; the tree tops in front of them stay
xs=np.arange(W)*G+lo[0];zs=np.arange(H)*G+lo[2];Z,X=np.meshgrid(zs,xs,indexing='ij');ceil=np.where((X>3.5)&(Z>-2.1)&(Z<1.95),np.minimum(ceil,.36),ceil)
np.savez('out/x/maps2.npz',base=base,ceil=ceil,dist=dist,top=top)
ss=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1));out=[]
for k,a,i,sc,best in D:
    y=a[:,1];c=.5+.282*a[:,ix('f_dc_0'):ix('f_dc_0')+3];x=a[:,0];zz=a[:,2]
    # sky-blue cloth behind the shelves melts into the page's night-blue background
    blue=(c[:,2]>c[:,0]*1.6)&(c[:,2]>c[:,1]*1.25);glare=((c.min(1)>.72)&(x>3.66)&(y>.34))|((c.min(1)>.86)&(x>3.64)&(y>.2)&(zz<1.9)&(zz>-2));wood=(c[:,0]>c[:,2]*1.35)&(((x>3.62)&(y>.26)&(zz>-2.2)&(zz<2))|((x>1.2)&(x<1.52)&(zz<-3.0)&(y>.25)))
    pole=(np.hypot(x-1.12,zz-.08)<.28)&(y>.5)
    fade=np.ones(len(a),'f4');fade[blue]=np.clip((base[i[:,0],i[:,1]][blue]+1.0-y[blue])/.6,0,1);fade[(x<-2.2)&(zz<-.805)&(zz>-1.6)]=0  # the standing Santa and gifts beside the cabinet
    fade[(x<-2.2)&(zz>-1.6)&((y>.825)|(y<-.205)|((y>.785)&(c.min(1)<.5)))]=0  # gift wrap on top of the cabinet, ragged drawers below its ledge
    fade[glare|wood]=0;fade[pole]=np.clip((.75-y[pole])/.25,0,1);post=(x>1.2)&(x<1.5)&(zz<-3.0)&(y>.95);fade[post]=0
    d=dist[i[:,0],i[:,1]];bb=base[i[:,0],i[:,1]];cc=ceil[i[:,0],i[:,1]]
    soft=np.zeros(len(a),bool)
    for y0,P in slab.T.values():
        I=Image.new('L',(W,H));ImageDraw.Draw(I).polygon([((u_+3.6)/G,(v_+4.4)/G) for u_,v_ in P],fill=1);dd=edt(~(np.array(I)>0))*G;soft|=(dd[i[:,0],i[:,1]]<.12)&(y<y0+.035)&(c.min(1)>.45)&(np.ptp(c,1)<.22)&((sc>.007)|(best<9))
    fade[soft]=0
    f=ss((d+.05)/.06)*ss((y-(bb-.16))/.10)*ss((cc+.12-y)/.10)*fade;op=1/(1+np.exp(-a[:,ix('opacity')]))*f;g=op>.02;a=a[g];o=np.clip(op[g],1e-4,.9999);a[:,ix('opacity')]=np.log(o/(1-o));out.append(a);print(k,len(a),end='  ')
import slab,standin;extra,clear=standin.make(p);out=[o[~np.any([(np.hypot(o[:,0]-b[0],o[:,2]-b[2])<r)&(o[:,1]<b[1]+.26) for _,b,r in clear if r],axis=0)] for o in out];import clean;scan=np.concatenate(out);ok,bad,soft=clean.keep(scan,p);print('\ncleaned: named',bad.sum(),'soft',soft.sum());out=[scan[ok],slab.make(p,None)];small=standin.make(p,.0022)[0];a=np.concatenate(out);print('\ntotal',len(a),'base range',np.nanpercentile(base[foot],[1,25,50,75,99]).round(2))
hdr=b'\n'.join(b'element vertex %d'%len(a) if l.startswith(b'element vertex') else l for l in hdr.split(b'\n'))
open('out/twin4.ply','wb').write(hdr+a.astype('<f4').tobytes())

for n,e in (('standin_full',extra),('standin_phone',small)): open(f'out/{n}.ply','wb').write(b'\n'.join(b'element vertex %d'%len(e) if l.startswith(b'element vertex') else l for l in hdr.split(b'\n'))+e.astype('<f4').tobytes())
