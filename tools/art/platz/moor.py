import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *; import haus
# Das versunkene Dorf: Eine letzte Schlammzunge trägt den Kampf. Dahinter Wasser, ein Steg führt zum letzten bewohnten Haus, rechts ragt nur noch die Glockenstube der Kirche heraus.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(9)
B=Weg([(-24,1.2),(-15,.6),(-8,-.4),(-2,.4),(3,-.8),(8,-.2),(13,-1.4),(22,-.6)]); A=Weg([(-10,3),(-11.5,6),(-14,9),(-17,12)]); C=Weg([(9,2),(12.4,4.6),(15.5,6.5),(19,7)])
def hoch(x,y):
    d=B.d(x,y); r=1-ss(3.1,4.7,d+1.1*n2(x,y,.32,5)+.3*n2(x,y,1.1,3)); r=max(r,1-ss(1.5,3.0,A.d(x,y)+.6*n2(x,y,.5,2)),1-ss(1.2,2.6,C.d(x,y)+.6*n2(x,y,.5,8)),.9*ss(.22,.42,n2(x,y,.23,11)))
    return -.62+.68*r+.10*n2(x,y,.6,2)*r+.05*n2(x,y,1.9,4)-.13*r*max(0,n2(x,y,.42,21)-.12)*2.2
mat=zwei((('mud_forest',4.6),dict(ton=(.72,.85,.70),hell=.72,rau=.9,nass=.12,objekt=False,sat=.7)),(('brown_mud_03',4.8),dict(ton=(.70,.80,.72),hell=.60,rau=.8,nass=.30,objekt=False,sat=.6))); fleck(mat,.4,(.45,.55,.45),(1.25,1.15,1.0))
g=boden(hoch,mat,(560,620)); attribut(g,lambda x,y:ss(-.25,.2,n2(x,y,.5,5)+.35*n2(x,y,1.8,6))); wasser(-.10,y1=34,rau=.05); H=lambda x,y:hoch(x,y)-.04; WZ=-.10
lb=blattstoff('moos',(.035,.055,.022),(.07,.085,.035)); linse=blattstoff('linse',(.045,.085,.030),(.085,.12,.04),.35); halm=blattstoff('halm',(.10,.095,.040),(.22,.17,.075),.6); kolben=glatt('kolben',(.055,.028,.014),.9)
holz=fleck(stoff('medieval_wood',1.3,(.78,.85,.80),.55,sat=.45),.9,(.4,.55,.42),(1.1,1.05,1)); nassholz=stoff('dark_wood',1.4,(.7,.8,.75),.45,.6,.1,sat=.4); ast=stoff('pine_bark',1.4,(.6,.68,.66),.45,sat=.4)
moos=fleck(stoff('old_stone_wall_02',2.6,(.66,.80,.76),.62,sat=.4),.8,(.42,.58,.45),(1.1,1.1,1.05)); E=brocken(moos,10,3,.74); rinde=stoff('bark_willow' if os.path.exists(S+'tex/bark_willow_c.jpg') else 'bark_brown_02',1.7,(.66,.74,.72),.62,sat=.4,relief=1.6)
# Glockenstube der versunkenen Kirche
bronze=fleck(stoff('dark_rock',1.2,(.55,.95,.78),.8,.6,sat=.4),2,(.6,.75,.6),(1.2,1,.8)); 
def turm():
    a=3.7; ri=lambda u,z,m: (abs(u-m)<.98 and z<2.1) or ((u-m)**2+(z-2.1)**2<.98**2)
    for (p,q_) in (((-a/2,-a/2),(a/2,-a/2)),((a/2,-a/2),(a/2,a/2)),((-a/2,a/2),(-a/2,-a/2)),((a/2,a/2),(-a/2,a/2))): mauer(Weg([p,q_]),4.4,.55,E,R,hoehe=lambda q:.96,stein=(.35,.7),lage=.27,loch=lambda u,z:ri(u,z,a/2))
    for i in range(12): b=math.pi*i/11; block(E,1.07*math.cos(b),-a/2-.06,2.1+1.07*math.sin(b)-.14,.30,.70,.28,R,0,(0,-b+math.pi/2))
    for sx in (-1,1):
        for sy in (-1,1): [block(E,sx*a/2,sy*a/2,k*.33,.78,.78,.35,R) for k in range(14)]
    kiste(0,-a/2-.12,4.3,a+.9,.5,.24,moos,0,.05)
    kiste(0,0,3.05,.24,a,.26,holz,0,.02); g=glocke(bronze,.92,1.35); g.location=(0,-.95,1.35); g.rotation_euler=(.10,.16,0); rohr([(0,-.25,2.95),(.05,-.25,3.1)],.09,bronze); rohr([(.1,-.3,1.75),(.24,-.32,1.25)],.05,bronze); kugel(.26,-.33,1.18,.12,bronze)
    haengt((.1,-.3,1.4),(1.5,-1.9,.2),.2,.02,ast)
    dach=stoff('grey_roof_tiles_02',2.4,(.62,.75,.80),.5,.8,.05); 
    for (p,q_) in (((-1,-1),(1,-1)),((1,-1),(1,1)),((1,1),(-1,1)),((-1,1),(-1,-1))): c=a/2+.55; netz('d',[(p[0]*c,p[1]*c,4.45),(q_[0]*c,q_[1]*c,4.45),(0,0,8.4)],[(0,1,2)],dach)
    fl=lambda u,b_:(Vector((u,-a/2-.36+.04*n2(u,b_,3),b_)),(0,-1,0)) if abs(u)<a/2+.3 and 0<b_<4.4 and not ri(u+a/2,b_,a/2) else None
    efeu((-1.5,.2),fl,R,lb,ast,44,7,s=(.09,.18)); efeu((1.7,.2),fl,R,lb,ast,26,4,s=(.09,.18))
