"""pick.py VIEW x,y [x,y ...]   -> 3D position (metres) under each pixel of out/id/VIEW.jpg (1900x1150)
pick.py mark VIEW file.json      -> out/id/VIEW_marked_<file>.jpg with every located piece ringed and named"""
import sys,json,os,numpy as np
from PIL import Image,ImageDraw
W,H=1900,1150;import glob;V={k:v for f in ['idviews.json',*glob.glob('loc/views_*.json')] for k,v in json.load(open(f)).items()}
def cam(v):
    p,t,f=V[v];p,t=np.array(p,float),np.array(t,float);z=p-t;z/=np.linalg.norm(z);x=np.cross([0,1,0],z);x/=np.linalg.norm(x);y=np.cross(z,x);return p,np.stack([x,y,z]),H/2/np.tan(np.radians(f)/2)
def proj(v,X): p,R,F=cam(v);c=(X-p)@R.T;d=-c[:,2];return W/2+F*c[:,0]/d,H/2-F*c[:,1]/d,d
def cloud():
    if not os.path.exists('out/x/solid.npy'):
        from lib import load
        pr=load(3)[1];b=open('out/twin4.ply','rb')
        while b.readline()!=b'end_header\n':pass
        a=np.fromfile(b,'<f4').reshape(-1,len(pr));i=pr.index('scale_0');m=(a[:,pr.index('opacity')]>-1)&(np.exp(a[:,i:i+3]).max(1)<.02);np.save('out/x/solid.npy',a[m,:3])
    return np.load('out/x/solid.npy')
if __name__=='__main__':
    if sys.argv[1]=='mark':
        v,f=sys.argv[2:4];L=json.load(open(f));I=Image.open(f'out/id/{v}.jpg');g=ImageDraw.Draw(I);u,w,d=proj(v,np.array([l['pos'] for l in L],float))
        for l,a,b,c in zip(L,u,w,d):
            if c>.05 and 0<a<W and 0<b<H: r=max(12,.05*cam(v)[2]/c);g.ellipse([a-r,b-r,a+r,b+r],outline=(255,255,0),width=3);g.text((a-r,b-r-16),l['name'][:28],fill=(0,255,255),stroke_width=2,stroke_fill=(0,0,0),font_size=15)
        o=f"out/id/{v}_marked_{os.path.basename(f)[:-5]}.jpg";I.save(o,quality=90);print(o);sys.exit()
    v=sys.argv[1];X=cloud();u,w,d=proj(v,X)
    for a in sys.argv[2:]:
        x,y=map(float,a.split(','));m=(d>.1)&((u-x)**2+(w-y)**2<14**2)
        if m.sum()<5: print(a,'nothing there');continue
        q=np.percentile(d[m],20);n=m&(np.abs(d-q)<.03);print(a,np.median(X[n],0).round(3).tolist(),'distance',round(float(q),2))
