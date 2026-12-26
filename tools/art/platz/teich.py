import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Der stille Teich: Am Ufer stehen Schuhe, paarweise, jedes Jahr ein Paar mehr. Daneben ein Spinnrad und eine Laterne, die jemand brennen ließ. Das Mühlrad steht still, an rostigen Ketten hängen Haken ins Wasser.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(12); WZ=-.075
U=lambda y: 1.7-.16*y+.9*n2(y,3,.30,4)+.25*n2(y,1,1.3,8)-3.2*ss(3.2,6.5,y) # Uferlinie, läuft schräg durchs Feld und hinten nach links
P_=Weg([(-22,-1.8),(-14,-1.2),(-8,-.9),(-3.5,-1.0),(.5,-1.7),(2.4,-2.4)])
def hoch(x,y):
    t=x-U(y); land=1-ss(-2.6,.35,t); h=-.17+.42*land+.05*n2(x,y,.6,2)*(.4+land)+.022*n2(x,y,2.4,4)-.10*(1-ss(.5,1.5,P_.d(x,y)+.3*n2(x,y,.7,3)))*land
    h+=.55*ss(8.0,12.5,-x)*ss(3.6,7,y)+max(0,y-6)*.05*land+.13*ss(.30,.46,n2(x,y,.42,17))*(1-land)*ss(3,5,abs(y+.5)) # flache Bänke außerhalb des Felds
    return h-.9*ss(4.8,6.4,y)*ss(-.5,1.5,t)
mat=zwei((('leaves_forest_ground',4.2),dict(ton=(.62,.86,.72),hell=.62,rau=.95,nass=.10,objekt=False,sat=.6)),(('brown_mud_03',4.4),dict(ton=(.60,.78,.80),hell=.52,rau=.7,nass=.42,objekt=False,sat=.45))); fleck(mat,.45,(.45,.58,.5),(1.25,1.15,1.0))
g=boden(hoch,mat,(560,620)); attribut(g,lambda x,y:max(ss(-1.6,-.3,x-U(y)+.7*n2(x,y,.9,5)),.8*(1-ss(.5,1.3,P_.d(x,y)+.5*n2(x,y,1.1,6)))))
wo=wasser(WZ,y1=40,rau=.055); [setattr(n_.inputs['Strength'],'default_value',.22) for n_ in wo.data.materials[0].node_tree.nodes if n_.type=='BUMP']; H=lambda x,y:hoch(x,y)-.04; W0=lambda x,y:max(H(x,y),WZ)
# Der Mond steht nur im Wasser zu sehen
mm=leucht('mond',(.72,.95,1),2.6,'M'); md=walze(0,0,0,2.3,.02,mm,40); md.location=(3.9,60,39.6); md.rotation_euler=(math.radians(57),0,0); md.visible_diffuse=False; md.visible_shadow=False
moos=fleck(stoff('mossy_brick',2.6,(.58,.80,.76),.60,sat=.45),.8,(.40,.60,.5),(1.15,1.1,1.05)); E=brocken(moos,10,3,.74); fels=stoff('mossy_rock',1.6,(.62,.88,.80),.62,sat=.5); EM=brocken(fels,8,5)
holz=fleck(stoff('medieval_wood',1.3,(.66,.80,.78),.42,.5,.25,sat=.4),.9,(.4,.58,.5),(1.1,1.05,1)); nass=fleck(stoff('dark_wood',1.4,(.62,.82,.78),.42,.4,.3,sat=.4),1.3,(.45,.7,.55),(1.1,1.05,1)); rinde=stoff('bark_brown_02',1.7,(.62,.74,.72),.60,sat=.4,relief=1.6); ast=stoff('pine_bark',1.4,(.6,.70,.66),.45,sat=.4)
rost=fleck(stoff('burned_ground_01',.7,(1.0,.52,.32),.85,.55,sat=.8),4,(.55,.5,.5),(1.25,1.0,.8)); algen=blattstoff('algen',(.018,.065,.040),(.045,.115,.06),.4)
weide=blattstoff('weide',(.045,.090,.062),(.115,.155,.085),.45); seerose=blattstoff('seerose',(.020,.070,.044),(.050,.115,.060),.28); bluete=blattstoff('bluete',(.72,.80,.82),(.92,.93,.90),.5); halm=blattstoff('halm',(.050,.075,.045),(.13,.135,.070),.6); kolben=glatt('kolben',(.055,.028,.014),.9)
def kette(a,b,durch=0.,g=.085,r=.017,haken=0):
    """Eiserne Kette aus einzelnen Gliedern, haken = Größe des Hakens am Ende."""
    a,b=Vector(a),Vector(b); L=(b-a).length*(1+durch*.6); n=max(2,int(L/(g*1.62))); P=[a.lerp(b,i/n)-Vector((0,0,durch*4*(i/n)*(1-i/n))) for i in range(n+1)]
    for i in range(n):
        d=(P[i+1]-P[i]).normalized(); q_=d.cross(Vector((0,1,.2))).normalized(); q_=q_ if i%2 else q_.cross(d); c=(P[i]+P[i+1])/2; q_=(q_+Vector((R.gauss(0,.12),R.gauss(0,.12),0))).normalized()
        rohr([tuple(c+d*g*(1.05*math.cos(w))+q_*g*.62*math.sin(w)) for w in [k*math.tau/10 for k in range(10)]],r,rost,1,True)
    if haken:
        k=haken; e=P[-1]; rohr([tuple(e+Vector((x*k,0,z*k))) for x,z in ((0,.05),(0,-.45),(.03,-.80),(.20,-1.04),(.46,-1.02),(.60,-.80),(.58,-.55))],[.075*k,.075*k,.085*k,.085*k,.07*k,.05*k,.006*k],rost,3)
