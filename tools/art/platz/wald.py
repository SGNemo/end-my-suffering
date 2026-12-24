import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Der vergessene Friedhof: Ein ausgefahrener Weg kommt von links, läuft quer durchs Feld, biegt an den Gräbern ab und endet vor der Ruine einer Kapelle. Drinnen brennt noch jemandes Kerze.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(4)
W=Weg([(-22,-2.4),(-14,-1.6),(-7,-.6),(0,-1.0),(5.4,-.4),(8.2,2.2),(7.0,5.6),(4.9,8.0),(4.3,10.4),(4.2,14)])
PF=((1.6,-1.9,1.5,.6),(-3.6,.6,1.1,.45),(7.4,1.2,.8,1.0),(-9.6,-2.6,1.3,.5),(6.4,6.2,.7,.5),(11.6,-2.8,1.2,.5)) # Pfützen in den Spuren
def pf(x,y): return max(math.exp(-(((x-a)/c)**2+((y-b)/d)**2)*1.4*(1+.8*n2(x,y,.9,a))) for a,b,c,d in PF)
def hoch(x,y):
    d=W.d(x,y); br=1.5+.35*n2(x,y,.4,3); rand=ss(br,br+1.5,d); h=.14*n2(x,y,.33)+.05*n2(x,y,1.2,3)
    h+=rand*(.16+.34*max(0,n2(x,y,.2,7)+.25))-.09*math.exp(-((d-.62)/.2)**2)*(1+.6*n2(x,y,.8,5)) # Radspuren
    h+=max(0,y-6.5)*.07*ss(1.5,4,d)+1.1*ss(8.5,12,-x)*ss(5,9,y)
    return h-.26*pf(x,y)-.05+.02*n2(x,y,4,1)
mat=zwei((('forest_leaves_03',3.9),dict(ton=(1,.93,.86),hell=.95,rau=1.,nass=.05,objekt=False,sat=.85)),(('brown_mud_rocks_01',5.6),dict(ton=(.92,.93,1),hell=.52,rau=.72,nass=.24,objekt=False,sat=.6)))
fleck(mat,.30,(.42,.48,.42),(1.25,1.1,.95)); g=boden(hoch,mat,(560,620)); attribut(g,lambda x,y:1-ss(-.2,.9,W.d(x,y)-1.25+1.0*n2(x,y,.8,5)+.5*n2(x,y,2.6,2))); wasser(-.21,y1=9,rau=.03); H=lambda x,y:hoch(x,y)-.05
moos=stoff('old_stone_wall_02',2.6,(.74,.84,.80),.72,sat=.45); fleck(moos,.8,(.5,.62,.5),(1.15,1.1,1.05)); E=brocken(moos,10,3,.72); fels=stoff('mossy_rock',1.6,(.8,.92,.82),.8,sat=.5); EM=brocken(fels,8,5)
rinde=stoff('bark_brown_02',1.7,(.78,.80,.86),.75,sat=.6,relief=1.6); ast=stoff('pine_bark',1.4,(.7,.72,.78),.5,sat=.4)
lb=blattstoff('efeu',(.030,.062,.026),(.075,.115,.035)); welk=blattstoff('welk',(.16,.075,.022),(.075,.035,.015),.7)
# Kapelle: schräg zum Betrachter, halb eingestürzt, Portal und Rundfenster stehen noch
def kapelle():
    b=7.4; f=Weg([(-b/2,0),(b/2,0)]); L=lambda u:u-b/2
    def loch(u,z):
        x=L(u); return abs(x)<1.02 and z<2.3 or (x*x+(z-2.3)**2)<1.02**2 and z>=2.3 or ((x)**2+(z-5.0)**2)<.82**2 or any((abs(x-c)<.34 and 1.2<z<2.9) or (x-c)**2+(z-2.9)**2<.34**2 for c in (-2.45,2.45))
    mauer(f,7.0,.7,E,R,hoehe=lambda q:max(.30,min(1,.98-abs(q-.42)*1.15))+.05*math.sin(q*31),stein=(.4,.8),lage=.27,loch=loch)
    for c,r,z0,n in ((0,1.08,2.3,13),(-2.45,.40,2.9,8),(2.45,.40,2.9,8)): # Bogensteine
        for i in range(n+1): a=math.pi*i/n; block(E,c+r*1.09*math.cos(a),-.08,z0+r*1.09*math.sin(a)-.15,.34,.86,.30,R,0,(0,-a+math.pi/2))
    for i in range(18): a=6.283*i/18; block(E,.93*math.cos(a),-.1,5.0+.93*math.sin(a)-.14,.32,.84,.28,R,0,(0,-a+math.pi/2))
    for i in range(6): a=6.283*i/6; rohr([(0,0,5),(.85*math.cos(a),0,5+.85*math.sin(a))],.05,ast,2)
    for sx in (-1,1):
        for k in range(8): block(E,sx*1.12,-.1,k*.3,.4,.9,.31,R)
        st=Weg([(sx*b/2,0),(sx*(b/2-.1),5.5)]); mauer(st,5,.7,E,R,hoehe=lambda q,k=sx:max(.12,.62-.5*q+(.1 if k<0 else -.12)),lage=.29)
        for k in range(9): block(E,sx*(b/2+.1),-.55,k*.33,.75-.03*k,.95-.05*k,.34,R)
    for i in range(3): kiste(0,-.6-.42*i,.34-.14*i-.1,2.5+.35*i,.5,.2,moos,R.gauss(0,.02),.03)
    altar=kiste(.1,4.2,0,1.8,.8,1.05,moos,.05,.04); [kerze(.1+dx,4.0+dy,1.05,h,.07,R,wachs,flamme) for dx,dy,h in ((-.6,0,.35),(-.4,.1,.5),(.5,.05,.42),(.68,-.05,.22))]
    boden_=kiste(0,2.8,-.1,7,5.6,.25,stoff('monastery_stone_floor',2.4,(.8,.85,.9),.6,sat=.4))
    schutt(2.7,-.9,.1,1.5,46,E,R); schutt(-3.6,-.7,.1,1.0,22,E,R); schutt(2.2,2.4,.2,1.2,20,E,R)
    def fl(x0,x1,top): return lambda a,bb:(Vector((a,-.40+.05*n2(a,bb,2),bb)),(0,-1,0)) if x0<a<x1 and 0<=bb<top(a) and not loch(a+b/2,bb) else None
    efeu((-3.0,0),fl(-3.75,-.9,lambda a:5.6-abs(a+.6)*.9),R,lb,ast,58,8); efeu((3.3,0),fl(1.2,3.8,lambda a:4.2),R,lb,ast,34,5)