gruppe(turm,8.9,9.1,-.75,-.22,(.03,.085))
# Letztes bewohntes Haus auf Pfählen, das Schilfdach hängt durch
haus.stoffe(); haus.ZIEGEL=fleck(stoff('riet_01',2.4,(.72,.72,.66),.50,sat=.5),1.2,(.45,.55,.42),(1.15,1.05,.95)); haus.PUTZ=[stoff('damaged_plaster',3.2,(.80,.88,.82),.62,sat=.4)]*3; warm=leucht('warm',(1,.50,.16),5.5); dunkel=glatt('scheibe',(.01,.014,.016),.12)
f=lambda n_: warm if n_ in('unten',) else dunkel
def hs(): haus.giebel(0,0,3.9,3.1,2.4,4.4,R,f,0,.3)
gruppe(hs,-4.6,10.4,-.95,.34,(.02,-.07),1,lambda p:Vector((p.x+.05*math.sin(p.z*1.4),p.y,p.z-.16*math.sin(max(0,min(1,(p.y+.4)/5))*3.14)*(1 if p.z>2.6 else 0)+.05*n2(p.x,p.y,.7))))
# Steg: gewundene Bohlen auf Pfählen, einige fehlen, eine hängt ins Wasser
SW=Weg([(-1.9,3.4),(-1.2,5.0),(-1.7,6.6),(-3.0,7.9),(-3.9,9.2)]); u=0; i=0
while u<SW.lang:
    x,y,a=SW.punkt(u); b=R.uniform(.22,.34); i+=1
    if i not in (9,10,17): kiste(x+R.gauss(0,.04),y,.22+R.gauss(0,.012)-(.12 if i in(8,16) else 0),1.55+R.uniform(-.18,.22),b,.06,holz,a-math.pi/2+R.gauss(0,.035),.012,R.gauss(0,.025)+(.12 if i in (8,16) else 0))
    u+=b+R.uniform(.02,.06)
for k in range(8):
    for sx in (-1,1):
        x,y,a=SW.punkt(k*SW.lang/7.2+.1,sx*.72); w=walze(0,0,0,.085,1.25+R.uniform(-.25,.55) if (k+sx)%3 else 1.9,nassholz,10); w.location=(x,y,.1); w.rotation_euler=(R.gauss(0,.06),R.gauss(0,.07),0)
