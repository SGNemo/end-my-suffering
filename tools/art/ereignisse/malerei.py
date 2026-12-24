"""Gemalte Ereignisfiguren freistellen und einbauen: python3 malerei.py [name …], schreibt assets/p_ereignis_*.webp
Vorlagen: /mnt/project-files/kampf-wucht/ereignisse-karten/vorlagen/gemalt, erzeugt mit ../bildki (freies Bildmodell, Stil vom gemalten Schuster). Räume (raum_*) sind die bisherigen Hintergründe.
Neue Figur: Bild vor schwarzem Grund, hier ein Eintrag mit grobem Umriss (`hull`) und Flächen, die trotz dunkler Farbe dazugehören (`innen`). Lage im Bild und Bewegung stehen in szenenlicht.ts oder leben.ts."""
import cv2,numpy as np,sys,os
V='/mnt/project-files/kampf-wucht/ereignisse-karten/vorlagen/gemalt/'; ZIEL=os.path.dirname(os.path.abspath(__file__))+'/../../../assets/p_ereignis_'
lies=lambda n: cv2.imread(V+n+'.png').astype('f4')
def raum(n):
    b=cv2.imread(V+'raum_'+n+'.webp',-1).astype('f4'); return b if b.shape[2]==4 else np.dstack([b,np.full(b.shape[:2],255,'f4')])
def schreib(n,b,q=90): cv2.imwrite(ZIEL+n+'.webp',np.clip(b,0,255).round().astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,q]); print(n,b.shape,os.path.getsize(ZIEL+n+'.webp')//1024,'KB')
P=lambda s,L,w=0: (lambda m: cv2.GaussianBlur(m,(0,0),w) if w else m)(cv2.fillPoly(np.zeros(s[:2],'f4'),[np.array(q).round().astype(int) for q in L],1.))
def schneide(b,hull,schwelle=26,innen=None,oben=False,saum=1.):
    """hull grob außen herum, innen bleibt sicher stehen; dazwischen entscheidet, ob ein dunkler Punkt von außen erreichbar ist"""
    H,W=b.shape[:2]; f=cv2.GaussianBlur(b,(0,0),1.2); h=P(b.shape,hull)>0; k=P(b.shape,innen)>0 if innen else np.zeros((H,W),bool)
    n,l=cv2.connectedComponents((((f.max(2)<schwelle)|~h)&~k).astype('u1'),connectivity=4); r=np.unique(np.r_[l[~h],l[0] if oben else []]).astype(int)
    m=(~np.isin(l,r[r>0])&h).astype('u1'); m=cv2.morphologyEx(cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),'u1')),cv2.MORPH_CLOSE,np.ones((7,7),'u1'))|(k&h).astype('u1')
    n,l,s,_=cv2.connectedComponentsWithStats(m); m=np.isin(l,[i for i in range(1,n) if s[i,4]>1500]).astype('f4'); m=cv2.dilate(m,np.ones((3,3)))*np.clip(cv2.GaussianBlur(h.astype('f4'),(0,0),1.5)*1.2,0,1)
    return np.dstack([b,cv2.GaussianBlur(m,(0,0),saum)*255])
def lege(ziel,b,x,y,kx,ky=None):
    """b mit Deckung auf ziel, linke obere Ecke bei x, y"""
    M=np.float32([[kx,0,x],[0,ky or kx,y]]); H,W=ziel.shape[:2]; a=b[...,3:]/255; v=cv2.warpAffine(np.dstack([b[...,:3]*a,a]),M,(W,H),flags=cv2.INTER_CUBIC if kx>1 else cv2.INTER_AREA); va=np.clip(v[...,3:],0,1); za=ziel[...,3:]/255; o=va+za*(1-va)
    return np.dstack([(np.clip(v[...,:3],0,255)+ziel[...,:3]*za*(1-va))/np.maximum(o,1e-4),o*255])
