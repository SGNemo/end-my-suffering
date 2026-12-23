import sys, kunst
from kunst import *
BL=(1,.06,.04); GO=(1,.66,.16); TE=(.15,1,.92); GR=(.32,1,.34); VI=(.62,.22,1); FE=(1,.4,.08); PI=(1,.22,.6); WE=(.72,.84,1); BU=(.4,.6,1); BE=(1,.82,.6)
VP=((.93,.8,1),(.55,.14,1),(.14,.02,.4)); GP=((.95,1,.8),(.25,.9,.25),(.02,.3,.06)); WP=((1,1,1),(.5,.65,1),(.06,.1,.3)); PP=((1,.92,.97),(1,.2,.55),(.4,.02,.2)); TP=((.9,1,1),(.1,.9,.85),(.01,.25,.3)); BP=((1,.8,.7),(1,.08,.05),(.35,.01,.01))
def w(f,t): return tuple(a*t+(1-t) for a in f)
def D(im,n,g,wi,x,y,f,kk=1.7,kr=2.0,warm=.45,**k): lege(im,ding(n,g,wi,x,y,w(f,warm),f,kk,kr,**k))
def licht(im,x,y,r,f,k=.4,p=2): im+=(schein(x,y,r,p)*k)[...,None]*np.array(f)
def wolke(im,f,k=.45,i=40,y=250,sp=False): rauch(im,'explosion',i,400,y,1150,820,tuple(c*.22+.02 for c in f),k,sp)
def ring(im,x,y,r,f,b=6,k=.5,e=1.0,tex=True):
    q=np.hypot(xx-x,(yy-y)/e); m=np.exp(-((q-r)/b)**2)+.35*np.exp(-((q-r)/(b*6))**2); im+=(m*k*(sm(.25,.75,rausch(4)) if tex else 1))[...,None]*np.array(f)
def bogen(im,x,y,r,a0,a1,f,k=1.1,b=46,kern=(1,1,1),e=1.):
    """Hiebspur: Sichel, vorn hell, innen ausgefranst"""
    q=np.hypot(xx-x,(yy-y)/e); a=(np.degrees(np.arctan2((yy-y)/e,xx-x))-a0)%360; L=(a1-a0); t=np.clip(a/L,0,1)*(a<L); br=b*np.sin(np.pi*np.clip(t,0,1)**.7)+1e-3
    n=rausch(3,6,dehn=1); s=np.clip((r-q)/br,0,1); inn=(q<r)*(1-s)**1.6*(q>r-br); fas=.55+.9*sm(.3,.7,map_coordinates(n,[(q*2.2)%(H-1),(a*.6)%(B-1)],order=1)); m=inn*fas*(a<L)*(.25+.75*t); ka=np.exp(-((q-r)/2.4)**2)*(a<L)*np.sin(np.pi*t)**.6
    im+=(m*k)[...,None]*np.array(f)+(ka*k*1.5)[...,None]*np.array(kern)+(G(m+ka,26)*k*1.1)[...,None]*np.array(f)
def splitter(im,n,x,y,r,f,g=(30,120),leer=90,saat=3):
    A2=Image.open(A+'p_scherben.webp').convert('RGBA'); q=np.random.default_rng(saat); o=Image.new('RGBA',(B,H))
    for i in range(n):
        t=(i+.5)/n; a=q.uniform(0,6.28); d=leer+(r-leer)*q.random()**.8; s=int(g[0]+(g[1]-g[0])*q.random()**1.5*(.5+d/r*.6)); c,z=q.integers(0,5),q.integers(0,3); m=A2.crop((c*320,z*290,c*320+320,z*290+290)); m=m.crop(m.getbbox()); u=s/max(m.size); m=m.resize((max(2,int(m.width*u)),max(2,int(m.height*u))),Image.LANCZOS).rotate(q.uniform(0,360),Image.BICUBIC,expand=True)
        if d>r*.85: m=m.filter(ImageFilter.GaussianBlur(2.2))
        o.alpha_composite(m,(int(np.clip(x+np.cos(a)*d-m.width/2,0,B-m.width)),int(np.clip(y+np.sin(a)*d*1.05-m.height/2,0,H-m.height))))
    a=np.asarray(o).astype(float)/255; lege(im,(a[...,:3]*np.array(w(f,.6))*1.5,a[...,3]))
