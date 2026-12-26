import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Der Dornenwald: Ein Pfad kommt von links, quert das Feld und verschwindet hinten rechts in einem Tunnel aus Dornenranken. An den Ranken hängen die Laternen derer, die hineingingen und nicht wiederkamen. Links raucht ein Kohlenmeiler, den niemand mehr hütet, und in Stämmen und Boden stecken fremde, armlange Stacheln.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(12)
W=Weg([(-22,-1.6),(-14,-2.2),(-7,-.9),(-1,-1.3),(3.6,-.2),(5.6,2.6),(4.6,5.8),(4.9,8.6),(6.6,11.5),(8,15)])
KX,KY=-9.0,6.6 # Meiler
def hoch(x,y):
    d=W.d(x,y); br=1.35+.35*n2(x,y,.4,3); rand=ss(br,br+1.7,d); h=.15*n2(x,y,.33)+.06*n2(x,y,1.2,3)
    h+=rand*(.24+.40*max(0,n2(x,y,.2,7)+.25))+max(0,y-5.5)*.12*ss(1.3,3.6,d)+.9*ss(8.5,12.5,abs(x))*ss(4,9,y)
    return h-.05+.02*n2(x,y,4,1)
def asche(x,y): return ss(3.5,1.7,math.hypot(x-KX,(y-KY)*1.1)+.5*n2(x,y,.9,4))
mat=zwei((('forest_leaves_03',3.6),dict(ton=(1,.84,.74),hell=.80,rau=1.,nass=.06,objekt=False,sat=.7)),(('brown_mud_leaves_01',5.0),dict(ton=(.95,.93,1),hell=.62,rau=.75,nass=.22,objekt=False,sat=.6)))
fleck(mat,.30,(.40,.44,.44),(1.25,1.08,.92)); g=boden(hoch,mat,(560,620)); attribut(g,lambda x,y:max(asche(x,y),1-ss(-.2,.9,W.d(x,y)-1.05+1.0*n2(x,y,.8,5)+.5*n2(x,y,2.6,2)))); H=lambda x,y:hoch(x,y)-.05
rinde=stoff('bark_brown_02',1.7,(.72,.72,.78),.70,sat=.5,relief=1.6); ast=stoff('pine_bark',1.4,(.7,.70,.76),.5,sat=.4)
holzr=stoff('bark_brown_02',.8,(.78,.52,.44),.62,sat=.9,relief=1.2); fels=stoff('mossy_rock',1.6,(.8,.88,.86),.75,sat=.45); EM=brocken(fels,8,5)
dornm=glatt('dornm',(.17,.085,.05),.42,0,.5,(.5,.2,.1)); welk=blattstoff('welk',(.15,.055,.022),(.07,.028,.014),.7); rot=blattstoff('rot',(.20,.030,.020),(.09,.018,.012),.6)
DV,DF,BL=[],[],[]
def stachel(p,n,l,r):
    n=n.normalized(); a=n.orthogonal().normalized(); b=n.cross(a); k=len(DV); 
    for w in (0,2.094,4.189): DV.append(tuple(p+(a*math.cos(w)+b*math.sin(w))*r))
    DV.append(tuple(p+n*l+Vector((0,0,-.18*l)))); DF.extend([(k,k+1,k+3),(k+1,k+2,k+3),(k+2,k,k+3)])
