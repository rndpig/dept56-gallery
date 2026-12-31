# rebuilt snow: table tops and foam edges where the scan has only blur (plain white gives a scanner nothing to hold)
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,distance_transform_edt as edt
from scipy.spatial.transform import Rotation as Ro
T={'west':(-.315,[(1.40,-2.42),(2.46,-2.42),(2.50,-1.74),(2.2,-1.70),(1.8,-1.73),(1.40,-1.71)]),
   'sweets':(-.312,[(2.44,-1.98),(2.95,-1.98),(2.97,-.70),(2.50,-.68),(2.47,-1.2),(2.42,-1.65)]),
   'round':(-.338,[(-.38,-.42),(-.40,-.85),(-.28,-1.12),(-.05,-1.25),(.25,-1.31),(.55,-1.27),(.82,-1.15),(.98,-.95),(1.0,-.42)])}
# the raised ledges under the two corner towers, which no scan could see (seen in photos 26 and 39)
def ledge(l,r,w,d0,d1,n): t=(np.array(r)-l)/np.linalg.norm(np.array(r)-l);m=(np.array(l)+r)/2;n=np.array(n)/np.linalg.norm(n);return [tuple(m+t*a*w-n*b) for a,b in ((-1,d0),(1,d0),(1,d1),(-1,d1))]
LEDGE={'nw':(.062,ledge((3.072,-2.771),(3.424,-2.448),.2,.06,.24,(-1,1))),'ne':(.058,ledge((3.607,2.262),(3.246,2.646),.2,.06,.22,(-1,-1)))}
C0=.28209479;rng=np.random.default_rng(1)
def make(p,snow):
    out=[];ix=p.index
    def add(x,q,sc,c,o):
        a=np.zeros((len(x),len(p)),'f4');a[:,:3]=x;a[:,ix('f_dc_0'):ix('f_dc_0')+3]=(c-.5)/C0;a[:,ix('opacity')]=np.log(o/(1-o));a[:,ix('scale_0'):ix('scale_0')+3]=np.log(sc);a[:,ix('rot_0'):ix('rot_0')+4]=q;out.append(a)
    for y0,P in [*T.values(),*LEDGE.values()]:
        g=.005;P=np.array(P);lo=P.min(0)-.02;n=np.ceil((P.max(0)+.02-lo)/g).astype(int);I=Image.new('L',tuple(n));ImageDraw.Draw(I).polygon([tuple((v-lo)/g) for v in P],fill=1);M=np.array(I)>0
        wob=gaussian_filter(rng.normal(size=M.shape),4);wob/=wob.std();inside=M;d=edt(M)*g+wob*.004;M=inside&(d>.006)
        yy,xx=np.nonzero(M);xy=np.c_[xx,yy]*g+lo;h=y0+gaussian_filter(rng.normal(size=M.shape),6)[yy,xx]*.02-.012*np.exp(-d[yy,xx]/.012)
        lum=.84+.018*wob[yy,xx]-.10*np.exp(-d[yy,xx]/.02);c=lum[:,None]*np.array([1,.985,.96])
        add(np.c_[xy[:,0],h,xy[:,1]],[1,0,0,0],np.tile([.0062,.0016,.0062],(len(xy),1)),c,.985)
        # the foam edge: short vertical ripples
        closed=np.vstack([P,P[:1]]);seg=np.linalg.norm(np.diff(closed,axis=0),axis=1);L=np.r_[0,seg.cumsum()];s=np.arange(0,L[-1],.004);e=np.c_[np.interp(s,L,closed[:,0]),np.interp(s,L,closed[:,1])];t=np.gradient(e,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True);nrm=np.c_[t[:,1],-t[:,0]];ctr=P.mean(0);nrm*=np.sign(((e-ctr)*nrm).sum(1,keepdims=True))
        rip=gaussian_filter(rng.normal(size=len(s)),2.2);rip/=rip.std()
        for k,dy in enumerate(np.arange(0,.075,.004)):
            b=e+nrm*(-.006+.0035*rip[:,None]-.010*(dy/.075)**2);y=y0-.012-dy;ang=np.arctan2(nrm[:,0],nrm[:,1]);q=Ro.from_rotvec(ang[:,None]*[0,1,0]).as_quat()[:,[3,0,1,2]]
            lum=.80+.045*rip-.16*(dy/.075);add(np.c_[b[:,0],np.full(len(b),y),b[:,1]],q,np.tile([.0048,.0048,.002],(len(b),1)),lum[:,None]*np.array([1,.985,.965]),.97 if dy<.06 else .6)
    return np.concatenate(out)
