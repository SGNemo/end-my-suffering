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
    r=raum('kutscher'); m=P(r.shape,[[(360,230),(845,230),(830,560),(815,672),(380,672),(345,560)]],5); m=np.maximum(m,P(r.shape,[[(262,362),(350,362),(350,492),(296,492)],[(1000,412),(1056,470),(1052,500),(1000,540),(978,610),(966,668),(926,664),(928,628),(944,570),(948,470)]],2)); r[...,3]*=1-m; schreib('kutscher',r,84)
    h=schneide(lies('hut'),[[(206,8),(430,8),(430,140),(372,146),(300,140),(262,150),(210,135)]],20,[[(270,20),(370,20),(372,95),(270,120)]]); schreib('kuthut',h[0:160,200:436])
def braut():
    """Krähenbraut: Umriss von Hand, sonst fehlen ihr der dunkle Rachen und die Brust"""
    b=lies('braut').astype('f4'); m=np.zeros((b.shape[0]*4,b.shape[1]*4),'u1')
    p=[(43,274),(47,250),(70,231),(110,226),(180,241),(215,235),(262,238),(300,255),(345,250),(385,243),(430,248),(470,268),(520,313),(553,349),(566,390),(569,480),(565,580),(557,680),(549,752),(570,758),(600,830),(634,943),(660,1000),(698,1088),(242,1088),(205,960),(175,880),(150,790),(120,735),(107,690),(111,640),(121,590),(139,540),(147,490),(150,440),(156,419),(100,441),(60,472),(40,497),(41,465),(68,425),(110,400),(160,384),(216,374),(190,359),(165,352),(160,335),(157,320),(130,309),(95,286),(75,275)]
    cv2.fillPoly(m,[np.int32([(x*4,y*4) for x,y in p])],255); m=cv2.resize(cv2.GaussianBlur(m,(0,0),3),(b.shape[1],b.shape[0]),interpolation=cv2.INTER_AREA); schreib('braut',np.dstack([b[...,:3],m]))
def kutte():
    b=schneide(lies('kutte'),[[(415,170),(590,430),(660,600),(720,1088),(120,1088),(160,600),(240,430)]],40,[[(415,190),(560,430),(660,640),(690,1088),(140,1088),(170,640),(260,430)]]); b[...,3]*=np.clip((1088-np.arange(1088)[:,None])/150,0,1); schreib('kutte',lege(leer(),b,968-415*.9,300-440*.9,.9))
def dreh(ziel,b,mitte,ort,k,grad):
    """b um mitte drehen und so legen, dass mitte auf ort liegt"""
    M=cv2.getRotationMatrix2D(mitte,grad,k); M[:,2]+=np.array(ort)-mitte; H,W=ziel.shape[:2]; a=b[...,3:]/255; v=cv2.warpAffine(np.dstack([b[...,:3]*a,a]),M,(W,H),flags=cv2.INTER_CUBIC if k>1 else cv2.INTER_AREA); va=np.clip(v[...,3:],0,1); za=ziel[...,3:]/255; o=va+za*(1-va)
    return np.dstack([(np.clip(v[...,:3],0,255)+ziel[...,:3]*za*(1-va))/np.maximum(o,1e-4),o*255])
def hauschen(b,x,y,s,turm=0):
    """kleines gemaltes Haus mit hellen Fenstern"""
    q=lambda L,c: cv2.fillPoly(b,[(np.array([(x+u*s,y+v*s) for u,v in L])*8).astype('i4')],c,cv2.LINE_AA,3); h=1.+turm
    q([(-.62,.12),(.62,.12),(.62,-h),(-.62,-h)],(10,8,8,255)); q([(-.54,.05),(.10,.05),(.10,-h),(-.54,-h)],(58,50,46,255)); q([(.14,.05),(.54,.05),(.54,-h),(.14,-h)],(34,30,30,255))
    q([(-.85,-h+.08),(.85,-h+.08),(.05,-h-.95-turm*.6)],(8,7,8,255)); q([(-.70,-h),(.05,-h),(.02,-h-.80-turm*.5)],(50,38,36,255))
    for u in (-.36,-.06): q([(u-.10,-.62),(u+.10,-.62),(u+.10,-.32),(u-.10,-.32)],(120,205,255,255))
