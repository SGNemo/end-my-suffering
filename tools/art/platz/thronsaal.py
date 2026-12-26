import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Der Saal des Zauberers: Er war ein Riese und wurde aus Angeberei zur Maus, da hat der Kater ihn gefressen. Auf dem Thron liegt nur noch sein leeres Gewand, die Krone ist von selbst hineingerutscht. In jeden Stein sind Striche gekratzt: die Wetten des Katers.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(57); s.cycles.max_bounces=6
TX,TY,TD=2.5,6.5,-.20 # Thron: Mitte, Drehung
FX,FB,FU,FK,FO=-4.1,2.9,.95,3.5,5.75 # Fenster: Mitte, Breite, Unterkante, Kämpfer, Spitze
W=Weg([(TX-.5,TY-1.6),(1.0,3.2),(-2.4,1.4),(-4.6,-1.6),(-3.0,-5.2),(1.2,-8.4),(4,-13)]) # der ausgetretene Weg vom Thron nach vorn
H=lambda x,y:.03*n2(x,y,.3)-.05*math.exp(-(W.d(x,y)/1.0)**2)
netz('unter',[(-60,-40,-.4),(60,-40,-.4),(60,60,-.4),(-60,60,-.4)],[(0,1,2,3)],glatt('erde',(.012,.011,.010),.95))
# Riesenplatten, vom Thron her ausgetreten, am Rand gesprungen
bs=fleck(eigen(stoff('rock_pitted_mossy',4.6,(.60,.57,.52),.36,.95,.05,.75,True,.18),.62,1.42,.08),.45,(.42,.40,.36),(1.25,1.14,1.0))
platten(R,bs,.30,H,(-17,17,-14,10),(1.7,2.5),(1.9,3.6),lambda x,y:.16*max(0,n2(x,y,.26,8))+.35*math.exp(-((x-9)/3)**2-((y-4.6)/1.6)**2),lambda x,y:.10 if y>4.4 and n2(x,y,.4,3)>.3 else 0,.34,.022)
BR=brocken(bs,9,44,.62)
# Mauer aus großen Quadern, zwei hohe Fenster
stw=fleck(eigen(stoff('dark_rock',2.9,(.82,.76,.68),.60,.9,sat=.3),.62,1.42,.08),.4,(.46,.44,.40),(1.25,1.14,1.0)); E=brocken(stw,10,5,.76); eck=brocken(stw,6,8,.88)
WAND=Weg([(-19,3.6),(-14.6,6.2),(-9.8,7.7),(-4.5,8.4),(1,8.6),(6.4,8.3),(11,7.2),(15.2,5.4),(19,2.4)])
def wo_(x): # Stelle auf der Mauer zu einem x
    u=min((WAND.lang*i/900 for i in range(901)),key=lambda u:abs(WAND.punkt(u)[0]-x)); return u,WAND.punkt(u)
FEN=[(FX,FB,FU,FK,FO),(9.6,1.7,1.5,3.6,5.0)]
def halb(z,b,u,k,o): # halbe Breite des Spitzbogens in der Höhe z
    if z<u or z>o: return 0
    return b/2 if z<k else b/2*(1-((z-k)/(o-k))**1.7)**.62
