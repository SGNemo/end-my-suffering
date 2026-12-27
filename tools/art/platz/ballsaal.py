import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Der verlassene Ballsaal: Vor vielen Jahren hörte mitten im Fest die Musik auf, die Gäste liefen davon und stießen die Stühle um. Nur eine konnte nicht aufhören. Ihre Kreise sind seither Ring für Ring ins Parkett geschliffen.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(1845); s.cycles.max_bounces=5
netz('unter',[(-60,-40,-.5),(60,-40,-.5),(60,60,-.5),(-60,60,-.5)],[(0,1,2,3)],glatt('erde',(.010,.009,.009),.95))
# Parkett im Fischgrät, schräg durch den Saal, Stab für Stab; hinten hat es sich gehoben, einzelne Stäbe fehlen
pk=[fleck(stoff('dark_wood',2.4,t_,h_,.64,.03,.42,True,.55),.5,(.46,.48,.50),(1.25,1.12,.96)) for t_,h_ in (((.92,.72,.56),.62),((.80,.68,.60),.42),((1.0,.78,.56),.86),((.72,.66,.64),.52),((.86,.66,.50),.70))]
KR=[(3.7,-.55),(-3.9,-1.9),(9.6,-3.4),(-10.4,-3.9),(.3,-6.6)] # Mitten ihrer Kreise
D=.36; cd,sd=math.cos(D),math.sin(D); LG,BR=1.44,.24; n=0
def stab(cx,cy,a):
    x,y=cx*cd-cy*sd,cx*sd+cy*cd
    if not(-13<y<9.6 and abs(x)<18.5): return
    w=max(0,n2(x,y,.33,6)-.12)*ss(3.2,6.5,y)
    if y>3.6 and R.random()<.05+w*.5: return
    kiste(x,y,-.14+R.gauss(0,.0035)+(R.uniform(.01,.045) if R.random()<.03 else 0)+w*.12,LG-.012,BR-.010,.14,R.choice(pk),a+D+R.gauss(0,.002),.010,R.gauss(0,.003+.10*w))
# Fischgrät: Stufenweise versetzte Paare aus einem liegenden und einem stehenden Stab
for i in range(-60,61):
    for j in range(-14,15):
        ox=(i*BR+j*LG); oy=(i*BR-j*LG)
        stab(ox+LG/2,oy+BR/2,0); stab(ox+BR/2-0,oy+BR+LG/2,math.pi/2)
# Ihre Kreise: viele Ringe übereinander, tief geschliffen, mit hellem Splitterrand
rille=glatt('rille',(.008,.005,.004),1); span=glatt('span',(.30,.19,.11),.75)
for k,(x0,y0) in enumerate(KR):
    gr=(2.7,2.0,1.7,1.8,1.5)[k]; bahn=[R.uniform(.35,1)*gr for _ in range((7,5,4,4,4)[k])] # auf wenigen Bahnen liegen viele feine Rillen dicht beieinander
    for i in range((58,38,26,30,24)[k]):
        r=R.choice(bahn)+R.gauss(0,.045); a0=R.random()*6.3; w=min(6.2,.5+R.expovariate(.55)); ex=R.uniform(.985,1.015); mx,my=x0+R.gauss(0,.03),y0+R.gauss(0,.03); m=int(10+w*r*5); d=R.uniform(.004,.013); P=[]
        for t in range(m+1): a=a0+w*t/m; rr=r*(1+.008*math.sin(a*3+i)+.03*t/m); P.append((mx+rr*ex*math.cos(a),my+rr*math.sin(a),.002))
        rohr(P,[.002]+[d*(.6+.5*abs(math.sin(t*.9+i))) for t in range(m-1)]+[.002],rille if R.random()<.8 else span,1)