def ranke(P,r,dicht=1.,laub=.25,duenn=.55):
    """Dornenranke durch Stützpunkte: glatt gezogen, unruhig, mit gebogenen Dornen und wenigen welken Blättern."""
    P=[Vector(p) for p in P]; P=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; Q=[]; ph=R.random()*9
    for i in range(1,len(P)-2):
        a,b,c,d=P[i-1:i+3]; n=max(3,int((c-b).length/.13))
        for k in range(n): t=k/n; Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    m=len(Q); Q=[p+Vector((noise.noise(Vector((i*.17,ph,0))),noise.noise(Vector((i*.17,ph,5))),noise.noise(Vector((i*.17,ph,9)))))*r*1.9 for i,p in enumerate(Q)]
    rad=[r*(1-duenn*i/m)*(1+.12*math.sin(i*1.9+ph)) for i in range(m)]; rohr([tuple(p) for p in Q],rad,holzr,2)
    for i in range(1,m-1):
        t=(Q[i+1]-Q[i-1]).normalized()
        if R.random()<.62*dicht:
            n=(Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1)))); n=(n-t*n.dot(t)); 
            if n.length<.05: continue
            n.normalize(); l=(.10+1.5*rad[i])*R.uniform(.7,1.5); stachel(Q[i]+n*rad[i]*.7,n+t*.25,l,max(.014,rad[i]*.42))
        if R.random()<laub: BL.append((tuple(Q[i]+Vector((R.gauss(0,.12),R.gauss(0,.10),R.gauss(0,.10)))),(R.gauss(0,1),-1+R.gauss(0,.6),R.gauss(.4,.6))))
    return Q