# Wehr und Mühle: Mauer, der Rest des Radhauses, das große Rad steht still
WE=Weg([(-1.4,9.9),(3.0,9.3),(8,9.4),(13,8.7),(18,8.9)]); mauer(WE,2.5,.9,E,R,hoehe=lambda q:.92-.10*math.sin(q*23)-.5*math.exp(-((q-.27)/.035)**2),stein=(.4,.95),lage=.30)
def muehle():
    b=6.6; f=Weg([(-b/2,0),(b/2,0)]); mauer(f,6.6,.75,E,R,hoehe=lambda q:max(.42,1.0-.72*ss(.52,1,q))+.05*math.sin(q*29),stein=(.4,.85),lage=.29,loch=lambda u,z:(abs(u-1.5)<.62 and 3.1<z<4.4) or ((u-1.5)**2+(z-4.4)**2<.62**2 and z>=4.4))
    for i in range(9): a=math.pi*i/8; block(E,-b/2+1.5+.72*math.cos(a),-.1,4.4+.72*math.sin(a)-.14,.28,.85,.26,R,0,(0,-a+math.pi/2))
    st=Weg([(-b/2,0),(-b/2-.1,5)]); mauer(st,6.4,.7,E,R,hoehe=lambda q:.98-.35*q,lage=.29)
    for k in range(20): block(E,-b/2-.05,-.32,k*.33,.72,.85,.34,R)
    kiste(-1.9,-1.2,6.3,.26,3.6,.28,holz,.03,.02,.05); kiste(.55,-.7,6.0,.24,2.4,.26,holz,-.05,.02,-.06) # Balken, an denen die Ketten hängen
    for i in range(5): kiste(-2.6+i*.72,.35,6.5+.16*i%.3,.16,3.4,.14,holz,R.gauss(0,.05),.015,-.55+R.gauss(0,.05))
