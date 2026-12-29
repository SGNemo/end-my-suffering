"""Die acht Gegner aus der ersten Zeit: Wurzel, Sichel, Hellebarden, Glockenstab, Laterne, Hackbeil, Pfanne und Zuckerstange als eigene Karten (`ding.py`): python -I dinge_frei4.py <ordner mit <name>_foto.jpg und <name>_posen.jpg> <werk>/form
Braucht im Arbeitsordner die Umrisse der Fotos aus `tinte_frei.py umriss`: ritterF, waechterF, kerzeF (<name>F_foto.jpg = <name>_foto.jpg).
Jedes Ding liegt waagerecht, der Griff links. Wo eine Hand davor lag, wird das Muster daneben weitergezogen (`ersetze`)."""
import sys,numpy as np,cv2
from scipy import ndimage as nd
Q,Z=sys.argv[1:3]; P=lambda n:cv2.imread(f'{Q}/{n}_posen.jpg'); F=lambda n:cv2.imread(f'{Q}/{n}_foto.jpg')
def strip(img,a,b,h,L=1400,rand=60,mehr=0):
    a=np.array(a,float); b=np.array(b,float); d=b-a; l=np.hypot(*d); s=(L-2*rand)/l; c,q=d/l; t=s
    M=np.array([[c*s,q*s,rand-(c*a[0]+q*a[1])*s],[-q*t,c*t,h/2-(-q*a[0]+c*a[1])*t]]); return cv2.warpAffine(img,M,(L+mehr,h),flags=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
def ersetze(i,x0,x1,q0,y0,y1,weich=14,n=0):   # Spalten x0..x1 bekommen das Muster ab q0, n Spalten breit, danach gespiegelt weiter
    w=x1-x0; a=np.clip(np.minimum(np.arange(w)+1,w-np.arange(w))/weich,0,1)[None,:,None]; q=i[y0:y1,q0:q0+(n or w)].copy(); q=q if q.shape[1]==w else np.tile(np.hstack([q,q[:,::-1]]),(1,w//max(1,q.shape[1])+1,1))[:,:w]; i[y0:y1,x0:x1]=i[y0:y1,x0:x1]*(1-a)+q*a
def viel(i,*V): m=np.zeros(i.shape[:2],'u1'); [cv2.fillPoly(m,[np.array(v,np.int32)],255,cv2.LINE_AA) for v in V]; return m/255.
def fern(i,g,lo=16,hi=40): return np.clip((np.abs(i-np.array(g,np.float32)).max(-1)-lo)/(hi-lo),0,1)   # was sich vom Grund g unterscheidet
def lege(n,i,m,kleiner=1.):
    m=cv2.GaussianBlur(m.astype(np.float32),(0,0),.9); m=np.clip((m-.3)/.45,0,1); l,k=nd.label(m>.4); g=nd.sum(m>.4,l,range(1,k+1)); m*=nd.binary_dilation(np.isin(l,1+np.nonzero(g>.02*g.max())[0]),iterations=2)
    ys,xs=np.nonzero(m>.02); s=np.s_[max(ys.min()-6,0):ys.max()+7,max(xs.min()-6,0):xs.max()+7]; ix=nd.distance_transform_edt(m[s]<.92,return_distances=False,return_indices=True); r=np.dstack([i[s][ix[0],ix[1]],m[s]*255]).clip(0,255).astype('u1')
    r=cv2.resize(r,None,fx=kleiner,fy=kleiner,interpolation=cv2.INTER_AREA) if kleiner!=1 else r; cv2.imwrite(f'{Z}/ding_{n}.png',r); print(n,r.shape,'Ecke',s[1].start,s[0].start)
def ganz(i,V,g=(129,129,129),lo=16,hi=40): m=viel(i,V)*nd.binary_fill_holes(cv2.morphologyEx((fern(i,g,lo,hi)>.4).astype('u1'),cv2.MORPH_CLOSE,np.ones((5,5)))); return m
# Wurzel des Riesen
t=strip(P('riese'),(82,476),(470,165),700,mehr=120); ersetze(t,245,455,458,285,428,n=150)
lege('wurzel',t,viel(t,[(70,280),(560,290),(600,285),(820,290),(830,180),(1030,180),(1040,140),(1170,50),(1300,50),(1510,120),(1510,650),(1000,650),(780,510),(600,450),(440,422),(80,422)])*fern(t,(129,129,129)),.62)
# Sichel
t=strip(P('scheuche'),(577,490),(875.6,461.4),1500,rand=100,mehr=100); ersetze(t,172,372,124,500,610,n=44)
lege('sichel',t,ganz(t,[(90,500),(420,500),(470,515),(560,590),(700,560),(840,350),(700,40),(720,20),(960,300),(960,500),(800,690),(600,700),(480,620),(420,590),(100,612)]),.7)
# Hellebarden und Glockenstab: der Umriss kommt aus dem Foto, der Schaft läuft unter der Hand durch
k=1.53
for n,(a,b),(x0,x1,q),band,W in (('hellebarde',((272,1650),(142,70)),(752,868,620),(154,187),[(60,140),(1010,140),(1020,90),(1240,80),(1240,150),(1360,155),(1360,180),(1180,190),(1110,250),(1090,195),(900,192),(60,196)]),
    ('hellebardeW',((286,1672),(135,82)),(790,885,640),(150,182),[(60,150),(740,151),(745,146),(1060,146),(1060,80),(1255,80),(1255,150),(1360,155),(1360,180),(1180,190),(1140,250),(1110,195),(1060,176),(900,176),(700,177),(60,180)]),
    ('glocke',((284,1668),(185,520)),(995,1115,860),(155,185),[(50,145),(1220,145),(1235,50),(1375,60),(1375,190),(1200,188),(50,190)])):
    f=dict(hellebarde='ritter',hellebardeW='waechter',glocke='kerze')[n]; A=lambda p:(p[0]*k,p[1]*k); t=strip(F(f),A(a),A(b),330); m=strip(cv2.resize(cv2.imread(f+'F_a0.png'),(1530,2720)),A(a),A(b),330)[...,0]/255
    ersetze(t,x0,x1,q,130,205); ersetze(m[...,None],x0,x1,q,0,330); m[:,x0:x1][:band[0]]=0; m[:,x0:x1][band[1]:]=0; lege(n,t,m*viel(t,W))
t=strip(P('lebmann'),(2670,1290),(2410,1385),300); lege('stange',t,viel(t,[(100,95),(560,98),(1250,100),(1290,125),(1295,165),(1240,180),(1262,215),(1250,245),(1000,242),(600,237),(150,229),(165,195),(180,180),(150,142),(105,135)]),.5)
t=strip(P('koch'),(2330,1335),(2110,1410),700); lege('beil_koch',t,viel(t,[(470,136),(1200,183),(1248,240),(1322,410),(1318,445),(1290,460),(1000,405),(620,378),(300,354),(150,315),(116,262),(130,215),(180,203),(400,230),(562,262)]),.5)
t=strip(P('kuechenjunge'),(1440,850),(1440,380),700); ersetze(t,215,566,162,290,410,n=52)
lege('pfanne',t,ganz(t,[(10,340),(40,312),(150,318),(560,312),(615,300),(650,240),(710,150),(850,90),(1000,74),(1150,100),(1255,170),(1295,270),(1328,370),(1290,450),(1130,535),(1010,566),(900,540),(720,485),(620,404),(560,392),(150,400),(60,408),(14,388)]),.6)
# Laterne: Der Bügel wird neu gezogen, das Glas leuchtet im Spiel grün
t=np.pad(cv2.resize(P('waechter')[560:830,60:190],None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC).astype(np.float32),((0,0),(20,0),(0,0)),mode='edge'); g=[(120,560),(295,560),(322,700),(300,792),(120,792),(95,680)]
a=fern(t,(129,129,129),10,26); l,n=nd.label(a<.6); a[np.isin(l,1+np.nonzero(nd.sum(a<.6,l,range(1,n+1))<900)[0])]=1; a=np.maximum(a*viel(t,[(120,325),(190,285),(262,318),(268,400),(370,430),(395,780),(380,860),(330,895),(345,985),(40,985),(60,890),(15,850),(20,640),(45,440),(110,400)]),viel(t,g))
B=np.array([(62,430),(66,320),(92,215),(140,140),(205,112),(270,140),(318,215),(345,320),(350,430)],np.int32)
for r,c in ((17,12),(8,215)): cv2.polylines(t,[B],False,(c,)*3,r,cv2.LINE_AA)
q=np.zeros(t.shape[:2],'f'); cv2.polylines(q,[B],False,1.,17,cv2.LINE_AA); lege('laterne',t,np.maximum(a,q))
i=cv2.imread(f'{Z}/ding_laterne.png',-1); h,w=i.shape[:2]; ys,xs=np.nonzero(np.maximum(a,q)>.3); o=np.array([xs.min(),ys.min()])-6; m=cv2.GaussianBlur(viel(i,[tuple(np.array(p)-o) for p in g]).astype(np.float32),(0,0),5); cv2.imwrite(f'{Z}/ding_laterne_glut.png',(m*255).astype('u1'))