DORF=[(1500,662,30,0),(1582,590,36,0),(1745,442,38,0),(1830,368,36,0),(1662,522,44,1.6),(1690,622,40,0),(1800,520,40,0),(1880,446,34,0)]
def kind():
    b=lies('kind'); O=[(-20,1555),(85,1535),(76,1480),(65,1440),(80,1370),(120,1310),(180,1265),(230,1228),(330,1219),(420,1232),(510,1227),(560,1262),(610,1312),(640,1370),(652,1420),(690,1450),(715,1495),(760,1525),(800,1580),(840,1595),(880,1580),(940,1530),(1020,1440),(1110,1355),(1210,1328)]
    m=P(b.shape,[[(x*1.02,y*1.02-1085) for x,y in O]+[(1300,900),(-20,900)]],1.); k=lege(leer(),np.dstack([b,m*255]),0,-120,1920/1216)
    w=cv2.GaussianBlur(np.clip((k[...,2]-k[...,0])/70,0,1),(0,0),40)[...,None]; k[...,:3]*=np.array([.66,.58,.52])*(1-np.clip(w*2.2,0,1))+np.array([.84,.90,.95])*np.clip(w*2.2,0,1)
    k=np.ascontiguousarray(np.clip(k,0,255).astype('u1'))
    for h in DORF: hauschen(k,*h)
    h=schneide(lies('handlang'),[[(20,340),(180,335),(270,300),(270,140),(330,140),(400,220),(530,0),(704,0),(704,500),(590,540),(380,585),(60,520),(20,460)]],50,[[(200,350),(300,310),(395,330),(420,560),(290,550),(190,520)]]); g=h[...,:3].mean(2,keepdims=True)
    h[...,:3]=(h[...,:3]*.75+g*.25)*.88; k=dreh(k.astype('f4'),h,(120.,410.),(1140.,800.),1.12,-66); schreib('riese',k,86)
def hexe():
    b=lies('hexe2')  # Hand und Kelle in einem Bild, 896 x 1024 entspricht im Spiel dem Ausschnitt 790 bis 1750
    h=schneide(b,[[(335,0),(700,0),(715,480),(745,560),(765,740),(860,725),(865,785),(760,808),(735,860),(640,880),(580,868),(578,822),(520,812),(268,908),(255,985),(120,1020),(30,960),(30,860),(150,815),(250,862),(486,800),(500,775),(560,650),(540,570),(480,450),(400,300),(340,170)]],30,
        [[(450,0),(662,0),(666,300),(684,440),(705,540),(712,600),(730,730),(720,815),(690,835),(620,860),(590,850),(588,800),(560,790),(600,640),(575,585),(520,480),(470,340),(435,150)],[(55,930),(90,870),(170,840),(240,870),(250,930),(200,985),(110,1000)],[(260,875),(500,800),(505,815),(265,892)]],True)
    schreib('ruehrer',lege(leer(),np.dstack([h[...,:3]*1.16,h[...,3:]]),790,0,960/896,1080/1024))
def uhrmacher():
    """Das ganze Bild steht als dunkles Medaillon vor der alten Wand, die Zeiger der Taschenuhr und das Werk darunter malt leben.ts"""
    b=lies('uhrmacher'); y,x=np.mgrid[:832,:832].astype('f4'); u=np.hypot(x-490,y-547); z=((u<37)&(b.max(2)<105)).astype('u1'); b=cv2.inpaint(b.astype('u1'),cv2.dilate(z,np.ones((5,5))),5,cv2.INPAINT_TELEA).astype('f4')
    r=np.hypot(x-416,y-416)/416; schreib('uhrmacher',np.dstack([b,255*np.clip((1.-r)/.13,0,1)**.8]))
    w=raum('uhr')[...,:3]; k=w.copy()
    zack=lambda i,n: n-abs(i%(2*n)-n); m=np.zeros((1080,1920),'f4'); q=w.copy()  # der alte Uhrmacher weicht gespiegelten Brettern vom Bildrand
    for i in range(320,1600):
        links=i<960; j=5+zack(i-320,135) if links else 1914-zack(1600-i,125); q[:,i]=w[:,j]; m[int(np.interp(i,[320,392,396,700,701,1219,1220,1360,1525,1529,1600],[430,395,232,230,0,0,230,222,222,385,430])):,i]=1
    fern=lambda z: cv2.GaussianBlur(z,(0,0),60); hell=np.interp(np.arange(1920),[0,330,560,1360,1590,1919],[0,1,1,1,1,0])[None,:,None]; ziel=np.interp(np.arange(1920),[330,1590],[w[60:85,330:400].mean(),w[60:85,1530:1590].mean()])[None,:,None]
    q*=np.clip(ziel/np.maximum(fern(q.mean(2))[...,None],4),.6,2.2)*hell*np.interp(np.arange(1080),[0,250,700],[.95,.9,.55])[:,None,None]+(1-hell); m=cv2.GaussianBlur(m,(0,0),9)[...,None]; k=w*(1-m)+q*m
    y=np.arange(1080)[:,None,None]; k*=1-np.clip((y-600)/110,0,1)*.97; schreib('uhr',k,84)