# Tunnel: vier Bögen aus dicken Ranken über dem Pfad, jeder höher und wilder als die Reihe davor
HL=[] # Laternen: Ort, Länge des Seils
def bogen(x,y,b,h,r,zahl,neig):
    for i in range(zahl):
        dx,dy=R.gauss(0,.35),R.gauss(0,.45); l=b+R.gauss(0,.25); re=b+R.gauss(0,.25); hh=h+R.gauss(0,.45); X0,X1=x-l+dx,x+re+dx
        P=[(X0-.5*R.random(),y+dy,H(X0,y+dy)-.3),(X0-.25,y+dy+R.gauss(0,.2),H(X0,y)+hh*.45),(X0+l*.45,y+dy+R.gauss(0,.3),H(x,y)+hh*.93),(x+dx+neig,y+dy+R.gauss(0,.3),H(x,y)+hh*1.04),(X1-re*.4,y+dy+R.gauss(0,.3),H(x,y)+hh*.88),(X1+.2,y+dy+R.gauss(0,.2),H(X1,y)+hh*.40),(X1+.6*R.random(),y+dy,H(X1,y+dy)-.3)]
        Q=ranke(P if R.random()<.5 else P[::-1],r*R.uniform(.6,1.25),1.,.22,.45)
        for _ in range(2): # Seitentriebe
            j=R.randrange(len(Q)//4,3*len(Q)//4); p=Q[j]; s_=R.choice((-1,1)); ranke([p,p+Vector((s_*.6,-.2,.5)),p+Vector((s_*1.3,-.4+R.gauss(0,.3),.35)),p+Vector((s_*1.8,-.5,-.45+R.gauss(0,.3)))],r*.38,1.2,.4,.7)
bogen(4.75,6.1,2.1,3.5,.15,5,.2); bogen(5.0,8.4,2.2,3.9,.17,5,-.2); bogen(5.8,10.6,2.3,4.3,.19,5,.3); bogen(6.8,13.0,2.4,4.7,.2,4,0)
# Dickicht: überhängende Ranken in Nestern, hinten hoch, zum Feld hin niedrig
def busch(x,y,k,zahl):
    for i in range(zahl):
        a=R.random()*6.283; l=k*R.uniform(1.0,2.1); h=k*R.uniform(.9,1.9); X=x+R.gauss(0,.35*k); Y=y+R.gauss(0,.3*k); c,s_=math.cos(a)*l,math.sin(a)*l*.6
        ranke([(X,Y,H(X,Y)-.2),(X+c*.2,Y+s_*.2,H(X,Y)+h*.75),(X+c*.6,Y+s_*.6,H(X,Y)+h),(X+c,Y+s_,H(X+c,Y+s_)+h*.45),(X+c*1.15,Y+s_*1.15,H(X+c,Y+s_)+.02)],k*R.uniform(.045,.10),.9,.30,.6)
for x,y,k,z in ((1.6,6.6,1.25,9),(.2,8.6,1.6,10),(8.2,6.4,1.3,9),(9.6,8.4,1.7,10),(-2.4,9.6,1.6,10),(-4.6,8.6,1.2,8),(11.9,7.0,1.5,9),(13.4,9.6,1.9,9),(-13.4,8.8,1.7,9),(-12.9,5.2,1.0,7),(12.9,4.0,1.05,8),(-1.0,6.2,.7,6),(7.9,4.6,.75,6),(-14.2,-3.4,.85,6),(14.0,-3.2,.95,7),(12.6,-6.0,.9,6),(-12.2,-6.6,.9,6),(3.2,11.8,1.9,8),(-6.6,11.6,1.8,8)): busch(x,y,k,z)
# Tote Bäume dahinter, einer vorn rechts ist von Ranken erwürgt
for x,y,k,sd,d in ((-13.2,10.6,1.15,44,2.0),(-5.2,12.6,1.05,7,.6),(-.8,12.6,1.2,19,3.1),(2.0,14.2,1.1,23,1.0),(10.2,12.0,1.25,31,4.0),(13.8,12.6,1.2,52,.3),(-9.6,13.0,1.2,61,1.4)):
    o=baum(sd,x,y,k,rinde,6.8,.44,1.0,R.gauss(0,.08)); o.location.z=H(x,y)-.1; o.rotation_euler.z=d; o.pass_index=0
BX,BY=12.2,5.6; o=baum(41,BX,BY,1.2,rinde,6.4,.66,.95,-.10); o.location.z=hoch(BX,BY)-.1; o.rotation_euler.z=.4; o.pass_index=0
for k in range(5):
    P=[]; a0=k*1.3
    for j in range(15): a=a0+j*.62; r=(.98-.022*j)*(1.0+.08*math.sin(j)); P.append((BX+r*math.cos(a)-.03*j,BY+r*math.sin(a),H(BX,BY)+.05+j*.27+.10*k))
    ranke(P,.085,1.1,.18,.4)
# Der umgestürzte Riese: liegt hinten quer, unter ihm führt nichts mehr durch
stell('dead_tree_trunk_02',-3.4,6.7,H(-3.4,6.7)-.1,1.35,-.22); stell('dead_tree_trunk',14.2,-1.0,H(14.2,-1)-.1,1.1,1.9); stell('root_cluster_01',-14.4,-.6,H(-14.4,-.6)-.05,1.0,.6); stell('root_cluster_02',9.6,5.4,H(9.6,5.4)-.05,.9,2.2)
# Kohlenmeiler: Erdhaufen über dem Holz, unten Luftlöcher und ein Riss, in denen es glüht
erde=stoff('burned_ground_01',1.5,(.85,.78,.74),.62,sat=.5); EE=brocken(erde,8,9,.3); kohle=stoff('burned_ground_01',.7,(.4,.38,.38),.45,sat=.2)
glut=leucht('glut',(1,.27,.045),20); glut2=leucht('glut2',(1,.42,.09),34)
def meiler():
    n,m=64,22; V=[]
    for j in range(m+1):
        u=j/m
        for i in range(n):
            a=6.2832*i/n; r=2.25*math.cos(u*1.45)**.62*(1+.06*n2(math.cos(a)*2,math.sin(a)*2+u*3,1.1,2)); z=2.35*math.sin(u*1.5)**.9+.05*n2(a*3,u*8,1.2,4)
            V.append((r*math.cos(a),r*math.sin(a),z))
    netz('meiler',V,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(m) for i in range(n)]+[tuple(m*n+i for i in range(n))],erde,True)
    def ort(a,u,t=.05): r=2.25*math.cos(u*1.45)**.62*(1+.06*n2(math.cos(a)*2,math.sin(a)*2+u*3,1.1,2))-t; return (r*math.cos(a),r*math.sin(a),2.35*math.sin(u*1.5)**.9+.05*n2(a*3,u*8,1.2,4))
    def riss(a,u,da,n,r,t=0): # Glut in gezackten, verästelten Rissen
        P=[]
        for j in range(n):
            P.append(ort(a,u,.03)); 
            if t<2 and j>1 and R.random()<.34: riss(a,u,da+R.choice((-1,1))*R.uniform(.05,.12),max(3,int((n-j)*.6)),r*.6,t+1)
            a+=da*.5+R.gauss(0,.045); u=min(.86,u+R.uniform(.018,.055))
        if len(P)>2: rohr(P,[r*(1-.8*j/n)*R.uniform(.55,1.35) for j in range(len(P))],glut2 if t==0 else glut,1)
    riss(4.55,.06,-.02,15,.055); riss(5.15,.05,.02,10,.042); riss(4.05,.06,.0,8,.035); riss(5.6,.06,-.02,7,.03)
    for i in range(9): # Luftlöcher ringsum
        a=3.35+i*.36; r=2.16; kugel(r*math.cos(a),r*math.sin(a),.36+.05*math.sin(i*2),.12,glut,.8,10); block(EE,2.34*math.cos(a+.10),2.34*math.sin(a+.10),.10,.24,.2,.24,R,a); block(EE,2.34*math.cos(a-.10),2.34*math.sin(a-.10),.10,.22,.2,.26,R,a); block(EE,2.30*math.cos(a),2.30*math.sin(a),.46,.34,.2,.14,R,a)
    for i in range(520): a=R.random()*6.283; u=R.random()**1.3*.9; r=2.25*math.cos(u*1.45)**.62; g_=.05+.12*R.random()**2; block(EE,(r-.02)*math.cos(a),(r-.02)*math.sin(a),2.35*math.sin(u*1.5)**.9-g_*.45,g_*1.2,g_,g_,R,R.random()*6) if not (3.9<a<5.8 and u<.6 and R.random()<.8) else None
    for i in range(10): a=6.283*i/10; rohr([(.30*math.cos(a),.30*math.sin(a),2.2),(.42*math.cos(a),.42*math.sin(a),2.62+R.gauss(0,.06))],.06,ast,2)
    kugel(0,0,2.34,.30,glut,.35,14)
