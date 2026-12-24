"""Gemalte Ereignisfiguren des Auftraggebers: freistellen und Bewegungsgewichte rechnen, nichts nachzeichnen. python3 gemalt.py <arbeitsordner>
Vorlage: /mnt/project-files/kampf-wucht/ereignisse-karten/vorlagen, schreibt assets/p_ereignis_schuster.webp und _g. Neue Figur: eigene Umrisspunkte und Körperteile nach diesem Muster, Bewegung im Shader (szenenlicht.ts, schuster)."""
import cv2,numpy as np,sys
S=sys.argv[1]; V='/mnt/project-files/kampf-wucht/ereignisse-karten/vorlagen/'
b=cv2.imread(V+'schuster.png')[:,:,:3].astype('f4'); H,W=b.shape[:2]
# Hintergrund: weicher Verlauf, aus sicher freien Stellen geschätzt
f=cv2.GaussianBlur(b,(0,0),1); m=np.zeros((H+2,W+2),'u1'); q=np.clip(f*1,0,255).astype('u1')
fest=cv2.fillPoly(np.zeros((H,W),'u1'),[np.array([(560,778),(590,790),(655,806),(864,850),(864,1152),(578,1152),(606,1045),(630,940),(648,915),(655,893),(610,868),(572,850)])],1)
m[1:-1,1:-1][fest>0]=1
for x,y in [(2,2),(2,500),(2,1148),(200,1140),(450,1145),(560,1140),(600,950),(600,820),(200,900),(520,1100),(820,300),(760,250),(95,600),(100,560),(190,610),(235,632),(380,770),(420,800),(600,730),(590,800),(585,900),(480,590)]:
    if m[y+1,x+1]==0: cv2.floodFill(q.copy(),m,(x,y),0,(2,)*3,(2,)*3,4|cv2.FLOODFILL_MASK_ONLY|(255<<8))
aus=m[1:-1,1:-1]==255; aus=cv2.morphologyEx(aus.astype('u1'),cv2.MORPH_CLOSE,np.ones((3,3)))
w=cv2.erode(aus,np.ones((5,5))).astype('f4'); bg=b.copy(); 
G=lambda z,s: cv2.GaussianBlur(z,(0,0),s)
n=G(w,30); bg=G(b*w[...,None],30)/np.maximum(n,1e-4)[...,None]
d=np.abs(b-bg).max(2); inn=1-aus.astype('f4'); nl,l,st,_=cv2.connectedComponentsWithStats((inn>0).astype('u1')); inn=(l==1+np.argmax(st[1:,4])).astype('f4')
saum=cv2.dilate(inn,np.ones((5,5))); kern=cv2.erode(inn,np.ones((5,5))); a=np.where(kern>0,1,saum*np.clip((d-5)/28,0,1)); a=np.maximum(a,G(kern,1)*(kern>0))
# Farbe ohne Hintergrundanteil
c=np.where(a[...,None]>.02,(b-bg*(1-a[...,None]))/np.maximum(a,.02)[...,None],0); c=np.clip(c,0,255)
cv2.imwrite(S+'/frei.png',np.dstack([c,a*255]).astype('u1'))
# Wie stark jeder Punkt mitgeht
import os; os.chdir(os.path.dirname(os.path.abspath(__file__))+'/../../..')
b=cv2.imread(S+'/frei.png',-1)[72:]; H,W=b.shape[:2]; q=4; h,w=H//q,W//q
P=lambda L: cv2.fillPoly(np.zeros((h,w),'u1'),[np.array([(x/q,(y-72)/q) for x,y in L]).round().astype(int)],1)>0
arm=P([(20,440),(230,440),(330,640),(345,740),(400,830),(360,870),(280,800),(190,860),(30,760)]); kopf=P([(150,80),(450,90),(520,200),(520,370),(470,480),(430,620),(340,600),(200,380)])
hand=P([(270,900),(370,850),(470,785),(560,770),(600,850),(560,900),(470,1090),(330,1140),(270,1100)]); rumpf=P([(520,400),(640,300),(864,380),(864,1152),(580,1152),(640,900),(600,800),(480,780),(465,560),(500,520)])
def loese(eins,null):
    z=np.where(eins,1.,0.).astype('f4'); f=eins|null
    for s in (24,12,6,3,1.2):
        for _ in range(200): z=np.where(f,eins,cv2.GaussianBlur(z,(0,0),s,borderType=cv2.BORDER_REPLICATE))
    return cv2.GaussianBlur(z,(0,0),2.5)
A=loese(arm,kopf|hand|rumpf); K=loese(kopf,arm|hand|rumpf); D=loese(hand&P([(270,900),(370,860),(520,900),(470,1090),(330,1140),(270,1100)]),rumpf|arm|kopf)
cv2.imwrite('assets/p_ereignis_schuster_g.webp',(np.dstack([D,K,A])*255).round().astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,101]); cv2.imwrite('assets/p_ereignis_schuster.webp',b,[cv2.IMWRITE_WEBP_QUALITY,92])
