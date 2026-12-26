import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Der alte Speicher: In der Weihnachtsnacht haben die Nussknacker hier oben ihre letzte Burg aus Bauklötzen verteidigt. Die Mäuse sind durch die Mitte gebrochen, die Burg ist gefallen, nur im Puppenhaus brennt noch Licht, und in den dunklen Ecken warten sie.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(1816)
bo=[fleck(stoff('dark_wood',2.6,t_,h_,.60,.03,1.0,True,.40),.5,(.48,.54,.58),(1.22,1.12,1.0)) for i,(t_,h_) in enumerate((((.84,.80,.74),.60),((.80,.80,.82),.44),((.96,.84,.70),.78),((.70,.76,.80),.50)))]
balk=fleck(stoff('medieval_wood',2.0,(.70,.68,.66),.40,.85,0,1.0,True,.45),.7); alt=fleck(stoff('dark_wood',1.5,(.80,.70,.60),.46,.75,0,.8,True,.5),.9); eisen=rauh(glatt('eisen',(.035,.037,.042),.45,.8),20,.006,.4); seil=rauh(glatt('seil',(.20,.165,.11),.9),60,.006,.6); schwarz=glatt('schwarz',(.004,.004,.005),1)
# Dielen liegen schräg durchs Bild, jede einzeln, viele ausgetreten; wo die Mäuse durchkamen, sind sie angenagt
DR=.21; cd,sd=math.cos(DR),math.sin(DR); nag=lambda x,y:math.hypot((x-4.6)/1.5,(y-5.9)/.62)<1
for j in range(-44,38):
    v=j*.52; u=-24+R.uniform(0,2.5)
    while u<24:
        L=R.uniform(2.6,6.2); m=u+L/2; x,y=m*cd-v*sd,m*sd+v*cd
        if -16<y<10.6 and abs(x)<20:
            h=(R.uniform(.015,.05) if R.random()<.07 else 0)+R.gauss(0,.006); teile=[(u,L)] if not any(nag((u+L*k/8)*cd-v*sd,(u+L*k/8)*sd+v*cd) for k in range(9)) else [(u,L*.36),(u+L*.70,L*.30)]
            for a,l in teile: m=a+l/2; kiste(m*cd-v*sd,m*sd+v*cd,-.16+h,.504,l-.014,.16,R.choice(bo),DR-math.pi/2+R.gauss(0,.0015),.014,R.gauss(0,.002))
        u+=L
