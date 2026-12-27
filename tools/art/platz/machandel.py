import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Der Machandelhof: Unter diesem Wacholder liegt begraben, wen die Stiefmutter in der Apfeltruhe erschlug. Der Baum hat die Truhe mit seinen Wurzeln umarmt. Drüben am Haus ist noch gedeckt, ein Stuhl liegt umgeworfen da, und die Küchentür steht offen: Da ist einer hinausgelaufen, weil draußen etwas so schön sang.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(41)
MX,MY=3.0,6.3; TX,TY=-8.3,8.55; TRU=(.15,4.75) # Baum, Küchentür, Truhe
W=Weg([(TX,TY),(-7.6,6.3),(-5.9,4.7),(-3.4,3.8),(-1.4,3.8),(.1,4.2)]) # ausgetretener Weg von der Tür zum Baum
b_=lambda x,y:math.hypot((x-MX)*.85,y-MY)
def hoch(x,y): return .10*n2(x,y,.26,3)+.03*n2(x,y,1.2,4)+.42*ss(5.2,1.0,b_(x,y))+.30*ss(9,15,abs(x))*ss(1,6,y)+max(0,y-11)*.12-.06*ss(1.0,.1,W.d(x,y))
H=lambda x,y:hoch(x,y)-.05
mat=zwei((('leaves_forest_ground',3.6),dict(ton=(.62,.70,.66),hell=.55,rau=.95,nass=.12,objekt=False,sat=.55)),(('brown_mud_leaves_01',3.4),dict(ton=(.62,.64,.66),hell=.46,rau=.72,nass=.28,objekt=False,sat=.4))); fleck(mat,.4,(.42,.50,.46),(1.25,1.18,1.05))
g=boden(hoch,mat,(520,560)); attribut(g,lambda x,y:1-ss(.4,2.0,W.d(x,y)+.7*n2(x,y,.9,5)))
# Altes Hofpflaster aus Bruchplatten, die Wurzeln haben es gehoben und gesprengt
pl=fleck(eigen(stoff('monastery_stone_floor',2.6,(.74,.80,.84),.66,.60,.10,sat=.25),.5,1.5,.05),.42,(.40,.48,.42),(1.25,1.2,1.14)); wur=lambda x,y:ss(5.6,2.4,b_(x,y)+.7*n2(x,y,.6,3))
def bruchplatten():
    from scipy.spatial import Voronoi
    G=[]; x0,x1,y0,y1=-17,17,-13.5,8
    for j in range(int((y1-y0)/.92)):
        for i in range(int((x1-x0)/1.12)): G.append((x0+(i+.5*(j%2)+R.uniform(-.36,.36))*1.12,y0+(j+R.uniform(-.34,.34))*.92))
    Vo=Voronoi(np.array(G)); weg=lambda x,y:min(.98,.03+.97*ss(.45,.9,wur(x,y))+.92*ss(10.2,15.0,math.hypot(x*.90,(y-.4)*(1.4 if y>.4 else 1.02))+3*n2(x,y,.32,6))+.85*ss(.26,.44,n2(x,y,.5,9)))
    for k,(x,y) in enumerate(G):
        f=Vo.regions[Vo.point_region[k]]
        if -1 in f or len(f)<3 or R.random()<weg(x,y): continue
        P=[Vector((*Vo.vertices[i],0)) for i in f]; c=sum(P,Vector())/len(P)
        if max((p-c).length for p in P)>1.4: continue
        if sum(P[i].x*P[(i+1)%len(P)].y-P[(i+1)%len(P)].x*P[i].y for i in range(len(P)))<0: P.reverse()
        P=[c+(p-c)*(1-.055/max(.2,(p-c).length)) for p in P]; Q=[]
        for i,p in enumerate(P): # Kanten brechen aus, keine gerade Linie bleibt gerade
            n_=P[(i+1)%len(P)]; Q.append(p); l=(n_-p).length
            for t in ([.35,.7] if l>.5 else [.5] if l>.25 else []): m=p.lerp(n_,t); Q.append(m+(c-m).normalized()*R.uniform(-.005,.05))
        w=wur(x,y); tx,ty=R.gauss(0,.022+.11*w),R.gauss(0,.022+.11*w); h=hoch(x,y)+.02+R.gauss(0,.014+.05*w); n=len(Q)
        o=netz('platte',[(p.x,p.y,h+(p.x-c.x)*tx+(p.y-c.y)*ty+.012*n2(p.x,p.y,3,2)) for p in Q]+[(p.x,p.y,h-.3) for p in Q],[tuple(range(n))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],pl); md=o.modifiers.new('f','BEVEL'); md.width=.028; md.segments=2; md.limit_method='ANGLE'