LO=[(wo_(x)[0],b,u,k,o) for x,b,u,k,o in FEN]
mauer(WAND,6.9,.8,E,R,lage=.52,stein=(.7,1.4),deck=False,loch=lambda m,z:any(abs(m-u0)<halb(z,b,u,k,o)+.32 for u0,b,u,k,o in LO))
kern=glatt('kern',(.006,.005,.005),1); P=[WAND.punkt(WAND.lang*i/60,.62)[:2] for i in range(61)]
for (x0,y0),(x1,y1) in zip(P,P[1:]): netz('kern',[(x0,y0,-1),(x1,y1,-1),(x1,y1,9),(x0,y0,9)],[(0,1,2,3)],kern)
[kiste(sx*36,6,-1,40,.4,42,kern) for sx in (-1,1)]
def fenster(i,licht_):
    x,b,u,k,o=FEN[i]; X_,Y_,a=wo_(x)[1]; n=14; ez=brocken(stw,6,18+i,.86)
    def bau_():
        K=[(sx*halb(z,b,u,k,o),z) for sx in (1,) for z in [u+(k-u)*j/6 for j in range(7)]+[k+(o-k)*(1-(1-j/n)**1.5) for j in range(1,n+1)]]
        V=[(px,.36,z) for px,z in K]+[(-px,.36,z) for px,z in K[::-1][1:]]; netz('scheibe%d'%i,V,[tuple(range(len(V)))],licht_)
        for sx in (-1,1): # Leibung: Stein für Stein im Bogen
            p=[Vector((sx*(px+.17),0,z)) for px,z in K]; l=0; z_=0
            for A,B in zip(p,p[1:]):
                m=(A+B)/2; d=B-A; L_=d.length
                if L_<.05: continue
                for t in range(max(1,round(L_/.5))): c=A.lerp(B,(t+.5)/max(1,round(L_/.5))); block(ez,c.x,0,c.z-.17,.42*R.uniform(.9,1.15),1.0,min(.5,L_/max(1,round(L_/.5)))*1.05,R,0,(0,-sx*math.atan2(abs(d.x),d.z)*1.0))
        [block(ez,(j-1.5)*b/3.4,-.10,u-.34,b/3.3,1.25,.30,R,R.gauss(0,.03)) for j in range(4)]
        r=.055; rohr([(0,.20,u),(0,.20,k+.1)],r,stw,3) # Maßwerk: zwei Lanzetten, darüber ein Vierpass
        for sx in (-1,1): c=sx*b/4; h=b/4-.03; rohr([(c+h*math.cos(t)*(1 if True else 1),.20,k-.15+1.45*h*math.sin(t)**.8) for t in np.linspace(.02,math.pi-.02,17)],r,stw,3)
        zc=k+(o-k)*.50; rv=b*.115; rohr([((rv+rv*.55*abs(math.cos(2*t)))*math.cos(t),.20,zc+(rv+rv*.55*abs(math.cos(2*t)))*math.sin(t)) for t in np.linspace(0,math.tau,49)[:-1]],r*.8,stw,3,True)
        bl=glatt('blei',(.02,.018,.016),.5,.5)
        for z in np.arange(u+.55,k-.1,.62): rohr([(-b/2,.25,z),(b/2,.25,z)],.016,bl,1)
        for px in (-b/4,b/4): rohr([(px,.25,u),(px,.25,k+.2)],.014,bl,1)
    gruppe(bau_,X_,Y_-.12,0,a)
# Trübes Glas: honiggelber Dunst, unten dunkler, der Himmel dahinter ist längst nicht mehr zu sehen
def scheibe(name,f,k):
    # Schwaden: unten und an den Rändern trüber
    m=leucht(name,f,k); N=m.node_tree.nodes; L=m.node_tree.links; e=[n for n in N if n.type in('EMISSION','BSDF_PRINCIPLED')][0]; i=e.inputs['Color' if e.type=='EMISSION' else 'Emission Color']
    g=N.new('ShaderNodeNewGeometry'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.5,.5,.8); L.new(g.outputs['Position'],mp.inputs['Vector']); no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1.5; no.inputs['Detail'].default_value=5; L.new(mp.outputs[0],no.inputs['Vector'])
    ra=N.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position=.34; ra.color_ramp.elements[1].position=.70; ra.color_ramp.elements[0].color=(.16*f[0],.13*f[1],.10*f[2],1); ra.color_ramp.elements[1].color=(f[0],f[1]*1.08,f[2]*1.5,1); L.new(no.outputs[0],ra.inputs[0]); L.new(ra.outputs[0],i); return m
