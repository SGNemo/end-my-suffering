"""Löst Waffen und Gefäße der Tintengegner aus den Bildern des Auftraggebers: python -I dinge_frei.py <ordner mit <name>_foto.jpg (große Fotos) und <name>_posen.jpg> <werk>/form
Heraus kommen `ding_<name>.png`, gerade gedreht, mit Deckung. Wo eine Hand davor lag, wird das Muster daneben weitergezogen. `ding.py` hängt sie den Figuren in die Hände."""
import sys,numpy as np,cv2
Q,Z=sys.argv[1:3]; P=lambda n:cv2.imread(f'{Q}/{n}_posen.jpg'); F=lambda n:cv2.imread(f'{Q}/{n}_foto.jpg'); k=2720/2000; f=3.06
def strip(img,a,b,h,s_=1.,L=1400,rand=60):
    a=np.array(a,float)*s_; b=np.array(b,float)*s_; d=b-a; l=np.hypot(*d); s=(L-2*rand)/l; c,q=d/l
    M=np.array([[c*s,q*s,rand-(c*a[0]+q*a[1])*s],[-q*s,c*s,h/2-(-q*a[0]+c*a[1])*s]]); return cv2.warpAffine(img,M,(L,h),flags=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC,borderValue=(128,128,128))
def maske(form,*V): m=np.zeros(form,'u1'); [cv2.fillPoly(m,[np.array(v,np.int32)],255) for v in V]; return m
def grau(i,t=17):   # alles, was nicht der graue Grund des Blatts ist
    i=i.astype(np.float32); l=i.mean(-1); g=lambda x:cv2.GaussianBlur(x,(0,0),2.5); st=np.sqrt(np.maximum(g(l*l)-g(l)**2,0)); ruhig=(st<5)&(l>95)&(l<190)&(i.max(-1)-i.min(-1)<t); return (1-cv2.dilate(cv2.morphologyEx(ruhig.astype('u1'),cv2.MORPH_OPEN,np.ones((3,3))),np.ones((11,11))))*255
def lege(n,i,m,kleiner=1.):
    m=cv2.GaussianBlur(m,(0,0),1.1).astype(float); m=np.clip((m-90)/110,0,1); ys,xs=np.nonzero(m>.02); y0,y1,x0,x1=max(ys.min()-6,0),ys.max()+7,max(xs.min()-6,0),xs.max()+7
    r=np.dstack([i,m*255]).astype('u1')[y0:y1,x0:x1]
    # unter dem Rand die Farbe weiterziehen, sonst bleibt ein Saum
    from scipy import ndimage as nd
    ix=nd.distance_transform_edt(r[...,3]<235,return_distances=False,return_indices=True); r[...,:3]=r[...,:3][ix[0],ix[1]]; r=cv2.resize(r,None,fx=kleiner,fy=kleiner,interpolation=cv2.INTER_AREA) if kleiner!=1 else r
    cv2.imwrite(f'{Z}/ding_{n}.png',r); print(n,r.shape,'Ecke im Streifen',x0,y0)
def ersetze(i,x0,x1,q0,y0,y1,weich=14):   # Spalten x0..x1 bekommen das Muster ab q0
    w=x1-x0; a=np.clip(np.minimum(np.arange(w)+1,w-np.arange(w))/weich,0,1)[None,:,None]; i[y0:y1,x0:x1]=i[y0:y1,x0:x1]*(1-a)+i[y0:y1,q0:q0+w]*a
