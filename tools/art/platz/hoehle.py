import sys,json; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Die Kerzenhöhle: Jedes Licht ist ein Leben. Sie stehen dicht auf den Simsen, eine ausgetretene Treppe führt durch den Spalt in die nächste Kammer, wo es unzählige sind. Stilles schwarzes Wasser steht auf dem Boden und spiegelt sie alle, durch einen Riss in der Decke fällt kaltes Licht hinein. Rechts liegt das Buch der Namen.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(33); n=lambda x,y,f,k=0: noise.noise(Vector((x*f,y*f,k)))
SX,SZ=-1.7,2.35 # Spalt
def hoch(x,y):
    r=ss(4.6,6.6,y)*.35*max(0,n(x,y,.4,7)+.3)+ss(-4.6,-7,y)*.35*max(0,n(x,y,.4,7)+.25); trepp=ss(1.7,1.2,abs(x-SX))*1.0*ss(7.6,8.0,y); see=-.34*math.exp(-(((x-9.6)/3.6)**2+((y-4.9)/1.15)**2)**1.5)
    return .13*n(x,y,.30,40)+.05*n(x,y,.8,41)+.03*n(x,y,1.6,3)-.13*math.exp(-(((x-1.2)/6.2)**2+((y-2.3)/2.1)**2)**1.6)+.012*n(x,y,5,9)+r*(1-ss(1.2,1.7,abs(x-SX))*0)*ss(1.4,2.2,abs(x-SX))+trepp+see
fels=fleck(stoff('rock_face_03',6.5,(.62,.64,.74),.70,.95,.05,1.3,True,.35),.5,(.50,.52,.56),(1.3,1.2,1.1)); bod=fleck(stoff('rock_pitted_mossy',5.2,(.80,.82,1.0),.40,.70,.22,1.5,False,.12),.4,(.5,.52,.56),(1.3,1.2,1.1)); boden(hoch,bod,(620,640),(-18,18),(-14,16)); wasser(-.012,y0=-14,y1=7,rau=.010); de=netz('decke',[(-26,-30,8.2),(26,-30,8.2),(26,10,7.3),(-26,10,7.3)],[(0,1,2,3)],glatt('decke',(.02,.018,.017),1)); de.visible_camera=de.visible_shadow=de.visible_diffuse=False # nur damit das Wasser Fels spiegelt statt Himmel
# Wand als Naturstein mit drei Simsen, an den Seiten kommt sie nach vorn
SIMS=[lambda x:.95+.42*n(x,0,.22,11),lambda x:2.10+.5*n(x,0,.20,21),lambda x:3.40+.5*n(x,0,.24,31)]; TIEF=(.72,.85,.8)
def wandy(x,z):
    y=7.15-1.75*(abs(x+.6)/14.5)**2.2+.75*n(x,0,.19,2)+.34*n(x,z*1.3,.6,8)+.20*n(x,z*1.8,1.6,4)+.07*n(x,z,3.6,5)
    for f,t in zip(SIMS,TIEF): l_=f(x)+.05*n(x,z,2,6); y+=t*(.65+.35*n(x,z,.5,17))*ss(l_-.07,l_+.05,z)-.16*math.exp(-((z-l_+.13)/.12)**2)
    d=math.hypot((x-SX-.25*math.sin(z*1.3))/(1.45+.20*n(x,z,1.1,3)),(z-SZ)/(2.3+.3*n(x,z,.9,13))); return y+6.8*ss(1.08,.86,d)