fenster(0,scheibe('honig',(1,.55,.17),1.15)); fenster(1,scheibe('honig2',(1,.50,.15),.45))
# Mächtige Rundpfeiler mit Kapitell, einer ist geborsten
def pfeiler(k=1.,h=8.,bruch=False):
    z=.62; [walze(0,0,a,r*k,b,stw,40) for a,r,b in ((0,1.12,.30),(.30,.98,.18),(.48,.86,.14))]
    while z<h: d=R.uniform(.72,1.0); w=walze(R.gauss(0,.012),R.gauss(0,.012),z,.70*k*R.uniform(.985,1.015),d-.022,stw,40); z+=d
PF=[(-15.2,4.3,1.1),(-8.3,6.6,1.0),(-.55,7.6,.95),(6.9,7.1,1.0),(13.6,4.6,1.15)]
for x,y,k in PF: gruppe(lambda:pfeiler(k),x,y,0,R.random()*6,(R.gauss(0,.006),R.gauss(0,.006)))
# Kratzer: je vier Striche und einer quer, seine Strichlisten
kr=glatt('kratz',(.30,.23,.13),.7)
def strich(A,B,N_,r=.022): # leicht gebogener, spitz zulaufender Kratzer auf einer Fläche mit Normale N_
    A,B,N_=Vector(A),Vector(B),Vector(N_); d=(B-A); q_=d.cross(N_).normalized()*.05*R.gauss(0,1); rohr([tuple(A+d*t+q_*math.sin(t*3.14)+N_*.004) for t in (0,.2,.45,.7,.9,1)],[.004,r,r*1.15,r,r*.7,.003],kr,1)
def liste(O,U,V_,N_,n,h=.42,ab=.13):
    O,U,V_,N_=map(Vector,(O,U,V_,N_)); i=0; x=0
    while i<n:
        g=min(4,n-i); [strich(O+U*(x+j*ab+R.gauss(0,.012))+V_*R.gauss(0,.02),O+U*(x+j*ab+R.gauss(0,.03))+V_*(h*R.uniform(.88,1.1)),N_) for j in range(g)]; i+=g
        if i<n or n%5==0: strich(O+U*(x-.10)+V_*h*.25,O+U*(x+3*ab+.10)+V_*h*.8,N_); i+=1
        x+=3*ab+.34
for x,y,k in PF:
    for z in (1.0,1.75,2.5,3.2):
        if R.random()<.85: a=-1.57+R.gauss(0,.25); n_=Vector((math.cos(a),math.sin(a),0)); u=Vector((-math.sin(a),math.cos(a),0)); p=Vector((x,y,z))+n_*(.70*k+.02); liste(p-u*.32,u,(0,0,1),n_,R.choice((5,9,10)),.40,.10)
# Der Thron eines Riesen, gesprungen und schief abgesackt
ts=fleck(eigen(stoff('rock_pitted_mossy',3.0,(.60,.58,.54),.52,.72,sat=.15),.8,1.2,.05),.5,(.45,.43,.40),(1.25,1.15,1.02)); TE=brocken(ts,8,71,.93)
def thron():
    for i,(b,t,h) in enumerate(((5.6,4.0,.30),(4.9,3.5,.30))): block(TE,0,-.15*i,i*.30,b,t,h,R)
    z=.6; block(TE,0,-.1,z,2.5,2.0,1.15,R); 
    for sx in (-1,1):
        block(TE,sx*1.52,-.12,z,.72,2.2,1.95,R); block(TE,sx*1.52,-.18,z+1.95,.92,2.45,.34,R,0,(0,sx*.015)); block(TE,sx*1.62,.98,z,.78,.80,3.7,R); block(TE,sx*1.62,.98,z+3.7,.98,.98,.32,R); block(TE,sx*1.62,.98,z+4.02,.55,.55,.42,R,.78)
    def lehne(p): return p
    V=[(-1.25,z),(1.25,z),(1.25,z+3.6),(.62,z+4.25),(0,z+4.55),(-.62,z+4.2),(-1.25,z+3.6)]; n=len(V); o=netz('lehne',[(x,.75,h) for x,h in V]+[(x,1.35,h) for x,h in V],[tuple(range(n)),tuple(range(n,2*n))[::-1]]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],ts); md=o.modifiers.new('f','BEVEL'); md.width=.05; md.segments=2
    dk=glatt('spalt',(.012,.010,.008),1); P_=[(-.2,z+4.5)]
    while P_[-1][1]>z+1.6: P_.append((P_[-1][0]+R.gauss(.07,.13),P_[-1][1]-R.uniform(.12,.3)))
    rohr([(x,.745,h) for x,h in P_],[.05*(1-i/len(P_))+.012 for i in range(len(P_))],dk,1); rohr([(P_[5][0]+t*.7,.745,P_[5][1]-.5*t-.1*math.sin(t*9)) for t in np.linspace(0,1,7)],.016,dk,1)
    liste((-1.0,.74,z+2.75),(1,0,0),(0,0,1),(0,-1,0),9,.46,.11); liste((.18,.74,z+2.05),(1,0,0),(0,0,1),(0,-1,0),10,.40,.09)
