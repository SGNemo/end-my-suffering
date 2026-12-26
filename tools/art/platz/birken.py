import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Der Birkenwald: Hier lagerte eine ganze Jagdgesellschaft, um das Einhorn zu fangen. Geblieben sind ihr zerrissenes Zelt, zerbrochene Lanzen in Stämmen und Boden, das Netz zwischen den Bäumen und eine breite, aufgewühlte Spur, die mitten hindurchgeht. Eine Laterne brennt noch.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(23)
W=Weg([(-22,-1.0),(-14,-1.7),(-7,-.7),(-1,-1.2),(5.0,-.5),(8.6,1.2),(10.2,4.2),(8.8,7.4),(7.2,10.6),(6.8,15),(7.4,21)]) # die Spur des Tiers
PF=((3.0,-2.2,1.3,.45),(-5.2,.7,1.1,.4),(9.6,3.0,.7,.6),(-10.6,-2.6,1.2,.45),(8.0,9.0,.6,.7))
ZX,ZY=-8.7,6.7 # Zelt
def pf(x,y): return max(math.exp(-(((x-a)/c)**2+((y-b)/d)**2)*1.4*(1+.8*n2(x,y,.9,a))) for a,b,c,d in PF)
HF=[] # Hufabdrücke
for i in range(120):
    u=R.uniform(.05,.97)*W.lang; p=W.punkt(u,R.gauss(0,.62)); HF.append((p[0],p[1]))
def hoch(x,y):
    d=W.d(x,y); br=1.3+.4*n2(x,y,.4,3); rand=ss(br,br+1.6,d); h=.15*n2(x,y,.30)+.055*n2(x,y,1.2,3)
    h+=rand*(.20+.36*max(0,n2(x,y,.2,7)+.25))+max(0,y-6)*.05*ss(1.3,3.6,d)+.8*ss(9,13,abs(x))*ss(4,9,y)-.05*(1-rand)*(1+n2(x,y,2.2,8))
    for a,b in HF:
        k=math.hypot(x-a,(y-b)*1.1)
        if k<.34: h+=-.085*math.exp(-(k/.12)**2)+.030*math.exp(-((k-.22)/.06)**2)
    return h-.24*pf(x,y)-.05+.02*n2(x,y,4,1)