def auge(im,n,x,y,br,k=1.25,sp=False):
    m=Image.open(Z+f'r/auge_{n}.png'); s=br/m.width; m=m.resize((int(m.width*s),int(m.height*s)),Image.LANCZOS)
    if sp: m=m.transpose(Image.FLIP_LEFT_RIGHT)
    o=Image.new('RGBA',(B,H)); o.paste(m,(int(x-m.width/2),int(y-m.height/2)),m); a=np.asarray(o).astype(float)/255; lege(im,(a[...,:3]**1.5*k,a[...,3]))
def fallen(im,x,y0,y1,n,f=(.55,.01,.02),g=(4,11)):
    for _ in range(n):
        px=x+R.normal()*7; py=R.uniform(y0,y1); a=R.uniform(*g); u=(xx-px)/a; v=(yy-py)/(a*1.5); v=np.where(v<0,v*.62,v); q=u*u+v*v; m=1-sm(.8,1.05,q); h=np.exp(-(((u+.35)/.22)**2+((v+.1)/.4)**2)); c=m[...,None]*np.array(f)*(.4+.9*np.clip(1-q,0,1))[...,None]+(h*m)[...,None]*np.array([1,.8,.78])*.7; im[:]=im*(1-m[...,None])+c
def bild(f,x=400,y=380,r=420,s=.55): return grund(f,x,y,r,s)
K={}
def k(fn): K[fn.__name__.rstrip('_')]=fn; return fn
@k
def adern():
    im=bild(BL); D(im,'blutglas',600,0,400,370,BL,1.7,2.2,.25); tropfen(im,70,400,560,90,380); fallen(im,340,560,760,3); licht(im,400,470,200,BL,.35); return im
@k
def durst():
    im=bild((.7,.1,.05)); D(im,'kelch1',560,0,400,440,BL,1.7,1.9,.3); fallen(im,400,40,190,4,g=(7,15)); licht(im,400,190,150,GR,.5); feuer(im,'flamme',30,400,110,420,420,.45,12,pal=GP); funken(im,90,400,250,320,GR,1.3,160); return im
@k
def henker():
    im=bild(BL,430,300); wolke(im,BL); D(im,'axt2',980,-32,420,430,BL,1.9,2.2,.25); tropfen(im,80,300,250,150,420); tropfen(im,40,300,250,60,300); return im
@k
def ansteckung():
    im=bild(BL); D(im,'granat',430,12,400,380,BL,1.5,2.2,.3); tropfen(im,80,250,400,180,300); tropfen(im,80,550,400,0,300); licht(im,400,380,300,BL,.18); return im
@k
def himmel():
    im=grund((1,.10,.06),400,200,480,.9); wolke(im,(1.6,.2,.1),.8,36,120); wolke(im,(1.4,.12,.08),.6,44,260,True)
    for p,g in(([(180,60),(120,640)],5),([(420,30),(400,760)],9),([(620,60),(690,610)],5)): blitz(im,p,(1,.5,.14),g)
    funken(im,90,400,740,260,FE,1.1,70); return im
@k
def wunde():
    im=bild((1,.16,.04)); D(im,'machete',900,-32,400,390,(1,.24,.08),1.9,2.4,.6); blitz(im,[(690,-10),(430,350)],GO,7); licht(im,430,340,140,FE,.7); tropfen(im,70,330,500,115,340); funken(im,80,430,350,260,FE,1.2); return im
@k
def groll():
    im=bild((.9,.58,.2)); wolke(im,(1,.8,.5),.6); D(im,'hammer',860,24,410,430,GO,2.0,2.4,.4); blitz(im,[(120,-10),(300,190)],GO,7); blitz(im,[(300,190),(560,330),(760,420)],GO,4); blitz(im,[(290,190),(60,470)],GO,4); licht(im,320,190,190,GO,.4); funken(im,70,320,220,300,GO,1); return im