bruchplatten()
# Der Wacholder: viele verdrehte Stränge, die unten als Wurzeln auseinanderlaufen und oben zu Ästen werden
ri=fleck(stoff('bark_brown_02',1.5,(.62,.60,.60),.62,.9,.04,sat=.45,relief=2.0),.9,(.5,.5,.5),(1.3,1.2,1.1)); ri2=stoff('pine_bark',1.1,(.62,.60,.58),.5,sat=.4); mt=Vector((MX,MY,0)); TIP=[]
def glat(P,n=7):
    P=[Vector(p) for p in P]; Q=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
        for k in range(n): t=k/n; Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return Q+[P[-1]]
def strang(P,r0,r1,m=ri,wulst=.12,n=7):
    Q=glat(P,n); k=R.random()*40; Q=[p+Vector([noise.noise(Vector((i*.23,k,j*9)))*.10 for j in range(3)])*(1 if i else 0) for i,p in enumerate(Q)]; l=len(Q)-1; rohr([tuple(p) for p in Q],[max(.008,(r0+(r1-r0)*(i/l)**.8)*(1+wulst*noise.noise(Vector((i*.5,k,3)))*2)) for i in range(l+1)],m,4); return Q
# Mittellinie des Stamms, leicht nach links gelehnt
mitte=lambda t:Vector((MX-.75*t*t-.15*math.sin(t*5),MY+.25*t,.2+2.9*t)); rad=lambda t:.60+.55*(1-t)**3-.10*t+.10*ss(.7,1,t)
AEST=[ # Hauptäste: Punkte ab der Gabel, Dicke
 ([(.5,6.1,3.9),(-1.4,5.7,4.05),(-3.2,5.7,4.75),(-5.2,5.9,5.0),(-7.4,5.9,5.75)],.40),
 ([(1.3,6.7,4.3),(0,7.2,5.6),(-1.0,7.3,6.9),(-2.4,7.2,8.2)],.36),
 ([(3.0,6.6,4.2),(4.1,6.6,5.2),(4.0,6.6,6.6),(5.1,6.4,8.2)],.38),
 ([(4.1,6.4,3.7),(6.0,6.1,4.1),(8.0,5.8,4.9),(10.4,5.6,5.0),(12.8,5.3,5.9)],.36),
 ([(1.9,5.8,4.1),(1.6,4.9,5.0),(2.0,4.3,6.0),(1.2,4.0,7.2)],.24)]
for j in range(15):
    a0=j*math.tau/15+R.gauss(0,.12); zi=AEST[j%5]; P=[]; L_=R.uniform(2.8,4.6) if j%2 else R.uniform(2.6,5.0); w=a0+R.gauss(0,.25)
    for k in range(5,0,-1): d=k/5*L_; P.append((MX+math.cos(w+.24*math.sin(k*1.7+j))*(1.0+d),MY+math.sin(w+.24*math.sin(k*1.7+j))*(1.0+d)*.9,0)); P[-1]=(P[-1][0],P[-1][1],hoch(*P[-1][:2])+(-.16 if k==5 else .02+.10*math.sin(k*2.3+j)))
    for t in (0,.14,.32,.52,.72,.92): c=mitte(t); w2=a0+1.5*t; r=rad(t)*(.72 if j%3 else .5); P.append((c.x+math.cos(w2)*r*(1.35 if t==0 else 1),c.y+math.sin(w2)*r*(1.35 if t==0 else 1),c.z+(.12 if t==0 else 0)))
    P+=[zi[0][0]]; Q=glat(P,6); l=len(Q)-1; k=R.random()*40; rr=[max(.02,(.018+.27*ss(0,.46,i/l)-.09*ss(.7,1,i/l))*(1+.35*noise.noise(Vector((i*.45,k,3))))) for i in range(l+1)]
    rohr([tuple(p+Vector([noise.noise(Vector((i*.25,k,u*9)))*.14 for u in range(3)])) for i,p in enumerate(Q)],rr,ri,4)
