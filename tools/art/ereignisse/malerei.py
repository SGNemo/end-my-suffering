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
def neu(n,*mehr):
    """Figuren des Auftraggebers (Lieferung 27.12.): Bild und zwei Umrisse aus freistellen.py, der Deckung nach vereint, `mehr` sind Flächen, die trotzdem dazugehören, in Punkten bei 2000 Höhe (Kind: 2000 Breite)"""
    b=cv2.imread(V+f'neu-27-12/ereignis_{n}.jpg').astype('f4'); f=lambda w: cv2.imread(V+f'neu-27-12/m_{n}_{w}.png',0) if os.path.exists(V+f'neu-27-12/m_{n}_{w}.png') else None; m,i=f('b'),f('i'); k=b.shape[0 if n!='kind' else 1]/2000
    m=i if m is None else m if i is None else np.maximum(m,i) if n=='ritter' else np.maximum(m,np.minimum(i,cv2.GaussianBlur(cv2.dilate((m>128).astype('u1')*255,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(45,45))),(0,0),8))); m=np.clip((m/255.-.08)/.84,0,1).astype('f4')  # feine Strähnen nur dicht an der Figur
    if mehr: m=np.maximum(m,P(b.shape,[[(x*k,y*k) for x,y in L] for L in mehr],1.5))
    return np.dstack([b,m*255])
klein=lambda b,w,h: (lambda z: np.dstack([z[...,:3]/np.maximum(z[...,3:]/255,1e-3),z[...,3]]))(cv2.resize(np.dstack([b[...,:3]*b[...,3:]/255,b[...,3]]),(w,h),interpolation=cv2.INTER_AREA))
def ritter():
    b=neu('ritter',[(240,1060),(300,1100),(330,1500),(330,1700),(210,1720),(130,1590),(170,1400)],[(470,1420),(600,1200),(900,1100),(1080,1200),(1190,1560),(1290,1660),(1240,1780),(900,1790),(700,1800),(480,1650)]); W=b.shape[1]; x=np.arange(W)[None]/W; b[...,3]*=np.clip(np.minimum(x,1-x)/.05,0,1); schreib('ritter',klein(b,1152,1536),86)  # der Umhang läuft am Bildrand weich aus
def rabe(): schreib('rabe',schneide(lies('rabe'),[[(0,420),(170,200),(260,80),(520,110),(560,440),(832,720),(832,1088),(330,1088),(290,930),(240,800),(150,650),(0,480)]],40,[[(330,130),(470,150),(450,312),(280,290)],[(230,340),(460,340),(520,520),(740,760),(832,980),(832,1088),(390,1088),(300,930),(245,800),(230,650)]]))
def fuchs():
    schreib('fuchsmann',schneide(lies('fuchs'),[[(100,0),(730,0),(780,380),(700,600),(832,760),(832,1088),(20,1088),(80,600),(40,420)]],44,[[(150,300),(680,300),(600,560),(790,760),(800,1088),(60,1088),(120,680),(230,560)]],True)); r=raum('fuchs')
    schreib('fuchs',r[...,:3],84)
def kutscher(): schreib('kutschmann',klein(neu('kutscher',[(366,262),(380,285),(385,325),(440,325),(438,292),(458,262),(444,262),(425,284),(400,284),(384,262)]),1024,1365)[:1050],88)
def kutschraum():
    """Karren und Hut aus dem alten Raum, danach immer wagen()"""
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
def kind():
    """Das Kind in seiner Flickendecke, vor der gemalten Landschaft (Ort decke). Der steile Hügel hinter seiner Hand fällt weg, die vorderen Falten laufen nach rechts gespiegelt weiter, das Dorf bleibt frei"""
    b=neu('kind',[(0,640),(90,650),(160,700),(300,900),(700,1150),(1060,1100),(1100,900),(1180,740),(1290,790),(1370,890),(1410,995),(1440,985),(1600,935),(1770,958),(1870,915),(2000,895),(2000,1510),(0,1510)]); H,W=b.shape[:2]
    y,x=np.mgrid[:H,:W].astype('f4')*2000/W; kante=cv2.GaussianBlur(np.interp(np.arange(W)*2000/W,[0,1420,1440,1600,1770,1870,2000],[0,0,985,935,958,915,895])[None].astype('f4'),(0,0),9); b[...,3]*=np.clip((y-kante)/4+.5,0,1)
    z=lege(leer(),b,0,-140,1600/W).astype('f4'); Y,X=np.mgrid[:1080,:1920].astype('f4'); d=np.maximum(X-1594,0); z=cv2.remap(z,np.where(d>0,1594-d*.5,X),np.minimum(Y+34*np.sin(d/105)*np.clip(d/60,0,1),1055),cv2.INTER_CUBIC)
    g=z[...,:3].mean(2,keepdims=True); d=np.clip((X-1230)/250,0,1)[...,None]*.45; z[...,:3]=z[...,:3]*(1-d)+(g*np.array([1.25,.86,1.0]))*d; schreib('riese',z,86)
