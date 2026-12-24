"""Zeichnet das Glasbild über alle fünf Fenster (28 x 5.4 Einheiten): Dornenbaum, Burg, Wolf vor dem Mond, Rotkappe, Rabe. Farbe je Scherbe, dazwischen Blei."""
import numpy as np,cv2,sys
from scipy.spatial import cKDTree
D=sys.argv[1]; K=1.6; W,H=int(2800*K),int(540*K); r=np.random.default_rng(5); yy,xx=np.mgrid[0:H,0:W].astype(np.float32)/K; I=lambda P:np.int32(np.float32(P)*K)
reg=np.zeros((H,W),np.int32); col=np.zeros((H,W,3),np.float32)
def F(m,c,k): reg[m]=k; col[m]=np.float32(c)
def poly(P,c,k): m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[I(P)],1); F(m>0,c,k)
mx,my=1400,205; d=np.hypot(xx-mx,yy-my); a=np.arctan2(yy-my,xx-mx); u=np.clip(d/1300,0,1)[...,None]
col[:]=np.float32([.08,.20,.90])*(1-u)+np.float32([.22,.03,.42])*u; RR=(0,175,235,310,400,520,680,880,1150,1500)
for i in range(1,10): m=(d<RR[i])&(d>=RR[i-1]); reg[m]=10+i+20*(np.floor((a[m]+np.pi)/(2*np.pi)*(12+3*i))).astype(int); col[m]*=(1.45-.12*i)*(1+.16*(-1)**i)
F(d<150,(1.,.80,.36),1); F(d<118,(1.,.92,.60),2)
X=np.arange(0,2820,20); h=400+22*np.sin(X/210)+12*np.sin(X/77); poly([(0,560)]+list(zip(X,h))+[(2800,560)],(.05,.22,.42),400)
for x,b,t in ((640,46,250),(700,64,165),(772,92,215),(872,56,130),(936,70,240),(1010,40,290)):
    poly([(x,440),(x,t),(x+b,t),(x+b,440)],(.20,.13,.46),500+x); poly([(x-9,t),(x+b/2,t-1.6*b),(x+b+9,t)],(.75,.05,.14),600+x)
    for j in range(2): poly([(x+b*.36,t+28+j*62),(x+b*.64,t+28+j*62),(x+b*.64,t+56+j*62),(x+b*.36,t+56+j*62)],(1.,.66,.14),700+x+j)
for i,(x,k) in enumerate(((60,1.1),(470,.9),(1110,.8),(1690,.85),(1790,1.15),(2170,1.1),(2270,.8),(2760,1.1),(590,.6))):
    for j in range(5): b=(34+17*j)*k; t=440-(300-52*j)*k; poly([(x-b,t+92*k),(x,t),(x+b,t+92*k)],(.02,.30+.05*j,.17),1000+10*i+j)
h=440+14*np.sin(X/160+1)+8*np.sin(X/41); poly([(0,560)]+list(zip(X,h))+[(2800,560)],(.03,.20,.11),800)
poly([(1190,450),(1250,395),(1330,372),(1470,368),(1560,398),(1620,450)],(.22,.18,.34),810)
w=[(1300,372),(1306,330),(1296,300),(1268,322),(1246,356),(1232,350),(1244,306),(1272,268),(1312,256),(1364,250),(1408,236),(1432,204),(1442,172),(1430,150),(1446,152),(1452,128),(1464,146),(1482,122),(1512,84),(1524,92),(1500,142),(1486,172),(1484,204),(1478,240),(1466,270),(1470,310),(1478,372),(1456,374),(1448,318),(1430,286),(1380,290),(1346,294),(1334,320),(1330,374)]
poly([(1400+(x-1390)*.95,374+(y-374)*.95) for x,y in w],(.05,.04,.10),820)
def ast(x,y,w_,l,s,t):
    for _ in range(l):
        nx,ny=x+np.cos(w_)*22,y+np.sin(w_)*22; cv2.line(M,tuple(int(v*K) for v in (x,y)),tuple(int(v*K) for v in (nx,ny)),1,max(4,int(s*K))); x,y=nx,ny; w_+=r.normal(0,.19); s*=.92
        if t<4 and r.random()<.42: ast(x,y,w_+r.choice([-1,1])*r.uniform(.5,1.1),max(3,int(l*.62)),s*.62,t+1)
for x,w_,k in ((250,-1.45,831),(2560,-1.75,830)): M=np.zeros((H,W),np.uint8); ast(x,470,w_,16,40,0); F(M>0,(.16,.05,.16),k)
# Rotkappe mit Laterne, von hinten gesehen, geht auf den Wald zu
poly([(1985,452),(1998,350),(2012,292),(2030,262),(2046,240),(2062,262),(2078,292),(2094,350),(2110,452)],(.92,.03,.06),840); poly([(2022,262),(2046,224),(2070,262),(2062,286),(2030,286)],(1.,.10,.08),841)
F(np.hypot(xx-1950,yy-352)<46,(.95,.45,.10),842); F(np.hypot(xx-1950,yy-352)<22,(1.,.90,.50),843)
# Rabe im rechten Baum
poly([(2452,250),(2478,222),(2502,216),(2520,226),(2545,232),(2524,240),(2512,262),(2480,290),(2440,318),(2452,280)],(.05,.05,.16),850); F(np.hypot(xx-2506,yy-228)<5,(1.,.1,.05),851)
for i in range(34):
    x=20+i*83+r.normal(0,16); y=500+r.normal(0,15); R=r.uniform(20,33)
    for s in (-1,1): poly([(x,y),(x+s*R*1.2,y-R*.8),(x+s*R*2.0,y-R*.1),(x+s*R*1.1,y+R*.6)],(.04,.42,.14),2000+10*i+s)
    for j in range(3): q=np.hypot(xx-x,yy-y)<R*(1-.3*j); F(q,(.95-.12*j,.02,.10+.05*(j%2)),3000+10*i+j)
P=r.random((3600,2))*[2800,540]; t=cKDTree(P); wx=cv2.resize(r.normal(0,14,(12,60)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)
_,z=t.query(np.stack([(xx+wx).ravel(),(yy*1.0).ravel()],1),workers=4); z=z.reshape(H,W); _,iv=np.unique(reg.astype(np.int64)*4000+z,return_inverse=True); iv=iv.reshape(H,W); n=iv.max()+1; b_=np.bincount(iv.ravel(),minlength=n); c=np.stack([np.bincount(iv.ravel(),col[...,k].ravel(),n) for k in range(3)],1)/b_[:,None]
c*=np.exp(r.normal(0,.28,(n,1)))*np.exp(r.normal(0,.12,(n,3))); g=c[iv].astype(np.float32)
def rand(q): e=np.zeros((H,W),np.uint8); e[:-1]|=(q[1:]!=q[:-1]); e[:,:-1]|=(q[:,1:]!=q[:,:-1]); return e
blei=np.maximum(cv2.dilate(rand(iv),np.ones((3,3))),cv2.dilate(rand(reg),cv2.getStructuringElement(2,(6,6))))
ns=sum(k*cv2.resize(r.random((H//s,W//s)).astype(np.float32),(W,H),interpolation=2) for s,k in ((60,.5),(14,.3),(5,.2))); g*=(.60+.80*ns)[...,None]
g*=(1-cv2.GaussianBlur(blei.astype(np.float32),(0,0),.8))[...,None]; cv2.imwrite(f'{D}/tex/glas.png',(np.clip(g,0,1)**(1/2.2)*255).astype(np.uint8)[...,::-1])