strang([mitte(t) for t in (0,.25,.5,.75,1)],.95,.50)
def zweig(p,d,l,r,t):
    P=[p]; D=d.normalized(); n=5
    for i in range(n): D=(D+Vector((R.gauss(0,.26),R.gauss(0,.22),R.gauss(.02,.20)))).normalized(); P.append(P[-1]+D*l/n)
    rohr([tuple(x) for x in P],[max(.006,r*(1-.75*i/n)) for i in range(n+1)],ri2,2)
    if t<3:
        for i in range(1,n+1):
            for _ in range(2 if t==1 and i>2 else 1):
                if R.random()<.62: ax=Vector((R.gauss(0,1),R.gauss(0,.8),R.gauss(-.05,.55))).normalized(); zweig(P[i],D*.5+ax*.9,l*R.uniform(.42,.66),r*.55,t+1)
    if t>=2: TIP.extend((x,(D*.6+Vector((R.gauss(0,.5),R.gauss(0,.5),R.gauss(-.25,.35)))).normalized()) for x in P[2:] if R.random()<.55)
for P,r in AEST:
    Q=strang([mitte(.9)]+P,r,.07); strang([tuple(Vector(p)+Vector((R.gauss(0,.13),R.gauss(0,.13),R.gauss(0,.13)))) for p in [mitte(.8)]+P[:-1]],r*.6,.05)
    for i in range(10,len(Q)): 
        if R.random()<.12+.42*i/len(Q): d=(Q[i]-Q[i-1]).normalized(); zweig(Q[i],d*.4+Vector((R.gauss(0,.8),abs(R.gauss(0,.7)),R.gauss(.25,.5))),R.uniform(1.1,2.1),.075,1)
    zweig(Q[-1],Q[-1]-Q[-2],2.0,.07,1)
for _ in range(16): # abgebrochene, bleiche Aststummel
    P,r=AEST[R.randrange(5)]; Q=glat(P); p=Q[R.randrange(2,len(Q))]; d=Vector((R.gauss(0,1),R.gauss(-.5,.7),R.gauss(-.1,.5))).normalized(); l=R.uniform(.5,1.2); rohr([tuple(p),tuple(p+d*l*.5+Vector((0,0,.05))),tuple(p+d*l)],[.05,.03,.008],ri2,2)
# Nadelwedel: fünf Vorlagen, tausendfach geteilt, dazu blaue Beeren
nad=blattstoff('nadel',(.016,.044,.034),(.058,.112,.078),.5); WE=[]
for v in range(5):
    V=[];F=[];Z=[]
    def halm_(p,d,l,z):
        k=len(V); s_=d.cross(Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1)))).normalized()*.0085; V.extend([tuple(p-s_),tuple(p+s_),tuple(p+d*l)]); F.append((k,k+1,k+2)); Z.extend([z]*3)
    for st_ in range(7):
        p=Vector((0,0,0)) if st_==0 else Vector((0,.10*st_-.02,0)); d=Vector((0,1,.05)) if st_==0 else Vector((R.choice((-1,1))*R.uniform(.5,1),R.uniform(.5,1),R.gauss(0,.45))).normalized(); l=.72 if st_==0 else R.uniform(.20,.40); z=R.random()
        for i in range(int(l*74)):
            u=i/(l*74); o_=p+d*l*u; a=R.random()*6.3; q_=d.orthogonal().normalized(); q2=d.cross(q_); halm_(o_,(d*.9+(q_*math.cos(a)+q2*math.sin(a))*.75).normalized(),R.uniform(.055,.095)*(1.1-.5*u),z)
    e=bpy.data.meshes.new('wedel'); e.from_pydata(V,[],F); e.materials.append(nad); e.attributes.new('zufall','FLOAT','POINT').data.foreach_set('value',Z); e.update(); WE.append(e)
print('SPITZEN',len(TIP),flush=True)
for p,d in TIP:
    if p.z<3.4 and abs(p.x-MX)<2.2: continue
    o=bpy.data.objects.new('wedel',R.choice(WE)); bpy.context.scene.collection.objects.link(o); o.matrix_world=Matrix.Translation(p)@d.to_track_quat('Y','Z').to_matrix().to_4x4()@Matrix.Rotation(R.random()*6.3,4,'Y')@Matrix.Scale(R.uniform(.75,1.25),4); o.pass_index=1
