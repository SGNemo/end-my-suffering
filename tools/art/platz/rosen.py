import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *; from garten import *; import haus
# Der Rosengarten: Vor dem Haus der Mutter stehen zwei Rosenbüsche, einer weiß, einer rot, und blühen mitten im Schnee. Über dem Zaun hängt die Haut des Bären, der keiner mehr ist. Das Tor steht offen, zwei Spuren führen nebeneinander heraus, in ihrer Mitte liegen Blütenblätter. Im Haus brennt noch Licht.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(47)
W=Weg([(1.4,20),(2.6,14.5),(3.4,10.2),(2.7,6.6),(1.3,3.9),(-1.6,1.2),(-6.4,-.7),(-11,-2.8),(-17,-6)]); PX_=((-7.6,5.4),(.35,5.9),(5.2,6.1),(12.4,4.9))
def hoch(x,y):
    d=W.d(x,y); rand=ss(4.4,8.0,y)+.6*ss(-5.0,-8.3,y); h=.12*n2(x,y,.31,2)+.045*n2(x,y,.8,4)+.020*n2(x,y,2.1,5)+.030*max(0,math.sin((x*.55+y*1.3+1.6*n2(x,y,.35,3))*3.1))*ss(-.1,.35,n2(x,y,.22,12))+(.16+.34*max(0,n2(x,y,.27,9)+.2))*rand*ss(1.0,2.8,d)-.11*(1-ss(.7,1.5,d)); return h+max(0,y-7)*.075
TR=[]
for bahn in (-.36,.36): # zwei Spuren im Gleichschritt
    u=0; i=0
    while u<W.lang: x,y,a=W.punkt(u,bahn+(.12 if i%2 else -.12)); TR.append((x,y,a)); u+=.58+R.gauss(0,.02); i+=1
TB={}
for t in TR:
    for i in range(-1,2):
        for j in range(-1,2): TB.setdefault((math.floor(t[0]*2)+i,math.floor(t[1]*2)+j),[]).append(t)
def tritt(x,y):
    h=0
    for a,b,w in TB.get((math.floor(x*2),math.floor(y*2)),()):
        if abs(x-a)<.3 and abs(y-b)<.3: c,z=math.cos(w),math.sin(w); p=(x-a)*c+(y-b)*z; k=-(x-a)*z+(y-b)*c; e=(p/.19)**2+(k/.09)**2; h=min(h,-.15*math.exp(-e**2)) if e<1.6 else max(h,.03*math.exp(-((e-2.0)/.8)**2)) if h>=0 else h
    return h
schnee=fleck(schneestoff('s'),.32,(.60,.68,.80),(1.08,1.05,1.02)); pflast=fleck(stoff('mossy_cobblestone',2.4,(.80,.84,.92),.46,.6,.2,objekt=False,sat=.4),.7,(.5,.55,.6),(1.1,1.05,1.0))
g=boden(lambda x,y:hoch(x,y)+tritt(x,y),schnee,(800,800),(-18,18),(-14,24)); H=lambda x,y:hoch(x,y)-.04

# Trittplatten, halb vom Schnee frei
moos=fleck(stoff('old_stone_wall_02',2.6,(.74,.80,.90),.46,sat=.35),.8,(.45,.52,.58),(1.15,1.12,1.08)); E=brocken(moos,10,3,.74)
for i in range(44):
    u=(i+.5)*W.lang/44+R.gauss(0,.2); x,y,a=W.punkt(u,R.gauss(0,.8)); block(E,x,y,hoch(x,y)-.19+R.uniform(-.03,.045),R.uniform(.6,1.0),R.uniform(.45,.7),.22,R,a+R.gauss(0,.4),(R.gauss(0,.04),R.gauss(0,.04)))