# Der Saal schließt hinten im Halbrund, in jedem Feld ein hohes Bogenfenster
put=fleck(stoff('damaged_plaster',4.4,(.52,.56,.60),.44,.92,0,1.0,True,.35),.35,(.42,.47,.52),(1.25,1.12,1.0)); holz=fleck(stoff('dark_wood',1.7,(.66,.62,.60),.44,.72,0,.8,True,.4),.8); gold=fleck(rauh(glatt('gold',(.34,.225,.08),.40,.88),9,.02,.5),1.4,(.30,.31,.27),(1.15,1.05,.95)); stu=fleck(eigen(stoff('plastered_stone_wall',2.6,(.66,.66,.68),.50,.85,0,.8,True,.3),.7,1.3,.06),.6,(.45,.48,.5),(1.2,1.1,1.0)); eisen=rauh(glatt('eisen',(.035,.037,.042),.45,.8),20,.006,.4)
PK=[(-20.5,-.6),(-15.6,4.6),(-9.2,7.9),(-2.4,9.2),(4.6,8.9),(11.0,6.9),(16.4,3.0),(20.4,-1.8)]; HOCH=8.6
nacht=leucht('nacht',(.30,.46,.66),.42,'M'); glas=glatt('glas',(.05,.075,.09),.12); glas.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.34
SCH=fleck(rauh(glatt('vorhang',(.040,.030,.052),.86),14,.012,.6),1.1,(.45,.45,.5),(1.3,1.15,1.1)); FENSTER=[]
def feld(L,f): # Wandfeld der Länge L, Fenster in der Mitte; innen ist -y
    b,u,k,o=f; N=18; hb=lambda z: 0 if z<u or z>o else (b/2 if z<k else b/2*math.sqrt(max(0,1-((z-k)/(o-k))**2)))
    Z=[-.3,u]+[u+(k-u)*i/4 for i in range(1,5)]+[k+(o-k)*math.sin(i/N*math.pi/2) for i in range(1,N+1)]+[HOCH]
    V=[];F=[]
    for z0,z1 in zip(Z,Z[1:]):
        m=(z0+z1)/2; a0,a1=(hb(z0+1e-4),hb(z1-1e-4)) if u<m<o else (0,0)
        for sx in (-1,1): n=len(V); V+=[(sx*L/2,0,z0),(sx*a0,0,z0),(sx*a1,0,z1),(sx*L/2,0,z1)]; F.append((n,n+1,n+2,n+3) if sx<0 else (n+3,n+2,n+1,n))
        if u<m<o: # Leibung
            for sx in (-1,1): n=len(V); V+=[(sx*a0,0,z0),(sx*a0,.7,z0),(sx*a1,.7,z1),(sx*a1,0,z1)]; F.append((n,n+1,n+2,n+3))
    netz('wand',V,F,put); ran=[(-b/2,z) for z in np.linspace(u,k,5)]+[(b/2*-math.cos(t),k+(o-k)*math.sin(t)) for t in np.linspace(0,math.pi,29)][1:-1]+[(b/2,z) for z in np.linspace(k,u,5)]
    rohr([(x*1.09,-.04,z+.05*(z>k)) for x,z in ran],.11,stu,3); rohr([(x*1.0,-.05,z) for x,z in ran],.035,gold,2); block(EB,0,-.10,u-.24,b+.7,.62,.22,R,0)
    kiste(0,-.10,0,L,.12,.16,holz,0,.02); kiste(0,-.07,u-.36,L,.12,.09,holz,0,.02)
    for x in np.arange(-L/2+.55,L/2-.3,1.02): # Kassetten unter den Fenstern
        rohr([(x-.38,-.05,.28),(x+.38,-.05,.28),(x+.38,-.05,u-.50),(x-.38,-.05,u-.50)],.026,gold if R.random()<.7 else holz,1,True)
    spr=[(i,j) for i in range(4) for j in range(9)] # Scheiben, viele sind heraus
    for x in (-b/4,0,b/4): rohr([(x+R.gauss(0,.01),.34,u),(x,.34,k+(o-k)*math.sqrt(max(0,1-(2*x/b)**2)))],.034 if x==0 else .022,holz,1)
    dz=(o-u)/9
    for j in range(1,9): z=u+j*dz; h_=hb(z); rohr([(-h_,.34,z),(h_,.34,z)],.022,holz,1)
    for i,j in spr:
        x0,x1=-b/2+i*b/4,-b/2+(i+1)*b/4; z0,z1=u+j*dz,u+(j+1)*dz
        if max(abs(x0),abs(x1))>hb(z1)+.15 or R.random()<.42: continue
        if R.random()<.4: c=[(x0,z0),(x1,z0),(x1,z0+dz*R.uniform(.2,.9)),(x0+(x1-x0)*R.uniform(.2,.8),z0+dz*R.uniform(.1,.6)),(x0,z0+dz*R.uniform(.3,1))]
        else: c=[(x0,z0),(x1,z0),(x1,z1),(x0,z1)]
        netz('scheibe',[(x,.35+R.gauss(0,.01),z) for x,z in c],[tuple(range(len(c)))],glas)