beer=rauh(glatt('beere',(.035,.050,.115),.42),30,.004,.4)
for _ in range(420): p,d=R.choice(TIP); kugel(p.x+R.gauss(0,.08),p.y+R.gauss(0,.08),p.z-.04+R.gauss(0,.05),R.uniform(.030,.045),beer,1,10)
# Die Apfeltruhe unter den Wurzeln, ein paar Äpfel sind herausgerollt
stell('treasure_chest',TRU[0],TRU[1],hoch(*TRU)-.14,1.75,-.28,None,(.05,-.10))
for a in ([(x-5.6,y,z) for x,y,z in b] for b in ([(7.9,5.9,.9),(6.9,5.2,1.25),(6.1,4.6,1.12),(5.4,4.0,.50),(4.9,3.6,.05)],[(7.7,6.2,1.1),(6.3,5.7,1.28),(5.3,5.2,1.05),(4.6,4.7,.42),(4.0,4.4,.02)],[(8.2,5.4,.6),(7.2,4.6,.75),(6.7,4.1,.42),(6.2,3.5,.12),(5.8,3.1,-.02)])): strang([(x,y,z+hoch(x,y)*.6) for x,y,z in a],.19,.05,ri,.2)
for i in range(7): x,y=-.95+R.gauss(0,.55),3.95+R.gauss(0,.30); stell('food_apple_01',x,y,hoch(x,y)+.03,1.7,R.random()*6,None,(R.gauss(0,.5),R.gauss(0,.5)))
# Das Haus: dicke Bruchsteinwand mit Küchentür und Fenster, davor der gedeckte Tisch
bs=fleck(eigen(stoff('medieval_blocks_05',2.8,(.72,.74,.80),.54,.8,.04,sat=.28),.55,1.45,.06),.42,(.42,.46,.44),(1.25,1.2,1.14)); EB=brocken(bs,10,5,.74)
PW=Weg([(-20,5.2),(-15,7.2),(-11,8.35),(-8,8.7),(-3.4,9.2)]); tu=PW.u(TX,TY+.1); fu=PW.u(-12.6,7.95)
mauer(PW,6.0,.9,EB,R,z=lambda x,y:H(x,y),lage=.40,stein=(.5,1.1),deck=False,loch=lambda m,z:abs(m-tu)<.98 and z<2.75 or abs(m-fu)<.72 and 1.55<z<2.8)
dun=glatt('dunkel',(.006,.006,.008),1); netz('hinter',[(-20,7.7,0),(-3.4,11.5,0),(-3.4,11.5,9),(-20,7.7,9)],[(0,1,2,3)],dun); gl=leucht('tuer',(1,.40,.10),.62); herd=leucht('herd',(1,.50,.16),3.4)
netz('schein',[(TX-1.3,9.35,.0),(TX+1.3,9.60,.0),(TX+1.3,9.60,3.4),(TX-1.3,9.35,3.4)],[(0,1,2,3)],gl); netz('schein2',[(-13.5,8.35,1.4),(-11.8,8.95,1.4),(-11.8,8.95,3.0),(-13.5,8.35,3.0)],[(0,1,2,3)],gl)
netz('herdloch',[(TX-.2,9.30,.55),(TX+.75,9.40,.55),(TX+.70,9.40,1.25),(TX+.28,9.36,1.5),(TX-.12,9.32,1.2)],[(0,1,2,3,4)],herd)
for (x,z,w,h) in ((-.75,0,.9,1.0),(-.95,1.75,1.5,.07),(-.85,1.82,.18,.30),(-.55,1.82,.13,.22),(-.22,1.82,.2,.17),(.62,1.9,.05,.6),(.62,1.62,.26,.30),(0,2.45,2.6,.16)): kiste(TX+x,9.05+.1*x,z,w,.1,h,dun,.1,.02) # Küche als Schattenriss: Tisch, Bord mit Krügen, Kelle, Balken
holz=fleck(stoff('medieval_wood',1.3,(.70,.62,.52),.46,.6,.1,sat=.6),1,(.5,.5,.48),(1.2,1.1,1)); eis=rauh(glatt('eis',(.10,.095,.09),.5,.8),14,.02,.5)
da=math.atan2(.55,3.0); kiste(TX,TY-.32,2.72,2.6,.34,.34,holz,da,.04); [kiste(TX+k*1.12,TY-.30+k*.16,-.1,.24,.34,2.85,holz,da,.03) for k in (-1,1)]
def fluegel():
    for k in range(5): kiste(.13+.255*k,0,0,.25,.09,2.62+R.gauss(0,.02),holz,0,.012)
    for z in (.45,1.35,2.2): kiste(.62,-.06,z,1.2,.05,.13,eis,0,.01)