haus.stoffe(); haus.PUTZ=[fleck(stoff('plastered_stone_wall',4.2,(.80,.84,.94),.40,sat=.4),.9,(.45,.50,.56),(1.1,1.06,1.0))]*3; haus.ZIEGEL=stoff('grey_roof_tiles_02',2.6,(.62,.70,.86),.36,.8,.05,sat=.4); haus.BALKEN=fleck(stoff('medieval_wood',1.6,(.70,.70,.76),.18,sat=.4),1.5,(.6,.6,.62),(1.2,1.12,1.05)); haus.RAHMEN=stoff('medieval_wood',1.2,(.6,.62,.70),.24,sat=.3)
holz=fleck(stoff('medieval_wood',1.3,(.84,.80,.80),.34,sat=.5),1.2,(.5,.5,.55),(1.15,1.08,1.0)); eisen=rauh(glatt('eisen',(.030,.028,.030),.42,.85),18,.02,.6); rost=rauh(glatt('rost',(.060,.030,.022),.62,.5),14,.03,.7)
warm=leucht('warm',(1,.36,.22),7.0); dunkel=glatt('scheibe',(.02,.028,.045),.10); rinde=stoff('bark_brown_02',1.7,(.70,.72,.84),.46,sat=.35,relief=1.6); trieb=glatt('trieb',(.045,.040,.030),.6)
weiss=rosenstoff('weiss',(.88,.86,.84),(.60,.55,.46)); rot=rosenstoff('rot',(.36,.006,.018),(.09,.001,.005)); laub=blattstoff('laub',(.030,.060,.034),(.014,.034,.022),.42); haube=blattstoff('haube',(.52,.60,.70),(.42,.52,.64),.7); pelz=blattstoff('pelz',(.19,.115,.068),(.07,.040,.024),.55); kralle=glatt('kralle',(.02,.017,.015),.3)

# Das Haus der Mutter: niedrig, Dach tief heruntergezogen, ein Fenster brennt
def krumm(v): return Vector((v.x+.05*math.sin(v.z*1.1),v.y,v.z+(-.16*math.sin(max(0,min(1,(v.y+.4)/6.4))*3.14) if v.z>1.6 else 0)))
gruppe(lambda:haus.giebel(0,0,5.6,2.9,3.3,6.4,R,lambda n,*a:warm if n=='unten' else dunkel,0),-3.6,10.4,hoch(-3.6,10)-.15,.34,(0,0),1,krumm)
gruppe(lambda:kiste(.4,2.6,4.2,.75,.75,2.6,moos,.1,.06),-3.6,10.4,hoch(-3.6,10)-.05,.34)
gruppe(lambda:haus.giebel(0,0,3.4,2.2,2.3,4,R,lambda n,*a:dunkel,1),10.4,12.6,hoch(10,12)-.15,-.42,(0,0),1,krumm) # Stall

# Mauer mit Pfeilern, darauf der Zaun, das Tor steht weit offen
ML=Weg([(-19,6.9),(-13.6,5.9),(-7.6,5.4)]); MM=Weg([(-7.6,5.4),(-3.6,5.75),(.35,5.9)]); MR=Weg([(5.2,6.1),(8.8,5.7),(12.4,4.9)]); MS=Weg([(12.4,4.9),(15.6,4.6),(19,3.6)])
mauer(ML,1.9,.62,E,R,H,lambda u:.92+.10*math.sin(u*9)); mauer(MM,.80,.60,E,R,H); mauer(MR,.80,.60,E,R,H); mauer(MS,1.85,.62,E,R,H,lambda u:.95-.28*ss(.45,.8,u))
for (x,y),k in zip(PX_,(1.0,1.06,1.06,1.0)):
    z=H(x,y)
    for l in range(7):
        for a in (0,1): block(E,x+(a-.5)*.42*(l%2),y+(a-.5)*.42*(1-l%2),z+l*.36*k,.86 if l%2==0 else .46,.46 if l%2==0 else .86,.37*k,R,.05,(R.gauss(0,.012),R.gauss(0,.012)))
    block(E,x,y,z+2.50*k,1.18,1.18,.24,R,.05); block(E,x,y,z+2.70*k,.84,.84,.22,R,.05)
def zaun(a,b,h,hang=0.): x=b[0]-a[0]; y=b[1]-a[1]; gruppe(lambda:gitter(math.hypot(x,y),h,rost,R,.10,.21,hang),a[0],a[1],H((a[0]+b[0])/2,(a[1]+b[1])/2)+.72,math.atan2(y,x),(R.gauss(0,.01),0))
zaun((-7.15,5.44),(-3.6,5.75),1.35,.24); zaun((-3.6,5.75),(-.08,5.9),1.35,.26); zaun((5.6,6.05),(8.8,5.7),1.35); zaun((8.8,5.7),(12.0,5.0),1.35)
gruppe(lambda:gitter(2.35,2.15,eisen,R,-.0,.19),.62,5.62,H(.6,5.0)+.05,-1.12,(0,.02)); gruppe(lambda:gitter(2.35,2.15,eisen,R,-.0,.19),4.95,5.75,H(5.,5.0)+.02,-1.86,(.03,-.05))
gruppe(lambda:baer(pelz,kralle,haube,R),-4.1,5.62,H(-3.6,5.7)+2.02,.06)