mat=zwei((('forest_leaves_03',3.5),dict(ton=(1.16,1.0,.60),hell=1.0,rau=1.,nass=.06,objekt=False,sat=.85)),(('brown_mud_leaves_01',4.6),dict(ton=(.90,.90,1),hell=.50,rau=.72,nass=.26,objekt=False,sat=.5)))
fleck(mat,.30,(.42,.46,.50),(1.22,1.10,.95)); g=boden(hoch,mat,(660,700),(-19,19),(-13,25)); H=lambda x,y:hoch(x,y)-.05; wasser(-.215,y1=12,rau=.03)
attribut(g,lambda x,y:1-ss(-.2,.9,W.d(x,y)-1.15+1.0*n2(x,y,.8,5)+.5*n2(x,y,2.6,2)))
weiss=birkenrinde('birke',(.80,.77,.74)); zweig=glatt('zweig',(.050,.036,.034),.6); holz=stoff('medieval_wood',1.1,(.95,.86,.76),.62,sat=.6); splitter=glatt('splitter',(.50,.36,.20),.7); wunde=glatt('wunde',(.030,.012,.010),.6); fels=stoff('mossy_rock',1.6,(.80,.86,.86),.72,sat=.4); EM=brocken(fels,8,5)
eis=rauh(glatt('eis',(.16,.16,.17),.38,.9),14,.02,.5); gelb=blattstoff('gelb',(.34,.215,.045),(.20,.115,.022),.55); blass=blattstoff('blass',(.36,.27,.10),(.22,.15,.045),.6); band=glatt('band',(.16,.018,.022),.85,0,.2,(.6,.1,.1)); plane=rauh(glatt('plane',(.125,.105,.085),.9),5,.03,.5)
seil=glatt('seil',(.13,.10,.065),.85)
BL,ST=[],[]
def birke(x,y,r,h,neig=(0,0),kahl=1.,narbe=None,z0=None):
    """Eine Birke: Stamm mit leichtem Schwung, dünne hängende Zweige, wenige Blätter. narbe: Höhen, in denen das Horn sie aufgerissen hat."""
    z=H(x,y) if z0 is None else z0; ph=R.random()*9; n=26; P=[]; Q=[]
    for i in range(n+1):
        u=i/n; P.append((x+neig[0]*h*u**1.3+.16*math.sin(ph+u*5)*u,y+neig[1]*h*u+.10*math.cos(ph+u*4)*u,z-.25+h*u)); Q.append(r*((1-.72*u)+.55*math.exp(-u*h/.28))*(1+.04*math.sin(i*2.3+ph)))
    rohr(P,Q,weiss,8); ST.append((x,y))
    for i in range(5): a=ph+i*1.256+R.gauss(0,.2); rohr([(x+math.cos(a)*r*.6,y+math.sin(a)*r*.6,z+.34),(x+math.cos(a)*r*1.5,y+math.sin(a)*r*1.5,z+.10),(x+math.cos(a)*r*2.7,y+math.sin(a)*r*2.7,z-.06)],[r*.42,r*.34,r*.12],weiss,4)
    for hz in narbe or ():
        i=min(n-1,int(hz/h*n)); c=Vector(P[i]); rr=Q[i]
        for k in range(R.choice((1,2,3))):
            a=-1.57+R.gauss(0,.5); m_=c+Vector((math.cos(a)*rr*.93,math.sin(a)*rr*.93,R.gauss(0,.16))); o=kugel(m_.x,m_.y,m_.z,.075,wunde,1.5,12); o.rotation_euler=(0,R.gauss(.5,.4),a+1.57); o.scale=(.095,.055,.20)
            for j in range(5): b=R.random()*6.3; e=m_+Vector((math.cos(b)*.09,-.05,math.sin(b)*.13)); rohr([tuple(e),tuple(e+Vector((math.cos(b)*.10,-.05,math.sin(b)*.12)))],[.016,.003],splitter,1)
    for i in range(int(h*1.3)):
        u=R.uniform(.34,1); k=int(u*n); a=R.random()*6.283; l=R.uniform(.7,1.7)*(1.15-.45*u); p=Vector(P[k]); Z=[p]; d=Vector((math.cos(a),math.sin(a)*.8,.75))
        for j in range(7): d=(d+Vector((R.gauss(0,.10),R.gauss(0,.10),-.27))).normalized(); Z.append(Z[-1]+d*l/5)
        rohr([tuple(v) for v in Z],[max(.005,.030*(1-j/8)*(1.2-.5*u)) for j in range(8)],zweig,2)
        for j in range(2,8):
            for _ in range(2):
                if R.random()<.55*kahl: BL.append((tuple(Z[j]+Vector((R.gauss(0,.13),R.gauss(0,.13),-abs(R.gauss(0,.16))))),(R.gauss(0,.6),-1,R.gauss(.2,.5))))
    return P,Q