def ertrunkener():
    """mit Münzen auf den Augen (tief) und ohne (tief2), unter Wasser weich auslaufend. Die Fransen links und rechts treten zurück"""
    for quelle,ziel in(('ertrunkener','tief'),('ertrunkener_wach','tief2')):
        if not os.path.exists(V+quelle+'.png'): continue
        b=lies(quelle); H,W=b.shape[:2]; y,x=np.mgrid[:H,:W].astype('f4'); f=np.clip((b[...,1]-b[...,2]-45)/40,0,1); f=cv2.GaussianBlur(cv2.dilate(f,np.ones((9,9))),(0,0),4)[...,None]*np.clip((y-370)/60,0,1)[...,None]; b=b*(1-.80*f)
        gelb=P(b.shape,[[(770,590),(890,590),(890,800),(760,800)]],9)[...,None]; b=b*(1-.85*gelb); r=np.hypot((x-617)/1.05,y-440); a=255*np.clip((430-r)/150,0,1)
        schreib(ziel,lege(leer(),np.dstack([b,a]),960-617*1.18,520-440*1.18,1.18))
def grabhand():
    """dieselbe gemalte Hand kommt aus dem Grab und in den Beichtstuhl, dort verschwinden die modellierten Hände samt Ärmeln"""
    h=lies('grabhand'); H,W=h.shape[:2]; d=lambda L:[((x-1534)/466*W,y/607*H) for x,y in L]
    h=schneide(h,[d([(1534,620),(1534,440),(1548,360),(1560,205),(1582,198),(1600,215),(1602,330),(1612,150),(1640,130),(1655,150),(1660,115),(1688,98),(1706,130),(1704,320),(1720,320),(1722,140),(1748,122),(1772,140),(1776,300),(1772,372),(1800,440),(1880,412),(1905,380),(1970,364),(2000,372),(2000,415),(1930,450),(1890,490),(1840,560),(1800,620)])],58,[d([(1560,390),(1770,390),(1790,460),(1860,450),(1830,520),(1780,607),(1540,607)]),d([(1945,385),(1985,375),(1996,395),(1960,418)])])
    schreib('hand',cv2.resize(h,(W*560//H,560),interpolation=cv2.INTER_AREA))
    r=raum('gitter'); e=lambda L:[((x-455)*1.781,y*1.781) for x,y in L]; r[...,3]*=1-P(r.shape,[[(26,165),(60,158),(108,203),(145,206),(158,215),(158,300),(104,337),(84,326),(26,240)],[(132,398),(196,349),(427,648),(364,702)],[(1802,184),(1830,158),(1900,172),(1918,275),(1805,332),(1756,295),(1766,232)],[(1710,340),(1777,389),(1588,725),(1517,674)]]+[e(L) for L in ([(733,398),(816,398),(816,480),(806,490),(834,580),(818,580),(818,560),(790,560),(790,578),(755,495)],[(1178,472),(1266,472),(1266,532),(1216,581),(1168,581),(1168,562)])],1.); schreib('gitter',r,86)
def pfote():
    """aus den Flämmchen an den Zehen werden helle Krallen"""
    b=lies('pfote'); y=np.arange(b.shape[0])[:,None]; k=P(b.shape,[[(104,132),(108,66),(118,42),(132,70),(136,132)],[(218,84),(224,8),(236,-6),(248,20),(250,84)],[(330,96),(334,36),(346,10),(356,50),(358,96)],[(442,140),(448,86),(468,56),(474,80),(468,140)]],2)[...,None]; g=b.mean(2,keepdims=True); kr=np.concatenate([g*.62,g*.74,g*.84],2); b=b*(1-k)+kr*k
    h=schneide(b,[[(60,130),(104,118),(112,40),(126,40),(140,118),(178,130),(182,76),(216,62),(226,-4),(246,-4),(250,66),(280,90),(296,130),(300,96),(330,80),(342,8),(356,14),(360,80),(404,108),(412,150),(446,128),(456,62),(472,58),(472,128),(508,160),(510,320),(488,500),(478,640),(494,820),(460,960),(400,1024),(140,1024),(108,850),(104,480),(64,320)]],58,[[(90,150),(490,160),(470,480),(470,900),(380,1024),(150,1024),(120,480)]]); h[...,:3]*=.8; schreib('pfote',cv2.resize(h[:760],(288,380),interpolation=cv2.INTER_AREA))
def augen():
    """vier Augäpfel ohne Iris, darunter ihre Iris: das Spiel rollt sie einzeln (malauge() in leben.ts)"""
    b=lies('augen'); o=np.zeros((512,1024,4),'f4'); y,x=np.mgrid[:512,:512]; r=np.hypot(x-255.5,y-255.5)
    for i in range(4):
        q=b[i//2*512:i//2*512+512,i%2*512:i%2*512+512]; m=((r<100)*255).astype('u1'); w=q.copy()
        ring=(r>=102)&(r<150); an=np.arctan2(y-255.5,x-255.5); rr=np.clip(204-r*.98,102,204); w[r<102]=cv2.remap(q,(255.5+rr*np.cos(an)).astype('f4'),(255.5+rr*np.sin(an)).astype('f4'),cv2.INTER_LINEAR)[r<102]; w[r<112]=cv2.GaussianBlur(w,(0,0),3)[r<112]
        o[:256,i*256:i*256+256]=cv2.resize(np.dstack([w,255*np.clip(199-r,0,1)]),(256,256),interpolation=cv2.INTER_AREA)
        z=q[156:356,156:356]; rz=r[156:356,156:356]; o[256:,i*256:i*256+256]=cv2.resize(np.dstack([z,255*np.clip((97-rz)/4,0,1)]),(256,256),interpolation=cv2.INTER_CUBIC)
    schreib('augen',o)
def zettel():
    b=lies('zettel'); q=cv2.imread(V+'raeume/alt/zettel.webp',-1).astype('f4'); b=cv2.resize(b,(580,896),interpolation=cv2.INTER_AREA); b=np.pad(b,((0,4),(0,0),(0,0)),'edge'); g=cv2.GaussianBlur(b,(0,0),26); m=cv2.GaussianBlur((np.mgrid[:900,:580][0]>420).astype('f4'),(0,0),30)[...,None]; b=b+(g-b)*.62*m; schreib('zettel',np.dstack([np.clip(b*1.12,0,255),q[...,3]]))
def spielkarte(): schreib('spielkarte',cv2.resize(lies('spielkarte')[10:1078,10:694],(480,740),interpolation=cv2.INTER_AREA)*.9,88)
ALT={'wand':[(.39,.05,.62,.27)],'grab':[(.92,.24,1.02,.8)],'zutat':[(.84,.47,1.02,.62)]}  # Stellen, die aus dem alten Raum stehen bleiben (Anteile links, oben, rechts, unten)
def raeume(*namen):
    """Räume, vom Bildmodell im selben Aufbau übermalt (Vorlagen raeume/alt, Ergebnis raeume/neu, Rauschen .45 bis .5). Alles bleibt an seinem Ort, Flammen und Lichter passen weiter. Wo der Himmel frei ist, wird die Deckung aus dem gemalten Bild neu gerechnet"""
    for n in namen or sorted(f[:-4] for f in os.listdir(V+'raeume/neu')):
        a=cv2.imread(V+'raeume/alt/'+n+'.webp',-1).astype('f4'); b=cv2.imread(V+'raeume/neu/'+n+'.png').astype('f4'); H,W=a.shape[:2]; b=cv2.resize(b,(W,H),interpolation=cv2.INTER_LANCZOS4); b+=.55*(b-cv2.GaussianBlur(b,(0,0),1.6))
        alt=a[...,:3]*(a[...,3:]/255 if a.shape[2]==4 else 1); da=(a[...,3]>200 if a.shape[2]==4 else np.ones((H,W),bool)); F=.75*np.clip((alt[da].mean(0)+1)/(np.clip(b,0,255)[da].mean(0)+1),.7,1.6)+.25; b*=F  # Helligkeit und Farbe wie im alten Raum
        if n=='grab':  # der Name im Stein bleibt scharf: gemalte Buchstaben füllen, alte Vertiefung einsetzen, ebenso die Schilder der anderen Helden
            o=(slice(108,378),slice(461,1459))
            def tief(p):
                g=p[...,:3].max(2); m=cv2.connectedComponentsWithStats((g<46).astype('u1')); gut=np.isin(m[1],[k for k in range(1,m[0]) if m[2][k][4]>450]); return np.clip((46-g)/22,0,1)*cv2.GaussianBlur(cv2.dilate(gut.astype('f4'),np.ones((5,5))),(0,0),1)
            t=tief(a[o]); q=cv2.inpaint(np.clip(b[o],0,255).astype('u1'),cv2.dilate((t>.1).astype('u1'),np.ones((13,13))),7,cv2.INPAINT_TELEA).astype('f4')
            korn=b[int(.42*H):int(.42*H)+270,461:1459]; f=cv2.GaussianBlur(cv2.dilate((t>.1).astype('f4'),np.ones((13,13))),(0,0),4)[...,None]; q+=f*(korn-cv2.GaussianBlur(korn,(0,0),14))
            b[o]=q*(1-t[...,None])+a[o][...,:3]*t[...,None]
            for h in ('grab','russ','schneider'):
                p=cv2.imread(V+'raeume/alt/stein_'+h+'.webp',-1).astype('f4'); u=tief(p)[...,None]; schreib('stein_'+h,np.dstack([np.clip(q*(1-u)+p[...,:3]*u,0,255),p[...,3]]),88)
        for x0,y0,x1,y1 in ALT.get(n,[]):
            m=np.zeros((H,W),'f4'); m[int(y0*H):int(y1*H),int(x0*W):min(W,int(x1*W))]=1; m=cv2.GaussianBlur(m,(0,0),22,borderType=cv2.BORDER_REPLICATE)[...,None]; b=b*(1-m)+alt*m
        if a.shape[2]==4:
            k=a[...,3]/255; fest=cv2.erode(cv2.morphologyEx(k,cv2.MORPH_OPEN,np.ones((13,13))),np.ones((5,5))); weit=cv2.GaussianBlur(cv2.dilate(k,np.ones((9,9))),(0,0),2); g=cv2.GaussianBlur(b,(0,0),41); hell=np.clip((np.abs(b-np.array([16,20,20])).max(2)-14)/20,0,1); k=np.clip(np.maximum(fest,weit*np.maximum(hell,k*.55)),0,1); b=np.dstack([np.clip(b,0,255),255*k])
        if n=='zutat':  # statt des Puppenarms die gemalte Hand, die auch im Grab und im Beichtstuhl vorkommt
            y=np.arange(H)[:,None]; b[:,int(.8*W):,3]*=np.clip((y-.472*H)/16,0,1); h=cv2.imread(ZIEL+'hand.webp',-1).astype('f4'); h[...,3]*=np.clip((540-np.arange(h.shape[0])[:,None])/170,0,1); h[...,:3]*=[.62,.95,1.0]; b=lege(b,h,1612,14,.58)
        schreib(n,b,86)
def orte(*namen):
    """Ganze Orte (Vorlagen orte/<name>.png, 1344 x 768, gemalt nach groben Farbskizzen aus skizzen.py): nur vergrößern und schärfen. Zahl: wie hell"""
    ORTE={'galgenberg':.92,'schacht':1.1,'uhr':1.15,'fuchs':1.2,'wald':.8,'bankett':1.05,'gasse':1.,'decke':1.,'reiter':.95,'kessel':1.,'leder':.9}
    for n in namen or ORTE:
        b=cv2.imread(V+'orte/'+n+'.png').astype('f4'); b=cv2.resize(b,(1920,1097),interpolation=cv2.INTER_LANCZOS4)[8:1088]; b+=.6*(b-cv2.GaussianBlur(b,(0,0),1.6)); schreib(n,b*ORTE[n],86)
def wagen(quelle=ZIEL+'kutscher.webp'):
    """Totenkarren ohne die alten Bäume und losen Reste: nur Wagen, Rad, Laternen und Boden bleiben, Lücken im Kasten werden dunkel gefüllt"""
    a=cv2.imread(quelle,-1).astype('f4'); m=np.zeros(a.shape[:2],'u1')
    for p in ([(236,662),(1012,662),(1018,722),(970,726),(966,930),(236,930)],[(290,560),(368,560),(372,672),(290,672)],[(818,512),(950,512),(950,690),(818,690)],[(0,915),(1920,915),(1920,1080),(0,1080)]): cv2.fillPoly(m,[np.int32(p)],255)
    cv2.ellipse(m,(1000,925),(118,192),6,0,360,255,-1); m[925:985,1370:1920]=0; w=cv2.GaussianBlur(m,(0,0),1.5)/255.; a[...,3]*=w
    voll=np.zeros_like(m); cv2.fillPoly(voll,[np.int32([(292,706),(962,706),(962,985),(262,985)])],255); v=cv2.GaussianBlur(voll,(0,0),2)/255.; k=a[...,3]/255; n=np.maximum(k,v); a[...,:3]=(a[...,:3]*k[...,None]+np.array([6,8,12])*(n-k)[...,None])/np.maximum(n,.01)[...,None]; a[...,3]=255*n; schreib('kutscher',a,88)
def riese(quelle=ZIEL+'riese.webp'):
    """Nur das schlafende Kind: Hügel und Häuser gehören zur gemalten Decke dahinter (Ort decke)"""
    a=cv2.imread(quelle,-1).astype('f4'); M=np.zeros((2160,3840),'u1')
    P=[(60,0),(85,135),(105,235),(150,320),(165,370),(240,420),(290,465),(350,490),(450,475),(520,458),(600,440),(645,440),(690,560),(690,600),(1730,600),(1702,537),(1600,548),(1540,515),(1460,512),(1400,476),(1357,477),(1372,452),(1441,388),(1443,360),(1425,352),(1395,357),(1325,404),(1285,425),(1240,412),(1212,388),(1197,360),(1172,285),(1135,218),(1105,201),(1096,215),(1098,250),(1142,362),(1130,362),(1098,300),(1068,225),(1072,195),(1090,140),(1086,90),(1062,0),(1062,-500),(60,-500)]
    for p,f in ((P,255),([(975,388),(988,420),(998,490),(965,522),(956,440)],0)): cv2.fillPoly(M,[np.int32([((x+50)*2,(y+500)*2) for x,y in p])],f)
    a[...,3]*=cv2.resize(cv2.GaussianBlur(M,(0,0),2.4),(1920,1080),interpolation=cv2.INTER_AREA)/255.; schreib('riese',a,88)
def kerze():
    """Letzte Kerze: Halle aus geschmolzenem Wachs (orte/wachshalle), davor die große Kerze und die kleinen Kerzen aus dem ersten gemalten Bild (orte/kerze_vorn)"""
    b=cv2.imread(V+'orte/wachshalle.png').astype('f4'); b=cv2.resize(b,(1920,1097),interpolation=cv2.INTER_LANCZOS4)[8:1088]; b+=.6*(b-cv2.GaussianBlur(b,(0,0),1.6)); a=cv2.imread(V+'orte/kerze_vorn.webp').astype('f4'); y,x=np.mgrid[:1080,:1920].astype('f4')
    boden=np.clip(1.35-((x-960)/470)**2-((y-1010)/150)**2,0,1); boden=cv2.GaussianBlur(np.clip(boden,0,1),(0,0),14); g=((abs(x-957)<110)&(y>180)&(y<1000)).astype('f4'); g[:,:]=np.maximum(g,(abs(x-966)<9)*(y>124)*(y<200)); g*=(a.max(2)>40); g=cv2.GaussianBlur(cv2.morphologyEx(g,cv2.MORPH_CLOSE,np.ones((9,9))),(0,0),1.3)
    k=np.maximum(boden,g)[...,None]; b=b*(1-k)+a*k
    # fünf kleine Kerzen (Umriss, Docht) stehen vielfach im Wachs, je Antwort eine Gruppe (x, y am Boden, Größe). Die ausgegebenen Dochte gehören nach leben.ts
    K=[([(164,708),(170,695),(190,686),(212,684),(235,690),(252,702),(250,712),(246,735),(249,805),(254,830),(240,840),(190,845),(164,838)],(207,700)),([(322,815),(345,800),(372,800),(398,815),(416,825),(417,840),(410,935),(390,955),(326,955)],(374,812)),([(1299,670),(1325,655),(1352,648),(1374,665),(1374,740),(1370,775),(1345,795),(1300,803),(1298,700)],(1338,672)),([(1520,790),(1535,778),(1575,773),(1611,790),(1613,830),(1612,900),(1620,912),(1590,922),(1540,920),(1532,890),(1522,810)],(1565,792)),([(1702,940),(1712,925),(1735,908),(1785,910),(1805,920),(1805,960),(1800,1035),(1780,1050),(1740,1064),(1700,1055)],(1760,915))]
    G=[[(60,700,.7),(150,732,.85),(262,700,.6),(350,738,.7),(455,700,.5),(560,745,.6),(640,850,.9),(745,800,.65),(690,985,1.1),(46,1040,1.25),(560,1056,1.2)],[(1350,690,.5),(1440,712,.62),(1560,745,.8),(1690,722,.7),(1810,752,.95),(1888,700,.7),(1270,742,.6),(1190,700,.42)],[(1230,850,.8),(1340,915,1.),(1465,985,1.05),(1640,1000,1.15),(1790,1040,1.25),(1892,950,1.),(1240,1010,1.15),(1560,1066,1.2)]]
    a=cv2.inpaint(a.astype('u1'),cv2.dilate((a.min(2)>120).astype('u1')*(y>500).astype('u1'),np.ones((5,5))),4,cv2.INPAINT_TELEA).astype('f4'); D=[[],[],[]]
    for Y,X,z,gr,nr in sorted((Y,X,z,gr,nr) for gr,L in enumerate(G) for nr,(X,Y,z) in enumerate(L)):
        P,do=K[(nr*2+gr)%5]; P=np.float32(P); x0,y0=P.min(0); x1,y1=P.max(0); mx=(x0+x1)/2; sp=1 if nr%2 else -1; M=np.float32([[z*sp,0,X-mx*z*sp],[0,z*(.8+.13*(nr*7%5)),Y-y1*z*(.8+.13*(nr*7%5))]])
        m=np.zeros((1080,1920),'f4'); cv2.fillPoly(m,[np.int32(P)],1.); m=cv2.warpAffine(cv2.GaussianBlur(m,(0,0),1.3),M,(1920,1080),flags=cv2.INTER_AREA); q=cv2.warpAffine(a,M,(1920,1080),flags=cv2.INTER_AREA); s_=np.exp(-((x-X)/(75*z))**2-((y-Y)/(17*z))**2)[...,None]; b*=1-.75*s_
        fuss=np.clip((Y-y)/(20*z),0,1)*.5+.5; b=b*(1-m[...,None])+q*(1.25*fuss*m)[...,None]; w=M@np.float32([do[0],do[1],1]); D[gr].append([int(w[0]),int(w[1]),int(15+13*z)])
    schreib('kerze',b,88); print(D)
def klingen():
    """Die drei Schwerter des Ritters (orte/klingen.png), einzeln freigestellt. Die Mitte der Klinge liegt ruhiger und dunkler, dort steht die Antwort"""
    a=cv2.imread(V+'orte/klingen.png').astype('f4')
    for i in range(3):
        q=a[256*i:256*i+256]; d=(cv2.GaussianBlur(q,(0,0),1).max(2)>34).astype('u1'); n,l,st,_=cv2.connectedComponentsWithStats(d); m=(l==1+np.argmax(st[1:,4])).astype('u1'); c,_=cv2.findContours(cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((7,7))),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); m=np.zeros_like(m); cv2.drawContours(m,c,-1,1,-1)
        y,x=np.mgrid[:256,:1344].astype('f4'); t=np.clip((x-262)/30,0,1)*np.clip((1190-x)/160,0,1)*np.exp(-((y-128)/70)**4); q=q*(1-t[...,None])+(cv2.GaussianBlur(q,(0,0),1.2)*.34)*t[...,None]
        schreib('klinge%d'%i,np.dstack([q,255*cv2.GaussianBlur(cv2.erode(m,np.ones((3,3))).astype('f4'),(0,0),1)]),88)
def kinderzimmer():
    """Leere Wiege: bemalte Schränke voller Vögel (orte/wand.png), davor das Mobile aus dem ersten Bild"""
    b=cv2.imread(V+'orte/wand.png').astype('f4'); b=cv2.resize(b,(1920,1097),interpolation=cv2.INTER_LANCZOS4)[8:1088]; b+=.6*(b-cv2.GaussianBlur(b,(0,0),1.6)); a=cv2.imread(V+'orte/wand_mobile.webp').astype('f4'); m=np.zeros((1080,1920),'f4'); r=a[60:250,770:1080]
    m[60:250,770:1080]=((r[...,2]>120)&(r[...,2]-r[...,0]>16)); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5))); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3)))
    for x,y in ((805,138),(883,170),(960,138),(1040,178)): m[0:y,x-1:x+1]=.8; a[0:y,x-1:x+1]=(150,150,140)
    sch=cv2.GaussianBlur(np.roll(m,(14,16),(0,1)),(0,0),7)[...,None]; m=cv2.GaussianBlur(m,(0,0),.8)[...,None]; b=b*(1-.55*np.clip(sch,0,1)); schreib('wand',(b*(1-m)+a*m)*1.15,88)