wachs=glatt('wachs',(.80,.68,.48),.45,0,.4,(1,.5,.2)); flamme=leucht('flamme',(1,.55,.18),26)
KX,KY,KD=4.5,10.6,-.20; gruppe(kapelle,KX,KY,.18,KD)
# Friedhofsmauer: schwingt mit dem Gelände, bricht vor dem Weg ab
z0=lambda x,y:hoch(x,y)
mauer(Weg([(-5.6,9.6),(-3.0,8.5),(-.6,8.7),(1.2,9.9)]),1.35,.55,E,R,z0,lambda q:.62+.38*abs(math.sin(q*7+.6))*(1-.5*q)); schutt(-1.9,7.9,z0,.8,16,E,R)
mauer(Weg([(8.7,10.6),(10.8,10.2),(13.2,9.0),(16.5,8.9)]),1.5,.55,E,R,z0,lambda q:.55+.45*abs(math.cos(q*5))); schutt(9.0,9.4,z0,.9,18,E,R)
# Der alte Baum am Rand: Seine Wurzeln haben die Gräber gehoben
def alter(x,y,k,seed,dreh): 
    o=baum(seed,x,y,k,rinde,6.6,.62,.95,.10); o.location.z=hoch(x,y)-.1; o.rotation_euler.z=dreh; o.pass_index=0
    for i in range(9):
        a=i*.7+R.random()*.4; P=[]; X,Y=x,y
        for j in range(12): r=.5+j*.36*k*.62; P.append((x+r*math.cos(a+.25*math.sin(j*.8+i)),y+r*math.sin(a+.25*math.sin(j*.8+i))*.9)); 
        rohr([(px,py,hoch(px,py)+.34*(1-j/11)**1.5+.05*math.sin(j*1.7+i)-.03) for j,(px,py) in enumerate(P)],[.27*k*(1-j/12)**1.1+.02 for j in range(12)],rinde,4)
alter(12.4,6.3,1.25,41,.4)
for x,y,k,sd,d in ((-13.6,8.6,1.2,44,2.0),): alter(x,y,k,sd,d)
# Tannen und Kiefern dahinter, dicht und dunkel, unterschiedlich weit
for i,(x,y,k) in enumerate(((-11.4,12.2,1.0),(-9.3,10.6,.8),(-7.4,13.4,1.2),(-5.2,11.4,.7),(-3.4,14.0,1.25),(-1.6,11.4,.85),(.2,13.6,1.1),(9.8,13.2,1.1),(11.2,11.6,.8),(14.6,10.6,1.0),(-14.4,10.4,1.1),(8.2,12.0,.6))):
    stell('fir_tree_01',x,y,H(x,y)-.15,k*1.05,i*2.1,('trunk_a','trunk_b','trunk_c')[i%3],(R.gauss(0,.05),R.gauss(0,.06)))
    for j in range(9): a=R.random()*6.3; z=R.uniform(1.0,6.5)*k; stell('fir_tree_01',x+.2*k*math.cos(a),y+.2*k*math.sin(a),H(x,y)+z,R.uniform(1.2,2.2)*k,a-1.57,'dead_branch_%s'%R.choice('aehij'),(R.uniform(-1.9,-1.3),0),wind=True)