boden(lambda x,y:-.9,glatt('unten',(.012,.012,.014),1),(20,20),(-22,22),(-19,12))
# Giebelwand mit dem runden Fenster, durch das der Mond die Speichen auf die Dielen wirft
FX,FZ,FR=-.9,3.05,1.62; wand=fleck(stoff('damaged_plaster',4.2,(.50,.55,.62),.40,.92,0,1.0,True,.35),.35,(.42,.48,.52),(1.25,1.12,1.0)); W=[];Fl=[]; N=48
for i in range(N): a=i*math.tau/N; W.append((FX+FR*math.cos(a),9.4,FZ+FR*math.sin(a))); k=min((50 if abs(math.cos(a))<1e-6 else 46/abs(math.cos(a))),((9.4 if math.sin(a)>0 else 3.4)/max(1e-6,abs(math.sin(a))))); W.append((FX+k*math.cos(a),9.4,FZ+k*math.sin(a)))
for i in range(N): j=(i+1)%N; Fl.append((2*i,2*j,2*j+1,2*i+1))
netz('giebel',W,Fl,wand); ziegel=fleck(eigen(stoff('medieval_blocks_05',2.4,(.60,.58,.60),.46,.8,.02,sat=.3),.6,1.45,.08),.4); E=brocken(ziegel,9,3,.7)
for i in range(26): a=i*math.tau/26+R.gauss(0,.02); block(E,FX+(FR+.30)*math.cos(a),9.25,FZ+(FR+.30)*math.sin(a),.44,.42,.52,R,0,(0,-a+math.pi/2))
ring=lambda r,d,m: rohr([(FX+r*math.cos(i*math.tau/40),9.22,FZ+r*math.sin(i*math.tau/40)) for i in range(41)],d,m,3)
ring(FR+.02,.085,balk); ring(.62,.05,balk)
for i in range(8): a=i*math.tau/8+.12; rohr([(FX+.62*math.cos(a),9.22,FZ+.62*math.sin(a)),(FX+FR*math.cos(a),9.22,FZ+FR*math.sin(a))],.045,balk,2)
himmel_=leucht('nacht',(.40,.60,.72),.30,'M'); netz('nachthimmel',[(FX-2.4,9.9,FZ-2.4),(FX+2.4,9.9,FZ-2.4),(FX+2.4,9.9,FZ+2.4),(FX-2.4,9.9,FZ+2.4)],[(0,1,2,3)],himmel_).visible_shadow=False
# Dachstuhl: Sparren laufen schräg zum First, Streben, ein durchhängender Zugbalken, alles von Hand behauen
def balken(a,b,d,m=balk,wuchs=.05):
    a,b=Vector(a),Vector(b); n=9; k=R.random()*9; P=[a.lerp(b,i/n)+Vector((wuchs*noise.noise(Vector((i*.5,k,0))),0,wuchs*noise.noise(Vector((i*.5,k,5))))) for i in range(n+1)]; V=[];F=[]; t=(b-a).normalized(); s1=t.cross(Vector((0,1,0))).normalized(); s2=t.cross(s1)
    for i,p in enumerate(P):
        for x,y in ((-1,-1),(1,-1),(1,1),(-1,1)): V.append(tuple(p+(s1*x+s2*y)*d/2*(1+.10*noise.noise(Vector((i*.8,x,y+k))))))
    for i in range(n):
        for j in range(4): F.append((i*4+j,i*4+(j+1)%4,(i+1)*4+(j+1)%4,(i+1)*4+j))
    o=netz('balken',V,F+[(0,1,2,3),(n*4+3,n*4+2,n*4+1,n*4)],m); f=o.modifiers.new('f','BEVEL'); f.width=.025; f.segments=2; return o
for x0,x1 in ((-17.5,-9.2),(-14.2,-5.9),(-10.6,-2.6),(8.8,1.0),(12.4,4.2),(15.8,7.6),(19.2,11)): balken((x0,9.15,-.1),(x1,9.15,7.2),.34)
for x,y,h in ((-11.7,6.9,6.6),(-5.1,8.1,6.0),(4.3,8.3,6.0),(12.3,6.6,6.8)): balken((x,y,-.05),(x+R.gauss(0,.05),y,h),.46); balken((x,y,2.2),(x+(1.35 if x<0 else -1.35),y,3.9),.26); kiste(x,y-.02,-.02,.72,.66,.18,balk,R.gauss(0,.04),.03)
balken((-19,8.0,3.92),(-6.9,8.0,3.86),.40); balken((4.0,8.0,4.5),(19,7.4,4.0),.42)
# Zerbrochener Balken liegt quer hinten rechts, darüber Bretter und Latten
balken((8.2,7.5,.3),(14.6,5.2,1.5),.40)
def latte(x,y,z,L,d,k=(0,0),m=None): gruppe(lambda:kiste(0,0,0,L,.22,.05,m or R.choice(bo),0,.008),x,y,z,d,k)
for i in range(16): latte(R.uniform(-15,-6.5),R.uniform(4.6,7.6),R.uniform(.03,.30),R.uniform(.8,2.4),R.random()*3,(R.gauss(0,.12),R.gauss(0,.12)))
for i in range(12): latte(R.uniform(7.2,14.5),R.uniform(4.4,7.2),R.uniform(.03,.35),R.uniform(.7,2.0),R.random()*3,(R.gauss(0,.16),R.gauss(0,.16)))
# Bauklötze: abgegriffener Lack, eingelegte Buchstabenfelder
lack=lambda n,f,r=.42: fleck(rauh(glatt(n,f,r),7,.012,.45),1.7,(.42,.42,.42),(1.25,1.15,1.05),4)
FARB=[lack('rot',(.19,.040,.034)),lack('blau',(.045,.082,.15)),lack('gelb',(.23,.155,.055)),lack('gruen',(.045,.105,.075)),fleck(stoff('dark_wood',1.0,(1,.86,.66),1.05,.6,0,.5,True,.6),1.5),fleck(stoff('dark_wood',1.0,(1,.90,.74),.8,.6,0,.5,True,.5),1.5)]; roh=FARB[4]
def klotz(a,m,k):
    kiste(0,0,0,a,a,a,m,0,a*.055)
    if k<4:
        z=FARB[5] if m not in FARB[4:] else FARB[k%4]
        for dr in range(4): gruppe(lambda:(kiste(0,-a*.5,a*.14,a*.70,.02,a*.70,z,0,.008),[kiste(*g,m) for g in (((-a*.10,-a*.512,a*.26,a*.09,.02,a*.46),(a*.06,-a*.512,a*.62,a*.30,.02,a*.09),(a*.05,-a*.512,a*.44,a*.24,.02,a*.08)) if k%2 else ((-a*.13,-a*.512,a*.26,a*.09,.02,a*.46),(a*.13,-a*.512,a*.26,a*.09,.02,a*.46),(0,-a*.512,a*.44,a*.22,.02,a*.09)))]),0,0,0,dr*math.pi/2)
