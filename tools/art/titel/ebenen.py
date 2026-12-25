"""Zerlegt das Titelbild des Auftraggebers in Ebenen für src/game/titelbild.ts: python3 ebenen.py <story_titelbild> <ziel> <ordner mit midas.onnx und anime.onnx>
Das Bild selbst bleibt, wie es ist (p_titelbild). titel_h: Landschaft ohne Vordergrund, nur für den Saum, der beim Verschieben hervorkommt. titel_m: R Vordergrund, G Bosse, B was im Wind weht. titel_n: R Wasser, G und B Relief.
Modelle: MiDaS v2.1 (MIT, github.com/isl-org/MiDaS, Tiefe) und ISNet Anime (Apache 2.0, github.com/SkyTNT/anime-segmentation, Umrisse). Neues Titelbild: Kästen in T, Stellen in weh und die Orte im Zeichner anpassen. pip install onnxruntime opencv-python-headless."""
import sys,cv2,numpy as np,onnxruntime as ort
VORLAGE,ZIEL,MODELLE=sys.argv[1:4]
b=cv2.imread(VORLAGE); rgb=cv2.cvtColor(b,cv2.COLOR_BGR2RGB).astype(np.float32)/255
s=ort.InferenceSession(MODELLE+'/midas.onnx'); i=s.get_inputs()[0]
def d(im):
    x=cv2.resize(im,(384,384),interpolation=cv2.INTER_CUBIC); x=(x-[.485,.456,.406])/[.229,.224,.225]
    return cv2.resize(s.run(None,{i.name:x.transpose(2,0,1)[None].astype(np.float32)})[0].squeeze(),(im.shape[1],im.shape[0]),interpolation=cv2.INTER_CUBIC)
D=d(np.clip(rgb*1.6,0,1)); D=(D-D.min())/(D.max()-D.min())
a=ort.InferenceSession(MODELLE+'/anime.onnx'); j=a.get_inputs()[0]
def m(x0,y0,x1,y1):
    c=rgb[y0:y1,x0:x1]; h,w=c.shape[:2]; k=1024/max(h,w); q=np.zeros((1024,1024,3),np.float32); r=cv2.resize(c,(int(w*k),int(h*k)),interpolation=cv2.INTER_AREA); hh,ww=r.shape[:2]; oy,ox=(1024-hh)//2,(1024-ww)//2; q[oy:oy+hh,ox:ox+ww]=r
    q2=q-[.485,.456,.406]
    o=a.run(None,{j.name:q2.transpose(2,0,1)[None].astype(np.float32)})[0].squeeze(); o=(o-o.min())/(o.max()-o.min()); return cv2.resize(o[oy:oy+hh,ox:ox+ww],(w,h),interpolation=cv2.INTER_CUBIC)
M=np.zeros(D.shape,np.float32); k=2720/1920
TEILE={}; T={'prinz':(1010,460,1300,930),'russ':(1190,610,1480,960),'grab':(1430,580,1690,840),'schneider':(1620,530,1900,1000),'glocke':(890,190,1260,570),'tod':(1110,20,1640,590),'koenigin':(1520,90,1780,520),'faenger':(1660,260,1880,500)}
out=[]
for n,t in T.items():
    x0,y0,x1,y1=[int(v*k) for v in t]; y=np.clip(m(x0,y0,min(x1,2720),min(y1,1530)),0,1); TEILE[n]=y; M[y0:y0+y.shape[0],x0:x0+y.shape[1]]=np.maximum(M[y0:y0+y.shape[0],x0:x0+y.shape[1]],y)
W=1920;H=1080; b=cv2.imread(VORLAGE); b=cv2.resize(b,(W,H),interpolation=cv2.INTER_AREA); z=ZIEL
r=lambda a:np.clip(cv2.resize(a.astype(np.float32),(W,H),interpolation=cv2.INTER_AREA),0,1)
D=r(D); k=2720/1920
def teil(ns):
    a=np.zeros((1530,2720),np.float32)
    for n in ns:
        y=TEILE[n]; x0,y0=[int(v*k) for v in T[n][:2]]; a[y0:y0+y.shape[0],x0:x0+y.shape[1]]=np.maximum(a[y0:y0+y.shape[0],x0:x0+y.shape[1]],y)
    return r(a)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
