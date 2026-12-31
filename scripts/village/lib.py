import numpy as np,glob
FILES=sorted(glob.glob('raw/*.bin'))
def load(k):
    b=open(FILES[k-1],'rb');h=b''
    while not h.endswith(b'end_header\n'): h+=b.readline()
    L=h.splitlines();pr=[l.split()[-1].decode() for l in L if l.startswith(b'property')]
    n=int([l for l in L if l.startswith(b'element vertex')][0].split()[-1])
    return h,pr,np.fromfile(b,'<f4',n*len(pr)).reshape(n,-1)
def pts(k,op=.3,r=9,smax=.06):
    _,p,a=load(k);x=a[:,:3];o=1/(1+np.exp(-a[:,p.index('opacity')]));s=np.exp(a[:,p.index('scale_0'):p.index('scale_0')+3]).max(1)
    m=(o>op)&(s<smax)&(np.abs(x).max(1)<r)
    c=np.clip(.5+.28209479*a[m][:,p.index('f_dc_0'):p.index('f_dc_0')+3],0,1)
    return x[m],c,s[m]