gruppe(meiler,KX,KY,hoch(KX,KY)-.12,0,(0,.03))
for i in range(90): a=R.random()*6.283; d=2.3+abs(R.gauss(0,.7)); x,y=KX+d*math.cos(a),KY+d*math.sin(a)*.9; g_=R.uniform(.05,.17); block(EE,x,y,hoch(x,y)-.03,g_*1.5,g_,g_,R,R.random()*6)
# Holzstoß, Hackklotz mit Axt, Korb
def scheite(n,b):
    i=0
    for lage in range(4):
        for k in range(n-lage): x=(k-(n-lage-1)/2)*.33+R.gauss(0,.02); r=.15+R.gauss(0,.015); rohr([(x,-.85+R.gauss(0,.08),.16+lage*.28),(x+R.gauss(0,.03),.85+R.gauss(0,.08),.16+lage*.28)],r,ast,4)
gruppe(lambda:scheite(6,1),-5.9,7.4,H(-5.9,7.4),.35); stell('tree_stump_01',-6.6,4.7,H(-6.6,4.7)-.05,.95,.3); stell('wooden_axe',-6.55,4.55,H(-6.6,4.7)+.42,1.2,.5,None,(.9,.3)); stell('wicker_basket_01',-11.6,4.0,H(-11.6,4.0),1.1,.4)
# Laternen an den Ranken und zwei, die einfach liegen blieben
seil=glatt('seil',(.10,.07,.045),.8,0,.2,(.3,.2,.1)); docht=leucht('docht',(1,.50,.14),30); LA=[]
def laterne(x,y,z,k,seillang,dreh=0,brennt=True):
    k*=1.45; z-=.25; seillang+=.25
    rohr([(x+R.gauss(0,.03),y,z+seillang),(x,y,z+.52*k)],.016,seil,1); stell('wooden_lantern_01',x,y,z,k,dreh,None,(R.gauss(0,.10),R.gauss(0,.10)))
    if brennt: kugel(x,y,z+.27*k,.085*k,docht,1.6,10); LA.append((x,y-.42*k,z+.20*k))