gruppe(thron,TX,TY,0,TD,(.0,.022)); TH=lambda x,y,z:tuple(Vector((TX,TY,0))+Matrix.Rotation(TD,3,'Z')@Matrix.Rotation(.022,3,'Y')@Vector((x,y,z)))
# Das leere Gewand: über Lehne, Sitz und Stufen gesackt, die Ärmel hängen noch auf den Armlehnen
gew=fleck(rauh(glatt('samtgruen',(.010,.048,.030),.72),9,.02,.7),.8,(.5,.55,.5),(1.3,1.15,1.05)); saumm=glatt('borte',(.46,.27,.07),.34,.9)
PRO=[(.55,3.05),(.50,2.6),(.30,2.24),(-.05,2.08),(-.55,2.10),(-1.05,2.06),(-1.36,1.80),(-1.46,1.25),(-1.66,.86),(-2.10,.78),(-2.42,.50),(-2.75,.20),(-3.35,.12),(-3.95,.10)] # Seitenansicht y,z
def gewand():
    S_=[0]; [S_.append(S_[-1]+math.dist(a,b)) for a,b in zip(PRO,PRO[1:])]; nx,ny=64,90; V=[]; F=[]
    for j in range(ny+1):
        v=j/ny; s_=v*S_[-1]; i=max(0,min(len(S_)-2,sum(1 for t in S_ if t<=s_)-1)); t=(s_-S_[i])/(S_[i+1]-S_[i]); y=PRO[i][0]*(1-t)+PRO[i+1][0]*t; z=PRO[i][1]*(1-t)+PRO[i+1][1]*t
        for k in range(nx+1):
            u=k/nx*2-1; b=.52+.55*ss(.05,.35,v)+.75*ss(.62,1,v); fa=math.sin(u*9+2.2*math.sin(v*4)+1)*.6+math.sin(u*17+v*6)*.4; q_=.055+.05*ss(.1,.4,v)+.03*ss(.7,1,v); rand_=.35*noise.noise(Vector((u*3,2,0)))*ss(.8,1,v)
            V.append((u*b+.10*math.sin(v*5)+.25*ss(.7,1,v),y-(q_*fa if v<.5 or .55<v<.75 else 0)-rand_*0-.5*u*u*ss(.75,1,v)*(-1),z+q_*(fa+1)*.8-.10*u*u*ss(.1,.5,v)*(1-ss(.5,.7,v))+.04*noise.noise(Vector((u*5,v*9,3)))))
    for j in range(ny):
        for k in range(nx): a=j*(nx+1)+k; F.append((a,a+1,a+nx+2,a+nx+1))
    netz('gewand',V,F,gew,True); zeile=V[-(nx+1):]; rohr([(x,y-.01,z+.03) for x,y,z in zeile],.055,saumm,2)
    for sx in (-1,1): L_=[V[j*(nx+1)+(0 if sx<0 else nx)] for j in range(0,ny+1,2)]; rohr([(x,y-.01,z+.02) for x,y,z in L_],.035,saumm,2)
    for sx in (-1,1): # Ärmel: breite Röhren, die schlaff über der Armlehne hängen
        n=26; V=[]; F=[]; A=[Vector(p) for p in ((sx*.55,.5,2.75),(sx*1.05,.35,2.72),(sx*1.48,-.1,2.98),(sx*1.55,-.75,2.99),(sx*1.58,-1.35,2.93),(sx*1.60,-1.55,2.35),(sx*1.64,-1.58,1.7))]
        for j in range(31):
            t=j/30*(len(A)-1); i=min(len(A)-2,int(t)); p=A[i].lerp(A[i+1],t-i); d=(A[i+1]-A[i]).normalized(); x_=Vector((1,0,0)) if abs(d.x)<.8 else Vector((0,1,0)); y_=d.cross(x_).normalized(); x_=y_.cross(d); r_=.26+.24*(j/30)**1.5; pl=.34 if j<24 else .62
            for k in range(n): a=k/n*math.tau; w_=1+.14*math.sin(a*5+j*.25); V.append(tuple(p+x_*(r_*w_*math.cos(a))+y_*(r_*pl*w_*math.sin(a))))
        for j in range(30):
            for k in range(n): F.append((j*n+k,j*n+(k+1)%n,(j+1)*n+(k+1)%n,(j+1)*n+k))
        netz('aermel',V,F,gew,True); rohr(V[-n:],.05,saumm,2,True)
