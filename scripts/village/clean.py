# last pass: take away what distracts at the outer edges. Named leftovers first, then any soft blob with nothing solid around it.
import numpy as np
from scipy.ndimage import gaussian_filter,map_coordinates
def keep(a,p,maps='out/x/maps2.npz'):
    i=p.index;x,y,z=a[:,0],a[:,1],a[:,2];c=np.clip(.5+.28209*a[:,i('f_dc_0'):i('f_dc_0')+3],0,1);s=np.exp(a[:,i('scale_0'):i('scale_0')+3]).max(1);o=1/(1+np.exp(-a[:,i('opacity')]))
    pale=(c.min(1)>.42)&(np.ptp(c,1)<.3);brown=(c[:,0]>c[:,2]*1.3)&(c[:,0]>c[:,1]*1.1);red=c[:,0]>c[:,1]*1.8
    cab=(x<-2.2)&(z>-1.6);blue=(z<-2.1)&(x>-2.2)&(x<1.15);ne=(x>2.7)&(z>1.9);nw=(x>2.6)&(z<-2.2)
    bad=np.zeros(len(a),bool)
    # cabinet: window glow along both sides, the white scrap at the lower right, specks over the snow
    bad|=cab&((z>.165)|(z<-.785)|(x<-2.84)|(pale&(z<-.755)&(y<-.05))|(pale&((z>.12)|(z<-.745))&(np.abs(y-.385)<.36)&(s>.004)&(x<-2.5))|((y>.80)&(s>.006)))
    # Santa Claus display: gift bag, scraps and puffs past the shelf ends, a scrap over the mountains, the door frame
    bad|=blue&(((x>.115)&(y<-.33))|((x<-1.83)&(y<.05))|(x>.735)|(y>.85)|((x>.62)&(y<-.12)&pale&(s>.006)))
    # door frame at the Toyland end
    bad|=(x>1.15)&(x<1.50)&(z<-2.9)&brown&(s>.0025)&(y<.25)
    # netting hung from the ceiling over the towers
    bad|=nw&((y>1.415)|(pale&(y>1.12)&(np.hypot(x-3.38,z+2.83)>.2)))|ne&((y>1.33)&(pale|(y>1.42)))
    # window light behind the Christmas tree, the red drum under the Coca-Cola table
    bad|=(x<.86)&(z>2.3)&(y>.42)&pale&(s>.004);bad|=(x>.98)&(x<1.75)&(np.abs(z)<.5)&(y<-.05)&(z<.38)
    # red scrap at the left end of the Santa Claus shelf, gift bag by its table, pine tips hanging in front of the windows, fringe under the long lane
    bad|=blue&red&(((x<-1.70)&(y>-.22)&(y<.14)&(s>.003))|((x>.095)&(y<-.28)))
    bad|=(x>3.2)&(z>-1.6)&(z<1.7)&(y>.40);bad|=(x<.70)&(z>.5)&(z<2.0)&((y<-.03)|((y<.06)&(s>.008)))
    a_ok=~bad
    # soft blobs near the outline: few small solid splats around them
    V=.02;lo=np.array([-3.2,-.8,-3.8]);n=np.array([360,130,345]);sol=a_ok&(s<.006)&(o>.45);q=np.floor((a[sol,:3]-lo)/V).astype(int);g=((q>=0)&(q<n)).all(1)
    D=gaussian_filter(np.bincount(np.ravel_multi_index(q[g].T,n),minlength=n.prod()).reshape(n).astype('f4'),1.3);d=map_coordinates(D,((a[:,:3]-lo)/V-.5).T,order=1)
    m=np.load(maps);G=.02;u=np.clip(((z+4.4)/G).astype(int),0,m['dist'].shape[0]-1);v=np.clip(((x+3.6)/G).astype(int),0,m['dist'].shape[1]-1)
    cloth=(c[:,2]>c[:,0]*1.6)&(c[:,2]>c[:,1]*1.25);bad|=cloth&((y<m['base'][u,v]-.03)|((s>.010)&(d<2)));a_ok&=~bad  # blue cloth hanging below the tables, and its loose blobs
    rim=(m['dist'][u,v]<.13)|(y>m['ceil'][u,v]-.10)|(y<m['base'][u,v]-.01)
    # smooth snow and painted mountains are made of few, large splats, so they get a gentler test; ornaments on the thin toy tree get none
    hills=(x>3.45)&(z>-2.2)&(z<1.95);tree=(x>1.38)&(x<2.0)&(z<-2.75)&(y>.25)
    soft=rim&~tree&np.where(hills,(d<.12)|((s>.03)&(d<.6)),np.where(pale,((s>.010)&(d<.9))|(d<.3),((s>.010)&(d<3.0))|((s>.005)&(d<1.5))|(d<.55)))
    return a_ok&~soft,bad,soft
if __name__=='__main__':
    import sys
    from lib import load
    p=load(3)[1];b=open('out/twin4.ply','rb');h=b''
    while not h.endswith(b'end_header\n'): h+=b.readline()
    a=np.fromfile(b,'<f4').reshape(-1,len(p));k,bad,soft=keep(a,p);print('named',bad.sum(),'soft',soft.sum(),'of',len(a))
    P=[q for q in p if not q.startswith('f_rest')];a=a[k][:,[p.index(q) for q in P]];L=[l for l in h.split(b'\n') if b'f_rest' not in l]
    open('out/prev.ply','wb').write(b'\n'.join(b'element vertex %d'%len(a) if l.startswith(b'element vertex') else l for l in L)+a.tobytes())