nx,nz=520,250; V=[(x,wandy(x,z),z) for z in np.linspace(-.6,7.5,nz) for x in np.linspace(-18,18,nx)]; netz('wand',V,[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(nz-1) for i in range(nx-1)],fels,True)
# Tropfsteine: hängen in Gruppen, manche sind zu Säulen zusammengewachsen
def tropf(x,y,z0,z1,r,r2=.02,taille=None,rund=5):
    m_=26; P=[];W_=[]; dx=R.gauss(0,.04)
    for i in range(m_+1):
        t=i/m_; b_=(r+(r2-r)*t**.7) if taille is None else taille+(r-taille)*abs(2*t-1)**2.2; P.append((x+dx*t+.05*n(t*3,x,1,1),y+.04*n(t*3,y,1,5),z0+(z1-z0)*t)); W_.append(max(.006,b_*(1+.22*n(t*5,x*3,1.3,3)+.10*math.sin(t*37+x*5))))
    rohr(P,W_,fels,rund); return P
for x,y,z1,r,ta in ((-6.9,6.0,8.6,.95,.30),(-6.2,6.35,8.6,.55,.14),(5.2,6.3,8.6,.75,.20),(13.4,4.7,8.6,1.05,.42),(12.5,5.1,8.6,.55,.15),(-14.3,4.5,8.6,1.05,.40)): tropf(x,y,-.3,z1,r,None,ta); [tropf(x+R.gauss(0,.5),y+R.gauss(0,.2),-.25,R.uniform(.3,1.2),R.uniform(.14,.30)) for _ in range(4)]
for x,y,p in nest(R,95,(-15,15,4.6,7.4),lambda x,y:.25+.75*ss(2.2,4,abs(x-SX)),.45,60): zt=(7.826-y*.5446)/.8387+1.3+.5; L=R.uniform(.5,1.5)*(1+1.4*p*R.random()); tropf(x,y,zt,zt-L,R.uniform(.10,.30))
for x,y,p in nest(R,34,(-15,15,4.4,6.6),lambda x,y:ss(2.0,3.4,abs(x-SX))*(0 if 5.6<x<12.4 and y<6 else 1),.5,71): tropf(x,y,hoch(x,y)-.15,hoch(x,y)+R.uniform(.25,1.0),R.uniform(.10,.24))
E=brocken(fels,9,5,.55); Eb=brocken(fels,6,9,.85)
for x,y,k in ((-15.2,2.0,1.5),(15.0,1.5,1.4),(-15.0,-5.4,1.8),(15.0,-4.8,1.7),(-12.7,5.4,.9),(3.0,6.6,.8),(-4.4,6.7,.8),(8.2,6.8,.9)): block(E,x,y,hoch(x,y)-.5*k,1.9*k,1.4*k,1.3*k,R,R.random()*6)
for i in range(150):
    x,y=R.uniform(-15,15),R.choice((R.uniform(4.2,6.6),R.uniform(-9,-4.4),R.uniform(-9,6))); g_=.05+.26*R.random()**3; block(E,x,y,hoch(x,y)-g_*.25,g_*1.5,g_,g_*.8,R,R.random()*6)
# Ausgetretene Treppe in den Spalt
for i in range(7): t=i/6; x=SX+1.15*(1-t)**1.4; y=5.0+i*.44; block(Eb,x+R.gauss(0,.04),y+.25,-.25,2.5-.5*t,.74,.25+.155*(i+1),R,-.30*(1-t)+R.gauss(0,.03),(R.gauss(0,.012),R.gauss(0,.02)))
WACHS=[glatt('w0',(.62,.52,.36),.42,0,.5,(1,.45,.15)),glatt('w1',(.46,.36,.24),.42,0,.5,(1,.4,.12)),glatt('w2',(.70,.62,.50),.42,0,.5,(1,.5,.2))]
FL=leucht('flamme',(1,.50,.13),16.); KERN=leucht('kern',(1,.82,.48),40.); GLUT=[leucht('g%d'%i,(1,.34,.06),k) for i,k in enumerate((.30,.55))]
flammen=[]; 
def kerze(x,y,z,r,h,an=True):
    m=R.choice(WACHS); walze(x,y,z,r*1.04,h,m,14,r*.94)
    for _ in range(R.randrange(2,5)): a=R.random()*6.28; L=R.uniform(.2,.9)*h; rohr([(x+r*math.cos(a),y+r*math.sin(a),z+h),(x+r*1.10*math.cos(a),y+r*1.10*math.sin(a),z+h-L*.6),(x+r*1.12*math.cos(a),y+r*1.12*math.sin(a),z+h-L)],[r*.16,r*.20,r*.30],m,2)
    kugel(x,y,z,r*1.5,m,.22,12)
    if an:
        g=.05+.055*min(1,r/.14); kugel(x,y,z+h+g*2.0,g*.62,FL,2.3,10); kugel(x,y,z+h+g*1.5,g*.36,KERN,2.0,8); walze(x,y,z+h-min(h*.35,.22),r*1.05,min(h*.35,.22),GLUT[0],14,r*.95); flammen.append((x,y,z+h+g*2,g))
