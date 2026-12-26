import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Die Flaschengruft: Jahrhundertelang hat hier jemand Geister in Flaschen gesperrt. Jetzt ist eine Eiche mit ihren Wurzeln durchs Gewölbe gebrochen, hat die Regale umgeworfen und eine Flasche zu viel geöffnet. Nur auf seinem Schreibtisch brennt noch Licht.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(71)
BX,BY=5.6,6.4 # hier ist die Wurzel durchgebrochen
H=lambda x,y:.05*n2(x,y,.24)+.10*math.exp(-(((x-BX)/2.6)**2+((y-BY)/1.6)**2))-.05*math.exp(-((y+.4+.9*n2(x,0,.21,4))/.8)**2)
erde=stoff('brown_mud_leaves_01',2.6,(.50,.46,.52),.42,.55,.16,sat=.3); boden(lambda x,y:H(x,y)-.06+.05*n2(x,y,1.3),erde,(240,220),(-18,18),(-15,10))
ps=fleck(eigen(stoff('monastery_stone_floor',2.4,(.70,.68,.80),.52,.62,.06,sat=.25),.55,1.5,.05),.35,(.42,.40,.46),(1.25,1.15,1.15)); PS=brocken(ps,10,4,.80)
fehlt=lambda x,y:.92*ss(2.6,1.0,math.hypot((x-BX)/1.25,(y-BY)*1.1))+.75*ss(.30,.52,n2(x,y,.42,6))
pflaster(PS,R,lambda x,y:H(x,y)+.03,None,gr=.46,bogen=4.6,stich=.35,weg=fehlt,feld=(-17,17,-14.5,7.6))
# Mauer, Pfeiler und Gewölbe aus feuchtem Stein, hinten in der Mitte der Einbruch
stw=fleck(eigen(stoff('medieval_blocks_05',2.8,(.66,.64,.76),.50,.75,.04,sat=.22),.6,1.45,.05),.4,(.38,.38,.44),(1.25,1.15,1.12)); E=brocken(stw,10,5,.74)
WAND=Weg([(-19,3.2),(-14.6,6.4),(-9.8,8.1),(-4.4,8.9),(1.2,9.2),(6.6,8.9),(11.2,7.7),(15.4,5.4),(19,2.2)]); mauer(WAND,7.2,.7,E,R,lage=.44,stein=(.55,1.15),deck=False)
kern=glatt('kern',(.006,.006,.009),1); P=[WAND.punkt(WAND.lang*i/40,.5)[:2] for i in range(41)]
for (x0,y0),(x1,y1) in zip(P,P[1:]): netz('kern',[(x0,y0,-1),(x1,y1,-1),(x1,y1,12),(x0,y0,12)],[(0,1,2,3)],kern)
def pfeiler(r=.56,bis=4.3):
    for z,k,h in ((0,1.6,.30),(.30,1.36,.18),(.48,1.18,.12)): walze(0,0,z,r*k,h,stw,8)
    z=.60
    while z<bis: h=R.uniform(.40,.62); h=min(h,bis+.06-z); walze(R.gauss(0,.014),R.gauss(0,.014),z,r*R.uniform(.95,1.03),h-.015,stw,14); z+=h
    if bis>4: [walze(0,0,z_,r*k,h,stw,8) for z_,k,h in ((4.35,1.2,.16),(4.51,1.42,.18),(4.69,1.6,.22))]
def bogen(a,b,h=2.4,r=.23,teil=(-1,1)):
    a,b=Vector((*a,4.9)),Vector((*b,4.9)); m=(a+b)/2
    for dy,rr in ((0,r),(-.22,r*.55),(.22,r*.55)):
        for sx in teil: rohr([tuple(m.lerp(a if sx<0 else b,(1-t)**.6 if t<1 else 0)+Vector((0,dy,h*t**1.05))) for t in [k/12 for k in range(13)]],rr,stw,3)