gruppe(muehle,6.6,10.3,-.55,-.10,(0,.012))
kette((4.7,7.6,5.75),(4.75,7.6,1.3),haken=.62); kette((4.7,8.6,5.7),(7.2,8.4,5.35),.55)
def muehlrad():
    r=2.75; b=1.05
    for y in (-b/2,b/2):
        for rr,d in ((r,.15),(r*.74,.11)): rohr([(rr*math.cos(i*math.tau/36),y,rr*math.sin(i*math.tau/36)) for i in range(36)],d,nass,2,True)
        for i in range(8): a=i*math.tau/8+.2; rohr([(.15*math.cos(a),y,.15*math.sin(a)),(r*math.cos(a),y,r*math.sin(a))],[.10,.085],nass,2)
    for i in range(22):
        if i in (3,4,11): continue # Schaufeln fehlen
        a=i*math.tau/22+.05; k=kiste(0,0,0,.72,b*1.02,.055,nass,0,.01); k.location=(r*.89*math.cos(a),0,r*.89*math.sin(a)); k.rotation_euler=(0,-a+.30+R.gauss(0,.04),0)
    w=walze(0,0,-1.3,.24,2.6,nass,16); w.rotation_euler=(math.pi/2,0,0); w.location=(0,0,0)
    V=[]; F=[]
    for i in range(520): # Algenbart hängt an Kranz und Schaufeln
        a=R.random()*math.tau; rr=r*R.choice((1,1,.74,.9)); x,y,z=rr*math.cos(a),R.uniform(-.6,.6),rr*math.sin(a)-.05; L=.12+.55*R.random()**2; w_=R.uniform(.010,.028); k=len(V); dx=R.gauss(0,.03); V+=[(x-w_,y,z),(x+w_,y,z),(x+w_*.7+dx,y,z-L*.6),(x-w_*.7+dx,y,z-L*.6),(x+dx,y,z-L)]; F+=[(k,k+1,k+2,k+3),(k+3,k+2,k+4)]
    netz('algen',V,F,algen)
gruppe(muehlrad,8.6,7.5,1.55,.16)
# Trauerweiden: Ruten fallen als Vorhang bis aufs Wasser
def trauerweide(x,y,seed,hoehe,dick,krone,zahl,neig=0,frei=None):
    R_=random.Random(seed); z0=hoch(x,y); b=baum(seed,x,y,1,rinde,hoehe,dick,.8,neig); b.location.z=z0; V=[];F=[];Z=[]; kx,ky,kz,ra,rb,rh=krone
    for i in range(zahl):
        a=R_.random()*math.tau; u=R_.random()**.55; px,py=kx+ra*u*math.cos(a),ky+rb*u*math.sin(a); pz=kz+rh*math.sqrt(max(0,1-u*u))*R_.uniform(.7,1.05); a_=Vector((px,py,pz)); aus=Vector((math.cos(a),math.sin(a)*.8,0)); L=R_.uniform(.45,1.)*(pz-W0(px,py)-(.25 if u>.6 else 1.6)); n=int(L/.115)
        if n<4 or frei and frei(px,py): continue
        P=[]; w=R_.random()*6
        for k in range(n+1): t=k/n; P.append(a_+aus*(.75*(1-(1-t)**2.4))+Vector((.05*math.sin(t*5+w),.04*math.cos(t*4+w),-L*t**1.25+.18*math.sin(math.pi*min(1,t*4)))))
        for k in range(n):
            p=P[k]; d=(P[k+1]-p).normalized(); s_=Vector((-d.z,0,d.x)); f=R_.random()
            j=len(V); V+=[tuple(p-s_*.006),tuple(p+s_*.006),tuple(P[k+1]+s_*.005),tuple(P[k+1]-s_*.005)]; F.append((j,j+1,j+2,j+3)); Z+=[.1]*4
            for sx in (-1,1):
                l=R_.uniform(.13,.24); e=(d*.80+s_*sx*R_.uniform(.35,.8)+Vector((0,R_.gauss(0,.35),0))).normalized(); q_=e.cross(Vector((R_.gauss(0,.5),1,R_.gauss(0,.5)))).normalized()*l*.105; j=len(V); V+=[tuple(p),tuple(p+e*l*.45+q_),tuple(p+e*l),tuple(p+e*l*.45-q_)]; F.append((j,j+1,j+2,j+3)); Z+=[f]*4
    o=netz('weide',V,F,weide); o.data.attributes.new('zufall','FLOAT','POINT').data.foreach_set('value',Z); o.pass_index=1