for sx in (-.62,.62): rohr([(*SW.punkt(j*SW.lang/20,sx)[:2],.16) for j in range(21)],.05,nassholz,2)
P0=SW.punkt(.1,-.72); P1=SW.punkt(2*SW.lang/7.2+.1,-.72); haengt((P0[0],P0[1],.75),(P1[0],P1[1],.8),.3,.022,ast)
# Boot, halb voll Wasser, am Steg vertäut; Netz auf Stangen; Reusen
gruppe(lambda:boot(holz,nassholz,R),2.1,6.0,-.30,.42,(.13,-.05),1.05); haengt((.8,5.3,.05),(*SW.punkt(2.0,-.7)[:2],.5),.15,.02,ast); stell('wooden_bucket_01',-.6,3.9,H(-.6,3.9)+.02,1.5,1); 
o=kiste(1.9,5.9,.25,2.7,.07,.05,holz,.55,.01); o.rotation_euler=(0,.12,.62)
for a_,b_ in (((4.4,7.6),(5.6,8.4)),): 
    for x,y in (a_,b_): rohr([(x,y,-.5),(x+R.gauss(0,.1),y,2.1)],.05,nassholz)
    for k in range(9): t=k/8; haengt((a_[0],a_[1],2.0-t*1.4),(b_[0],b_[1],2.0-t*1.3),.10+.12*t,.008,ast)
    for k in range(13): t=k/12; x=a_[0]+(b_[0]-a_[0])*t; y=a_[1]+(b_[1]-a_[1])*t; rohr([(x,y,2.0-.4*4*t*(1-t)*.25),(x+R.gauss(0,.04),y,.55-.5*t*(1-t))],.007,ast,1)
# Gräber rutschen ins Wasser
grau=fleck(stoff('marble_01',1.4,(.52,.64,.60),.5,sat=.2),1.5,(.40,.55,.45),(1.1,1.1,1.05))
for x,y,h,b,d,k in ((4.9,5.0,1.25,.92,.15,.12),(6.3,5.6,1.45,.95,-.1,-.17),(11.4,4.9,1.5,1.0,-.3,.12),(12.6,5.9,1.25,.9,.2,-.24),(5.6,7.0,1.2,.9,.1,.28)): grab(x,y,min(hoch(x,y),-.15)-.05 if y>5.5 else hoch(x,y)-.05,h,b,d,k,grau,R)
o=lambda:(kiste(0,0,-.3,.17,.15,2.2,nassholz,0,.02),kiste(0,-.02,1.25,1.05,.10,.16,nassholz,0,.02)); gruppe(o,3.6,4.7,H(3.6,4.7),.2,(.12,-.22))
# Bäume: Zwei alte am Rand, abgestorbene im Wasser, Moos hängt von den Ästen
def alter(x,y,k,sd,neig):
    o=baum(sd,x,y,k,rinde,6.4,.60,1.0,neig); o.location.z=hoch(x,y)-.1; o.pass_index=0
    for i in range(10):
        a=i*.63+R.random()*.4; P=[]
        for j in range(12): r=.45+j*.36*k*.6; px=x+r*math.cos(a+.3*math.sin(j*.8+i)); py=y+.9*r*math.sin(a+.3*math.sin(j*.8+i)); P.append((px,py,max(hoch(px,py),-.35)+.42*(1-j/11)**1.4+.05*math.sin(j*1.7+i)))
        rohr(P,[.27*k*(1-j/12)**1.1+.02 for j in range(12)],rinde,4)
    bpy.context.view_layer.update(); L=[]
    for z in o.data.splines:
        p=z.points[-1]; w=o.matrix_world@Vector(p.co[:3])
        if w.z>2.2 and R.random()<.30:
            n_=R.randrange(5,16); L+=[(w+Vector((R.gauss(0,.05),R.gauss(0,.05),-j*.085)),(R.gauss(0,1),-1,0)) for j in range(n_) for _ in range(2)]
    if L: blaetter(L,lb,R,(.06,.13))