@k
def funke():
    im=bild((.9,.58,.2)); wolke(im,(.8,.7,.6),.5); D(im,'laterne',600,0,400,410,GO,1.4,2.2,.4); blitz(im,[(400,420),(330,180),(140,-10)],GO,6); blitz(im,[(420,420),(600,250),(810,200)],GO,5); blitz(im,[(400,440),(200,560),(-10,540)],GO,3); licht(im,400,420,130,GO,.8); funken(im,60,400,420,300,GO,1); return im
@k
def rausch_():
    im=bild((.8,.12,.1)); D(im,'axt',900,30,420,410,(1,.5,.42),2.1,2.2,.5); bogen(im,400,470,370,190,330,(1,.35,.3),.8,120); tropfen(im,80,560,240,-10,320); funken(im,30,500,240,260,WE,1); return im
@k
def ernte():
    im=bild((.3,.8,.25)); wolke(im,GR,.35); D(im,'sichel',560,-10,400,390,GR,2.1,2.4,.35); feuer(im,'flamme',22,400,300,420,560,.3,14,pal=GP); funken(im,150,400,320,380,GR,1.3,170); return im
@k
def vergeltung():
    im=bild((.55,.65,.9)); D(im,'degen',880,-42,400,400,WE,1.9,2.2,.4); D(im,'saebel',820,40,400,400,WE,1.9,2.2,.4); licht(im,400,370,110,(1,.9,.7),.9); funken(im,190,400,370,330,(1,.62,.28),1.7); return im
@k
def haut():
    im=bild((.08,.7,.66)); D(im,'fels',600,0,400,390,TE,.85,2.6,.6); ring(im,400,390,330,TE,4,.45); funken(im,50,400,390,360,TE,.8); return im
@k
def ueberfluss():
    im=bild((.12,.8,.6)); D(im,'schuessel',600,0,400,470,TE,.8,2.0,.6); feuer(im,'flamme',24,400,250,560,560,.7,14,pal=TP); licht(im,400,390,170,TE,.3); fallen(im,215,480,740,8,(.03,.5,.42),(5,12)); fallen(im,590,480,720,8,(.03,.5,.42),(5,12)); funken(im,140,400,260,330,TE,1.3,130); return im
@k
def funkenpanzer():
    im=bild((.5,.75,.45)); D(im,'schild1',700,8,400,400,TE,1.0,2.4,.2)
    for p,g in(([(400,360),(720,60),(810,20)],6),([(400,360),(110,90),(-10,60)],5),([(400,380),(80,620)],4),([(410,380),(740,640)],4)): blitz(im,p,GO,g)
    licht(im,400,370,150,GO,.6); funken(im,90,400,380,340,GO,1.2); return im
@k
def schwer():
    im=bild((.08,.7,.66)); D(im,'loewe',700,0,400,400,TE,1.7,2.4,.45); licht(im,400,390,360,TE,.10); funken(im,50,400,390,380,TE,.9); return im
@k
def scherben():
    im=bild((.08,.75,.72)); licht(im,400,380,130,TE,1.0); splitter(im,44,400,380,440,TE,(34,190),70); funken(im,140,400,380,400,TE,1.4); return im
@k
def flink():
    im=bild((.55,.65,.9))
    for i,(a,q) in enumerate(((26,.16),(10,.3),(-6,.5))): c,al=ding('dolch1',800,a,330+i*30,390,WE,WE,1.5,2.); im[:]=im*(1-al[...,None]*q*.4)+c*al[...,None]*q
    D(im,'dolch1',820,-24,440,390,WE,1.9,2.2,.4); bogen(im,520,700,610,205,280,WE,.7,150); funken(im,30,400,300,360,WE,.8); return im