trauerweide(-7.6,8.2,5,6.6,.62,(-6.9,7.7,5.2,5.4,2.6,2.3),760,.12,lambda x,y:-6.6<x<-1.6 and y<6.4)
trauerweide(14.2,4.6,8,6.0,.46,(13.2,4.9,5.0,3.0,2.2,1.9),330,-.25)
kette((-3.4,6.9,5.2),(-3.35,6.9,1.75),haken=.5)
# Pfähle im Wasser, einer trägt noch seine Kette
def pfahl(x,y,h,r,k): gruppe(lambda:(rohr([(0,0,-1),(.02,.01,h*.5),(0,0,h)],[r*1.05,r,r*.9],nass,3),walze(0,0,h-.02,r*.9,.03,holz,12)),x,y,0,R.random()*3,k)
pfahl(11.0,5.4,1.7,.17,(.05,.10)); pfahl(12.2,5.0,1.1,.15,(-.08,-.06)); pfahl(9.6,-5.4,.9,.15,(.06,-.12)); pfahl(10.5,-5.9,.6,.14,(0,.1)); kette((11.1,5.35,1.45),(9.7,5.0,-.05),.12); kette((11.15,5.3,1.5),(12.15,4.9,.95),.22); kette((9.6,-5.45,.75),(10.5,-5.95,.45),.14)
# Schuhe am Ufer: Holzschuhe, immer zwei
hs=[fleck(stoff(n,.6,t,h_,.6,.05,sat=.6),5,(.6,.6,.6),(1.2,1.1,1)) for n,t,h_ in (('medieval_wood',(1,.86,.70),1.0),('wood_planks_dirt',(.95,.85,.75),.9),('dark_wood',(1,.75,.6),1.0))]; innen=glatt('innen',(.012,.010,.008),1)
def schuh(m,l=1.):
    n=22; k=16; V=[]; F=[]
    for i in range(n+1):
        t=i/n; x=-.17+.36*t; b=.062*(1-.95*abs(2*t-1)**4.5)**.5*(1.12-.30*math.exp(-((t-.36)/.16)**2)) ; h=.075+.055*(1-ss(0,.35,t))+.03*math.exp(-((t-.62)/.16)**2); z1=h*(1-.75*ss(.86,1,t))+.055*ss(.8,1,t); z0=.05*ss(.72,1,t)+.012*math.exp(-((t-.33)/.1)**2)
        for j in range(k): a=j*math.tau/k; c,s_=math.cos(a),math.sin(a); V.append((x,b*c*abs(c)**-.25 if abs(c)>1e-3 else 0,z0+(z1-z0)*(.5+.5*s_)))
    F=[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(n) for j in range(k)]+[tuple(range(k)),tuple(n*k+j for j in range(k))[::-1]]; o=netz('schuh',V,F,m,True)
    d=netz('loch',[(-.055+.092*math.cos(a),.044*math.sin(a),.107+.026*(math.cos(a)<-.1)*-math.cos(a)) for a in [j*math.tau/18 for j in range(18)]],[tuple(range(18))],innen); rohr([(-.055+.092*math.cos(a),.046*math.sin(a),.106+.026*max(0,-math.cos(a))) for a in [j*math.tau/18 for j in range(18)]],.0085,m,1,True); return o