EB=brocken(stu,6,9,.9)
for i,(A,B) in enumerate(zip(PK,PK[1:])):
    mx,my=(A[0]+B[0])/2,(A[1]+B[1])/2; L=math.dist(A,B); a=math.atan2(B[1]-A[1],B[0]-A[0]); f=(2.7,1.15,4.7,6.2); gruppe(lambda:feld(L,f),mx,my,0,a); nx,ny=-math.sin(a),math.cos(a); FENSTER.append((mx,my,a,nx,ny))
    netz('himmel',[(mx+nx*1.6+math.cos(a)*t,my+ny*1.6+math.sin(a)*t,z) for t,z in ((-2.4,.4),(2.4,.4),(2.4,7),(-2.4,7))],[(0,1,2,3)],nacht).visible_shadow=False
# Halbsäulen dazwischen mit vergoldetem Kapitell, oben ein umlaufendes Gesims
def saeule():
    walze(0,0,0,.62,.34,stu,28); walze(0,0,.34,.54,.14,stu,28)
    for z in np.arange(.48,5.6,1.28): walze(R.gauss(0,.006),0,z,.44,1.262,stu,28)
    walze(0,0,5.6,.46,.09,gold,28); walze(0,0,5.69,.46,.46,gold,28,.70); walze(0,0,6.15,.78,.20,stu,28)
    for i in range(12): a=i*math.tau/12; rohr([(.47*math.cos(a),.47*math.sin(a),5.72),(.60*math.cos(a),.60*math.sin(a),5.95),(.78*math.cos(a),.78*math.sin(a),6.10),(.80*math.cos(a),.80*math.sin(a),5.98)],[.05,.05,.04,.02],gold,2)
for x,y in PK[1:-1]: gruppe(saeule,x,y-.18,0,R.random()*6,(R.gauss(0,.004),R.gauss(0,.004)))
for z,r in ((6.45,.16),(6.72,.10)): rohr([(x,y-.22,z) for x,y in PK],r,stu,3)
# Vorhänge: an einer Seite heruntergerissen, in Bahnen zerfetzt
for i,(mx,my,a,nx,ny) in enumerate(FENSTER):
    c_,s_=math.cos(a),math.sin(a); p=lambda t,k,z:(mx+c_*t-nx*k,my+s_*t-ny*k,z); rohr([p(-2.0,.32,6.05),p(2.0,.32,6.05-(.55 if i in (2,5) else 0))],.045,gold,2)
    for sx in (-1,1):
        if (i,sx) in ((3,1),(5,1)): continue
        z=6.0-(.5 if i in (2,5) and sx>0 else 0); un=R.uniform(.05,.35) if R.random()<.65 else R.uniform(1.2,2.8)
        for j in range(3):
            u0,u1=.72+j*.38,1.08+j*.38; hh=un+R.uniform(0,.9)*(j==0); o=tuch((p(sx*u0,.34,z),p(sx*u1,.34,z),p(sx*(u1+.12),.42,hh),p(sx*(u0+.16),.42,hh+R.uniform(-.1,.3))),SCH,R,10,34,.10,.0,2.2); o.pass_index=1