gruppe(fluegel,TX-1.02,TY-.42,.03,-1.95)
a_=.35; kiste(-12.6,7.42,1.38,1.9,.34,.17,bs,a_,.03); kiste(-12.6,7.42,2.80,1.9,.36,.30,holz,a_,.03); [kiste(-12.6+k*.02,7.50,1.5,.09 if k else 1.5,.09,1.35 if k else .08,holz,a_,.01) for k in (0,1)]
for k in range(2): kiste(TX+.15,TY-.62-.42*k,hoch(TX,TY)-.10,2.7-.15*k,.62,.30-.13*k,bs,da+R.gauss(0,.03),.05) # Schwelle
for i,(x,y,h) in enumerate(((-15.6,6.9,4.6),(-10.4,8.0,5.0),(-5.3,8.5,5.4))): efeu((0,.1),lambda u,b:(Vector((x+u*.96,y+u*.27-.28,b+H(x,y))),(.27,-.96,.1)) if abs(u)<.35+.9*ss(1.6,3.6,b) and 0<b<h else None,R,blattstoff('efeu%d'%i,(.020,.050,.034),(.052,.098,.056)),ri2,56,8,s=(.09,.19))
stell('wooden_picnic_table',-11.0,5.55,hoch(-11,5.5),1.15,.30) ; tz=None
bpy.context.view_layer.update(); d_=bpy.context.evaluated_depsgraph_get(); tz=lambda x,y:s.ray_cast(d_,Vector((x,y,2.4)),Vector((0,0,-1)))[1].z
KZ=[(-11.5,5.45),(-10.5,5.75)]; wachs=glatt('wachs',(.75,.62,.46),.5,0,.4,(1,.5,.25)); fl=leucht('flamme',(1,.55,.16),26)
hz=[tz(*k) for k in KZ]; wo=[(-11.95,5.15),(-11.1,5.25),(-10.3,5.45),(-11.0,5.95)]; zo=[tz(*k) for k in wo]
for (x,y),z,h in zip(KZ,hz,(.34,.22)): kerze(x,y,z,h,.07,R,wachs,fl)
for (x,y),z in zip(wo,zo): stell('wooden_bowl_01',x,y,z,1.35,R.random()*6)
stell('dining_chair_02',-8.75,5.15,hoch(-8.75,5.15)+.28,1.25,1.1,None,(1.45,.1)); stell('wooden_bucket_01',-14.4,4.7,hoch(-14.4,4.7),1.5,.2)
# Hofmauer rechts, vom Baum auseinandergedrückt, dahinter dunkles Gehölz
HM=Weg([(-3.4,9.4),(1.0,10.2),(6.0,10.1),(11.0,8.9),(14.6,6.4),(16.6,2.2),(16.9,-1.6)]); mauer(HM,3.0,.72,EB,R,z=H,lage=.36,stein=(.42,.95),hoehe=lambda u:.62+.45*n2(u*9,0,.9,4)-.62*math.exp(-((u-.47)/.075)**2)+.12*math.sin(u*17))
for x,y,r,z in ((6.4,9.2,1.4,46),(12.8,7.0,1.2,30),(16.0,-3.2,1.3,26),(-14.9,3.0,.9,14),(-1.6,8.7,.9,18)): schutt(x,y,H,r,z,EB,R,(.13,.55))
lb=blattstoff('laub',(.020,.050,.034),(.055,.100,.058))
for u0 in (1.6,3.6,7.0,15.8,18.4,21.5,24): 
    if u0<HM.lang-1: X0,Y0,A0=HM.punkt(u0); no=(math.sin(A0),-math.cos(A0),.1); efeu((0,2.6),lambda u,b:(Vector((X0+math.cos(A0)*u+no[0]*.42,Y0+math.sin(A0)*u+no[1]*.42,b+H(X0,Y0))),no) if abs(u)<1.4 and 0<b<2.9 else None,R,lb,ri2,40,9,s=(.09,.18),hang=6)