SCH=[(-7.0,-4.9,.3),(-8.2,-5.5,.1),(-5.6,-5.4,-.1),(-3.6,4.1,.2),(-2.7,3.75,.1),(-1.75,3.95,-.2),(-.9,3.55,.1),(-4.5,4.6,.5),(-5.35,3.95,.3),(-.35,-4.7,-.1),(.35,-5.4,.2),(-.9,-5.7,.0),(-2.0,-5.1,.4),(-1.9,4.8,.1),(-3.0,5.0,.5)]
for i,(x,y,d) in enumerate(SCH):
    m=hs[i%3]; g_=R.choice((1.5,1.5,1.3,1.1))*1.6
    for sx in (-1,1): dx,dy=-math.sin(d)*sx*.078*g_,math.cos(d)*sx*.078*g_; X_,Y_=x+dx+R.gauss(0,.015),y+dy; gruppe(lambda:schuh(m),X_,Y_,hoch(X_,Y_)-.012,d+R.gauss(0,.09)-.5,(R.gauss(0,.05),R.gauss(0,.05)),g_)
# Spinnrad und Laterne unter der Weide
stell('spinning_wheel_01',-5.0,5.75,H(-5.0,5.75),1.75,-.45); stell('tree_stump_01',-3.55,5.75,H(-3.55,5.75)-.05,.9,1); LZ=0
bpy.context.view_layer.update(); _d=bpy.context.evaluated_depsgraph_get(); _r=bpy.context.scene.ray_cast(_d,Vector((-3.55,5.75,4)),Vector((0,0,-1))); LZ=_r[1].z if _r[0] else .6; print('LATERNE',LZ,flush=True); stell('wooden_lantern_01',-3.55,5.75,LZ-.02,1.35,.4)
# Seerosen treiben in Buchten, ein paar blühen
wasserfrei=lambda x,y:(1 if hoch(x,y)<WZ-.02 else 0)*(0 if -13<x<13.5 and -3.9+.9*n2(x,1,.5)<y<3.0+.9*n2(x,5,.45) else 1)
V=[];F=[];Z=[]; blu=[]
for x,y,p in nest(R,420,(-3,15,-8.5,9),wasserfrei,.42,7):
    r=.10+.20*R.random(); w=R.random()*6.3; k=len(V); V.append((x,y,WZ+.012)); n=15; z=R.random()
    for i in range(n+1): a=w+.22+i*(6.283-.44)/n; e=r*(1+.04*R.gauss(0,1)); V.append((x+e*math.cos(a),y+e*math.sin(a),WZ+.014+.02*R.random()+(.05*r/.3 if R.random()<.1 else 0)))
    F+=[(k,k+1+i,k+2+i) for i in range(n)]; Z+=[z]*(n+2)
    if R.random()<.085: blu.append((x+r*.9,y))
o=netz('seerosen',V,F,seerose); o.data.attributes.new('zufall','FLOAT','POINT').data.foreach_set('value',Z)
V=[];F=[];Z=[]
for x,y in blu:
    g_=R.uniform(.12,.18)
    for ring,(n,st,le) in enumerate(((9,.35,1),(8,.8,.9),(6,1.2,.65))):
        for i in range(n):
            a=i*math.tau/n+ring*.3; c,s_=math.cos(a),math.sin(a); k=len(V); sp=lambda u,v:(x+(c*u*math.cos(st)-s_*v)*g_*le,y+(s_*u*math.cos(st)+c*v)*g_*le,WZ+.03+u*math.sin(st)*g_*le); V+=[sp(.05,0),sp(.5,.20),sp(1.05,0),sp(.5,-.20)]; F.append((k,k+1,k+2,k+3)); Z+=[R.random()]*4