# Gruppen statt Reihen: links hinten dicht, in der Mitte lichter, damit die drei Bäume des Spiels frei stehen (x -2.6, .1, 2.8 bei y 4)
for x,y,r,h,nx,na in ((-13.6,5.2,.30,11,-.05,(1.6,)),(-12.7,6.6,.22,11,.03,None),(-14.6,8.2,.27,10,.02,None),(-11.4,8.9,.24,11,-.03,None),(-6.2,8.6,.27,11,.03,(1.4,)),(-5.5,8.9,.18,10,.10,None),(-4.6,7.3,.21,11,-.03,(1.7,)),(-3.4,10.4,.25,11,.02,None),(-1.6,8.0,.28,12,.02,(1.5,2.1)),(-.7,8.3,.17,11,.08,None),(-1.9,12.4,.24,11,-.02,None),(1.2,10.0,.26,12,-.03,None),(1.9,7.4,.20,11,.02,None),(2.9,12.8,.25,11,.03,None),(3.9,8.3,.29,12,-.02,(1.7,)),(4.5,11.2,.20,11,.05,None),(5.4,14.6,.24,11,0,None),(9.6,12.8,.25,11,.03,None),(10.9,9.3,.27,12,-.03,(1.5,)),(11.6,9.7,.18,11,.09,None),(13.0,7.1,.31,12,.03,(1.9,1.3)),(14.6,9.6,.24,11,-.02,None),(12.4,12.2,.22,11,0,None),(-9.0,12.2,.24,11,.03,None),(-6.8,13.6,.22,11,-.02,None),(8.6,16.5,.24,11,.02,None),(-.2,16.0,.24,11,0,None),(-12.6,14.0,.24,11,.02,None),(14.2,3.4,.26,11,.05,(1.5,)),(-15.3,1.8,.28,11,-.03,None)): birke(x,y,r,h,(nx,R.gauss(0,.015)),.9,na)
# Zwei hat es schon gefällt: Stumpf mit Splittern, der Stamm liegt daneben
def gefaellt(x,y,r,dreh,l,hs=.95):
    z=H(x,y); rohr([(x,y,z-.2),(x,y,z+.1),(x+.02,y,z+hs*.6),(x+.04,y,z+hs)],[r*1.75,r*1.25,r,r*.97],weiss,8)
    for i in range(38):
        a=R.random()*6.283; k=r*math.sqrt(R.random())*.93; hh=R.uniform(.08,.42)*(1.2-.6*k/r); rohr([(x+k*math.cos(a),y+k*math.sin(a),z+hs-.06),(x+k*math.cos(a)*1.05+R.gauss(0,.02),y+k*math.sin(a)*1.05,z+hs+hh)],[.045,.004],splitter,1)
    c,s_=math.cos(dreh),math.sin(dreh); P=[]
    for i in range(18): u=i/17; X,Y=x+c*(.35+l*u),y+s_*(.35+l*u); P.append((X,Y,max(H(X,Y)+r*.75,z+(hs+.05)*(1-u*2.4))))
    rohr(P,[r*(1-.6*i/17) for i in range(18)],weiss,8); p0=Vector(P[0])
    for i in range(26): a=R.random()*6.283; k=r*math.sqrt(R.random())*.9; rohr([(p0.x+.05*c,p0.y+k*math.cos(a),p0.z+k*math.sin(a)),(p0.x-c*R.uniform(.1,.42),p0.y+k*math.cos(a)-s_*.2,p0.z+k*math.sin(a))],[.042,.004],splitter,1)
    for i in range(22):
        u=R.uniform(.35,1); j=int(u*17); a=R.gauss(1.2,.9); p=Vector(P[j]); Z=[p]; d=Vector((c*.6,s_*.6,0))+Vector((R.gauss(0,.8),R.gauss(0,.8),.55))
        for _ in range(5): d=(d+Vector((R.gauss(0,.15),R.gauss(0,.15),-.24))).normalized(); Z.append(Z[-1]+d*R.uniform(.16,.30))
        Z=[Vector((v.x,v.y,max(v.z,H(v.x,v.y)+.05))) for v in Z]; rohr([tuple(v) for v in Z],[.026,.022,.017,.012,.008,.004],zweig,2)
        for v in Z[2:]:
            for _ in range(4): BL.append((tuple(v+Vector((R.gauss(0,.12),R.gauss(0,.12),R.gauss(0,.08)))),(R.gauss(0,1),R.gauss(-.5,1),1)))
gefaellt(11.9,4.3,.27,.42,4.6); gefaellt(-12.6,3.4,.24,3.5,3.6,.7); gefaellt(-5.2,-8.0,.27,.22,6.2,.6)
# Zerbrochene Lanzen, in Stamm und Boden, manche mit einem Rest Fahne
def zerr(k):
    """Unten ausgerissen: k = wie viel im Mittel fehlt."""
    s=R.random()*30; return lambda u:max(0,min(.92,k*(1+1.5*noise.noise(Vector((u*4+s,0,s)))+.9*noise.noise(Vector((u*17+s,3,s))))))
def lanze(p,n,l,fahne=0,spitze=False):
    p=Vector(p); n=Vector(n).normalized(); e=p+n*l; rohr([tuple(p-n*.25),tuple(p+n*l*.5+Vector((0,0,-.01))),tuple(e)],[.040,.043,.038],holz,3)
    for i in range(8): b=n.orthogonal().normalized(); b.rotate(__import__('mathutils').Quaternion(n,i*.785)); rohr([tuple(e+b*.02),tuple(e+b*.03+n*R.uniform(.08,.30))],[.016,.002],splitter,1)
    for w in (.30,.36): rohr([tuple(p+n*l*w),tuple(p+n*(l*w+.05))],.052,eis,3)
    if fahne:
        a=p+n*l*.86; b=p+n*l*.55; w=Vector((fahne,-.15,-.10)); tuch([tuple(a),tuple(a+w*1.0+Vector((0,0,-.25))),tuple(b+w*.8+Vector((0,0,-.35))),tuple(b)],band,R,20,14,.07,.12,3.,zerr(.45))