helden=teil(['prinz','russ','schneider']); g=teil(['grab']); g[yy>800]*=0; helden=np.maximum(helden,np.where(xx>1450,g,g))
bosse=np.maximum.reduce([teil([n_])*np.clip((e_-yy)/110,0,1) for n_,e_ in (('tod',560),('koenigin',508),('faenger',490),('glocke',560))]); bosse*=1-np.clip(teil(['prinz'])*np.where(yy>472,1.2,0),0,1)
helden*=np.where((xx>1080)&(xx<1200),np.clip((yy-472)/10,0,1),1); gc=np.full((H,W),cv2.GC_PR_BGD,np.uint8); gc[D>.45]=cv2.GC_PR_FGD; gc[(xx<925)|(yy<560)&(xx<1700)|(yy<540)]=cv2.GC_BGD; gc[(D<.3)]=cv2.GC_BGD
gc[(cv2.erode((D>.62).astype(np.uint8),np.ones((9,9)))>0)&(yy>880)&(xx>985)]=cv2.GC_FGD; gc[helden>.8]=cv2.GC_FGD
hell=np.clip(b.astype(np.float32)*1.8,0,255).astype(np.uint8); cv2.grabCut(hell,gc,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK)
v=((gc==1)|(gc==3)).astype(np.uint8); n,l,s,_=cv2.connectedComponentsWithStats(v); v=(l==1+np.argmax(s[1:,4])).astype(np.uint8); v=cv2.morphologyEx(v,cv2.MORPH_CLOSE,np.ones((7,7)))
V=np.maximum(cv2.GaussianBlur(v.astype(np.float32),(0,0),1.1),helden)
# Landschaft ohne Vordergrund: Saum hinter den Figuren aus der Umgebung gefüllt, klein gerechnet und wieder vergrößert
def leer(bild,maske,brk):
    m=(cv2.dilate((maske>.04).astype(np.uint8),np.ones((9,9)))*255); s=cv2.resize(cv2.inpaint(cv2.resize(bild,(W//4,H//4),interpolation=cv2.INTER_AREA),cv2.resize(m,(W//4,H//4),interpolation=cv2.INTER_NEAREST),9,cv2.INPAINT_TELEA),(W,H),interpolation=cv2.INTER_CUBIC)
    a=cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),brk)[...,None]; a=np.maximum(a,(m>0)[...,None]); return (bild*(1-a)+s*a)
h=leer(b,V,3)
grau=cv2.cvtColor(b,cv2.COLOR_BGR2GRAY).astype(np.float32)/255
# Höhe: fein aus der Zeichnung, grob aus der Tiefe
fein=np.log(grau+.03); hoehe=(cv2.GaussianBlur(fein,(0,0),1.2)-cv2.GaussianBlur(fein,(0,0),22))*1.6+cv2.GaussianBlur(D,(0,0),6)*7
gx=cv2.Sobel(hoehe,cv2.CV_32F,1,0,ksize=3)/8; gy=cv2.Sobel(hoehe,cv2.CV_32F,0,1,ksize=3)/8
n=np.dstack([gx,gy]); n/=np.sqrt(1+(n**2).sum(2,keepdims=True)*36)/6; n=np.clip(n*.5+.5,0,1)
# Wasser: heller, blau, flach; Stoff: was an den Helden im Wind weht (Stelle, Radius)
hsv=cv2.cvtColor(b,cv2.COLOR_BGR2HSV); was=np.where(V>.5,(yy>690)&(hsv[...,0]>95)&(hsv[...,0]<125)&(hsv[...,1]<150)&(helden<.2),(yy>740)&(yy<960)&(xx<900)&(grau-cv2.GaussianBlur(grau,(0,0),30)>.02)).astype(np.float32); was=cv2.GaussianBlur(was,(0,0),2.5)
weh=np.zeros((H,W),np.float32)
for x,y,rx,ry,k in ((1212,600,60,95,1),(1235,745,62,75,1),(1410,714,48,26,1.1),(1215,680,60,50,.8)): weh=np.maximum(weh,k*np.exp(-(((xx-x)/rx)**2+((yy-y)/ry)**2)**2))
weh*=(cv2.dilate(helden,np.ones((9,9)))>.05); weh=cv2.GaussianBlur(np.clip(weh,0,1),(0,0),5)
def s(n_,a,q): cv2.imwrite(f'{z}/{n_}.webp',np.clip(a,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
s('p_titelbild',b,93); s('titel_h',cv2.resize(h.astype(np.float32),(960,540),interpolation=cv2.INTER_AREA),88)
s('titel_m',np.dstack([weh,bosse,V])*255,88); s('titel_n',np.dstack([was,n[...,1],n[...,0]])*255,84)