def haufen(x,y,z,k,br,hm,tief=.45):
    for _ in range(k): dx,dy=R.gauss(0,br),R.gauss(0,br*tief); kerze(x+dx,y+dy,(z if z is not None else hoch(x+dx,y+dy))-.02,R.uniform(.05,.16),R.uniform(.25,1)*hm*(1-.35*min(1,abs(dx)/(br*2))),R.random()<.88)
# Auf den Simsen: dichte Nester, dazwischen Dunkel. Wachs läuft über die Kante.
def simskerze(i,x,g=1.):
    if abs(x-SX)<1.75: return
    l_=SIMS[i](x); y0=wandy(x,l_-.22); y=y0+R.uniform(.10,.55)*TIEF[i]; h=R.uniform(.12,.5)*g; kerze(x,y,l_+.05,R.uniform(.04,.10)*g,h,R.random()<.9)
    if R.random()<.35: yk=y0-.05; L=R.uniform(.15,.6); w=R.choice(WACHS); rohr([(x,y,l_+.09),(x+.01,yk+.02,l_+.05),(x+.02,yk-.05,l_-L*.5),(x+.02,yk-.04+.02,l_-L)],[.05,.05,.035,.018],w,2)
for i,zahl in ((0,62),(1,66),(2,40)):
    for x,y,p in nest(R,zahl,(-14.6,14.6,i,i+.5),lambda x,y:.10+.9*ss(-.05,.25,n(x,i*3.3,.33,80)),1.3,90+i): simskerze(i,x,1.25 if p>.7 else 1)
# Am Boden: Nester an den Säulen, an der Treppe, um das Buch
for x,y,k,b,h in ((-7.4,5.2,11,.55,1.0),(-5.4,5.5,8,.45,.7),(-13.2,4.4,12,.6,1.3),(4.4,5.6,9,.45,.8),(12.9,3.7,9,.5,1.2),(-11.0,5.6,6,.4,.6),(-14.6,-1.0,6,.4,.9),(14.7,-.6,6,.35,.9),(-12.8,-6.6,8,.8,.9),(12.8,-6.4,8,.9,1.0)): haufen(x,y,None,k,b,h)
for i in range(7):
    t=i/6; x=SX+1.15*(1-t)**1.4; y=5.2+i*.44; z=.155*(i+1)-.02
    for sx in (-1,1): 
        for _ in range(1+(i%2)): kerze(x+sx*(1.14-.24*t)+R.gauss(0,.06),y+R.gauss(0,.10),z,R.uniform(.045,.09),R.uniform(.14,.42),R.random()<.92)