o=netz('blueten',V,F,bluete); o.data.attributes.new('zufall','FLOAT','POINT').data.foreach_set('value',Z)
# Ufer: Steine, Schilf, Farn, Gras, treibende Weidenblätter
for i,(x,y,k) in enumerate(((-.3,5.3,.8),(3.0,-6.3,.8),(-12.6,-6.6,1.1),(-14.6,3.8,1.2),(13.8,-6.4,1.0),(14.6,1.2,.7))): stell('rock_moss_set_01' if i%2 else 'rock_moss_set_02',x,y,W0(x,y)-.22,k,i*1.7,i)
stell('dead_tree_trunk_02',5.6,-6.9,-.22,.9,.25)
feld=lambda x,y:-13.2+n2(y,0,.5)<x<13.4 and -3.9+1.0*n2(x,1,.5)<y<3.0+1.0*n2(x,5,.45)
ufer=lambda x,y: math.exp(-((x-U(y)-.3)/.75)**2)*(0 if feld(x,y) or any((x-a)**2+(y-b)**2<.8 for a,b,_ in SCH) else 1)+(.55*ss(6,8,y)*ss(10,13,x) if not feld(x,y) else 0)+(.7 if y<-6.2 and x>6.5 else 0)
for x,y,p in nest(R,125,(-15,15,-8.5,9.5),ufer,.45,2): schilf(x,y,W0(x,y),R,halm,kolben,R.randrange(7,15),(1.0,2.3) if y>3 else (.6,1.3))
land=lambda x,y:(1-ss(-1.4,-.1,x-U(y)))*(0 if feld(x,y) or any((x-a)**2+(y-b)**2<.30 for a,b,_ in SCH) or (x+4.4)**2+(y-5.6)**2<2.0 else 1)
for x,y,p in nest(R,210,(-15,3,-8.5,10),land,.4,9): gras(x,y,H(x,y)+.02,R.uniform(.7,1.2),R)
for x,y,p in nest(R,90,(-15,3,-8.5,10),land,.35,4): stell('fern_02',x,y,H(x,y)+.02,R.uniform(.9,1.6),R.random()*6,R.randrange(4),wind=True)
for x,y,p in nest(R,190,(-14,4,-5,6),lambda x,y:.5*(1-ss(-.8,.6,x-U(y))),.8,35): g_=.05+.15*R.random()**3; block(EM,x,y,hoch(x,y)-g_*.3,g_*1.4,g_,g_*.8,R,R.random()*6)
for x,y,p in nest(R,150,(-2,5,-8,6),lambda x,y:math.exp(-((x-U(y)+.1)/.5)**2),.8,36): g_=.05+.16*R.random()**2; block(EM,x,y,hoch(x,y)-g_*.4,g_*1.4,g_,g_*.8,R,R.random()*6)
L=[((x,y,W0(x,y)+.055),(R.gauss(0,.25),R.gauss(0,.25),1)) for x,y,p in nest(R,1100,(-14.5,14.5,-6.5,7.5),lambda x,y:.5,.7,40)]; blaetter(L,weide,R,(.05,.10),False)
lauf=lambda f:efeu; lb=blattstoff('efeu',(.020,.055,.032),(.05,.095,.045))
for a,h0 in ((-1.9,.3),(1.2,.2),(3.0,.3)): efeu((a,h0),lambda u,b_:(Vector((6.6+u,10.3-.42-u*.10+.04*n2(u,b_,3),b_-.5)),(0,-1,0)) if abs(u)<3.3 and 0<b_<(6.4 if u<.2 else 4.4) and not (abs(u+1.8)<.7 and 3.0<b_<5.1) else None,R,lb,ast,46,7,s=(.09,.18))
sitz((4.75,7.6),(11.0,5.4),(12.2,5.0),(8.6,7.5),(-3.55,5.75))
X=vier(M=.52,lampen=((-3.55,5.60,LZ+.42),),mond=(7,13,12),wolke=(-8,-7,10)); X['F'][0][0].hide_render=True; X['M'][0][0].data.color=(.44,.86,.92); mk=[licht('AREA',(3.6,4.6,5.2),(.45,.88,.95),330,2.2,(9.0,7.6,1.6),name='M'),licht('AREA',(-12,2.5,6),(.45,.85,.9),190,2.5,(-6.5,7.4,2.5),name='M')]
for l_ in mk: l_.visible_glossy=False
X['M']=(X['M'][0]+mk,(.20,.50,.56),.045)
v=licht('POINT',(-4.0,4.5,LZ+.9),(1,.50,.18),120,.4,name='F'); v.visible_glossy=False; X['F']=(X['F'][0][1:]+[v],(0,0,0),0)
rechnen('teich',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