leer=lambda: np.zeros((1080,1920,4),'f4')
def ritter():
    b=schneide(lies('ritter'),[[(4,112),(60,100),(330,150),(560,150),(655,66),(662,72),(640,330),(676,600),(760,660),(815,735),(800,800),(826,870),(808,940),(829,1000),(815,1088),(12,1088),(26,1000),(8,930),(30,860),(14,780),(40,700),(24,620),(60,560),(34,420),(60,250)]],34,[[(170,330),(560,300),(600,1000),(130,1000)],[(275,235),(290,200),(410,200),(430,240),(400,290),(300,290)]]); schreib('ritter',b)
    r=raum('reiter'); r[...,3]*=1-P(r.shape,[[(985,60),(1690,60),(1690,560),(1600,850),(1010,850)]],7); schreib('reiter',r,84)
def rabe(): schreib('rabe',schneide(lies('rabe'),[[(0,420),(170,200),(260,80),(520,110),(560,440),(832,720),(832,1088),(330,1088),(290,930),(240,800),(150,650),(0,480)]],40,[[(330,130),(470,150),(450,312),(280,290)],[(230,340),(460,340),(520,520),(740,760),(832,980),(832,1088),(390,1088),(300,930),(245,800),(230,650)]]))
def fuchs():
    schreib('fuchsmann',schneide(lies('fuchs'),[[(100,0),(730,0),(780,380),(700,600),(832,760),(832,1088),(20,1088),(80,600),(40,420)]],44,[[(150,300),(680,300),(600,560),(790,760),(800,1088),(60,1088),(120,680),(230,560)]],True)); r=raum('fuchs')
    schreib('fuchs',r[...,:3],84)
def kutscher():
    b=schneide(lies('kutscher'),[[(170,20),(270,20),(320,300),(380,270),(490,250),(780,350),(740,700),(720,1088),(60,1088),(150,850),(60,660),(200,520)]],36,[[(290,520),(370,300),(480,300),(620,430),(640,1088),(180,1088),(250,760)],[(230,450),(300,440),(330,700),(260,760),(215,600)],[(620,430),(700,440),(730,560),(660,740),(600,700)],[(80,650),(230,560),(280,720),(130,740)]]); schreib('kutschmann',b)
    r=raum('kutscher'); m=P(r.shape,[[(360,230),(845,230),(830,560),(815,672),(380,672),(345,560)]],5); r[...,3]*=1-m; schreib('kutscher',r,84)
    h=schneide(lies('hut'),[[(206,8),(430,8),(430,140),(372,146),(300,140),(262,150),(210,135)]],20,[[(270,20),(370,20),(372,95),(270,120)]]); schreib('kuthut',h[0:160,200:436])
def braut(): schreib('braut',schneide(lies('braut'),[[(20,360),(60,215),(300,215),(420,225),(560,330),(580,760),(700,1088),(230,1088),(110,860),(100,700),(180,500),(20,500)]],62,[[(200,380),(400,420),(520,640),(640,1040),(640,1088),(250,1088),(130,760),(170,500)],[(215,262),(310,262),(310,335),(215,335)]]))
def dunkler():
    b=schneide(lies('dunkler'),[[(80,0),(752,0),(752,240),(690,380),(560,520),(500,800),(420,1088),(390,1088),(320,800),(280,520),(140,380),(80,140)]],58,None,True); schreib('dunkler',b)
def kutte():
    b=schneide(lies('kutte'),[[(415,170),(590,430),(660,600),(720,1088),(120,1088),(160,600),(240,430)]],40,[[(415,190),(560,430),(660,640),(690,1088),(140,1088),(170,640),(260,430)]]); b[...,3]*=np.clip((1088-np.arange(1088)[:,None])/150,0,1); schreib('kutte',lege(leer(),b,968-415*.9,300-440*.9,.9))
def kind():
    k=lies('kind'); k=np.dstack([k,255*np.ones(k.shape[:2])]).astype('f4'); return k
def amme(): schreib('amme',schneide(lies('amme'),[[(130,140),(300,10),(560,20),(810,110),(600,430),(832,600),(832,1088),(100,1088),(280,680),(130,480)]],26,[[(180,160),(520,120),(530,480),(700,640),(832,900),(832,1088),(160,1088),(300,680),(180,480)]]))
def markt(): schreib('markt',cv2.resize(lies('markt'),(1920,1080),interpolation=cv2.INTER_CUBIC)*.82,86)
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()