# Trompete: Mundstück links
t=strip(F('herold'),(113,258),(443,588),300,f).astype(float); ersetze(t,556,735,376,100,200)
lege('trompete',t,maske(t.shape[:2],[(56,122),(74,118),(96,130),(140,132),(198,132),(198,108),(214,108),(214,132),(560,132),(740,129),(1040,124),(1046,120),(1066,120),(1070,124),(1190,116),(1250,96),(1290,66),(1318,50),(1332,50),(1343,100),(1346,160),(1340,225),(1328,254),(1312,250),(1290,222),(1240,184),(1180,172),(1050,170),(740,160),(560,157),(100,156),(74,170),(56,166)]),.6)
b=P('herold'); b=b[int(330*k):int(612*k),int(545*k):int(690*k)]; m=maske(b.shape[:2],[(np.array(v)*k).astype(int) for v in [(22,24),(60,34),(112,18),(117,45),(119,120),(126,190),(130,262),(62,276),(35,262),(24,190),(12,90),(14,40)]]); lege('fahne',b,cv2.bitwise_and(m,grau(b,17)))
# Beil: Knauf links, Schneide oben
a=strip(P('henker'),(80,348),(412,150),640,k).astype(float); c=strip(F('henker'),(212,373),(196,852),640,f).astype(float); ersetze(a,165,345,340,250,390)
w=np.clip((np.arange(1400)-470)/50,0,1)[None,:,None]; a=a*(1-w)+np.roll(c,-3,0)*w
V=[(62,275),(84,262),(120,268),(172,276),(470,281),(520,284),(700,278),(850,277),(1000,282),(1185,286),(1185,250),(1165,215),(1120,196),(1035,200),(982,143),(1050,108),(1110,92),(1200,80),(1290,84),(1358,104),(1330,170),(1310,240),(1302,290),(1335,288),(1343,325),(1330,366),(1303,366),(1294,386),(1192,382),(1176,362),(1060,366),(980,344),(850,340),(700,346),(480,349),(172,346),(120,352),(78,362),(60,320)]
lege('beil',a,maske(a.shape[:2],V),.62)
# Armbrust: Kolben links, Bogen quer
g=strip(P('leibjaeger'),(1192,437),(1000,705),760,k).astype(float); y=30; g[y+318:y+398,398:535]=g[y+318:y+398,255:392]; o=lambda L:[(x_,y_+y) for x_,y_ in L]
fest=maske(g.shape[:2],o([(57,350),(92,284),(140,246),(300,277),(460,312),(560,322),(700,292),(860,305),(1010,292),(1200,290),(1245,345),(1240,392),(1300,412),(1240,430),(1220,440),(1100,445),(860,440),(712,447),(706,462),(690,460),(680,440),(600,432),(520,398),(300,398),(80,393)]))
bg=maske(g.shape[:2],o([(918,-22),(965,-10),(1040,85),(1110,175),(1155,240),(1192,300),(1145,335),(1122,250),(1060,160),(980,72),(940,45),(925,30)]),o([(1158,440),(1202,440),(1192,530),(1160,620),(1110,690),(1080,725),(1040,715),(1085,650),(1138,560)]),o([(1190,292),(1290,283),(1352,276),(1374,330),(1368,440),(1340,454),(1235,428)]))
s=np.zeros_like(fest); [cv2.line(s,p_,q_,255,11) for p_,q_ in zip(o([(935,40),(897,100),(815,410),(1000,635)]),o([(897,100),(815,410),(1000,635),(1062,705)]))]
lege('armbrust',g,fest|cv2.bitwise_and(bg,grau(g,20))|s,.62)
# Krug und Becher samt den gezeichneten Fingern darum
i=F('mundschenk'); hell_=lambda i:cv2.morphologyEx(cv2.dilate((i.min(-1)>95).astype('u1'),np.ones((7,7))),cv2.MORPH_CLOSE,np.ones((15,15)))*255; d=lambda L:[(int(x_*f),int(y_*f)) for x_,y_ in L]
lege('krug',i,maske(i.shape[:2],d([(30,275),(48,270),(62,277),(85,277),(104,271),(112,274),(106,290),(102,310),(112,322),(112,350),(103,362),(115,380),(123,405),(120,425),(108,440),(104,450),(118,460),(116,469),(58,469),(57,460),(72,450),(68,436),(50,418),(44,400),(50,385),(42,384),(38,370),(30,320)]))&hell_(i),.5)
lege('becher',i,maske(i.shape[:2],d([(263,312),(275,309),(310,309),(321,313),(318,335),(310,352),(304,360),(318,372),(318,392),(312,406),(304,414),(318,424),(318,430),(271,431),(271,424),(290,414),(286,404),(276,398),(275,370),(283,362),(272,348),(267,330)])),.5)
for n in ('krug','becher'):   # Stecknadellöcher zu, und der Becher sitzt in der gezeichneten Hand: ganz farblos
    p=f'{aus}/ding_{n}.png' if 'aus' in dir() else f'{sys.argv[2]}/ding_{n}.png'; i=cv2.imread(p,-1); k,l,s,_=cv2.connectedComponentsWithStats((i[...,3]<90).astype('u1'))
    for j in range(1,k):
        x,y,w,h,a=s[j]
        if a<260 and x>0 and y>0 and x+w<i.shape[1] and y+h<i.shape[0]: i[l==j]=(24,24,24,255)
    if n=='becher': g=np.clip((i[...,:3].max(-1).astype('f')-40)*1.25,0,255); i[...,:3]=g[...,None]
    cv2.imwrite(p,i)