gruppe(gewand,TX,TY,0,TD,(0,.022))
# Die Krone ist in den Kragen gerutscht
gd=fleck(glatt('gold',(.72,.44,.13),.26,1),2,(.5,.45,.4),(1.2,1.1,1))
def krone():
    n=48; rb=.60; V=[]; F=[]
    for z,k in ((0,1.0),(.10,1.03),(.12,1.0),(.42,1.05)):
        for i in range(n): a=i/n*math.tau; za=z+(.46*abs(math.cos(a*3.5))**2.2 if z>.4 else 0); V.append((rb*k*math.cos(a),rb*k*math.sin(a),za))
    for j in range(3):
        for i in range(n): F.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    o=netz('krone',V,F,gd,True); md=o.modifiers.new('d','SOLIDIFY'); md.thickness=.05
    rohr([(rb*1.03*math.cos(a),rb*1.03*math.sin(a),.05) for a in np.linspace(0,math.tau,49)[:-1]],.05,gd,2,True); st=glatt('stein_',(.62,.24,.02),.08)
    for i in range(7): a=(i)*math.tau/7; kugel(rb*1.07*math.cos(a),rb*1.07*math.sin(a),.26,.075,st); kugel(rb*1.05*math.cos(a),rb*1.05*math.sin(a),.90,.055,gd)
kx,ky,kz=TH(.16,-.45,2.30); gruppe(krone,kx,ky,kz,TD+.3,(-.50,.32),1.12)
# Der Tisch des Riesen links: Becher so groß wie Fässer, Kerzen so dick wie Baumstämme, ein Schemel liegt um
hz=fleck(stoff('medieval_wood',1.8,(.60,.52,.44),.62,.8,sat=.6),.5,(.45,.43,.40),(1.2,1.1,1.0)); wa=glatt('wachs2',(.50,.38,.22),.45,0,.35); fl_=leucht('fl2',(1,.52,.14),16)
XT,YT=-11.2,5.5
def tisch():
    [kiste(R.gauss(0,.05),-.78+i*.52,2.02+R.gauss(0,.012),4.7+R.gauss(0,.12),.50,.20,hz,R.gauss(0,.006),.03) for i in range(4)]; kiste(0,-.80,1.66,4.2,.12,.36,hz)
    for sx in (-1,1): [kiste(sx*1.85,sy*.62,0,.42,.42,2.02,hz,0,.05) for sy in (-1,1)]; kiste(sx*1.85,0,.42,.24,1.2,.24,hz)
    kiste(0,0,.46,3.6,.22,.26,hz,0,.03)