alter(13.4,6.6,1.25,41,-.16); alter(-13.6,7.4,1.2,44,.14)
for i,(x,y,k,ng) in enumerate(((-9.2,11.6,1.1,.2),(1.6,12.6,1.15,-.3),(4.2,10.6,.75,.35),(-11.8,13.5,1.2,-.1),(13.6,12.6,1.1,-.25))): o=baum(60+i,x,y,k,rinde,6.6,.34,1.1,ng); o.location.z=-.5
# Lager
stell('dead_tree_trunk_02',-9.4,6.0,H(-9.4,6.0)-.1,1.42,.30); stell('tree_stump_01',-7.6,4.8,H(-7.6,4.8)-.06,1.1,.3); stell('stone_fire_pit',-10.2,2.6,H(-10.2,2.6)-.03,1.05); stell('wicker_basket_02',-12.3,3.7,H(-12.3,3.7),1.9,.8)
def pfahl(): kiste(0,0,-.5,.19,.17,3.25,holz,.2,.03); kiste(.42,-.02,2.44,1.15,.12,.13,holz,0,.02); rohr([(.06,-.02,2.0),(.42,-.02,2.40)],.045,holz)
gruppe(pfahl,-6.55,5.3,.0,0,(0,-.03)); setz('wooden_lantern_01',-5.92,5.25,1.86,1.15,.4)
fels=stoff('mossy_rock',1.6,(.7,.86,.78),.62,sat=.45); neuerstoff('namaqualand_boulder_04',fels); EM=brocken(fels,8,5)
for i,(x,y,k) in enumerate(((-3.6,5.4,.7),(14.8,2.4,1.0),(-15.2,-3.4,1.1),(15,-4.2,1.1),(9.8,5.2,.5),(-12.0,-6.8,.9),(1.0,8.4,.6),(12.6,-6.6,.8))): stell('rock_moss_set_01' if i%2 else 'rock_moss_set_02',x,y,min(H(x,y),-.1)-.2,k,i*1.7,i)
stell('root_cluster_01',14.0,-1.4,H(14,-1.4)-.05,1.0,.6); stell('dead_tree_trunk',7.6,-6.4,-.2,1.1,.3)
# Schilf folgt der Uferlinie, Wasserlinsen treiben in Buchten zusammen
ufer=lambda x,y: math.exp(-((hoch(x,y)-WZ+.12)/.13)**2)*(0 if -4.2<y<3.2 and abs(x)<13.2 else 1)*(0 if SW.d(x,y)<1.2 or (x-2.1)**2+(y-6)**2<3.4 else 1)
for x,y,p in nest(R,170,(-15,15,-8.5,13),ufer,.35,2): schilf(x,y,min(H(x,y),WZ),R,halm,kolben,R.randrange(7,15),(1.0,2.3) if y>3 else (.7,1.4))
L=[((x,y,WZ+.012),(R.gauss(0,.05),R.gauss(0,.05),1)) for x,y,p in nest(R,5200,(-15,15,3,14),lambda x,y:(1 if hoch(x,y)<WZ-.05 else 0)*ss(.05,.3,n2(x,y,.45,60)),.9,50)]; blaetter(L,linse,R,(.05,.11),False)
land=lambda x,y:ss(-.06,.04,hoch(x,y))*(0 if -13.2+n2(y,0,.5)<x<13.2 and -3.9+1.0*n2(x,1,.5)<y<3.0+1.0*n2(x,5,.45) else 1)
for x,y,p in nest(R,200,(-15,15,-8.5,12),land,.4,9): gras(x,y,H(x,y)+.02,R.uniform(.7,1.2),R)
for x,y,p in nest(R,110,(-15,15,-8.5,12),land,.35,4): stell('fern_02',x,y,H(x,y)+.02,R.uniform(.9,1.6),R.random()*6,R.randrange(4),wind=True)
for x,y,p in nest(R,40,(-14,14,-7,9),lambda x,y:.4+.6*land(x,y),.5,33): stell('dry_branches_medium_01',x,y,max(hoch(x,y),WZ)+.02,R.uniform(.7,1.3),R.random()*6,R.randrange(4))
for x,y,p in nest(R,220,(-14,14,-5,6),lambda x,y:.4*ss(-.1,0,hoch(x,y)),.8,35): g_=.05+.15*R.random()**3; block(EM,x,y,hoch(x,y)-g_*.3,g_*1.4,g_,g_*.8,R,R.random()*6)
welk=blattstoff('welk',(.10,.060,.025),(.05,.035,.018),.6); L=[((x,y,max(hoch(x,y),WZ)+.02),(R.gauss(0,.35),R.gauss(0,.35),1)) for x,y,p in nest(R,1500,(-14.5,14.5,-6,7),lambda x,y:.5,.8,40)]; blaetter(L,welk,R,(.07,.15),False)
sitz((8.9,7.0),(6.3,5.6),(-6.45,5.27),(4.9,5.0))
X=vier(M=.50,mond=(5,15,12),wolke=(-9,-7,10)); X['M'][0][0].data.color=(.42,.80,.86); X['M']=(X['M'][0],(.22,.48,.52),.05); v=licht('POINT',(-5.6,8.6,1.4),(1,.48,.17),45,.4,name='F'); v.visible_glossy=False; X['F'][0].append(v)
rechnen('moor',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
