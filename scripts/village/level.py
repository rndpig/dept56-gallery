# gravity is trusted: keep the blue display upright, shifting it by what scan 4 saw near its two anchors
import json,numpy as np,icp
J=lambda p:json.load(open(p));g=J('out/reg/f4_1n.json');r=J('out/reg/f11_4.json')
yaw=lambda a:np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
x,_,_=icp.pts(4,.4,9,.05);x=x*icp.F;M=np.array(g['M']);y=g['s']*x@M.T+g['t'];n=((y[:,0]>1.2)&(y[:,2]<-1.7)&(y[:,2]>-4.2))|((y[:,0]<-2)&(y[:,2]<.6)&(y[:,2]>-1.7))
M4=yaw(np.radians(g['yaw']));t4=y[n].mean(0)-g['s']*M4@x[n].mean(0);M2=yaw(np.radians(r['yaw']));t2=np.array(r['t'])
o=dict(s=g['s']*r['s'],M=(M4@M2).tolist(),t=(g['s']*M4@t2+t4).tolist());json.dump(o,open('out/reg/f11_1.json','w'));print('blue display',(o['s']*np.array(o['M'])@[1,0,0]+o['t']).round(3))