gruppe(tisch,XT,YT,0,.30); TT=lambda x,y:(XT+x*math.cos(.3)-y*math.sin(.3),YT+x*math.sin(.3)+y*math.cos(.3))
x,y=TT(1.35,-.1); stell('brass_goblets',x,y,2.22,3.6,.5,0); x,y=TT(.15,.35); stell('book_encyclopedia_set_01',x,y,2.22,3.6,1.2,'book20'); x,y=TT(-.75,-.2); stell('brass_pot_01',x,y,2.22,2.4,.7)
KERZEN=[(*TT(.55,-.45),2.22,.42,.17),(*TT(.95,.42),2.22,.75,.19),(*TT(-1.5,.2),2.22,.30,.16)]
for (px,py,dz,h_,r_) in ((-2.45,-1.45,.30,.62,.15),(-2.15,-1.78,.30,.34,.16),(-2.85,-1.2,0,.42,.14),(2.35,-1.7,.30,.50,.15),(2.75,-1.45,0,.86,.16),(2.62,-1.95,0,.26,.14)):
    x,y,z=TH(px,py,dz); KERZEN.append((x,y,dz+.02,h_,r_))
KERZEN+=[(8.4,5.35,0,.55,.15),(8.75,5.1,0,.30,.16)]
for x,y,z,h_,r_ in KERZEN: kerze(x,y,z+(H(x,y) if z<.1 else 0),h_,r_,R,wa,fl_); print('KERZE',round(x,2),round(y,2),round(z+h_+.14,2),flush=True)
# Rechts eingestürztes Mauerwerk und Rüstungen derer, die auch gewettet haben
schutt(11.6,5.3,0,1.9,60,E,R,(.18,.75)); schutt(9.3,6.2,0,1.0,22,E,R,(.12,.45)); schutt(-14.0,4.2,0,1.2,26,E,R,(.12,.5)); schutt(5.9,6.0,0,.9,18,E,R,(.10,.38))
es=fleck(glatt('schildeisen',(.10,.095,.085),.42,.9),3,(.4,.38,.34),(1.3,1.2,1.1)); neuerstoff('kite_shield',es)
stell('kite_shield',9.9,5.05,.55,1.5,-.4,None,(-.42,.1)); stell('kite_shield',-6.6,6.3,.45,1.4,.5,None,(-.35,-.12)); stell('antique_estoc',10.9,4.35,.55,1.7,.7,None,(.16,1.35)); stell('antique_estoc',7.55,5.6,.25,1.6,.1,None,(-.1,.25)); stell('ornate_war_hammer',-6.9,5.6,.05,1.5,1.9,None,(1.45,0))
# Mäuseknochen und Fischgräten: seine Mahlzeiten, dazu Federn
kn=glatt('kn',(.42,.37,.28),.7)
for x,y,p in nest(R,34,(-9,12,3.7,6.2),lambda x,y:.9*math.exp(-((x-4.5)/2.5)**2)+.5*math.exp(-((x+6.5)/1.6)**2),.8,4):
    a=R.random()*6; l=R.uniform(.12,.3); d=Vector((math.cos(a),math.sin(a),0)); o=Vector((x,y,H(x,y)+.03)); rohr([tuple(o-d*l),tuple(o+d*l)],.018,kn,2)
    if R.random()<.5: n_=Vector((-d.y,d.x,0)); [rohr([tuple(o+d*t*l-n_*(.12-.05*abs(t))),tuple(o+d*(t*l+.03)+n_*(.12-.05*abs(t)))],.009,kn,1) for t in (-.7,-.35,0,.35,.7)]
