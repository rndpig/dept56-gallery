# pieces the scanner missed, rebuilt from a sharp photo: outline traced by hand, laid on a gently rounded surface at the piece's true place and size
import json,numpy as np
from PIL import Image,ImageDraw,ImageOps
from scipy.ndimage import gaussian_filter,distance_transform_edt as edt
from scipy.spatial.transform import Rotation as Ro
Image.MAX_IMAGE_PIXELS=None
PH={p['k']:p for p in json.load(open('photos.json'))};S=2**-.5;C0=.28209479
A=lambda pts:[(x*3.0006,700+y*3.0006) for x,y in pts]                 # traced on out/id/p25.jpg
B=lambda pts:[(4900+x/.55,700+y/.55) for x,y in pts]
R=lambda pts:[(6450+x,150+y) for x,y in pts]
T=lambda pts:[(2950+x,600+y) for x,y in pts]
Y=-.307
# name: photo, outline, where its base stands, facing, metres per photo pixel, brightness, how round, clear scan blur within
P={
'zoo':(25,A([(500,125),(508,50),(530,50),(535,125),(545,125),(540,140),(530,180),(535,220),(590,260),(603,335),(590,370),(625,370),(630,400),(672,392),(672,470),(695,490),(690,520),(620,540),(560,535),(480,510),(400,505),(362,480),(362,450),(378,440),(378,405),(395,350),(408,345),(400,310),(410,250),(425,165),(440,165),(450,210),(478,205),(480,180),(500,175)]),(1.565,Y,-1.93),(0,1),.000125,1,.03,.105),
'kids':(25,A([(783,385),(805,383),(812,405),(830,405),(855,412),(850,440),(848,470),(860,480),(858,494),(820,495),(778,470),(775,455),(785,450),(780,415)]),(1.69,Y,-1.93),(0,1),.000128,1,.006,.03),
'reindeer':(25,A([(1205,130),(1215,125),(1225,155),(1262,150),(1275,118),(1290,125),(1285,165),(1282,190),(1270,230),(1262,240),(1262,330),(1290,305),(1320,303),(1342,335),(1325,350),(1325,400),(1338,420),(1335,465),(1290,490),(1200,490),(1150,465),(1145,430),(1212,405),(1215,360),(1165,350),(1160,305),(1215,295),(1212,240),(1200,225),(1195,160)]),(1.866,Y,-1.94),(0,1),.000128,1,.012,.05),
'cone':(25,B([(495,-28),(530,-28),(548,0),(552,40),(540,60),(602,120),(620,180),(612,240),(602,262),(628,270),(624,290),(674,320),(670,365),(642,408),(607,412),(602,470),(600,530),(647,540),(642,640),(667,650),(690,690),(682,730),(520,740),(400,735),(385,700),(385,640),(364,630),(364,540),(398,525),(402,420),(350,388),(333,350),(328,320),(375,285),(377,258),(400,245),(373,190),(383,150),(440,90),(465,50),(485,20)]),(2.15,Y,-1.99),(0,1),.000132,1,.03,.075),
'snowmobile':(25,B([(115,610),(180,595),(225,600),(225,560),(250,550),(290,555),(300,565),(318,570),(318,605),(345,640),(375,660),(385,720),(370,755),(430,765),(430,780),(462,800),(455,840),(400,850),(250,815),(100,770),(88,740),(110,725),(105,690),(118,670)]),(2.05,Y,-1.95),(0,1),.000126,1,.01,.06),
'route1':(39,R([(285,110),(305,110),(310,160),(335,290),(330,310),(335,400),(340,430),(355,470),(370,430),(400,430),(415,360),(412,300),(410,250),(450,245),(455,330),(510,330),(515,290),(555,190),(560,155),(580,155),(590,190),(645,310),(660,300),(660,250),(712,248),(712,390),(740,470),(780,490),(785,430),(835,460),(800,470),(805,520),(840,610),(872,610),(872,690),(840,720),(840,810),(900,820),(900,915),(700,915),(480,925),(350,910),(165,905),(165,830),(260,820),(270,730),(300,730),(305,640),(285,610),(310,590),(210,560),(195,500),(195,410),(235,390),(235,310),(230,280),(265,180),(275,130)]),None,(-S,-S),None,1.35,.03,0),
'teddy':(26,T([(525,85),(550,85),(610,170),(655,150),(690,160),(680,110),(740,70),(765,110),(795,120),(790,170),(800,330),(915,335),(915,365),(880,375),(890,540),(860,580),(770,640),(765,700),(560,725),(380,700),(290,640),(280,500),(200,430),(200,400),(290,260),(310,210),(275,205),(340,110),(460,100),(470,170)]),None,(-S,S),None,1.35,.03,0),
'bear':(26,T([(900,380),(915,360),(950,350),(1010,340),(1060,330),(1120,325),(1135,360),(1120,420),(1110,470),(1180,500),(1200,560),(1190,600),(1250,630),(1250,670),(1190,720),(1150,690),(1130,600),(960,600),(950,650),(900,690),(860,640),(850,590),(870,540),(930,500),(905,440)]),None,(-S,S),None,1.35,.02,0)}
def place():
    """the houses under the towers are placed between the candy-striped posts seen in both photo and scan"""
    import pick
    X=pick.cloud();o={}
    def at(v,x,y): u,w,d=pick.proj(v,X);m=(d>.1)&((u-x)**2+(w-y)**2<10**2);q=np.percentile(d[m],20);return np.median(X[m&(abs(d-q)<.03)],0)
    for key,(l,r),(pl,pr) in (('nw',(at('A2b',752,420),at('A2b',1038,420)),(370*6.347,735*6.347)),('ne',(at('A4b',935,370),at('A4b',1210,350)),(820*7.157,1130*7.157))):
        o[key]=(l,r,pl,pr);print(key,'posts',l.round(3),r.round(3),'apart',round(float(np.linalg.norm((r-l)[[0,2]])),3))
    return o