@k
def schleif():
    im=bild((.8,.5,.3)); D(im,'katana',980,-52,380,350,BE,1.9,2.1,.5); licht(im,400,370,90,(1,.7,.3),1.2); 
    for _ in range(3): funken(im,120,520,470,300,(1,.55,.18),1.8)
    for _ in range(60):
        a=np.radians(R.uniform(15,70)); l=R.uniform(120,460); p=np.array([400+np.cos(a)*30,370+np.sin(a)*30]); q=p+l*np.array([np.cos(a),np.sin(a)]); im+=strich(p,q,R.uniform(1,2.4))[...,None]*np.array([1,.6,.22])*R.uniform(.4,1.1)
    return im
def strich(p,q,b):
    d=q-p; L=np.hypot(*d); u=((xx-p[0])*d[0]+(yy-p[1])*d[1])/L; v=(-(xx-p[0])*d[1]+(yy-p[1])*d[0])/L; t=np.clip(u/L,0,1); return np.exp(-(v/(b*(1-.6*t)))**2)*(u>0)*(u<L)*(1-t)**.6
@k
def auge_():
    im=bild((.9,.12,.45),400,370,400,.4); auge(im,'rosa',400,390,820,1.5); licht(im,400,380,200,PI,.14); funken(im,50,400,380,380,PI,.9); return im
@k
def fell():
    im=bild((.10,.6,.6)); D(im,'stier',680,0,400,390,TE,1.7,2.4,.35); funken(im,40,400,380,380,TE,.8); return im
@k
def trommel():
    im=bild((.25,.4,.85)); D(im,'trommel',560,0,400,420,BU,1.7,2.3,.35); 
    for r in(180,290,410): ring(im,400,235,r,BU,6,.5,.34)
    funken(im,60,400,260,360,BU,1,60); return im
@k
def doppel():
    im=bild((.55,.65,.9)); D(im,'saebel',880,-34,330,400,WE,1.8,2.2,.4); D(im,'saebel',880,-34,500,430,WE,1.8,2.2,.4); bogen(im,250,640,470,265,350,WE,.6,90); bogen(im,390,700,480,265,350,WE,.6,90); return im
@k
def schwung():
    im=bild((.55,.65,.9)); D(im,'keule',880,40,430,390,WE,1.9,2.2,.45); bogen(im,400,330,360,20,215,WE,1.1,170); funken(im,70,400,560,330,(1,.75,.45),1.2); return im
@k
def fahrt():
    im=bild((.55,.65,.95)); 
    for i in range(3): c,al=ding('reiter',720,0,520-i*40+20,380,WE,WE,.6,1.0); im[:]=im*(1-al[...,None]*.12)+c*al[...,None]*.16
    D(im,'reiter',740,0,380,380,WE,.8,1.7,.6); wolke(im,WE,.25,30,620); funken(im,50,400,420,380,WE,.8); return im
@k
def gnade():
    im=bild((.7,.6,.5),400,360,380,.4); D(im,'koenig',620,64,360,470,BE,1.7,2.2,.5); D(im,'dolch1',560,-168,560,230,BE,1.7,2.,.5); licht(im,470,430,110,(1,.8,.6),.35); funken(im,40,470,430,300,BE,1); return im
@k
def meute():
    im=bild((.2,.35,.85),400,330,460,.5)
    for x,y,b in((190,200,230),(590,170,250),(150,560,200),(660,540,210),(395,360,390)): auge(im,'wolf',x-b*.36,y,b*.66,1.3,True); auge(im,'wolf',x+b*.36,y,b*.66,1.3)
    return im
@k
def schnitt():
    im=bild(BL); D(im,'katana',1000,-40,400,380,(1,.4,.36),1.9,2.2,.5); bogen(im,250,700,560,268,345,BL,1.0,120,(1,.8,.75)); tropfen(im,110,470,300,-20,420); tropfen(im,50,400,400,150,300); return im
@k
def donnerauge():
    im=bild((.9,.55,.15),400,370,400,.4); auge(im,'gold',400,390,820,1.4)
    for p,g in(([(400,390),(120,130),(20,-10)],5),([(420,390),(660,150),(810,80)],6),([(400,420),(560,680)],4),([(390,420),(180,640)],3)): blitz(im,p,GO,g)
    funken(im,60,400,380,340,GO,1); return im