def grab():
    """Grabstein mit Relief: unter der Schrift liegt es ruhiger und dunkler"""
    b=cv2.imread(V+'orte/grab.png').astype('f4'); b=cv2.resize(b,(1920,1097),interpolation=cv2.INTER_LANCZOS4)[8:1088]; b+=.6*(b-cv2.GaussianBlur(b,(0,0),1.6)); y,x=np.mgrid[:1080,:1920].astype('f4'); m=np.exp(-(((x-960)/430)**4+((y-640)/310)**4))[...,None]
    schreib('grab',b*(1-m)+(cv2.GaussianBlur(b,(0,0),2)*.55+cv2.GaussianBlur(b,(0,0),40)*.18)*m,88)
def gitter():
    """Beichtstuhl: geschnitzte Wand mit drei Spitzbögen. Durchsichtig sind die Bögen und die dunklen Löcher im Laubwerk"""
    b=cv2.imread(V+'orte/gitter.png').astype('f4'); b=cv2.resize(b,(1920,1097),interpolation=cv2.INTER_LANCZOS4)[8:1088]; b+=.6*(b-cv2.GaussianBlur(b,(0,0),1.6)); y=np.mgrid[:1080,:1920][0]
    d=(cv2.GaussianBlur(b,(0,0),1.2).max(2)<44)&(y<880); n,l,s,_=cv2.connectedComponentsWithStats(d.astype('u1')); d=np.isin(l,[i for i in range(1,n) if s[i,4]>900]); d=cv2.morphologyEx(d.astype('u1'),cv2.MORPH_CLOSE,np.ones((9,9)))
    schreib('gitter',np.dstack([b*1.25,255*(1-cv2.GaussianBlur(d.astype('f4'),(0,0),1.6))]),88)