def make(p,step=.0011):
    ix=p.index;out=[];posts=place();clear=[]
    for name,(k,poly,base,n,mpp,gain,bulge,rad) in P.items():
        poly=np.array(poly,float)
        if base is None:
            l,r,pl,pr=posts['ne' if name=='route1' else 'nw'];mpp=np.linalg.norm((r-l)[[0,2]])/(pr-pl)*1.13;mid=(poly[:,0].min()+poly[:,0].max())/2;f=(mid-pl)/(pr-pl);b=l+(r-l)*f;base=(b[0]-n[0]*.13,.06 if name=='route1' else .064,b[2]-n[1]*.13)
        lo=np.floor(poly.min(0)).astype(int)-2;hi=np.ceil(poly.max(0)).astype(int)+2;I=ImageOps.exif_transpose(Image.open('raw/'+PH[k]['f'])).crop((*lo,*hi));z=mpp/step;w,h=int(I.width*z),int(I.height*z)
        M=Image.new('L',(I.width,I.height));ImageDraw.Draw(M).polygon([tuple(v-lo) for v in poly],fill=255);c=(np.array(I.resize((w,h),Image.LANCZOS))/255.)[...,:3];M=np.array(M.resize((w,h),Image.LANCZOS))>140
        yy,xx=np.nonzero(M);d=edt(M)*step;half=w/2;u=(xx-half)/half;relief=bulge*np.sqrt(np.clip(1-u**2,0,1))*np.clip(d[yy,xx]/.012,0,1)**.5
        relief=gaussian_filter(np.where(M,1,0)*0.+0,1)[yy,xx]+relief;right=np.array([n[1],0,-n[0]]);front=np.array([n[0],0,n[1]])
        x=np.array(base)+((xx-half)*step)[:,None]*right+((h-yy)*step)[:,None]*[0,1,0]+(relief-bulge*.6)[:,None]*front
        a=np.zeros((len(x),len(p)),'f4');a[:,:3]=x;a[:,ix('f_dc_0'):ix('f_dc_0')+3]=(np.clip(c[yy,xx]*gain,0,1)-.5)/C0;a[:,ix('opacity')]=np.log(.985/.015);a[:,ix('scale_0'):ix('scale_0')+3]=np.log([step*.68,step*.68,.0004]);a[:,ix('rot_0'):ix('rot_0')+4]=Ro.from_rotvec([0,np.arctan2(n[0],n[1]),0]).as_quat()[[3,0,1,2]];out.append(a);clear.append((name,base,rad));print(name,'base',np.round(base,3),f'{w*step*100:.0f} x {h*step*100:.0f} cm',len(a))
    return np.concatenate(out),clear