for x,y,n,l,f in ((-2.2,5.6,(-.35,.1,1),1.9,-.7),(5.6,5.6,(.42,-.05,1),1.7,.75),(6.1,6.1,(.10,.1,1),1.35,0),(12.9,1.7,(-.5,.0,1),1.6,0),(-11.2,3.9,(.4,.1,1),1.5,0),(.9,6.4,(.25,0,1),1.2,0),(9.9,6.6,(-.3,0,1),1.7,-.65),(-13.4,-3.5,(.35,0,1),1.7,.6),(12.2,-4.9,(-.4,.1,1),1.6,0),(7.4,-7.8,(.2,0,1),1.4,0)): lanze((x,y,H(x,y)),n,l,f)
for p,n,l,f in (((-1.6,7.72,2.3),(-.75,-.75,.42),1.35,-.55),((3.95,8.02,2.0),(.6,-.8,.30),1.3,0),((13.1,6.8,2.35),(-.85,-.5,.35),1.5,-.6),((-13.7,4.9,2.05),(.7,-.7,.25),1.3,0),((11.0,9.0,2.5),(.5,-.8,.5),1.2,0),((-4.55,7.1,1.6),(.5,-.85,.2),1.0,0)): lanze((p[0],p[1],p[2]+H(p[0],p[1])),n,l,f)
for x,y,a,l in ((1.6,5.0,.3,1.7),(7.6,4.0,2.6,1.5),(-10.9,-3.9,.5,1.6),(4.6,-5.6,-.3,1.7)): z=hoch(x,y)+.05; lanze((x,y,z),(math.cos(a),math.sin(a),.03),l)
# Das Netz, in dem sie es fangen wollten: hängt zerrissen zwischen zwei Stämmen
def netzwerk(a,b,h,n=13,m=7):
    a,b=Vector(a),Vector(b); G={}
    for i in range(n+1):
        for j in range(m+1): u,v=i/n,j/m; G[i,j]=a.lerp(b,u)+Vector((.05*R.gauss(0,1),.10*math.sin(u*7+v*3)-.2*v,-h*v*(1-.12*math.sin(u*5))-.75*math.sin(u*math.pi)*(1-.35*v)))
    def riss(i,j): u,v=i/n,j/m; return ((u-.55)/.24)**2+((v-.75)/.55)**2<1
    for (i,j),p in G.items():
        for di,dj in ((1,1),(1,-1)):
            o=G.get((i+di,j+dj))
            if o and not (riss(i,j) or riss(i+di,j+dj)): haengt(tuple(p),tuple(o),.03,.019,seil,4)
            elif o and riss(i,j)!=riss(i+di,j+dj) and R.random()<.6: haengt(tuple(p),tuple(p+Vector((R.gauss(0,.05),0,-R.uniform(.12,.4)))),0,.016,seil,3)
    haengt(tuple(a),tuple(b),.75,.036,seil,18)
netzwerk((-1.55,7.75,3.6),(1.85,7.2,3.3),1.75)
# Zelt der Jäger: Firststange gebrochen, eine Bahn aufgeschlitzt, davor Laterne, Sattel aus Säcken, Lanzenbündel
docht=leucht('docht',(1,.52,.16),30); LA=[]
def zelt():
    rohr([(-1.75,0,-.2),(-1.70,0,1.95)],[.06,.05],holz,3); rohr([(1.75,0,-.2),(1.55,0,2.35)],[.06,.05],holz,3); rohr([(-1.72,0,1.90),(-.2,0,1.75),(.35,-.05,1.45)],[.05,.05,.04],holz,3); rohr([(1.57,0,2.3),(.9,.05,1.75),(.42,.02,1.30)],[.05,.05,.04],holz,3)
    tuch([(-1.78,0,1.93),(.35,-.04,1.50),(.30,-1.5,.02),(-2.05,-1.55,.0)],plane,R,34,26,.09,.22,2.4,zerr(.12)); tuch([(.62,-.03,1.62),(1.62,0,2.33),(2.2,-1.35,.02),(1.15,-1.50,.02)],plane,R,22,26,.10,.16,2.6,zerr(.42)); tuch([(-1.78,0,1.92),(1.60,0,2.30),(2.1,1.6,.0),(-2.1,1.6,.0)],plane,R,30,22,.08,.30,2.2,zerr(.1))
    for a,b in (((-1.75,0,1.95),(-2.9,-.7,.02)),((1.56,0,2.33),(2.9,-.6,.02)),((-2.05,-1.55,.05),(-2.45,-2.0,.02))): haengt(a,b,.04,.014,seil,8)
gruppe(zelt,ZX,ZY,hoch(ZX,ZY),.16)
def laterne(x,y,z,k,dreh=0,kipp=None):
    k*=1.45; stell('wooden_lantern_01',x,y,z,k,dreh,None,kipp or (0,0)); kugel(x,y,z+.27*k,.085*k,docht,1.6,10); LA.append((x,y-.42*k,z+.20*k))