def amme(): schreib('amme',schneide(lies('amme'),[[(130,140),(300,10),(560,20),(810,110),(600,430),(832,600),(832,1088),(100,1088),(280,680),(130,480)]],26,[[(180,160),(520,120),(530,480),(700,640),(832,900),(832,1088),(160,1088),(300,680),(180,480)]]))
def haende():
    """Die zwei Hände um die letzte Kerze, vor Schwarz gemalt; was dunkel ist und am Rand hängt, fällt weg"""
    for n in 'lr':
        b=lies('hand'+n); g=cv2.GaussianBlur(b.max(2),(0,0),1.5); H,W=g.shape; m=cv2.connectedComponents((g<30).astype('u1'),connectivity=4)[1]; rand=np.unique(np.concatenate([m[0],m[:700,0],m[:700,-1]])); weg=np.isin(m,rand[rand>0])
        a=cv2.GaussianBlur(cv2.morphologyEx((~weg).astype('u1'),cv2.MORPH_OPEN,np.ones((9,9))).astype('f4'),(0,0),1.6); schreib('hand'+n,np.dstack([b*1.1,255*a]),88)
def markt():
    """vier Schatten vor leuchtendem Nebel (768 x 1024, gemalt nach einfachen Umrissen), je 480 Punkte breit, darunter das nasse Pflaster"""
    b=cv2.resize(lies('markt'),(1920,1080),interpolation=cv2.INTER_CUBIC); b[:700]=0
    for i in range(4):
        q=lies(f'schatten{i}')
        if i==3: cv2.ellipse(q,(286,468),(22,14),-10,0,360,(6,8,5),-1,cv2.LINE_AA)  # keine Augen auf dem Markt
        q=cv2.resize(q,(510,680),interpolation=cv2.INTER_AREA)[:,15:495]; b[60:740,i*480:i*480+480]=q
    schreib('markt',b,88)
if __name__=='__main__':
    globals()[sys.argv[1]](*sys.argv[2:]) if sys.argv[1] in ('raeume','orte') else [globals()[n]() for n in sys.argv[1:]]