for i in range(26):
    x,y=R.uniform(-14.5,14.5),R.uniform(9.0,13.5)
    if not -.8<x<9.4: stell('fir_sapling_medium',x,y,H(x,y)-.1,R.uniform(.8,1.9),R.random()*6,R.randrange(len(modell('fir_sapling_medium'))),wind=True)
grau=fleck(stoff('marble_01',1.4,(.62,.68,.72),.55,sat=.2),1.5,(.45,.55,.48),(1.1,1.1,1.1))
# Gräber: eine alte Reihe, vom Baum aus der Ordnung gedrückt, eines ist offen
st=grau; st2=stoff('mossy_rock',1.5,(.80,.92,.88),.6,sat=.5)
for x,y,h,b,d,k in ((9.5,8.3,1.35,.95,.1,-.14),(10.6,7.3,1.6,1.0,-.2,.16),(9.0,5.9,1.25,.9,.15,-.08),(13.9,4.2,1.35,.95,-.35,.24),(1.7,7.0,1.3,.95,.25,-.05),(.3,6.2,1.05,.85,.3,-.22),(2.2,5.0,1.2,.9,.2,.09),(-1.4,6.9,1.4,.95,.1,.05)): grab(x,y,H(x,y),h,b,d,k,R.choice((st,st2)),R)
kiste(12.0,3.95,H(12,3.95)-.02,1.0,1.6,.2,st2,-.5,.04,.12) # umgestürzte Platte
for x,y,d,k in ((-3.1,6.5,.2,.12),(11.6,9.2,-.3,-.1)):
    o=lambda:(kiste(0,0,-.2,.16,.14,1.9,ast,0,.02),kiste(0,-.02,1.05,.95,.10,.15,ast,0,.02)); gruppe(o,x,y,H(x,y),d,(.05,k))
# offenes Grab mit Aushub und Spaten
gx,gy,gd=10.3,4.75,-.25; dun=bpy.data.materials.new('loch'); dun.use_nodes=True; dun.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.008,.007,.006,1)
def og():
    kiste(0,0,.0,1.9,.95,.045,dun,0,.02)
    E2=brocken(stoff('brown_mud_03',1.2,(.8,.75,.7),.6),6,8,.3)
    for i in range(130): a=R.random()*6.3; d=abs(R.gauss(0,.45)); g=R.uniform(.10,.34); block(E2,.1+1.15*d*math.cos(a),.98+.5*d*math.sin(a),max(0,.62*(1-d*1.1))*R.random()-.05,g*1.3,g,g*.8,R,R.random()*6)
    for i in range(46): a=6.283*i/46; block(E2,1.0*math.cos(a)*1.05,.55*math.sin(a),-.05,.3,.22,.16,R,R.random()*6)
    stell('rusted_spade_01',.75,.95,.25,1.75,.6,None,(.22,.28))