stell('tree_stump_01',-6.4,5.25,H(-6.4,5.25)-.06,.95,.3); laterne(-6.4,5.2,H(-6.4,5.25)+.52,1.0,.5)
kugel(ZX+.2,ZY-.1,hoch(ZX,ZY)+.55,.05,docht,1.,8) # Licht im Zelt, scheint durch die Bahn
rohr([(6.9,7.2,H(6.9,7.2)-.2),(6.95,7.2,H(6.9,7.2)+2.05),(6.55,7.05,H(6.9,7.2)+2.35)],[.055,.05,.03],holz,3); haengt((6.55,7.05,H(6.9,7.2)+2.33),(6.55,7.05,H(6.9,7.2)+1.98),0,.014,seil,2); laterne(6.55,7.05,H(6.9,7.2)+1.25,.95,.2,(.08,-.10))
for i in range(5): a=i*1.257; rohr([(-11.2+.42*math.cos(a),5.6+.34*math.sin(a),H(-11.2,5.6)-.05),(-11.2-.10*math.cos(a),5.6-.08*math.sin(a),H(-11.2,5.6)+2.2)],.036,holz,3)
stell('wicker_basket_01',-7.3,6.0,H(-7.3,6.0),1.05,.4); stell('stone_fire_pit',-10.2,2.6,H(-10.2,2.6)-.04,1.0)
# Bewuchs, Steine, Laub
for i,(x,y,k) in enumerate(((14.9,.4,.9),(-15.0,-4.6,1.0),(5.0,6.9,.45),(-3.3,6.6,.5),(13.4,-7.0,.9),(8.0,6.2,.4))): stell('rock_moss_set_01' if i%2 else 'rock_moss_set_02',x,y,H(x,y)-.22,k,i*1.7,i)
stell('dead_tree_trunk_02',13.6,-3.0,H(13.6,-3)-.1,.9,1.8)
feld=lambda x,y: 0 if -13.0+n2(y,0,.5)<x<13.0 and -4.2+1.2*n2(x,1,.5)<y<3.5+1.0*n2(x,5,.45) else 1
frei=lambda x,y: feld(x,y)*ss(1.4,2.4,W.d(x,y))*(0 if abs(x-ZX)<2.6 and abs(y-ZY+.4)<2.2 or (x+10.2)**2+(y-2.6)**2<2.6 or any((x-a)**2+(y-4)**2<.6 for a in (-2.6,.1,2.8)) else 1)
for x,y,p in nest(R,260,(-15,15,-13,13),frei,.3,2): stell('fern_02',x,y,H(x,y)+.02,R.uniform(.8,1.6),R.random()*6,R.randrange(4),wind=True)
for x,y,p in nest(R,520,(-15,15,-13,13),frei,.45,9): gras(x,y,H(x,y)+.03,R.uniform(.7,1.3),R)
for x,y,p in nest(R,60,(-14,14,-12,9),lambda x,y:.25+.75*frei(x,y),.5,33): stell('dry_branches_medium_01',x,y,hoch(x,y)+.03,R.uniform(.6,1.2),R.random()*6,R.randrange(4))
for x,y,p in nest(R,110,(-14,14,-7,9),lambda x,y:.12+.6*math.exp(-((W.d(x,y)-1.2)/.8)**2),.7,35): g_=.05+.14*R.random()**3; block(EM,x,y,hoch(x,y)-g_*.3,g_*1.4,g_,g_*.8,R,R.random()*6)
blaetter(BL,gelb,R,(.06,.12),True); L=[]
for x,y,p in nest(R,9000,(-14.5,14.5,-12.5,12),lambda x,y:.15+.45*ss(-4,-7,y)+.7*math.exp(-((W.d(x,y)-1.6)/.7)**2)+max((.6*math.exp(-((x-a)**2+(y-b)**2)/2.2) for a,b in ST),default=0),.8,40): L.append(((x,y,max(hoch(x,y),-.19)+.02),(R.gauss(0,.35),R.gauss(0,.35),1)))
blaetter(L,blass,R,(.06,.13),False)
print('LATERNEN',[(round(x,2),round(y,2),round(z,2)) for x,y,z in LA])
X=vier(M=.62,feuer=(-9.9,2.7),lampen=LA,mond=(4.5,12,9),wolke=(-5,12,8),Sk=.9)
for l_ in X['F'][0][1:1+len(LA)]: l_.data.energy=150
X['M'][0][0].data.color=(.78,.70,1); X['F'][0].append(licht('POINT',(ZX+.1,ZY-.1,hoch(ZX,ZY)+.7),(1,.50,.18),160,.1,name='F'))
X['M'][0].append(licht('POINT',(6.2,16.5,3.4),(.90,.70,.86),620,1.2,name='M')); X['S'][0].append(licht('POINT',(6.2,16.5,3.4),(.72,.78,1),1100,1.2,name='S')) # der Mond steht tief am Ende der Spur
rechnen('birken',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