o=tuch(((1.7,7.9,.40),(3.4,7.9,.52),(3.3,5.6,.07),(1.0,5.7,.05)),SCH,R,30,30,.16,.25,2.6)
# Der große Leuchter ist in der Mitte des Fests herabgestürzt, zwei Kerzen brennen noch immer
wa=glatt('wachs',(.50,.42,.30),.45,0,.3); fl=leucht('fl',(1,.55,.16),20); LX,LY=-7.4,5.1; KE=[]
def leuchter():
    rohr([(0,0,0),(0,0,2.3)],[.09,.05],gold,3); [kugel(0,0,z,r,gold,.8) for z,r in ((.05,.24),(.75,.19),(1.4,.14),(2.2,.10))]
    for ring,(n_,r_,z_) in enumerate(((10,1.55,.55),(6,.92,1.30))):
        for i in range(n_):
            a=i*math.tau/n_+ring*.3; c,s__=math.cos(a),math.sin(a); k=R.uniform(.9,1.05); rohr([(.05*c,.05*s__,z_-.1),(r_*.4*c,r_*.4*s__,z_-.42),(r_*.8*c,r_*.8*s__,z_-.34),(r_*k*c,r_*k*s__,z_)],[.05,.045,.035,.03],gold,3); walze(r_*k*c,r_*k*s__,z_,.05,.05,gold,14,.13)
            if R.random()<.6: walze(r_*k*c,r_*k*s__,z_+.05,.042,R.uniform(.08,.26),wa,12)
        rohr([(r_*.98*math.cos(t),r_*.98*math.sin(t),z_-.05) for t in np.linspace(0,math.tau,41)[:-1]],.022,gold,2,True)
        for i in range(n_*2):
            a=(i+.5)*math.tau/n_/2; P=[Vector((r_*math.cos(a),r_*math.sin(a),z_-.05)).lerp(Vector((.08*math.cos(a),.08*math.sin(a),z_+.75)),t)-Vector((0,0,.22*math.sin(t*math.pi))) for t in np.linspace(0,1,9)]
            for p_ in P[1:]: kugel(*p_,.034,kris,1.3,8)
kris=glatt('kristall',(.32,.36,.40),.06,.55); gruppe(leuchter,LX,LY,.60,.4,(.62,-.42),1.0)
haengt((LX+.9,LY+1.4,2.15),(LX+3.1,LY-.2,.05),.35,.03,eisen,14)
for x,y in [(LX+R.gauss(0,1.3),LY+R.gauss(-.3,.6)) for _ in range(46)]: kugel(x,y,.035,R.uniform(.02,.045),kris,1.2,8)
for x,y,h_,r_ in ((-8.75,4.05,.34,.10),(-8.42,3.85,.18,.11),(-6.0,3.95,.26,.10),(-12.3,3.55,.42,.11),(-12.65,3.3,.2,.12),(7.6,5.0,.36,.11),(7.95,4.75,.20,.12),(8.2,5.15,.52,.10),(12.9,2.95,.30,.12)): kerze(x,y,0,h_,r_,R,wa,fl); KE.append((x,y,h_)); print('KERZE',x,y,round(h_+.14,2),flush=True)
# Stühle der Gäste: umgestoßen, übereinander, einer steht noch da, als käme gleich jemand zurück
st=fleck(stoff('dark_wood',1.2,(.80,.70,.56),.34,.6,0,.7,True,.40),1.2); neuerstoff('WoodenChair_01',st)
for x,y,z,d,k in ((9.4,5.9,0,2.6,(0,0)),(10.7,5.0,.42,1.1,(1.45,.2)),(11.3,5.6,.30,-.6,(-1.35,.3)),(12.2,4.3,.36,2.2,(.3,1.5)),(-13.6,3.7,0,.9,(0,0)),(-14.2,2.8,.36,2.1,(1.5,.1)),(-3.5,7.2,.40,.7,(-1.5,.15)),(6.4,6.6,.36,-1.0,(.2,-1.5)),(14.4,1.9,.36,.3,(1.5,-.2)),(-4.6,6.6,0,3.5,(0,0))): stell('WoodenChair_01',x,y,z,1.45,d,None,k)
# Podest der Musiker rechts hinten: leere Pulte, Noten überall
for i in range(3): walze(4.9,8.2,-.02+i*.16,2.9-.42*i,.16,holz,36)
def pult():
    rohr([(0,0,0),(0,0,1.25)],.022,eisen,2); [rohr([(0,0,.35),(.32*math.cos(a),.32*math.sin(a),0)],.018,eisen,1) for a in (0,2.1,4.2)]; o=kiste(0,-.02,1.22,.56,.03,.40,holz,0,.01,-.35)