def hexe():
    b=lies('hexe2')  # Hand und Kelle in einem Bild, 896 x 1024 entspricht im Spiel dem Ausschnitt 790 bis 1750
    h=schneide(b,[[(335,0),(700,0),(715,480),(745,560),(765,740),(860,725),(865,785),(760,808),(735,860),(640,880),(580,868),(578,822),(520,812),(268,908),(255,985),(120,1020),(30,960),(30,860),(150,815),(250,862),(486,800),(500,775),(560,650),(540,570),(480,450),(400,300),(340,170)]],30,
        [[(450,0),(662,0),(666,300),(684,440),(705,540),(712,600),(730,730),(720,815),(690,835),(620,860),(590,850),(588,800),(560,790),(600,640),(575,585),(520,480),(470,340),(435,150)],[(55,930),(90,870),(170,840),(240,870),(250,930),(200,985),(110,1000)],[(260,875),(500,800),(505,815),(265,892)]],True)
    schreib('ruehrer',lege(leer(),np.dstack([h[...,:3]*1.16,h[...,3:]]),790,0,960/896,1080/1024))
def uhrmacher():
    """Die gemalten Zeiger weichen, das Spiel malt eigene (leben.ts); die kleinen Räder im Zifferblatt dreht der Shader"""
    b=neu('uhrmacher'); z=np.zeros(b.shape[:2],'u1'); f=lambda L,w: cv2.line(z,*[(round(1050+x/2.5),round(1440+y/2.5)) for x,y in L],255,w)
    f([(435,408),(560,282)],12); f([(560,282),(592,254)],5); f([(435,408),(330,355)],12); f([(330,355),(272,327)],6); cv2.circle(z,(1224,1603),12,255,-1); cv2.circle(z,(1261,1563),11,255,-1); cv2.circle(z,(1183,1583),11,255,-1)
    b[...,:3]=cv2.inpaint(b[...,:3].astype('u1'),z,5,cv2.INPAINT_TELEA); schreib('uhrmacher',klein(b,1366,1366),88)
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
def wegrand():
    """Totenkarren, einmal nach wagen(): Der Boden rechts hatte ein eckiges Loch (dort lagen lose Reste). Der Wegrand links davon läuft gespiegelt weiter"""
    a=cv2.imread(ZIEL+'kutscher.webp',-1).astype('f4'); a[...,:3]*=a[...,3:]/255; b=a.copy(); L,R0,O,U=1110,1350,900,996; n=R0-L; x=np.arange(R0,1920); k=(x-R0)%(2*n); q=np.where(k<n,R0-1-k,L+k-n)
    v=np.clip((U-np.arange(O,U))/14.,0,1)[:,None,None]; u=np.clip((x-R0)/20.,0,1)[None,:,None]; b[O:U,x]=a[O:U,x]*(1-v*u)+a[O:U][:,q]*v*u; b[...,:3]*=255/np.maximum(b[...,3:],1); schreib('kutscher',b,88)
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
DEZ={'esel':('esel',760),'baer':('baer',880),'holle':('holle',900),'kegel':('kegel',960),'sarg':('sarg',800),'spinnerinnen':('spinnerinnen_2',860)}
def dezember(*namen):
    """Die sechs Ereignisse vom 28.12.: Figuren des Auftraggebers (Umrisse mit `freistellen.py b`), seine Orte und die Dinge, auf denen die Antworten stehen.
    Dinge: grobe Skizzen in `neu-28-12/props.py`, übermalt vom eigenen Bildmodell, freigestellt über ihren schwarzen Grund. Namen: esel, esel_ort, esel_brett, ..."""
    Q='/mnt/project-files/gemini-paket/ereignisse-28-12/'; W=V+'neu-28-12/'; alle=not namen; will=lambda n: alle or n in namen
    weg=lambda b,m: np.dstack([b,np.clip(m,0,1)*255])
    for n,(datei,H) in DEZ.items():
        if will(n):
            b=cv2.imread(Q+f'ereignis_{datei}.jpg').astype('f4'); m=cv2.imread(W+f'm_{n}_b.png',-1); m=m if m.ndim==2 else m[...,-1]; m=np.clip((cv2.resize(m,b.shape[1::-1]).astype('f4')/255-.06)/.88,0,1)
            y,x=np.where(m>.3); y0,x0=max(y.min()-14,0),max(x.min()-14,0); b,m=b[y0:y.max()+14,x0:x.max()+14],m[y0:y.max()+14,x0:x.max()+14]
            if n=='esel': k,l,st,_=cv2.connectedComponentsWithStats((m>.1).astype('u1')); m=m*cv2.dilate((l==1+st[1:,4].argmax()).astype('u1'),np.ones((9,9)))  # ein verlorener Zahn in der Luft
            schreib(n,klein(weg(b,m),round(m.shape[1]*H/m.shape[0]/8)*8,H),86)
        if will(n+'_ort'):
            b=cv2.imread(Q+f'ort_{n}.jpg').astype('f4')
            if n=='spinnerinnen': b=b[395:1475,768:2688]  # der Mond steht hinter dem Kopf der mittleren
            else:
                k=max(1920/b.shape[1],1080/b.shape[0]); b=cv2.resize(b,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); y,x=(b.shape[0]-1080)//2,(b.shape[1]-1920)//2; b=b[y:y+1080,x:x+1920]
            if n=='kegel':  # ohne die gemalten Knochen, die stellt das Spiel einzeln auf
                h=cv2.resize(cv2.imread(W+'halle.png').astype('f4'),(576,576),interpolation=cv2.INTER_AREA); m=np.zeros((576,576),'f4'); m[276:424,186:418]=1; m=cv2.GaussianBlur(m,(0,0),5)[...,None]; b[280:856,880:1456]=b[280:856,880:1456]*(1-m)+h*m
            schreib(n+'_ort',b,84)
    def ding(n,w,h,ziel,schwelle=20,fuell=True):
        b=cv2.imread(W+n+'.png').astype('f4'); m=(cv2.GaussianBlur(b.max(2),(0,0),1.4)>schwelle).astype('u1'); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9))); C=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]; c=max(C,key=cv2.contourArea); a=np.zeros(m.shape,'f4'); cv2.drawContours(a,[c],-1,1.,-1); a*=m if n=='laken' else 1; a[:cv2.boundingRect(c)[1]+int(.095*b.shape[0])]*=(m if n=='tafel' else 1+0*m)[:cv2.boundingRect(c)[1]+int(.095*b.shape[0])]; a=cv2.GaussianBlur(cv2.erode(a,np.ones((3,3))),(0,0),1.1); x,y,bw,bh=cv2.boundingRect(c); s=np.s_[y:y+bh,x:x+bw]; b,a=b[s],a[s]
        if n=='laken': f=b.min(2)[...,None]>112; r=cv2.GaussianBlur(np.where(f,b,200.),(0,0),90); b=np.where(f,np.clip(b+.78*(r-cv2.GaussianBlur(b,(0,0),9))+14,0,250),b)  # Falten nur angedeutet, sonst liest man die Schrift nicht
        if n=='seife': H,B=a.shape; yy,xx=np.mgrid[:H,:B]; i=np.clip(np.minimum(np.minimum(xx,B-xx)-.10*B,np.minimum(yy,H-yy)-.12*H)/40,0,1)[...,None]; b=b*(1-.62*i)+.62*i*cv2.GaussianBlur(b,(0,0),38)  # in der Mitte steht Schrift
        if n=='glas':  # nur der Rahmen ist gemalt, das Glas darin ist dunkel und spiegelt schräg
            H,B=a.shape; yy,xx=np.mgrid[:H,:B].astype('f4'); i=np.minimum((B/2-np.abs(xx-B/2))-(.075*B-0*yy)*1.-np.abs(yy-H/2)*.0,(H/2-np.abs(yy-H/2))-.09*H); i=np.minimum(i,(B/2-np.abs(xx-B/2))-np.abs(yy-H/2)*.42-.028*B); g=np.clip(i/5,0,1)[...,None]; u=(xx+yy*.55)/B; r=sum(k*np.exp(-((u-o)/w_)**2) for o,w_,k in((.26,.030,1.),(.34,.010,.7),(.72,.045,.8),(.83,.008,.6))); gl=np.dstack([58+74*r+16*(1-yy/H),36+52*r+10*(1-yy/H),20+34*r]); gl*=1-.5*np.exp(-i/9)[...,None]; b=b*(1-g)+gl*g; a=a*(1-.14*g[...,0])
        schreib(ziel,klein(weg(b,a),w,h),86)
    for n,w,h,z in (('brett',744,234,'esel_brett'),('laken',560,620,'holle_laken'),('seife',620,280,'baer_seife'),('tafel',600,1058,'kegel_tafel'),('glas',680,260,'sarg_glas'),('schaedel',320,320,'kegel_schaedel'),('apfel',200,230,'sarg_apfel')):
        if will(z): ding(n,w,h,z,{'apfel':13,'laken':70}.get(n,20))
    if will('kegel_knochen'): schreib('kegel_knochen',cv2.imread(W+'kegel_knochen.png',-1).astype('f4'),90)
if __name__=='__main__':
    globals()[sys.argv[1]](*sys.argv[2:]) if sys.argv[1] in ('raeume','orte','dezember') else [globals()[n]() for n in sys.argv[1:]]