for x,y,z,k,l,d in ((4.15,5.95,2.35,1.05,1.0,.2),(5.75,6.2,1.75,.95,1.5,1.0),(4.9,8.3,2.7,1.1,1.0,.6),(6.6,10.4,3.0,1.1,1.0,.1),(.6,8.0,1.75,1.0,.9,.5),(9.4,7.7,2.25,1.05,.7,.9),(-3.6,8.9,2.0,1.0,.8,.3)): laterne(x,y,H(x,y)+z,k,l,d,(x,y)!=(9.4,7.7))
laterne(2.55,4.75,H(2.55,4.75)-.03,1.0,0,.9); stell('wooden_lantern_01',8.6,3.7,H(8.6,3.7)+.02,1.0,.4,None,(1.35,.2)); stell('Lantern_01',10.8,3.6,H(10.8,3.6),1.2,.4,None,(0,.2))
# Seine Stacheln: armlang, hell und dunkel geringelt, im Stamm und am Rand im Boden
hell_=glatt('stachel_h',(.62,.52,.38),.35,0,.4,(.9,.7,.5)); dunk_=glatt('stachel_d',(.055,.035,.025),.35,0,.5,(.4,.2,.1))
def spiess(p,n,l,r=.036):
    p,n=Vector(p),Vector(n).normalized()
    for i in range(9): u,v=i/9,(i+1)/9; f=lambda w:r*(1-w)**.55*(1 if w>.12 else .6+3.3*w); rohr([tuple(p+n*l*u),tuple(p+n*l*v)],[max(.004,f(u)),max(.004,f(v))],dunk_ if i in (2,4,5,7,8) else hell_,3)