@k
def giftklinge():
    im=bild((.5,.12,.9)); wolke(im,VI,.4); D(im,'saebel',900,-36,400,370,VI,1.9,2.6,.3); fallen(im,300,520,800,8,(.32,.04,.62),(5,13)); tropfen(im,30,300,520,100,260,(.32,.04,.62)); funken(im,40,400,380,360,VI,.9); return im
@k
def krallen():
    im=bild((.5,.12,.9)); D(im,'muschel',680,8,400,380,VI,.75,2.0,.75); tropfen(im,60,400,430,90,360,(.34,.05,.65)); funken(im,60,400,380,360,VI,1); return im
@k
def eiter():
    im=bild((.7,.1,.55)); D(im,'giftglas',540,38,350,330,VI,1.6,2.4,.35); fallen(im,560,300,520,7,(.34,.05,.65),(8,17)); tropfen(im,60,540,690,-90,170,(.55,.01,.05)); tropfen(im,50,540,700,-150,200,(.36,.04,.6)); licht(im,540,690,150,(1,.1,.4),.3); return im
@k
def sporen():
    im=bild((.5,.14,.9)); rauch(im,'explosion',34,400,360,760,760,(.30,.10,.5),.6); rauch(im,'explosion',44,470,250,560,560,(.45,.18,.75),.5,True); D(im,'pusteblume',600,0,400,420,VI,1.6,2.6,.4); 
    for s,n in((4,40),(9,9)):
        for _ in range(n): x,y,g=R.uniform(60,740),R.uniform(60,720),s*R.uniform(.6,1.5); q=np.hypot(xx-x,yy-y)/g; im+=(np.exp(-(q/1.0)**4)*.5+np.exp(-(q/3)**2)*.22)[...,None]*np.array([.75,.4,1])
    funken(im,170,400,380,390,VI,1.4); return im
@k
def giftblitz():
    im=bild((.55,.2,.9)); D(im,'giftglas',600,0,400,420,VI,1.4,2.3,.35); blitz(im,[(640,-10),(420,260),(400,440)],(.72,.35,1),8); blitz(im,[(400,450),(120,640)],(.72,.35,1),4); blitz(im,[(400,450),(690,650)],(.72,.35,1),4); licht(im,400,440,150,VI,.6); funken(im,90,400,430,330,VI,1.3); return im
@k
def brandaxt():
    im=bild(FE); h=np.zeros_like(im); feuer(h,'flamme',22,300,230,760,820,.7,14); im+=h; D(im,'beil',860,-24,410,440,FE,1.7,2.4,.35); f=np.zeros_like(im); feuer(f,'flamme',36,265,150,420,480,.8,9); im+=f; funken(im,140,330,260,380,FE,1.4,140); return im
@k
def fackel():
    im=bild(FE,400,280); D(im,'fackel',760,-8,400,560,FE,1.9,2.2,.4); feuer(im,'flamme',28,430,170,760,860,1.0,10); feuer(im,'flamme',46,470,230,460,560,.6,8,True); funken(im,170,440,220,430,FE,1.4,150); return im
@k
def oel():
    im=bild(FE); D(im,'lampe',640,0,400,440,FE,1.5,2.2,.4); feuer(im,'flamme',34,400,170,620,620,.7,12); feuer(im,'flamme',18,560,470,420,420,.5,12); feuer(im,'flamme',40,230,500,380,400,.45,12,True); funken(im,130,400,260,400,FE,1.3,140); return im
@k
def funkenflug():
    im=bild(FE,400,440); D(im,'feuerstelle',640,0,400,560,FE,1.8,2.2,.4); feuer(im,'flamme',30,400,370,520,520,.9,11)
    for _ in range(4): funken(im,170,400,260,440,FE,1.7,200)
    return im