PF=[(-13.4,4.7),(-8.9,6.5),(-4.1,7.3),(.9,7.6),(10.3,6.3),(14.0,4.2)]
for x,y in PF: gruppe(pfeiler,x,y,0,R.random(),(R.gauss(0,.014),R.gauss(0,.014)))
for i,(a,b) in enumerate(zip(PF,PF[1:])): i!=3 and bogen(a,b,2.2)
bogen(PF[3],(5.6,7.2),2.4,teil=(-1,)); gruppe(lambda:pfeiler(bis=1.7),5.0,7.9,0,.3,(.05,-.09))
schutt(BX-.4,BY-.3,H,2.2,120,E,R,(.10,.62)); schutt(BX+1.8,BY-1.3,H,1.4,34,E,R,(.08,.34))
# Die Eiche: dicke Wurzeln kommen von oben, teilen sich, greifen um Pfeiler und Regale
rinde=fleck(stoff('pine_bark',1.1,(.50,.43,.46),.40,.85,.03,2.2,sat=.35),.7,(.45,.42,.45),(1.3,1.15,1.1))
def strang(Q,RR,m,n):
    """Verdrehter Holzstrang: Wülste laufen schräg um ihn herum, dazwischen tiefe Furchen und Knoten."""
    k=R.choice((5,7,8)); ph=R.random()*9; tw=R.choice((-1,1))*R.uniform(.018,.04); fein=[]; rr=[]
    for a,b,ra,rb in zip(Q,Q[1:],RR,RR[1:]):
        for j in range(3): fein.append(a.lerp(b,j/3)); rr.append(ra+(rb-ra)*j/3)
    N=len(fein); V=[]; up=Vector((.3,1,.1))
    for i,p in enumerate(fein):
        t=(fein[min(N-1,i+2)]-fein[max(0,i-2)]).normalized(); u=(up-t*up.dot(t)).normalized(); up=u; v=t.cross(u)
        for q_ in range(n):
            w=q_*math.tau/n; g=abs(math.sin((w+tw*i)*k/2+ph+1.1*noise.noise(Vector((i*.05,w,ph)))))**.55; kn=noise.noise(p*2.1+Vector((math.cos(w),math.sin(w),ph))*.8)
            V.append(tuple(p+(u*math.cos(w)+v*math.sin(w))*rr[i]*(.74+.30*g+.09*kn+.05*noise.noise(p*7+Vector((math.cos(w),math.sin(w),0))*2))))
    o=netz('strang',V,[(i*n+a,i*n+(a+1)%n,(i+1)*n+(a+1)%n,(i+1)*n+a) for i in range(N-1) for a in range(n)],m); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