def saeule(h,m): walze(0,0,0,.24,h,m,24); walze(0,0,h,.30,.10,FARB[5],24); walze(0,0,-.0,.30,.10,FARB[5],24)
def dachl(a,m): netz('giebelchen',[(-a,-.32,0),(a,-.32,0),(0,-.32,a*.85),(-a,.32,0),(a,.32,0),(0,.32,a*.85)],[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)],m)
def bogen_(m,b=1.5):
    n=14; V=[];F=[]
    for y in (-.33,.33):
        for i in range(n+1): a=math.pi*i/n; V.append((.46*math.cos(a),y,.46*math.sin(a)))
        V+=[(-b/2,y,0),(-b/2,y,.80),(b/2,y,.80),(b/2,y,0)]
    k=n+5
    for o in (0,k):
        for i in range(n): z=o+n+4 if i<2 else o+n+3 if i<n//2 else o+n+2 if i<n-2 else o+n+1; F.append((o+i,o+i+1,z))
        F+= [(o+2,o+n+3,o+n+4),(o+n//2,o+n+2,o+n+3),(o+n-2,o+n+1,o+n+2)]
    for i in range(n+4): F.append((i,i+1,k+i+1,k+i))
    netz('bogenklotz',V,F,m)
# Die Burg steht links der Mitte im Halbkreis, zur Mitte hin ist sie eingerissen
BU=Weg([(-9.8,5.0),(-8.6,6.1),(-6.3,6.9),(-3.4,7.3),(-.8,7.15)]); i=0; u=.35
while u<BU.lang-.3:
    a=R.uniform(.66,.84); x,y=BU.punkt(u+a/2,0)[:2]; d=R.gauss(0,.10); f=u/BU.lang; hoch=(3.3 if f<.72 else 3.3*(1-f)/.28)*(.72+.28*math.sin(u*1.7)); z=0; e=a
    dx,dy=[p-q_ for p,q_ in zip(BU.punkt(u+a/2+.1,0)[:2],(x,y))]; rot=math.atan2(dy,dx)
    while z<hoch: gruppe(lambda:klotz(e,R.choice(FARB),R.randrange(7)),x+R.gauss(0,.045),y+R.gauss(0,.05),z,rot+d+R.gauss(0,.07)); z+=e; e=a*R.uniform(.88,1.0); 
    r_=R.random()
    if z>1.6 and r_<.42: gruppe(lambda:dachl(a*.52,R.choice(FARB[:4])),x,y,z,rot+d)
    elif z>1.6 and r_<.6: gruppe(lambda:saeule(.8,R.choice(FARB)),x,y,z,0)
    u+=a+R.uniform(.0,.05)
gruppe(lambda:bogen_(FARB[0],1.6),-8.0,5.6,0,.75); gruppe(lambda:saeule(1.5,FARB[4]),-11.0,4.5,0); gruppe(lambda:dachl(.5,FARB[1]),-11.0,4.5,1.6,.4)
burg=lambda x,y:.95*math.exp(-(((x+.6)/3.0)**2+((y-5.7)/.95)**2))+.5*math.exp(-(((x+8)/4)**2+((y-4.3)/.8)**2))+.30*math.exp(-(((x-8)/4.5)**2+((y-5.4)/.9)**2))+.20*math.exp(-(((x+9)/3)**2+((y+6.8)/1.0)**2))+.10*math.exp(-(((x-10.5)/2.2)**2+((y+6.3)/.8)**2))
for x,y,p in nest(R,64,(-15,15,-8,7.0),burg,.7,3):
    a=R.uniform(.34,.78)*(1 if y>0 else .8); w=R.random()
    if w<.72: gruppe(lambda:klotz(a,R.choice(FARB),R.randrange(7)),x,y,.01 if R.random()<.55 else a*.18,R.random()*6,(0,0) if R.random()<.55 else (R.choice((.5,-.55,.7)),R.gauss(0,.2)))
    elif w<.88: gruppe(lambda:saeule(R.uniform(.7,1.2),R.choice(FARB)),x,y,.26,R.random()*6,(1.5708,0))
    else: gruppe(lambda:dachl(.45,R.choice(FARB[:4])),x,y,.02,R.random()*6)
# Nussknacker: die letzte Wache
haut=lack('haut',(.44,.27,.17)); weiss=lack('weiss',(.42,.40,.35)); hut=lack('hut',(.018,.018,.022),.30); gold=fleck(rauh(glatt('gold',(.34,.23,.08),.38,.85),9,.015,.4),1.6,(.4,.4,.35),(1.1,1.05,1)); pelz=rauh(glatt('pelz',(.42,.41,.38),.95),14,.05,.7)
def nuss(k,arme=(1,1),beine=(1,1),kopf=1):
    A=random.Random(k); rock=FARB[(0,1,3)[k%3]]
    for sx,an in zip((-1,1),beine):
        if an: walze(sx*.17,0,.02,.135,.42,hut,18,.125); walze(sx*.17,0,.44,.128,.46,weiss,18); gruppe(lambda:kiste(0,-.10,0,.24,.42,.12,hut,0,.04),sx*.17,0,0)
        else: walze(sx*.17,0,.72,.10,.18,roh,9,.128)
    kiste(0,0,-.08,.86,.70,.09,FARB[k%2],0,.03) if all(beine) else None
    walze(0,0,.88,.34,.30,rock,26,.29); walze(0,0,1.18,.29,.56,rock,26,.36); walze(0,0,1.14,.325,.11,hut,26); kiste(0,-.33,1.13,.17,.05,.13,gold)
    for z in (1.32,1.47,1.62): [kugel(sx*.10,-.325,z,.032,gold,1,8) for sx in (-1,1)]
    netz('gurt1',[(-.27,-.335,1.72),(-.16,-.35,1.72),(.24,-.32,1.27),(.13,-.33,1.27)],[(0,1,2,3)],weiss); netz('gurt2',[(.27,-.336,1.72),(.16,-.351,1.72),(-.24,-.321,1.27),(-.13,-.331,1.27)],[(0,1,2,3)],weiss)
    for sx,an in zip((-1,1),arme):
        kugel(sx*.40,0,1.66,.15,gold,.55,14)
        if an: w=A.uniform(-.2,.25); gruppe(lambda:(walze(0,0,-.40,.10,.42,rock,16),walze(0,0,-.46,.115,.08,gold,16),walze(0,0,-.74,.088,.30,rock,16),kugel(0,0,-.82,.105,weiss,1.1,12)),sx*.43,0,1.64,0,(w,-sx*.10))
        else: walze(sx*.40,0,1.52,.07,.14,roh,8,.10)
    if kopf:
        walze(0,0,1.74,.24,.50,haut,26,.25); kiste(0,-.22,1.80,.25,.10,.13,weiss,0,.01); [kiste(-.10+.05*i,-.275,1.805,.008,.012,.12,hut) for i in range(5)]; kugel(0,-.27,2.02,.062,haut,1.1,12)
        for sx in (-1,1): kugel(sx*.10,-.225,2.09,.050,weiss,1.15,12); kugel(sx*.10,-.268,2.085,.024,hut,1,8); kiste(sx*.10,-.24,2.155,.13,.04,.028,hut,0,0,sx*.2); rohr([(sx*.02,-.27,1.97),(sx*.12,-.28,1.945),(sx*.20,-.23,1.99)],[.03,.035,.012],hut,3)
        for i in range(26): a=math.pi*(.02+.96*i/25); kugel(.25*math.cos(a),.235*math.sin(a)-.01,1.95+.10*A.random(),.085,pelz,1.6,8)
        walze(0,0,2.22,.275,.52,hut,28,.315); walze(0,0,2.235,.283,.075,gold,28); kugel(0,-.30,2.50,.075,gold,1,10); netz('schirm',[(.27*math.cos(a_)*r_,-.27*abs(math.sin(a_))*r_-.02,2.235-.05*(r_-1)*4) for r_ in (1,1.45) for a_ in [math.pi*i/12 for i in range(13)]],[(i,i+1,i+14,i+13) for i in range(12)],hut)
for x,y,z,d,kp,k,ar,be,ko,s_ in ((-7.1,5.05,0,.35,(.02,.03),0,(1,1),(1,1),1,1.0),(-8.9,4.65,0,.75,(.04,-.09),1,(1,0),(1,1),1,1.0),(-2.7,5.25,.24,1.1,(-1.50,.1),3,(1,0),(1,0),1,1.0),(1.7,5.55,.27,-1.9,(-1.50,.0),4,(0,1),(1,1),1,1.0),(6.9,5.35,.26,2.5,(1.48,.0),2,(1,1),(0,1),1,1.0),(-12.8,1.6,.25,.5,(-1.5,.15),5,(1,1),(1,0),1,1.0),(9.9,4.6,.24,-.7,(-1.5,0),6,(0,0),(1,1),0,1.0)): gruppe(lambda:nuss(k,ar,be,ko),x,y,z,d,kp,s_)
gruppe(lambda:nuss(6,(0,0),(0,0),1),9.0,4.05,.20,1.0,(1.45,.7),.9)
for n_ in ('cannon_01','vintage_grandfather_clock_01','spinning_wheel_01'): m_=modell(n_); m_[:]=[o for o in m_ if 'wdg' not in o.name and 'stash' not in o.name]
# Kinderkanone, Trommel, Schaukelpferd, Kreisel und Ball
for x,y,d in ((-5.0,5.7,.5),(3.1,6.6,2.6)): stell('cannon_01',x,y,0,1.05,d,None,(0,0) if x<0 else (.35,.2))
def trommel(): walze(0,0,.04,.55,.70,FARB[0],32); [walze(0,0,z,.585,.10,gold,32) for z in (0,.68)]; walze(0,0,.74,.53,.03,weiss,32); rohr([(.575*math.cos(i*math.tau/16),.575*math.sin(i*math.tau/16),.08 if i%2 else .72) for i in range(17)],.018,weiss,1)
gruppe(trommel,-14.3,4.6,0,.3); gruppe(trommel,6.0,6.6,.42,1.2,(1.15,.2))
def pferd():
    stell('horse_statue_01',0,0,.26,7.2,math.pi/2)
    for sy in (-.24,.24): rohr([(1.15*math.sin(a),sy,1.5-1.42*math.cos(a)) for a in [(-.72+1.44*i/14) for i in range(15)]],.055,FARB[0],3)
    for sx in (-.42,.42): kiste(sx,0,.12,.12,.60,.07,FARB[2])
gruppe(pferd,13.3,3.7,0,-.5,(0,.10),1.35)
for o in list(bpy.data.objects):
    if 'horse' in o.name and o.type=='MESH': o.data.materials.clear(); o.data.materials.append(fleck(stoff('dark_wood',1.0,(1,.80,.58),1.25,.6,0,.5,True,.7),1.5))  # geschnitztes Holz statt Porzellan
def kreisel(): walze(0,0,.0,.02,.16,eisen,10,.05); walze(0,0,.16,.06,.24,FARB[0],28,.42); walze(0,0,.40,.42,.10,FARB[2],28); walze(0,0,.50,.42,.20,FARB[1],28,.10); walze(0,0,.70,.045,.32,roh,12)
gruppe(kreisel,-11.4,-.2,.26,.4,(1.15,.3)); kugel(12.4,.4,.42,.42,FARB[1],1,28); rohr([(12.4+.425*math.cos(a),.4+.425*math.sin(a)*.3,.42+.425*math.sin(a)) for a in [i*math.tau/30 for i in range(31)]],.03,FARB[2],2)
# Puppenhaus mit Licht: die einzige Wärme, dahinter das Gerümpel des Hauses
glimm=leucht('fenster',(1,.52,.16),9)
def haus_():
    kiste(0,0,0,2.3,1.35,1.9,FARB[5],0,.03); kiste(0,-.02,-.06,2.5,1.6,.10,FARB[3],0,.02); kiste(0,0,.94,2.36,1.42,.08,FARB[0],0,.01)
    netz('hausdach',[(-1.38,-.92,1.86),(1.38,-.92,1.86),(1.38,0,2.85),(-1.38,0,2.85),(-1.38,.92,1.86),(1.38,.92,1.86)],[(0,1,2,3),(3,2,5,4)],FARB[0]).modifiers.new('d','SOLIDIFY').thickness=.08
    for sx in (-1.15,1.15): netz('hg',[(sx,-.67,1.9),(sx,.67,1.9),(sx,0,2.72)],[(0,1,2)],FARB[5])
    kiste(.62,.1,2.2,.28,.28,.85,FARB[0],0,.02)
    for x,z,an in ((-.75,.28,1),(.75,.28,1),(-.75,1.15,0),(0,1.15,1),(.75,1.15,1)):
        kiste(x,-.665,z,.46,.05,.56,glimm if an else schwarz); [kiste(x+o,-.70,z-.02,.045,.05,.62,weiss) for o in (-.24,0,.24)]; [kiste(x,-.70,z+o,.52,.05,.045,weiss) for o in (-.02,.28,.56)]
    kiste(0,-.665,.02,.42,.06,.74,FARB[3],0,.02); kugel(.13,-.71,.38,.025,gold,1,8)
HX,HY=-12.5,6.1; gruppe(haus_,HX,HY,0,.30,(0,-.045),1.06)
stell('GothicCabinet_01',10.4,8.4,0,1.2,0,None,(0,-.07)); stell('book_encyclopedia_set_01',9.5,6.1,.0,1.6,2.0,'book20'); stell('treasure_chest',11.3,5.6,0,1.5,-.45); stell('wooden_crate_01',14.6,5.5,0,1.5,.2); stell('wooden_crate_02',14.3,5.7,1.05,1.15,.7,None,(0,.10)); stell('wicker_basket_01',7.7,7.3,0,1.6,.8); stell('vintage_grandfather_clock_01',-16.0,5.7,0,1.12,.3,None,(0,-.08)); stell('wooden_crate_01',-15.6,3.2,0,1.3,.5); stell('spinning_wheel_01',14.9,2.4,0,1.2,-.7); stell('wicker_basket_02',-4.0,8.4,0,1.5,.2)
# Sein Banner: schwarzes, zerfressenes Tuch mit einer silbernen Krone hängt vom Zugbalken
samt=fleck(stoff('velour_velvet',.9,(.10,.10,.12),.35,1,0,.6,True,.2),1); B_=random.Random(4)
tuch(((4.5,7.75,4.42),(6.9,7.65,4.35),(6.85,7.5,1.0),(4.55,7.6,.95)),samt,R,40,40,.09,.03,2.4,unten=lambda u:.10+.34*abs(noise.noise(Vector((u*7,3,1))))+.20*abs(noise.noise(Vector((u*23,1,1)))))
sil=glatt('silber',(.42,.44,.47),.4,.6); KR=[(-.62,0),(-.70,.72),(-.36,.40),(0,.95),(.36,.40),(.70,.72),(.62,0)]; netz('krone',[(5.7+x,7.38,2.55+z) for x,z in KR],[(0,1,2),(0,2,3),(0,3,4),(0,4,6),(4,5,6)],sil); kiste(5.7,7.39,2.36,1.26,.02,.12,sil)
# Mauselöcher in der Wand, das größte mitten im Durchbruch, davor Späne
def loch(x,z,b): netz('loch',[(x+b*math.cos(math.pi*i/12)*(1+.10*n2(i,b,3)),9.36,z+b*1.35*math.sin(math.pi*i/12)*(1+.12*n2(i,b,2))) for i in range(13)]+[(x-b,9.36,-.2),(x+b,9.36,-.2)],[tuple(range(15))],schwarz)
for x,b in ((3.0,.44),(-2.7,.32),(9.0,.62),(12.8,.40),(-8.0,.36)): loch(x,.02,b)
spaene=stoff('dark_wood',.6,(1,.84,.60),1.0,.7,0,.5,True,.6)
for x,y,p in nest(R,420,(-14,14,-8,8.2),lambda x,y:burg(x,y)+.7*math.exp(-(((x-4.6)/2.2)**2+((y-5.6)/1.1)**2))+.03,.8,8): L=.08+.36*R.random()**2.4; gruppe(lambda:netz('span',[(-L/2,-.03,0),(L/2,-.012,.0),(L/2*.8,.03,.02),(-L/2,.03,.035)],[(0,1,2,3)],spaene),x,y,.02+R.random()*.03,R.random()*6,(R.gauss(0,.25),R.gauss(0,.2)))
# Spinnweben und Seile im Gebälk, Holzschwerter
web=glatt('web',(.30,.33,.35),.9)
for a,b,m in (((-11.7,6.8,3.4),(-10.0,7.8,3.8),6),((12.3,6.5,3.1),(10.6,7.6,4.1),6),((4.3,8.2,3.3),(5.6,7.9,4.3),5)):
    A_,B_2=Vector(a),Vector(b); C_=Vector((a[0],a[1],b[2]))
    for i in range(m): t=(i+1)/m; haengt(tuple(C_.lerp(A_,t)),tuple(C_.lerp(B_2,t)),.10*t,.006,web,8)
    for i in range(4): rohr([tuple(C_),tuple(A_.lerp(B_2,i/3))],.005,web,1)
for x,y,z in ((-9.0,7.7,2.3),(10.9,7.5,2.7)): rohr([(x+.05*math.sin(i),y,z+(8-z)*i/9) for i in range(10)],.022,seil,1)
for x,y,d,kx in ((-4.4,4.7,.7,.03),(4.9,4.8,2.2,.03),(-12.0,2.9,1.4,.04)): gruppe(lambda:(kiste(.55,0,0,1.1,.09,.03,roh,0,.01),kiste(0,0,0,.05,.34,.05,FARB[0]),kiste(-.14,0,0,.26,.06,.04,roh)),x,y,.03,d,(kx,0))
# Licht: Mond von hinten durchs Fenster, warm nur das Puppenhaus
setz('stone_fire_pit',-10.2,2.6,.02,1.05)
X=vier(M=1.0,mond=(FX-2.3,9.4+6.0,FZ+2.75),F=.42,lampen=((HX+.3,HY-1.3,1.0),),wolke=(FX-2.3,9.4+6.0,FZ+2.75))
X['F'][0][1].data.energy=150; X['F'][0].append(licht('POINT',(HX+.5,HY-1.2,.35),(1,.48,.16),60,.1,name='F'))
sonne=X['M'][0][0]; sonne.location=(0,0,0); ri=Vector((-2.3,6.0,2.75)); 
for l in (X['M'][0][0],X['S'][0][0]): l.rotation_euler=ri.to_track_quat('Z','Y').to_euler()
sonne.data.color=(.50,.72,.92); sonne.data.energy=3.0; sonne.data.angle=.010; X['S'][0][0].data.energy=9; X['S'][0][0].data.angle=.010
X['M']=([sonne,licht('AREA',(4,-8,14),(.42,.60,.86),760,9,(1,5,0),'M'),licht('AREA',(12,1,9),(.40,.58,.86),260,4,(9,6,1),'M')],(.26,.38,.52),.040); X['S']=(X['S'][0]+[licht('SUN',(8,-9,13),(.70,.82,1),1.0,.05,(0,3,0),'S')],(.46,.60,.82),.08)
sitz((-7.8,8.0),(9.6,7.75),(-10.2,3.9)); print('HAUS',HX,HY,flush=True)
rechnen('speicher',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