@k
def blitzbrand():
    im=bild((1,.45,.12)); feuer(im,'explosion',16,400,500,820,820,.75,14); blitz(im,[(470,-20),(400,520)],GO,10); blitz(im,[(200,-20),(330,480)],GO,4); licht(im,400,520,150,(1,.8,.4),.8); funken(im,170,400,470,400,FE,1.6,80); return im
@k
def kochblut():
    im=bild((1,.12,.04)); feuer(im,'flamme',24,400,590,820,480,.8,12); D(im,'topf',520,0,400,440,BL,1.6,2.3,.35); rauch(im,'explosion',36,400,180,640,520,(.5,.03,.03),.6); tropfen(im,110,400,290,-90,300); funken(im,80,400,420,380,FE,1.2,80); return im
@k
def stichflamme():
    im=bild((.8,.3,.6)); D(im,'giftglas',470,0,400,560,VI,1.5,2.4,.35); f=np.zeros_like(im); feuer(f,'flamme',30,400,150,430,720,1.0,9); g=np.zeros_like(im); feuer(g,'flamme',30,400,260,460,560,1.0,9,pal=VP); u=sm(150,350,yy)[...,None]; im+=f*(1-u*.8)+g*u*.8; funken(im,130,400,220,350,FE,1.4,140); return im
@k
def lunte():
    im=bild(FE); feuer(im,'explosion',14,640,260,620,620,.9,12); D(im,'kanone',720,8,360,440,FE,2.0,2.4,.4); feuer(im,'flamme',26,130,340,170,220,.9,6); rauch(im,'explosion',38,640,160,620,560,(.24,.16,.12),.5); funken(im,190,600,280,360,FE,1.7); return im
@k
def aderlass():
    im=bild(BL); D(im,'suppe',600,0,400,560,BL,1.5,2.0,.3); D(im,'dolch1',560,-142,430,190,(1,.5,.45),1.9,2.1,.4); fallen(im,395,400,530,6,g=(7,13)); tropfen(im,40,400,560,-90,110); licht(im,400,560,190,BL,.35); return im
@k
def klingentanz():
    im=bild((.55,.65,.95))
    for i,a in enumerate((-64,-38,-12,14,40)): c=np.radians(a-0); D(im,'katana',760,a,400-np.sin(-c)*-250*1,640-np.cos(c)*330,WE,1.7,2.1,.4)
    bogen(im,400,650,640,205,335,WE,.75,130); funken(im,70,400,300,400,WE,1.1); return im
@k
def pestbeule():
    im=bild((.5,.12,.9)); D(im,'apfel',500,-10,400,390,VI,1.3,2.8,.75); rauch(im,'explosion',42,400,300,980,820,(.3,.08,.55),.45); fallen(im,350,560,790,6,(.32,.04,.62),(6,14)); fallen(im,470,560,730,4,(.32,.04,.62),(5,11)); funken(im,70,400,380,350,VI,1.2); return im
@k
def scharfrichter():
    im=bild((.95,.12,.5)); wolke(im,PI,.4); D(im,'axt2',1120,0,400,560,PI,1.9,2.6,.35); bogen(im,400,60,560,40,140,PI,.9,110); funken(im,110,400,250,380,PI,1.5); return im
@k
def leitwolf():
    im=bild((.2,.35,.85),400,340,400,.45); auge(im,'wolf',400,370,860,1.5); licht(im,400,370,220,BU,.14); funken(im,40,400,370,390,BU,.8); return im
@k
def zehren():
    im=bild((.3,.85,.3)); 
    for a in range(-3,4): q=np.radians(90+a*9+R.normal()*2); im+=strich(np.array([400.,300.]),np.array([400+np.cos(q)*560,300+np.sin(q)*560]),16)[...,None]*np.array(GR)*.35
    D(im,'lupe',780,-20,410,370,GR,1.7,2.5,.35); licht(im,345,250,150,(.8,1,.7),.85); funken(im,130,400,430,350,GR,1.3); return im
