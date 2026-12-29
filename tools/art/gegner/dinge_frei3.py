"""Akt 3: Schreibfedern, Waagschalen, Haken, Leierkasten und Mottenflügel als eigene Karten (`ding.py`, `aktenmotte.py`): python -I dinge_frei3.py <werk> <pfaender_posen.jpg>
Braucht im Arbeitsordner die Bilder aus `tinte_frei.py umriss`: schreiber, waeger, leF (leierkastenmann_foto), moO (aktenmotte_rundum, Aufsicht unten rechts)."""
import sys,numpy as np,cv2
from scipy import ndimage as nd
W,P=sys.argv[1:3]
def raus(n,q,a,rand=6):
    a=a.clip(0,1); ys,xs=np.nonzero(a>.3); H,B=a.shape; y0,y1,x0,x1=max(0,ys.min()-rand),min(H,ys.max()+rand),max(0,xs.min()-rand),min(B,xs.max()+rand); q=q[y0:y1,x0:x1]; a=a[y0:y1,x0:x1]
    i=nd.distance_transform_edt(a<.97,return_distances=False,return_indices=True); cv2.imwrite(f'{W}/form/ding_{n}.png',np.dstack([q[i[0],i[1]],a*255]).astype('u1')); print(n,(x0,y0,x1,y1))
def viel(s,L): return cv2.GaussianBlur(cv2.fillPoly(np.zeros(s[:2],'f'),[np.array(k) for k in L],1.),(0,0),.8)
L=lambda n:(cv2.imread(f'{W}/{n}.png'),cv2.imread(f'{W}/{n}_a0.png',0)/255.)
def grau(q,lo=14,hi=34):   # gegen den gleichmäßig grauen Grund
    g=np.median(q[:40].reshape(-1,3),0); g=g if np.ndim(g) else g; return np.clip((np.abs(q.astype('f')-cv2.GaussianBlur(np.where((np.abs(q-g).max(-1)<26)[...,None],q,g).astype('f'),(0,0),25)).max(-1)-lo)/(hi-lo),0,1)
q,a=L('schreiber'); feder=viel(q.shape,[[(285,1050),(312,1060),(345,1088),(374,1108),(428,1204),(422,1216),(395,1196),(345,1152),(300,1088)]])*(cv2.GaussianBlur(q,(0,0),1.5).max(-1)<135)
raus('kiele',q,np.maximum(a*viel(q.shape,[[(80,1100),(170,1104),(200,1126),(225,1124),(245,1096),(262,1091),(285,1056),(300,1056),(322,1100),(326,1150),(352,1228),(350,1244),(326,1232),(306,1330),(300,1380),(80,1380)]]),feder))
q,a=L('waeger'); g=grau(q)
raus('schale_voll',q,np.maximum(a,g)*viel(q.shape,[[(135,540),(185,540),(290,960),(290,1000),(270,1060),(40,1060),(30,1000),(30,960),(105,720)]]))
raus('schale_leer',q,np.maximum(a,g)*viel(q.shape,[[(800,522),(848,522),(865,610),(970,960),(975,1000),(960,1080),(702,1080),(698,980),(780,700)]]))
q,a=L('leF'); raus('kasten',q,a*viel(q.shape,[[(220,797),(235,790),(280,775),(330,766),(480,776),(600,792),(617,800),(603,832),(605,1093),(588,1096),(570,1086),(542,1104),(530,1134),(505,1137),(452,1113),(434,1093),(300,1066),(285,1078),(250,1091),(210,1086),(208,1010),(228,1004),(228,832),(220,808)]]))
q,a=L('moO'); raus('motte_nah',q,a*viel(q.shape,[[(1132,372),(1180,348),(1300,288),(1500,190),(1720,135),(1960,140),(1960,480),(1620,860),(1300,870),(1218,800),(1170,690),(1140,640),(1128,500)]])); raus('motte_fern',q,a*viel(q.shape,[[(866,372),(700,296),(480,186),(270,135),(80,160),(80,300),(370,600),(370,720),(600,870),(770,815),(782,765),(800,690),(860,640),(872,480)]]))
b=cv2.imread(P); x0,y0,x1,y1=2015,1328-20,2380,1436; q=cv2.resize(b[y0:y1,x0:x1],None,fx=2,fy=3,interpolation=cv2.INTER_CUBIC)   # er liegt am Boden, darum in der Höhe gestreckt
h=q.astype('f'); d=np.clip((88-cv2.GaussianBlur(h,(0,0),.7).min(-1))/22,0,1); braun=np.clip((h[...,2]-h[...,0]-10)/14,0,1); a=np.maximum(d,braun); l,n=nd.label(a>.4); k=1+np.argmax(nd.sum(a>.4,l,range(1,n+1))); a*=nd.binary_dilation(l==k,iterations=2); raus('haken',q,a)
k=np.zeros((400,120,4),'u1')   # die Kurbel gibt es nirgends allein: Tusche wie der Kasten
for r,c in ((17,(12,12,14,255)),(9,(226,226,226,255))): cv2.line(k,(60,360),(60,60),c,2*r,cv2.LINE_AA); cv2.circle(k,(60,360),r+10,c,-1,cv2.LINE_AA); cv2.circle(k,(60,50),r+7,c,-1,cv2.LINE_AA)
for y in range(90,340,16): cv2.line(k,(62,y),(68,y+5),(12,12,14,255),2,cv2.LINE_AA)
cv2.imwrite(f'{W}/form/ding_kurbel.png',k)