# Schneehauben auf dem Bären
# Die beiden Büsche: links weiß, rechts rot, dazu Ranken am Pfeiler
busch(-10.8,3.9,H(-10.8,3.9),1.75,1.95,25,weiss,laub,haube,trieb,R,(.17,.26)); busch(-13.6,4.6,H(-13.6,4.6),1.2,1.35,11,weiss,laub,haube,trieb,R,(.15,.23))
busch(9.6,3.95,H(9.6,3.95),1.75,1.95,25,rot,laub,haube,trieb,R,(.17,.26)); busch(12.9,3.4,H(12.9,3.4),1.2,1.45,11,rot,laub,haube,trieb,R,(.15,.23))
for (x,y),m_ in ((PX_[0],weiss),(PX_[3],rot),(PX_[2],rot),(PX_[1],weiss)):
    for i in range(3):
        a=R.uniform(-.5,.5); P=[(x+a*1.6,y-.75,H(x,y)),(x+a*.9,y-.62,H(x,y)+.9),(x-a*.6,y-.60,H(x,y)+1.7),(x+a*.4,y-.62,H(x,y)+2.5),(x+a*1.4,y-.72,H(x,y)+2.95+R.gauss(0,.2))]; ranke(P,.034,trieb,trieb,R,.10,.2); rose(Vector(P[4])+Vector((0,-.08,.05)),R.uniform(.13,.19),m_,R); blaetter([(Vector(P[k]).lerp(Vector(P[k+1]),R.random())+Vector((R.gauss(0,.08),-.05,R.gauss(0,.08))),(0,-1,.6)) for k in (1,2,3) for _ in range(7)],laub,R,(.11,.19))
        if i==0: rose(Vector(P[2])+Vector((0,-.12,0)),R.uniform(.13,.18),m_,R)

# Blütenblätter im Schnee: weiß von links, rot von rechts, dazwischen vermischt
def verstreut(m,zahl,x0,x1,na):
    V=[];F=[]
    for _ in range(zahl):
        u=R.uniform(.2,.95)*W.lang; x,y,_a=W.punkt(u,R.gauss(0,.6)); 
        if R.random()<.5: x,y=R.gauss((x0+x1)/2,(x1-x0)/2.6),R.gauss(2.9,.75)
        z=hoch(x,y)+tritt(x,y)+.012; a=R.random()*6.28; r=R.uniform(.06,.115); k=len(V); V.append((x,y,z+.004)); V+=[(x+r*math.cos(a+t*1.047)*(1 if t%3 else 1.25),y+r*math.sin(a+t*1.047),z+R.uniform(.0,.035)) for t in range(6)]; F+=[(k,k+1+t,k+1+(t+1)%6) for t in range(6)]
    netz('rose',V,F,m,True)
verstreut(weiss,260,-13,-8,0); verstreut(rot,420,7,13,0)

# Vorn am Rand: eingeschneite Rosenstöcke, kahl, mit letzten Blüten, und Ranken, die durch den Schnee kriechen
for x,y,m_,k in ((-12.6,-6.6,weiss,1.),(-8.2,-8.4,weiss,.8),(12.2,-6.2,rot,1.),(8.4,-8.2,rot,.8),(15.8,-3.4,rot,.8),(-16.2,-3.8,weiss,.8)):
    for i in range(13):
        a=R.random()*6.28; l=R.uniform(1.0,1.9)*k; z=H(x,y); Q=[(x,y,z),(x+.25*l*math.cos(a),y+.25*l*math.sin(a),z+.6*l),(x+.7*l*math.cos(a),y+.6*l*math.sin(a),z+.95*l),(x+1.15*l*math.cos(a),y+.9*l*math.sin(a),z+.85*l)]; ranke(Q,.030,trieb,trieb,R,.10,.2); blaetter([(Vector(Q[2]).lerp(Vector(Q[3]),R.random())+Vector((R.gauss(0,.08),R.gauss(0,.08),R.gauss(0,.06))),(0,-.4,1)) for _ in range(7)],laub if R.random()<.7 else haube,R,(.11,.2))
        if i<4: rose(Vector(Q[3])+Vector((0,-.05,.05)),R.uniform(.13,.2),m_,R)