@k
def crescendo():
    im=bild((.55,.65,.95),470,330)
    for i,(x,g) in enumerate(((130,330),(240,440),(365,570),(505,710),(660,860))): D(im,'degen',g,180,x,650-g*.42,WE,1.0+.25*i,1.2+.35*i,.4)
    for i,r in enumerate((150,260,390)): ring(im,660,280,r,WE,5,.35)
    funken(im,90,600,300,320,WE,1.2); return im
@k
def blutmond():
    im=grund((.9,.05,.04),400,330,520,.55); q=np.hypot(xx-400,yy-340); n=rausch(3,7); m=1-sm(262,268,q); im[:]=im*(1-m[...,None])+(m*(.28+1.0*n**1.5)*(1-.55*(q/268)**3))[...,None]*np.array([1,.10,.05])*1.25; im+=(np.exp(-np.clip(q-262,0,None)/70)*(q>262)*.45)[...,None]*np.array(BL); D(im,'katana',900,28,420,400,(1,.2,.16),.7,2.6,.4); wolke(im,(.9,.08,.06),.5,42,600); tropfen(im,30,400,620,90,220); return im
@k
def himmelszorn():
    im=bild((.9,.58,.2),400,260,460,.6); wolke(im,(1,.85,.6),.8,36,60); D(im,'bueste',620,0,400,450,GO,.8,1.9,.6)
    for p,g in(([(400,-20),(400,170)],11),([(90,-20),(140,620)],5),([(700,-20),(670,640)],6),([(240,-20),(250,400)],3),([(560,-20),(600,380)],3)): blitz(im,p,GO,g)
    licht(im,400,170,170,GO,.7); funken(im,120,400,300,380,GO,1.3); return im
@k
def pestbombe():
    im=bild((.5,.14,.95)); feuer(im,'explosion',18,400,350,900,900,1.7,16,pal=VP); licht(im,400,370,150,(.8,.5,1),1.1); rauch(im,'explosion',30,400,280,1100,1000,(.3,.1,.5),.35); splitter(im,20,400,360,420,VI,(24,100),180,8); tropfen(im,80,400,370,-40,430,(.4,.08,.75)); tropfen(im,80,400,370,140,430,(.4,.08,.75)); funken(im,170,400,360,420,VI,1.7); return im
@k
def wirbel():
    im=bild((.9,.12,.48)); 
    for i,(y,r) in enumerate(((120,370),(230,320),(330,265),(420,215),(500,165),(570,120),(630,80))): bogen(im,400+20*np.sin(i*1.7),y,r,[200,350,140,290,80,230,20][i],[200,350,140,290,80,230,20][i]+285,PI,.8,r*.42,(1,.9,.95),.36)
    D(im,'saebel',420,62,190,250,PI,1.6,2.2,.4); D(im,'saebel',420,-118,620,200,PI,1.6,2.2,.4); D(im,'saebel',340,100,430,430,PI,1.6,2.2,.4); funken(im,130,400,340,390,PI,1.4); return im
@k
def nachhall():
    im=bild((.8,.6,.25)); wolke(im,GO,.3)
    for i,(g,q) in enumerate(((760,1.),(520,.8),(340,.65),(215,.5))): 
        c,al=ding('spiegel',g,0,400,395,w(GO,.4),GO,1.5*q+.3,2.*q+.2); im[:]=im*(1-al[...,None])+c*al[...,None]
    licht(im,400,395,90,GO,.9); ring(im,400,395,400,GO,5,.3,1.1); funken(im,70,400,390,390,GO,1.1); return im
@k
def schwarz():
    im=bild((.75,.05,.08),400,380,400,.6); D(im,'herzfrei',620,0,400,390,(1,.12,.14),.22,2.2,.4); im+=0; rauch(im,'explosion',36,400,190,820,720,(.05,.02,.03),.55); blitz(im,[(380,300),(410,420),(370,540)],(1,.08,.06),4,.8,2,(1,.6,.5)); funken(im,90,400,380,380,BL,1.2,100); return im
if __name__=='__main__':
    for n in sys.argv[1:]: kunst.R=globals()['R']=np.random.default_rng(11); fertig(K[n](),n)