# Banner des Zauberers, von Krallen in Streifen gerissen
ban=fleck(glatt('banner',(.010,.042,.027),.85),1.2,(.4,.42,.4),(1.2,1.1,1.05))
for x,y,z,b_,h_,d in ((-.55,6.85,5.0,1.25,3.0,-.02),(13.35,3.75,5.0,1.2,2.7,-.45)):
    c_,s_=math.cos(d)*b_/2,math.sin(d)*b_/2; rohr([(x-c_*1.25,y-s_*1.25,z+.03),(x+c_*1.25,y+s_*1.25,z)],.045,gd)
    for j in range(5):
        u0,u1=j/5+.015,(j+1)/5-.015; p=lambda u,k,zz:(x+c_*(2*u-1),y+s_*(2*u-1)-k,zz); hh=h_*R.uniform(.45,1.05); o=tuch((p(u0,0,z),p(u1,0,z),p(u1+R.gauss(0,.03),.12,z-hh),p(u0+R.gauss(0,.03),.12,z-hh*R.uniform(.86,1))),ban,R,6,34,.045,.0,1); o.pass_index=1
# Kratzer auf dem Boden vor dem Thron, bis aufs Feld
for x,y,a,n_ in ((.2,3.5,.2,9),(5.6,4.0,-.3,10),(-6.8,3.2,.15,5),(9.0,2.6,-.2,14),(-1.6,-5.4,.25,10),(-12.0,-3.2,.3,9),(10.8,-4.6,-.25,5)): u=(math.cos(a),math.sin(a),0); v=(-math.sin(a),math.cos(a),0); liste((x,y,H(x,y)+.03),u,v,(0,0,1),n_,.62,.17)
sr=brocken(bs,6,31,.6)
for x,y,p in nest(R,150,(-15,15,-9,6.5),lambda x,y:.10+.8*math.exp(-((y-4.7)/1.2)**2),.6,12): g=.04+.20*R.random()**3; block(sr,x,y,H(x,y)-g*.2,g*1.5,g,g*.8,R,R.random()*6,(R.gauss(0,.3),R.gauss(0,.3)))
setz('stone_fire_pit',-10.2,2.6,.02,1.05); sitz((-6.6,6.2),(11.7,5.2),(6.9,7.1))
X=vier(M=.0,F=.45,lampen=())
for o_ in X['M'][0]+X['S'][0]: bpy.data.objects.remove(o_)
# Licht: Durch das große Fenster fällt Honiglicht schräg über den Boden, die Kerzen brennen darin, von links oben kaltes Mondlicht durchs offene Dach
wx,wy,_=wo_(FX)[1]; F_=X['F'][0]
f_=licht('AREA',(wx,wy-.55,3.6),(1,.56,.19),260,1.5,(wx+3.2,wy-8,-1.5),'F'); f_.data.spread=.85; F_.append(f_)
F_.append(licht('AREA',(9.2,6.6,3.6),(1,.50,.16),70,1.0,(8.0,1,-1),'F'))
for x,y,z,h_,r_ in KERZEN: F_.append(licht('POINT',(x,y-.14,z+h_+.30),(1,.46,.14),70*(h_/.4)**.4,.08,name='F'))
X['F']=(F_,(1,.55,.22),.003)
m_=licht('SPOT',(-9,-6,20),(.55,.66,1),15000,.6,(1.0,3.6,0),'M'); m_.data.spot_size=.62; m_.data.spot_blend=.9
X['M']=([m_,licht('AREA',(6,-9,14),(.50,.56,.95),900,9,(2,3,0),'M'),licht('AREA',(-10,-6,12),(.48,.54,.92),420,7,(-9,5,1),'M')],(.34,.38,.60),.026)
g1=licht('AREA',(wx,wy-.5,3.7),(1,.80,.50),4600,2.4,(wx+2.6,wy-9,-1.5),'S'); so=licht('SUN',(-8,-9,13),(.92,.86,.80),1.5,.05,(0,3,0),'S'); X['S']=([g1,so],(.75,.66,.52),.10)
rechnen('thronsaal',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