for x,y,z,d,k in ((3.6,7.5,.46,.3,(0,0)),(5.0,7.1,.46,-.1,(.05,.04)),(6.2,7.4,.46,-.5,(0,0)),(2.6,5.9,.12,.8,(1.42,.2))): gruppe(pult,x,y,z,d,k)
pap=[glatt('papier%d'%i,(.27*k,.24*k,.19*k),.85) for i,k in enumerate((1,.7,.5))]
for x,y,p_ in nest(R,95,(-14,14,-7,8),lambda x,y:.012+.95*math.exp(-((x-4.4)/2.6)**2-((y-5.4)/1.5)**2)+.18*math.exp(-((y-5.2)/.8)**2),.7,9):
    a=R.random()*6.3; w,h_=.15,.21; k=R.uniform(-.05,.05); V=[]
    for j in range(4):
        for i in range(4): u,v=(i/3*2-1)*w,(j/3*2-1)*h_; V.append((x+u*math.cos(a)-v*math.sin(a),y+u*math.sin(a)+v*math.cos(a),.012+R.uniform(0,.004)+.9*k*k*30*(i/3-.5)**2+.03*abs(noise.noise(Vector((x+i,y+j,0))))))
    netz('noten',V,[(j*4+i,j*4+i+1,j*4+i+5,j*4+i+4) for j in range(3) for i in range(3)],R.choice(pap),True)
# Die Standuhr ist stehen geblieben, Putz und Scherben liegen vor den Fenstern
stell('vintage_grandfather_clock_01',13.7,4.0,0,1.65,-.62,None,(.0,-.05))
E=brocken(stu,7,21,.6); schutt(-10.4,6.2,0,1.1,26,E,R,(.10,.40)); schutt(8.6,6.7,0,.9,18,E,R,(.08,.32)); schutt(-15.3,2.9,0,1.0,22,E,R,(.1,.4)); schutt(15.6,1.4,0,1.0,20,E,R,(.1,.38))
scherben([(x,y,.02) for x,y,p_ in nest(R,130,(-15,15,2.8,8),lambda x,y:.9*math.exp(-((y-6.3+(x/9)**2*1.6)/1.0)**2),.6,5)],kris,R,(.05,.16))
for x,y,p_ in nest(R,150,(-15,15,-9,7),lambda x,y:.06+.8*math.exp(-((y-5.2)/1.2)**2),.6,12): g=.02+.10*R.random()**3; block(E,x,y,-g*.1,g*1.5,g,g*.8,R,R.random()*6,(R.gauss(0,.3),R.gauss(0,.3)))
setz('stone_fire_pit',-10.2,2.6,.02,1.05); sitz((9.4,5.9),(-13.6,3.7),(LX+.9,LY+.6))
# Licht: kalter Mond schräg durch die Fenster aufs Parkett, warm nur die letzten Kerzen
X=vier(M=.0,F=.45,lampen=())
for o_ in X['M'][0]+X['S'][0]: bpy.data.objects.remove(o_)
F_=X['F'][0]
for x,y,h_ in KE: F_.append(licht('POINT',(x,y-.12,h_+.32),(1,.45,.14),46*(h_/.3)**.4,.07,name='F'))
X['F']=(F_,(1,.55,.22),.002); M_=[]
for i,k in ((1,.7),(2,1.),(3,1.25),(4,.75),(5,.4)):
    mx,my,a,nx,ny=FENSTER[i]; l_=licht('AREA',(mx+nx*3.4-.9,my+ny*3.4,7.9),(.46,.62,1),900*k,.16,(mx-nx*2.4+.8,my-ny*2.9,0),'M'); l_.data.spread=1.2; M_.append(l_)
M_+=[licht('AREA',(6,-9,13),(.48,.56,.95),620,9,(2,3,0),'M'),licht('AREA',(-10,-6,12),(.46,.54,.92),420,7,(-6,5,1),'M')]; X['M']=(M_,(.32,.40,.62),.022)
S_=[]
for i in (1,2,3,4,5): mx,my,a,nx,ny=FENSTER[i]; l_=licht('AREA',(mx+nx*.8,my+ny*.8,4.0),(.80,.88,1),1150,2.6,(mx-nx*8,my-ny*9,-1.5),'S'); S_.append(l_)
X['S']=(S_+[licht('SUN',(-8,-9,13),(.80,.86,1),1.2,.05,(0,3,0),'S')],(.55,.64,.80),.10)
rechnen('ballsaal',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