for x0,y0,w0,n_ in ((-14,1.6,-.25,15),(14.5,1.2,3.5,14),(-17,-4.6,-.5,17),(17,-4.9,3.7,17)):
    P_=[]; x,y,w=x0,y0,w0
    for i in range(n_): P_.append((x,y,hoch(x,y)-.06+.34*abs(math.sin(i*.8)))); w+=R.gauss(0,.30)+.42*math.sin(i*.9); x+=.5*math.cos(w); y+=.5*math.sin(w)*.6
    ranke(P_,.045,trieb,trieb,R,.13,.24); blaetter([(Vector(R.choice(P_))+Vector((R.gauss(0,.1),R.gauss(0,.08),.04)),(0,-.3,1)) for _ in range(22)],laub,R,(.1,.18)); [rose(Vector(P_[k])+Vector((0,-.05,.08)),R.uniform(.12,.17),weiss if x0<0 else rot,R) for k in (3,8,11)]
# Kahle Bäume, Tannen, Gestrüpp
for x,y,k,sd,ne in ((-14.6,8.8,1.12,44,.16),(14.9,9.2,1.05,12,-.16),(6.4,14.4,.95,8,-.05),(-9.6,14.6,1.0,21,.08)): o=baum(sd,x,y,k,rinde,6.4,.42,1.1,ne); o.location.z=hoch(x,y)-.1; o.pass_index=0
for i,(x,y,k) in enumerate(((-12.6,16.2,1.2),(2.2,20,1.2),(8.0,18.4,1.15),(13.0,15.6,1.2),(17.2,12.4,1.1),(-17.2,13.0,1.2),(4.6,17.2,1.0),(-.4,18.6,1.1))):
    stell('fir_tree_01',x,y,H(x,y)-.15,k,i*2.1,('trunk_a','trunk_b','trunk_c')[i%3],(R.gauss(0,.05),R.gauss(0,.06)))
    for j in range(14): a=R.random()*6.3; z=R.uniform(.8,6.4)*k; stell('fir_tree_01',x+.2*k*math.cos(a),y+.2*k*math.sin(a),H(x,y)+z,R.uniform(1.3,2.2)*k,a-1.57,'dead_branch_%s'%R.choice('aehij'),(R.uniform(-1.9,-1.3),0))
for i in range(26):
    x,y=R.uniform(-17,17),R.uniform(12.5,18.5)
    if W.d(x,y)>1.8 and not -8<x<0: stell('fir_sapling_medium',x,y,H(x,y)-.1,R.uniform(.9,2.0),R.random()*6,R.randrange(len(modell('fir_sapling_medium'))))
for x,y,p in nest(R,90,(-16,16,-9,9),lambda x,y:(0 if W.d(x,y)<1.5 else 1)*(ss(3.6,5.0,y)+.5*ss(-5.0,-7,y)),.6,9): gras(x,y,H(x,y)-.05,R.uniform(.25,.5),R)
for i in range(16): # verschneites, blattloses Gesträuch vor der Mauer
    x=R.choice((R.uniform(-6.4,-.6),R.uniform(5.8,8.0))); y=5.0+R.gauss(0,.2); z=H(x,y)
    for k in range(5): a=R.gauss(0,.8); l=R.uniform(.6,1.5); rohr([(x,y,z),(x+.3*l*math.sin(a),y-.1,z+.5*l),(x+.75*l*math.sin(a)+R.gauss(0,.08),y-.16,z+l)],[.017,.010,.003],trieb,1)
stell('painted_wooden_bench',7.0,8.0,H(7,8)-.05,1.4,-.4); setz('street_lamp_01',5.95,5.0,H(5.95,5.0)-.02,.74,.3)

bpy.context.view_layer.update(); schneedecke(s,schnee,ohne_=('s','laub','haube','weiss','rot','trieb','pelz','kralle','warm','scheibe'))

sitz((-7.6,5.4),(5.2,6.1),(12.4,4.9),(.35,5.9))
lampen=((5.95,4.75,2.75),); X_=vier(M=.42,lampen=lampen,lf=(1,.40,.26),F=1,mond=(11,-3,11),wolke=(-9,-8,10)); X_['M'][0][0].data.color=(.56,.66,1); X_['F'][0][0].hide_render=True
F_=[o for o in X_['F'][0][1:]]+[licht('POINT',(-3.0,8.7,1.9),(1,.36,.20),210,.4,name='F'),licht('POINT',(3.4,9.4,1.4),(1,.22,.30),46,.6,name='F')]
X_['F']=(F_,(0,0,0),0); X_['M']=(X_['M'][0],(.27,.34,.60),.018)
rechnen('rosen',X_,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