# Die nächste Kammer: ein Meer aus Lichtern
for _ in range(120): x=SX+R.uniform(-1.25,1.25); y=R.uniform(8.6,13.0); z=1.0+.22*max(0,y-9.4); kerze(x,y,z,R.uniform(.04,.08),R.uniform(.10,.35),True)
gruppe(lambda:block(Eb,0,0,0,2.7,5,.5,R),SX,11.6,1.0,0,(.20,0))
# Das Buch der Namen auf einem Steinpult
def pult():
    block(Eb,0,0,-.1,1.5,1.2,.32,R); block(Eb,0,.05,.18,.85,.7,.85,R); pa=glatt('seiten',(.50,.43,.31),.75); le=glatt('leder',(.05,.022,.016),.55)
    def buch():
        for sx in (-1,1):
            kiste(sx*.42,0,0,.86,.98,.05,le,0,.02); m_=16; V=[(sx*(.02+.76*u/m_),y_,.05+.15*math.sin(min(1,u/m_*1.0+.04)*math.pi)**.6*(1-.55*u/m_)) for y_ in (-.43,.43) for u in range(m_+1)]; netz('seite',V,[(u,u+1,u+m_+2,u+m_+1) for u in range(m_)],pa,True)
            tn=glatt('tinte',(.05,.02,.02),.8)
            for z_ in range(11): L_=R.uniform(.34,.60); rohr([(sx*(.10 if sx>0 else .72)+(L_*u/6 if sx>0 else L_*u/6),.34-.066*z_,.063+.15*math.sin(min(1,abs(sx*(.10 if sx>0 else .72)+L_*u/6)/.76*1.0+.04)*math.pi)**.6*(1-.55*abs(sx*(.10 if sx>0 else .72)+L_*u/6)/.76)) for u in range(7)],.007,tn,0)
    gruppe(buch,0,-.05,1.06,0,(.36,0)); haufen(-.62,.0,.2,4,.10,.5); haufen(.66,.05,.2,5,.10,.7)
vorF=len(flammen); gruppe(pult,7.35,5.75,hoch(7.35,5.75),-.22); cf,sf=math.cos(-.22),math.sin(-.22); flammen[vorF:]=[(7.35+x*cf-y*sf,5.75+x*sf+y*cf,z+hoch(7.35,5.75),g) for x,y,z,g in flammen[vorF:]]
# Schwimmende Lichter auf dem Wasser
bl=glatt('blatt',(.03,.035,.03),.6)
for x,y in ((8.9,4.6),(9.8,5.1),(10.6,4.5),(11.3,5.0),(9.5,4.2),(2.2,4.4),(3.3,3.9),(-9.2,4.3),(-6.4,4.0),(5.6,3.7),(-11.6,-5.4),(-9.9,-6.3),(-8.7,-5.6),(-4.2,-6.2),(-1.6,-7.0),(1.4,-6.3),(4.6,-7.1),(7.2,-6.1),(9.4,-5.5),(10.9,-6.4),(12.4,-3.6),(-13.2,-3.4)):
    if hoch(x,y)<.02: walze(x,y,-.045,.15,.035,bl,16); kerze(x,y,-.015,.05,R.uniform(.08,.16))
setz('stone_fire_pit',-10.2,2.6,-.05,1.05)
json.dump([[round(v,3) for v in f] for f in flammen],open(S+'aus/hoehle_flammen.json','w'))
X=vier(M=.25,F=.7,lampen=()); X['M'][0][0].data.color=(.60,.66,1); X['M'][0][0].data.energy=.02; X['S'][0][0].data.energy=.02; X['M']=(X['M'][0],(.35,.42,.65),.06); X['S']=(X['S'][0],(.5,.62,.9),.35)
for x,y,h,w in ((-13.0,4.2,1.8,62),(-7.3,4.9,1.6,58),(-4.6,5.2,2.6,40),(1.4,5.6,2.4,44),(4.6,5.2,1.6,50),(7.4,5.0,2.0,46),(12.6,3.6,2.0,58),(-14.2,-.8,1.4,36),(14.2,-.6,1.4,36),(-10,5.8,3.9,60),(9.6,5.6,3.9,60),(SX,9.2,2.2,70),(SX,11.8,3.2,110)): X['F'][0].append(licht('POINT',(x,y,h),(1,.50,.17),w,.35,name='F'))
for o in X['F'][0]: o.visible_glossy=False
X['M'][0].append(licht('AREA',(4.6,5.5,9.5),(.50,.66,1),700,.7,(1.6,.6,0),'M'))
rechnen('hoehle',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