def wurzel(P,r,tiefe=0,fein=1):
    P=[Vector(p) for p in P]; Q=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
        for k in range(9): t=k/9; Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)+Vector((R.gauss(0,.022),R.gauss(0,.022),R.gauss(0,.015))))
    Q.append(P[-1]); n=len(Q); RR=[max(.012,r*(1-.86*(i/n)**1.3)*(1+.16*noise.noise(Vector((i*.17,r*9,tiefe))))) for i in range(n)]
    if r>.09: strang(Q,RR,rinde,28 if r>.25 else 14)
    else: rohr([tuple(v) for v in Q],RR,rinde,2)
    if tiefe<2:
        for _ in range(int((5 if tiefe==0 else 3)*fein)):
            i=R.randrange(n//5,n-4); d=(Q[min(n-1,i+3)]-Q[i]).normalized(); p=Q[i]; w=Vector((R.gauss(0,.8),R.gauss(-.1,.5),R.gauss(-.25,.35))); L=[tuple(p)]
            for _ in range(R.randrange(3,6)): d=(d+w*.55+Vector((0,0,-.18))).normalized(); w=w*.6+Vector((R.gauss(0,.5),R.gauss(0,.4),R.gauss(0,.3))); p=p+d*(.34 if tiefe else .62); p.z=max(p.z,H(p.x,p.y)+.03); L.append(tuple(p))
            wurzel(L,max(.02,r*(1-.8*i/n)*.46),tiefe+1,fein)
for P_,r in (([(6.4,8.0,10.5),(6.0,7.5,7.2),(5.2,6.9,4.6),(5.7,6.3,2.4),(5.0,5.7,.9),(3.4,5.1,.18),(1.4,4.8,.06)],.62),([(7.6,8.1,10.5),(7.3,7.6,7.4),(7.9,6.9,4.9),(7.2,6.4,2.7),(7.9,5.6,1.0),(9.6,4.9,.22),(11.8,4.4,.06)],.55),([(5.2,8.3,10.5),(4.6,7.9,7.5),(3.5,7.4,5.6),(2.3,7.2,4.7),(.9,6.9,3.3),(.35,6.8,1.6),(-.5,5.9,.25),(-2.2,5.4,.05)],.40),([(8.6,8.0,10.5),(8.9,7.4,7.4),(9.8,6.7,5.9),(10.9,5.9,4.2),(10.5,5.6,2.3),(11.3,5.0,.6),(12.9,4.3,.06)],.34),
    ([(6.7,7.9,10.5),(6.5,7.2,7.0),(6.6,6.5,4.2),(6.3,6.0,2.0),(6.6,5.1,.5),(6.2,4.2,.10)],.36),([(3.6,8.4,10.5),(2.9,8.1,8.2),(-.6,7.9,7.1),(-3.7,7.4,6.2),(-4.5,6.8,4.6),(-4.0,6.6,3.0)],.26)): wurzel(P_,r)
# Flaschen: gedrehte Formen, wenig Stoffe, viele Abbilder
def glas(n,f,al,rau=.07):
    m=glatt(n,f,rau); p=m.node_tree.nodes['Principled BSDF']; p.inputs['Alpha'].default_value=al; p.inputs['Coat Weight'].default_value=.6; p.inputs['Coat Roughness'].default_value=.04; return m
GL=[glas('gruen',(.022,.085,.045),.62),glas('dunkel',(.018,.042,.030),.80),glas('braun',(.070,.030,.013),.70),glas('truebe',(.055,.075,.062),.56),glas('klar',(.105,.125,.13),.34),glas('violett',(.055,.022,.095),.62)]
kork=rauh(glatt('kork',(.15,.09,.05),.9),14,.02,.6); siegel=glatt('siegel',(.085,.012,.014),.42); etikett=glatt('etikett',(.20,.165,.115),.9); staub_=glatt('staub',(.30,.28,.30),1)
F1=((0,.02),(0,.98),(.04,1),(.56,1),(.66,.86),(.74,.42),(.80,.33),(.95,.31),(.955,.42),(1,.42),(1,.24)); F2=((0,.02),(0,.86),(.10,1),(.30,1),(.46,.80),(.58,.36),(.68,.24),(.94,.22),(.95,.34),(1,.34),(1,.18)); F3=((0,.02),(0,.7),(.12,.96),(.30,1.08),(.50,.9),(.62,.42),(.70,.30),(.93,.29),(.94,.42),(1,.42),(1,.22)); F4=((0,.02),(0,1),(.03,1.02),(.70,1.02),(.78,.90),(.82,.66),(.94,.66),(.95,.78),(1,.78),(1,.5))
_FL={}
def form(i,m,leer=False):
    k=(i,m.name,leer)
    if k in _FL: return _FL[k]
    P,ver=((F1,.24),(F2,.27),(F3,.42),(F4,.34))[i]; n=20; V=[(ver*w*math.cos(a*math.tau/n),ver*w*math.sin(a*math.tau/n),z) for z,w in P for a in range(n)]; F=[(j*n+a,j*n+(a+1)%n,(j+1)*n+(a+1)%n,(j+1)*n+a) for j in range(len(P)-1) for a in range(n)]
    e=bpy.data.meshes.new('fl'); 
    halz=P[-2][1]*ver; M=[0]*len(F); b=len(V)
    if not leer: # Korken und Siegelwachs
        for z,w in ((.93,halz*.62),(1.07,halz*.72),(1.09,halz*.5)): V+=[(w*math.cos(a*math.tau/n),w*math.sin(a*math.tau/n),z) for a in range(n)]
        for j in range(2): F+=[(b+j*n+a,b+j*n+(a+1)%n,b+(j+1)*n+(a+1)%n,b+(j+1)*n+a) for a in range(n)]; M+=[1]*n
        F.append(tuple(b+2*n+a for a in range(n))); M.append(1)
    b=len(V); et=[(ver*1.012*math.cos(a),ver*1.012*math.sin(a),z) for z in (.20,.44) for a in np.linspace(-2.3,-.85,9)]; V+=et; F+=[(b+a,b+a+1,b+9+a+1,b+9+a) for a in range(8)]; M+=[2]*8
    e.from_pydata(V,[],F); [e.materials.append(x) for x in (m,siegel if (i+len(m.name))%3==0 else kork,etikett)]; e.polygons.foreach_set('material_index',M); e.polygons.foreach_set('use_smooth',[True]*len(F)); e.update(); _FL[k]=e; return e
def flasche(x,y,z,h,dreh=None,kipp=(0,0),m=None,i=None,leer=False):
    o=bpy.data.objects.new('fl',form(R.randrange(4) if i is None else i,m or R.choice(GL[:5]),leer)); bpy.context.scene.collection.objects.link(o); o.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(R.gauss(0,.5) if dreh is None else dreh,4,'Z')@Matrix.Rotation(kipp[0],4,'X')@Matrix.Rotation(kipp[1],4,'Y')@Matrix.Scale(h,4); return o
# In einigen glimmt noch jemand
seele=[leucht('seele%d'%i,f,k) for i,(f,k) in enumerate((((.42,.16,1),3.4),((.16,.72,.42),2.2),((.50,.22,1),2.8)))]; SEELEN=[]
def bewohnt(x,y,z,h,i=0):
    flasche(x,y,z,h,0,m=GL[(5,0,5)[i]],i=2); kugel(x,y,z+h*.27,h*.15,seele[i],1.35,14); SEELEN.append((x,y,z+h*.3,i))
holz=fleck(stoff('dark_wood',1.7,(.62,.52,.52),.48,.75,sat=.45),.9); alt=fleck(stoff('medieval_wood',1.6,(.60,.52,.54),.5,.8,sat=.4),.9)
def regal(b,n,voll,saat,hoch=4.1):
    """Schweres Regal aus Bohlen, die Fächer hängen durch. voll(fach,u): wie dicht es dort steht."""
    r=random.Random(saat)
    for x in (-b/2,-b/6*r.uniform(.6,1.4),b/2): kiste(x,.0,0,.13,.62,hoch,alt,r.gauss(0,.02),.02)
    for k in range(n):
        z=.22+k*(hoch-.3)/(n-.35); w=r.gauss(0,.012); kiste(0,0,z,b+.10,.70,.075,holz,0,.015,0).rotation_euler=(0,w,0); u=-b/2+.22
        while u<b/2-.2:
            h=r.uniform(.42,.80)*min(1,(hoch/n)*1.08)
            if r.random()<voll(k,(u+b/2)/b):
                zz=z+.08-w*u
                if r.random()<.11: flasche(u,-.12+r.gauss(0,.05),zz+.13*h,h,r.gauss(0,.4)+1.57,(1.5708,0))
                else: flasche(u,-.12+r.gauss(0,.07),zz,h,None,(r.gauss(0,.02),r.gauss(0,.04))); r.random()<.55 and flasche(u+r.gauss(.12,.05),.17,zz,h*r.uniform(.8,1.1))
            u+=h*.52+r.uniform(.02,.12)
A_=lambda u0:(lambda p:(p[0],p[1],p[2]))(WAND.punkt(u0,-.95))
def an_wand(x,b,n,voll,saat,kipp=(0,0),vor=0,hoch=4.1):
    i=min(range(400),key=lambda i:abs(WAND.punkt(WAND.lang*i/400,-.95-vor)[0]-x)); X,Y,a=WAND.punkt(WAND.lang*i/400,-.95-vor); gruppe(lambda:regal(b,n,voll,saat,hoch),X,Y,H(X,Y),a+R.gauss(0,.03),kipp); return X,Y,a
an_wand(-11.4,3.5,5,lambda k,u:.90,1,(0,.015)); an_wand(-6.4,3.7,6,lambda k,u:.93-.35*(k==5),2,(0,-.012)); an_wand(-1.55,3.7,5,lambda k,u:.95-.75*ss(.55,1,u)*(k>1),3,(0,.02)); an_wand(12.6,3.0,5,lambda k,u:.85,5,(0,-.03))
# Das Regal neben dem Einbruch ist nach vorn gekippt, seine Flaschen liegen davor
gruppe(lambda:regal(2.9,4,lambda k,u:.30,9,3.6),8.9,6.0,.05,-.30,(.30,.16))
for x,y,z,h,i in ((-12.2,5.15,1.10,.95,0),(-7.35,6.55,1.72,.80,1),(-5.35,6.95,2.45,.72,0),(-2.35,7.35,1.02,.90,2),(-.55,7.45,2.78,.70,0),(12.3,5.35,1.95,.80,0),(3.1,5.35,.05,1.05,2),(9.1,3.9,.05,.85,0)): bewohnt(x,y,z,h,i)
# Umgefallenes, Scherben und Streu in Nestern
umfeld=lambda x,y:(.95*math.exp(-(((x-7.2)/3.6)**2+((y-4.4)/1.2)**2))+.7*math.exp(-(((x+9.5)/3.5)**2+((y-4.5)/.9)**2))+.35*math.exp(-(((x+1.5)/3)**2+((y-5.6)/.7)**2)))
for x,y,p in nest(R,54,(-14,14,3.3,7),umfeld,.7,3): h=R.uniform(.5,1.0); (flasche(x,y,H(x,y)+.13*h,h,R.random()*6,(1.5708,0),leer=R.random()<.6) if R.random()<.62 else flasche(x,y,H(x,y)+.02,h,None,(R.gauss(0,.05),R.gauss(0,.05))))
scherbe=[]
for m in GL[:5]:
    e=bpy.data.meshes.new('sch'); e.from_pydata([(-.5,-.3,0),(.45,-.42,.06),(.35,.42,.16),(-.28,.5,.10)],[],[(0,1,2),(0,2,3)]); e.materials.append(m); scherbe.append(e)
for x,y,p in nest(R,620,(-15,15,-9,7),lambda x,y:umfeld(x,y)+.045+.30*math.exp(-((y+7.5)/1.6)**2),.8,8):
    o=bpy.data.objects.new('sch',R.choice(scherbe)); bpy.context.scene.collection.objects.link(o); g=.05+.17*R.random()**2; o.matrix_world=Matrix.Translation((x,y,H(x,y)+.055))@Matrix.Rotation(R.random()*6.3,4,'Z')@Matrix.Rotation(R.gauss(0,.35),4,'X')@Matrix.Scale(g,4)
for x,y,p in nest(R,150,(-15,15,-10,7),lambda x,y:.6*math.exp(-(((x-BX)/3.6)**2+((y-4.6)/1.6)**2))+.22*math.exp(-((y+8)/1.8)**2),.7,12): g=.05+.20*R.random()**3; block(E,x,y,H(x,y)-g*.2,g*1.5,g,g*.8,R,R.random()*6,(R.gauss(0,.3),R.gauss(0,.3)))
# Große Ballonflaschen im Korb, Fässer, Kisten
for x,y,h,i in ((-13.4,3.35,2.0,0),(-12.0,3.75,1.55,1),(13.3,2.9,1.9,0),(-8.0,4.7,1.25,3)): flasche(x,y,H(x,y),h,m=GL[i],i=2); stell('wicker_basket_01',x,y,H(x,y)-.02,h*1.25,R.random()*6,None,(0,0))
stell('wine_barrel_01',11.7,3.55,0,1.45,.7); stell('wine_barrel_01',13.2,4.4,0,1.45,.1); stell('wooden_barrels_01',-14.4,4.5,0,1.35,.5); stell('wooden_crate_01',2.2,5.95,0,1.35,.42,None,(.0,.05)); stell('wooden_crate_02',-10.3,4.65,0,1.3,-.3)
flasche(2.05,5.8,.62,.75,m=GL[0],i=0); flasche(2.42,5.98,.62,.62,m=GL[4],i=1); flasche(-10.45,4.6,.70,.8,m=GL[2],i=3); flasche(-10.05,4.75,.70,.6,m=GL[0],i=1)
# Sein Schreibtisch links: die einzige Kerze, die noch jemand anzündet
TX,TY=-5.6,5.15
def tisch(): kiste(0,0,.98,2.3,1.0,.10,alt,0,.02); [kiste(sx*1.0,sy*.36,0,.13,.13,1.0,alt,0,.02) for sx in (-1,1) for sy in (-1,1)]; kiste(0,.36,.72,2.0,.06,.2,alt)
gruppe(tisch,TX,TY,H(TX,TY),.13); stell('book_encyclopedia_set_01',TX+.78,TY+.22,1.12,1.3,.5,'book20'); stell('book_encyclopedia_set_01',TX+.70,TY+.25,1.30,1.2,.9,'book20')
flasche(TX-.86,TY+.12,1.10,.62,m=GL[5],i=1); flasche(TX-.60,TY+.26,1.10,.50,m=GL[0],i=3); flasche(TX+.42,TY-.10,1.10,.48,m=GL[4],i=2,leer=True)
for k in range(5): a=R.random()*6; X,Y=TX+R.uniform(-.4,.35),TY+R.uniform(-.25,.1); netz('brief',[(X+.17*math.cos(a+w),Y+.13*math.sin(a+w),1.125+.006*k) for w in (.6,2.5,3.75,5.65)],[(0,1,2,3)],etikett)
wa=glatt('wachs2',(.42,.34,.22),.45,0,.3); fl_=leucht('fl2',(1,.50,.14),18); KERZEN=((TX-.25,TY+.18,1.12,.34),(TX-.08,TY+.30,1.12,.18),(-9.0,5.55,H(-9,5.55),.24),(-9.25,5.40,H(-9.2,5.4),.14))
for x,y,z,h_ in KERZEN: kerze(x,y,z,h_,.07,R,wa,fl_); print('KERZE',round(x,2),round(y,2),round(z+h_+.12,2),flush=True)
for x,y,z,i in SEELEN: print('SEELE',round(x,2),round(y,2),round(z,2),i,flush=True)
# Farn im Mondfleck
for x,y,k in ((4.0,5.0,1.2),(7.0,4.9,1.0),(8.3,5.0,.8)): stell('fern_02',x,y,H(x,y),k*1.3,R.random()*6,0,wind=True)
X=vier(M=.0,F=.45,lampen=())
for o_ in X['M'][0]+X['S'][0]: bpy.data.objects.remove(o_)
F_=[]
for x,y,z,h_ in KERZEN: F_.append(licht('POINT',(x,y-.10,z+h_+.22),(1,.44,.13),(95 if x>-8 else 40)*(h_/.3)**.5,.06,name='F'))
F_.append(licht('AREA',(TX-.2,TY-1.0,2.3),(1,.46,.16),70,1.0,(TX,TY+.3,1.0),'F'))
for x,y,z,i in SEELEN: F_.append(licht('POINT',(x,y-.32,z+.05),((.42,.18,1),(.18,.85,.55),(.55,.28,1))[i],26,.16,name='F'))
[bpy.data.objects.remove(o) for o in X['F'][0]]; X['F']=(F_,(.3,.2,.6),.002)
m_=licht('SPOT',(BX+3.2,BY-3.0,19),(.56,.62,1),21000,.5,(BX-.1,BY-.9,0),'M'); m_.data.spot_size=.36; m_.data.spot_blend=.6
X['M']=([m_,licht('AREA',(3,-8,14),(.52,.48,.98),1100,9,(1,4,0),'M'),licht('AREA',(-9,-7,12),(.50,.46,.95),500,7,(-7,5,1),'M')],(.38,.34,.66),.030)
g1=licht('SPOT',(BX+3.2,BY-3.0,19),(.74,.72,1),70000,.6,(BX-.1,BY-.9,0),'S'); g1.data.spot_size=.6; g1.data.spot_blend=.7
X['S']=([g1,licht('SUN',(8,-9,13),(.78,.74,1),1.5,.05,(0,3,0),'S')],(.62,.56,.95),.10)
rechnen('gruft',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