for i,(x,y,k) in enumerate(((-1.5,12.0,1.7),(2.4,12.6,2.0),(6.5,12.4,1.8),(12.6,11.0,1.9),(15.6,8.8,1.6),(17.6,4.6,1.5))): stell('shrub_0%d'%(1+i%4),x,y,hoch(x,y)-.1,k*1.5,i*1.3,wind=True)
# Gras in den Fugen, Farn, abgefallene Nadeln und Beeren
feld=lambda x,y:-13+n2(y,0,.5)<x<13 and -4.2+.9*n2(x,1,.5)<y<3.2+.9*n2(x,5,.45); frei=lambda x,y:0 if feld(x,y) or W.d(x,y)<.8 or b_(x,y)<1.7 or -13.2<x<-7 and 4<y<7 else 1
for x,y,p in nest(R,300,(-16,16,-8.8,10),lambda x,y:frei(x,y)*(.4+.6*ss(3,7,abs(x)+y*.3)),.4,9): gras(x,y,H(x,y)+.02,R.uniform(.7,1.4),R)
for x,y,p in nest(R,70,(-13,13,-4,4),lambda x,y:.5 if W.d(x,y)>1 else 0,.8,19): gras(x,y,H(x,y)-.02,R.uniform(.25,.5),R)
for x,y,p in nest(R,60,(-15,16,-8.5,10),frei,.35,4): stell('fern_02',x,y,H(x,y)+.02,R.uniform(1.0,1.7),R.random()*6,R.randrange(4),wind=True)
for i,(x,y,k) in enumerate(((-15.8,3.4,1.1),(-9.8,-6.3,1.1),(11.4,-6.4,1.2),(14.6,3.4,1.0))): stell('shrub_0%d'%(1+i%4),x,y,H(x,y)-.03,k,i*1.3,wind=True)
blaetter([((x,y,hoch(x,y)+.05),(R.gauss(0,.2),R.gauss(0,.2),1)) for x,y,p in nest(R,200,(-14,14,-6,8),lambda x,y:.6,.6,40)],lb,R,(.05,.10),False)
for x,y,p in nest(R,90,(-3,9,1.5,6),lambda x,y:.8,.9,31): kugel(x,y,hoch(x,y)+.05,.045,beer,1,10)
sitz((1.0,10.2),(14.6,6.4),(16.6,2.2),(-1.6,9.7))
X=vier(M=.80,mond=(7,9,14),wolke=(-7,18,12)); X['F'][0][0].hide_render=True; X['M'][0][0].data.color=(.58,.74,1); mk=[licht('AREA',(6.5,10.5,7.5),(.52,.72,1),420,2.6,(2.6,5.4,3.0),name='M'),licht('AREA',(-13,3,8),(.50,.70,1),240,2.5,(-7,8,2),name='M'),licht('AREA',(0,-7,9),(.50,.68,1),260,4,(2.6,6,3.2),name='M')]
for l_ in mk: l_.visible_glossy=False
X['M']=(X['M'][0]+mk,(.24,.34,.50),.045)
# Warm: die offene Küche wirft einen Streifen über den Hof bis zu den Wurzeln, dazu zwei Kerzen auf dem Tisch
v=[licht('SPOT',(TX-.4,10.6,3.1),(1,.44,.13),3600,.35,(TX+3.4,2.6,.0),name='F'),licht('POINT',(TX,TY-.9,2.0),(1,.48,.17),70,.3,name='F'),licht('POINT',(-12.4,7.0,2.2),(1,.48,.17),46,.2,name='F')]+[licht('POINT',(x,y,z+h),(1,.50,.17),60,.05,name='F') for (x,y),z,h in zip(KZ,hz,(.52,.40))]
for l_ in v: l_.visible_glossy=False
X['F']=(v,(0,0,0),0); print('KERZEN',[(round(x,2),round(y,2),round(z+h+.08,2)) for (x,y),z,h in zip(KZ,hz,(.34,.22))],flush=True)
rechnen('machandel',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