for p,n,l in (((11.55,4.98,2.2),(-.6,-.8,.35),1.5),((11.75,4.92,2.75),(-.35,-1,.5),1.35),((11.42,5.1,1.65),(-1,-.6,.25),1.3),((12.3,4.86,2.4),(.2,-1,.35),1.2),((-3.9,6.1,.65),(-.25,-.6,1),1.4),((-3.3,6.2,.7),(.3,-.5,1),1.25),((9.2,3.55,.15),(.4,-.1,1),1.45),((9.75,3.75,.15),(-.2,.1,1),1.3),((-12.0,3.4,.2),(-.4,0,1),1.3),((2.0,4.3,.12),(-.45,.1,1),1.35),((-13.0,-3.6,.2),(.3,0,1),1.4),((11.6,-4.6,.2),(-.35,0,1),1.4)): spiess((p[0],p[1],p[2]+hoch(p[0],p[1])),n,l)
# Bewuchs, Steine, Laub
for i,(x,y,k) in enumerate(((-11.6,3.0,.6),(14.6,1.6,1.0),(-15.0,-4.6,1.1),(6.9,8.0,.5),(-6.9,9.3,.7),(13.0,-7.0,.9),(1.2,5.0,.45))): stell('rock_moss_set_01' if i%2 else 'rock_moss_set_02',x,y,H(x,y)-.22,k,i*1.7,i)
feld=lambda x,y: 0 if -13.0+n2(y,0,.5)<x<13.0 and -4.2+1.2*n2(x,1,.5)<y<3.3+1.2*n2(x,5,.45) else 1
frei=lambda x,y: feld(x,y)*ss(1.4,2.4,W.d(x,y))*(0 if asche(x,y)>.25 else 1)
for x,y,p in nest(R,230,(-15,15,-13,11.5),frei,.3,2): stell('fern_02',x,y,H(x,y)+.02,R.uniform(.9,1.7),R.random()*6,R.randrange(4),wind=True)
for x,y,p in nest(R,320,(-15,15,-13,11),frei,.45,9): gras(x,y,H(x,y)+.03,R.uniform(.7,1.2),R)
for x,y,p in nest(R,60,(-15,15,-7,10),frei,.5,21): stell('nettle_plant',x,y,H(x,y),R.uniform(.9,1.5),R.random()*6,R.randrange(3),wind=True)
for x,y,p in nest(R,60,(-14,14,-12,9),lambda x,y:.5+.5*frei(x,y),.6,31): stell('bark_debris_01',x,y,hoch(x,y)+.01,R.uniform(.5,1.1),R.random()*6,R.randrange(4))
for x,y,p in nest(R,34,(-14,14,-12,9),lambda x,y:.25+.75*frei(x,y),.5,33): stell('dry_branches_medium_01',x,y,hoch(x,y)+.03,R.uniform(.7,1.3),R.random()*6,R.randrange(4))
for x,y,p in nest(R,150,(-14,14,-7,9),lambda x,y:.12+.6*math.exp(-((W.d(x,y)-1.1)/.8)**2),.7,35): g_=.05+.15*R.random()**3; block(EM,x,y,hoch(x,y)-g_*.3,g_*1.4,g_,g_*.8,R,R.random()*6)
# Niedrige Ranken kriechen vom Rand ins Feld
for x,y,a,l in ((-11.8,2.9,-.3,2.6),(10.9,2.7,3.6,2.8),(7.4,3.6,3.9,2.2),(-2.2,4.6,-.9,1.7),(-12.6,-4.6,.5,2.8),(12.4,-4.2,2.7,2.8),(-6.5,-8.2,.4,2.6),(4.5,-9.0,2.9,2.8),(9.5,-9.6,.3,2.2),(-1.5,-10.4,.2,2.4),(1.0,4.9,-1.9,1.6)):
    P=[(x,y,hoch(x,y)+.1)]
    for j in range(1,6): a+=R.gauss(0,.5); x+=math.cos(a)*l/5; y+=math.sin(a)*l/5*.7; P.append((x,y,hoch(x,y)+(.22 if j%2 else .05)))
    ranke(P,.05,1.2,.25,.6)
netz('dornen',DV,DF,dornm); blaetter(BL,rot,R,(.07,.15),True)
L=[]
for x,y,p in nest(R,6500,(-14.5,14.5,-12.5,9.5),lambda x,y:.16+.5*ss(-4,-7,y)+.88*math.exp(-((W.d(x,y)-1.5)/.6)**2),.8,40): L.append(((x,y,max(hoch(x,y),-.21)+.02),(R.gauss(0,.35),R.gauss(0,.35),1)))
blaetter(L,welk,R,(.08,.19),False)
print('LATERNEN',[(round(960+x*69),round(z*57.9+y*37.6,1)) for x,y,z in LA])
X=vier(M=.75,feuer=(KX+.7,KY-3.1),lampen=LA,mond=(1.5,9,14),wolke=(-8,-7,10),Sk=1); X['F'][0].append(licht('POINT',(KX,KY,H(KX,KY)+3.1),(1,.40,.12),110,.3,name='F'))
for l_ in X['F'][0][1:1+len(LA)]: l_.data.energy=150
X['M'][0].append(licht('POINT',(6.4,12.2,2.6),(.55,.72,1),520,.8,name='M')); X['S'][0].append(licht('POINT',(6.4,12.2,2.6),(.6,.75,1),900,.8,name='S')) # Mondnebel hinter dem Tunnel
rechnen('dorn',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