gruppe(og,gx,gy,hoch(gx,gy)+.02,gd)
# Engel wacht am Knick des Wegs
neuerstoff('gothic_statue',grau); [block(E,8.4+dx,8.2+dy,hoch(8.4,8.2)-.1+z,1.0,.9,.42,R,.2) for dx,dy,z in ((-.42,-.4,0),(.45,-.35,0),(-.4,.4,0),(.42,.42,0),(0,0,.36))]; stell('gothic_statue',8.4,8.2,hoch(8.4,8.2)+.62,1.75,.45,None,(0,.05)); efeu((0,0),lambda a,b:(Vector((8.4+.62*math.sin(a)*(1-.1*b),8.2-.62*math.cos(a)*(1-.1*b),hoch(8.4,8.2)+b)),(math.sin(a),-math.cos(a),.1)) if abs(a)<1.4 and 0<=b<2.1 else None,R,lb,ast,18,5,s=(.08,.15))
# Lager: Mulde zwischen Stamm und Findlingen
stell('dead_tree_trunk_02',-9.4,6.5,H(-9.4,6.5)-.1,1.45,.32); stell('tree_stump_01',-7.4,4.9,H(-7.4,4.9)-.05,1.05,.3); stell('stone_fire_pit',-10.2,2.6,H(-10.2,2.6)-.04,1.05); stell('tree_stump_02',-12.9,3.4,H(-12.9,3.4)-.06,.75,1)
stell('namaqualand_boulder_04',-14.4,5.8,H(-14.4,5.8)-.4,1.0,1.2); neuerstoff('namaqualand_boulder_04',fels); neuerstoff('namaqualand_boulder_02',fels)
holz=stoff('medieval_wood',1.2,(.9,.85,.8),.55,sat=.6)
def pfahl(): kiste(0,0,-.3,.19,.17,3.05,holz,.2,.03); o=kiste(.42,-.02,2.44,1.15,.12,.13,holz,0,.02); rohr([(.06,-.02,2.0),(.42,-.02,2.40)],.045,holz); haengt((.63,-.05,2.44),(.63,-.05,2.36),0,.015,ast,2)
gruppe(pfahl,-6.55,5.3,hoch(-6.55,5.3),0,(0,-.03)); setz('wooden_lantern_01',-5.92,5.25,1.86,1.15,.4)
# Findlinge, Wurzeln, Stämme
for i,(x,y,k) in enumerate(((-3.9,8.0,.8),(14.8,2.6,1.0),(-15.2,-4.2,1.1),(15,-4.0,1.1),(12.4,-6.8,.9),(-11.8,-7.2,.9),(6.9,8.3,.55),(-6.2,7.6,.6))): stell('rock_moss_set_01' if i%2 else 'rock_moss_set_02',x,y,H(x,y)-.22,k,i*1.7,i)
stell('dead_tree_trunk',14.4,-1.9,H(14.4,-1.9)-.1,1.2,1.9); stell('root_cluster_01',-14.6,-1.0,H(-14.6,-1)-.05,1.0,.6)
# Bewuchs: in Nestern an Mauern, Gräbern und Stämmen, nie im Feld und nie auf dem Weg
feld=lambda x,y: 0 if -13.2+n2(y,0,.5)<x<13.2 and -4.2+1.2*n2(x,1,.5)<y<3.3+1.5*n2(x,5,.45) else 1
frei=lambda x,y: feld(x,y)*ss(1.5,2.6,W.d(x,y))*(0 if (x-gx)**2+(y-gy-.4)**2<2.2 or (x+10.2)**2+(y-2.6)**2<3.2 else 1)
for x,y,p in nest(R,300,(-15,15,-8.5,11.5),frei,.3,2): stell('fern_02',x,y,H(x,y)+.02,R.uniform(1.0,2.0),R.random()*6,R.randrange(4),wind=True)
for x,y,p in nest(R,260,(-15,15,-8.5,11),frei,.45,9): gras(x,y,H(x,y)+.03,R.uniform(.7,1.2),R)
for x,y,p in nest(R,90,(-15,15,4,11),frei,.4,14): stell('shrub_02',x,y,H(x,y),R.uniform(.7,1.2),R.random()*6,R.randrange(4),wind=True)
for x,y,p in nest(R,130,(-15,15,-7,10),frei,.5,21): stell('nettle_plant',x,y,H(x,y),R.uniform(.9,1.5),R.random()*6,R.randrange(3),wind=True)
for x,y,p in nest(R,70,(-14,14,-7,9),lambda x,y:.5+.5*frei(x,y),.6,31): stell('bark_debris_01',x,y,hoch(x,y)+.01,R.uniform(.5,1.1),R.random()*6,R.randrange(4))
for x,y,p in nest(R,26,(-14,14,-7,9),lambda x,y:.25+.75*frei(x,y),.5,33): stell('dry_branches_medium_01',x,y,hoch(x,y)+.03,R.uniform(.7,1.3),R.random()*6,R.randrange(4))
for x,y,p in nest(R,260,(-14,14,-7,9),lambda x,y:.12+.6*math.exp(-((W.d(x,y)-1.2)/.9)**2),.7,35): g_=.05+.16*R.random()**3; block(EM,x,y,hoch(x,y)-g_*.3,g_*1.4,g_,g_*.8,R,R.random()*6)
# Einzelne Blätter, am Wegrand zusammengeweht, einzelne auf den Pfützen
L=[]
for x,y,p in nest(R,5200,(-14.5,14.5,-7.5,9.5),lambda x,y:.10+.9*math.exp(-((W.d(x,y)-1.7)/.55)**2),.8,40): L.append(((x,y,max(hoch(x,y),-.21)+.02),(R.gauss(0,.35),R.gauss(0,.35),1)))
blaetter(L,welk,R,(.10,.22),False)
X=vier(M=.55,mond=(7,13,12),wolke=(-9,-7,10),Sk=1); lampe=licht('POINT',(KX+.6,KY+3.6,2.0),(1,.5,.18),260,.25,name='F'); X['F'][0].append(lampe); v=licht('POINT',(KX-.15,KY-1.1,.9),(1,.48,.17),26,.5,name='F'); X['F'][0].append(v)
rechnen('wald',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
