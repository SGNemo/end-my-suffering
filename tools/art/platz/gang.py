import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Blaubarts Gang: drei Türen, dazwischen verhängte Bilder seiner Frauen. Links öffnet sich ein Erker, durch dessen Gitter Mond und Blitz quer über den zerwühlten Läufer fallen.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(17)
Y=6.7; E=None; TX=[1.7,6.94,12.18]; LX=[-11.4,-6.16,-.92,4.32,9.56]; WX=[-14.02,-8.78,-3.54]
par=stoff('dark_wood',2.4,(.95,.80,.72),.62,.50,.12,.8,True,.45); wand=stoff('beige_wall_001',5,(.10,.16,.34),.75,1,0,.6,True,.5); must=glatt('muster',(.085,.105,.17),.42,.35); holz=stoff('dark_wood',1.8,(.90,.72,.60),.52,.7,.08,.8,True,.6); stein=stoff('castle_wall_slates',5,(.62,.70,.9),.75,sat=.4); E=brocken(fleck(stein,.8,(.55,.6,.65),(1.2,1.1,1.05)),9,5,.78); [fleck(m_,k_,(.55,.58,.62),(1.25,1.12,1.0)) for m_,k_ in ((par,.5),(wand,.6),(holz,.7))]; gold=glatt('gold',(.50,.33,.12),.30,1); eisen=glatt('eisen',(.05,.05,.06),.42,1)
# Dielen, längs verlegt, und ein blauer Läufer
DI=[par]*3+[fleck(stoff('dark_wood',2.4,t_,h_,.50,.12,.8,True,.45),.5,(.55,.58,.62),(1.25,1.12,1.0)) for t_,h_ in (((.95,.86,.80),.46),((.92,.76,.66),.80),((.85,.80,.80),.56))]
for j in range(-40,17):
    x=-16+R.uniform(-3,0); y=j*.42
    while x<16: L=R.uniform(2.6,5.2); R.random()>.006 and kiste(x+L/2,y+R.gauss(0,.004),-.20+R.gauss(0,.008)+(R.uniform(.02,.06) if R.random()<.05 else 0),.405,L-.015,.20,R.choice(DI),math.pi/2+R.gauss(0,.0015),.012); x+=L
tep=glatt('tep',(1,1,1),.92); N_=tep.node_tree.nodes; K_=tep.node_tree.links; im=N_.new('ShaderNodeTexImage'); im.image=bild(S+'tex/teppich.jpg',True); im.extension='CLIP'; hs=N_.new('ShaderNodeHueSaturation'); hs.inputs['Value'].default_value=1.75; K_.new(im.outputs[0],hs.inputs['Color']); K_.new(hs.outputs[0],N_['Principled BSDF'].inputs['Base Color']); tep=rauh(tep,38,.012,.5); fad=rauh(glatt('faden',(.20,.17,.12),.9),60,.01,.5)
# Der Läufer liegt nicht mehr gerade: verrutscht, in Falten geschoben, eine Kante umgeschlagen
def lage_(x,y):
    f=0
    for x0,sch,h,b_ in ((-5.6,.5,.20,.26),(-4.9,.35,.12,.20),(6.6,-.45,.17,.24),(11.4,.3,.15,.25),(-12.4,-.2,.13,.22)): f+=h*math.exp(-((x-x0-sch*(y+.35))/b_)**2)*(.35+.65*ss(-3.4,1.4,y*(1 if sch>0 else -1)))
    return x,y-.055*(x+3)+.26*math.sin(x*.21+.6)+.12*n2(x,y,.5,3),.03+f+.018*(1+n2(x,y,.8,6))
def auft(P,dz=.012): return [(lambda q_:(q_[0],q_[1],q_[2]+dz))(lage_(x,y)) for x,y in P]
# Bild aus teppich.py; der Läufer kommt schräg herein und endet rechts, das Ende halb aufgerollt
X0,X1=-17,11.6; nx,ny=900,70; U=[(i/(nx-1),j/(ny-1)) for j in range(ny) for i in range(nx)]; V=[lage_(X0+(X1-X0)*u,-.35-2.8+5.6*v) for u,v in U]; tp=netz('lauf',V,[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)],tep,True); uv=tp.data.uv_layers.new(); [setattr(uv.data[l.index],'uv',U[l.vertex_index]) for l in tp.data.loops]
for sy in (-1,1):
    for i in range(300): x_=X0+(X1-X0)*i/300; p_=lage_(x_,-.35+sy*2.79); R.random()<.8 and rohr([p_,(p_[0]+R.gauss(0,.04),p_[1]+sy*R.uniform(.05,.14),.012)],.010,fad,0)
for j in range(150): y_=-3.15+5.6*j/150; p_=lage_(X1-.01,y_); rohr([p_,(p_[0]+.14,p_[1]+R.gauss(0,.03),.03),(p_[0]+R.uniform(.22,.42),p_[1]+R.gauss(0,.07),.012)],.012,fad,1)
# Wand: Täfelung unten, Tapete oben, Gesims, Pfeiler; die Türplätze bleiben als Nischen frei
kiste(-20.2,Y+.55,-.1,20,.3,20,wand); kiste(11.3,Y+.55,-.1,37.4,.3,20,wand); kiste(-8.8,Y+.55,4.3,2.8,.3,16,wand)
kante=[-30]; 
def feld(x0,x1):
    w=x1-x0; c=(x0+x1)/2; kiste(c,Y+.36,0,w,.14,1.75,holz); kiste(c,Y+.26,0,w,.2,.32,holz,0,.03); kiste(c,Y+.24,1.70,w,.22,.13,holz,0,.03); k=max(1,round(w/1.0))
    for i in range(k): cx=x0+w*(i+.5)/k; kiste(cx,Y+.27,.48,w/k*.72,.07,1.02,holz,0,.03); kiste(cx,Y+.22,.62,w/k*.48,.06,.74,holz,0,.025)
G=[-30,-10.35,-7.25]+[v for x in TX for v in (x-1.35,x+1.35)]+[30]
for i in range(0,len(G),2): feld(G[i],G[i+1])
kiste(0,Y+.30,4.65,60,.34,.16,holz,0,.04); kiste(0,Y+.24,4.81,60,.46,.12,holz,0,.04); kiste(0,Y+.38,4.95,60,.2,1.4,holz); kiste(0,Y+.05,5.25,60,.5,.16,holz,0,.04)
for i,x in enumerate((-15.1,-12.5,-5.0,-2.2,.02,3.38,5.24,8.62,10.48,13.86)): # Pilaster mit geschnitzten Konsolen tragen die Decke
    kiste(x,Y+.30,0,.34,.30,4.7,holz,0,.03); kiste(x,Y+.20,0,.44,.42,.5,holz,0,.03); kiste(x,Y+.22,1.62,.42,.36,.14,holz,0,.03); [rohr([(x+d_,Y+.13,.62),(x+d_,Y+.13,1.52)],.018,gold,2) for d_ in (-.07,.07)]; rohr([(x,Y+.12,3.7),(x,Y-.05,3.95),(x,Y-.02,4.25),(x,Y-.30,4.55),(x,Y-.55,4.62)],[.10,.13,.11,.12,.10],holz,4); kiste(x,Y-.15,4.66,.32,.95,.16,holz,0,.04); kugel(x,Y-.10,3.90,.09,gold,1,14)
if 0: kiste(0,0,0,1,1,1,stein); kiste(-8.8,Y+.36,4.35,3.4,.3,.35,holz)
for i in range(-26,27): # Tapete: gepresste Ranken
    for j in range(4):
        x=i*.62+(j%2)*.31; z=2.15+j*.66
        if any(abs(x-a)<1.75 for a in TX) or abs(x+8.8)<1.75: continue
        for w_,l_ in ((1.57,.26),(.95,.20),(2.19,.20),(.25,.15),(2.89,.15),(-.55,.12),(3.69,.12)): rohr([(x+l_*t_*math.cos(w_)+s_*.055*math.sin(t_*math.pi)*math.sin(w_),Y+.392,z-.08+l_*t_*math.sin(w_)-s_*.055*math.sin(t_*math.pi)*math.cos(w_)) for s_ in (1,-1) for t_ in ([k/6 for k in range(7)] if s_>0 else [1-k/6 for k in range(7)])],.009,must,1)
        for s_ in (-1,1): rohr([(x+s_*.31*math.sin(a_),Y+.392,z-.30+.62*a_/math.pi) for a_ in [k*math.pi/10 for k in range(11)]],.006,must,1)
for x in TX:
    # Steinrahmen mit Bogen, darin die eiserne Tür zeichnet das Spiel
    kiste(x,Y+.38,-.05,2.3,.1,4.1,glatt('loch',(.004,.004,.006),.9))
    for sx in (-1,1):
        z=0; k=0
        while z<3.4: h_=R.uniform(.30,.44); block(E,x+sx*(1.32+.03*(k%2)),Y+.14,z,.46+.10*(k%2),.56,h_,R,0); z+=h_; k+=1
    for i in range(13): a=math.pi*i/12; block(E,x+1.34*math.cos(a),Y+.14,3.34+.86*math.sin(a),.36,.56,.46,R,0,(0,-(a-math.pi/2)))
    kugel(x,Y-.10,4.42,.24,stein,1.2)
# Bilder der Frauen: verhängt mit schwarzem Tuch, eines gefallen
flor=fleck(stoff('velour_velvet',1.3,(.20,.24,.42),.30,sat=.4),1.0,(.5,.5,.55),(1.2,1.1,1.1))
def verhaengt(b_,h_,faellt): 
    for sx in (-1,1): kiste(sx*b_/2,0,0,.12,.10,h_,gold,0,.03)
    kiste(0,0,h_-.06,b_+.12,.10,.12,gold,0,.03); kiste(0,0,-.06,b_+.12,.10,.12,gold,0,.03); kiste(0,.03,0,b_,.03,h_,glatt('bild',(.010,.012,.02),.35)); tuch(((-b_/2-.16,-.07,h_+.10-faellt),(b_/2+.16,-.07,h_+.10),(b_/2+.05,-.16,-.45),(-b_/2+.1,-.16,-.30-faellt*.5)),flor,R,34,40,.06,.02,6)
gruppe(lambda:verhaengt(1.15,1.55,0),-3.54,Y+.14,2.45,0,(0,.05)); gruppe(lambda:verhaengt(.95,1.25,.45),-13.0,Y+.14,2.5,0,(0,-.06))
stell('fancy_picture_frame_01',-1.75,6.35,.05,1.7,.12,None,(-.30,.10)); neuerstoff('fancy_picture_frame_01',gold)
# Erker mit hohem Gitterfenster, Sitzbank und Vorhängen
EP=[(-10.2,Y+.6),(-9.75,Y+1.75),(-7.85,Y+1.75),(-7.4,Y+.6)]; kiste(-8.8,Y+1.0,-.2,3.2,1.7,.32,par,0,.02); blei=glatt('blei',(.012,.013,.017),.4,.6)
for (x0,y0),(x1,y1) in zip(EP,EP[1:]):
    l_=math.hypot(x1-x0,y1-y0); w_=math.atan2(y1-y0,x1-x0); mx_,my_=(x0+x1)/2,(y0+y1)/2; f_=lambda u:(x0+(x1-x0)*u,y0+(y1-y0)*u)
    kiste(mx_,my_,0,l_,.16,.75,holz,w_,.02); kiste(mx_,my_,4.6,l_,.16,3,wand,w_); [rohr([(*f_(u),.7),(*f_(u),4.7)],.07,holz) for u in (0,1)]; n_=max(2,round(l_/.34))
    for i in range(1,n_): rohr([(*f_(i/n_),.75),(*f_(i/n_),4.6)],.018,blei,1)
    for z in np.arange(1.15,4.6,.42): rohr([(*f_(0),z),(*f_(1),z)],.018,blei,1)
kiste(-8.8,Y+1.25,.34,2.2,.7,.16,holz,0,.04); kissen=[kiste(-9.4+i*.62,Y+1.2,.50,.55,.55,.13,tep,R.gauss(0,.1),.06) for i in (0,2)]
stell('book_encyclopedia_set_01',-8.55,Y+1.1,.50,1.0,.6,'book20'); 
for x,zug in ((-10.35,.35),(-7.25,.25)): tuch(((x-.55,Y+.10,4.55),(x+.55,Y+.10,4.55),(x+.42-(zug if x>-9 else 0),Y-.02,.10),(x-.42+(zug if x<-9 else 0),Y-.02,.06)),flor,R,40,50,.10,.02,7)
rohr([(-11.1,Y+.08,4.62),(-6.5,Y+.08,4.62)],.05,gold)
# Arkade vor der Wand: Säulen mit Spitzbögen, dahinter liegt der Gang im Schatten. Die Leuchter hängen an den Säulen, im Bild an derselben Stelle wie vorher an der Wand.
AY=5.5; AX=[-16.6]+LX+[14.8]; sst=fleck(stoff('castle_wall_slates',3,(.60,.64,.80),.8,sat=.3),.9,(.5,.52,.6),(1.2,1.1,1.05)); SE=brocken(sst,11,4,.8)
for x in AX:
    for z,r_,h_ in ((0,.52,.22),(.22,.44,.16),(.38,.38,.10),(4.62,.38,.10),(4.72,.46,.16),(4.88,.54,.14)): walze(x,AY,z,r_,h_,sst,8)
    for i in range(6): a_=i*math.pi/3+.3; walze(x+.19*math.cos(a_),AY+.19*math.sin(a_),.46,.105,4.2,sst,16)
    walze(x,AY,.46,.22,4.2,sst,16); [rohr([(x+d_,AY-.10+e_,5.0),(x+d_,AY-.10+e_,9)],.10,sst,3) for d_,e_ in ((-.13,.06),(0,0),(.13,.06))]; rohr([(x,AY+.1,5.0),(x,AY+.6,5.5),(x,Y+.4,5.8)],.15,sst,3)
for x0,x1 in zip(AX,AX[1:]):
    w=(x1-x0)/2; xm=(x0+x1)/2
    for sx in (-1,1):
        P=[(w*(1-t_)**.62 if t_<1 else 0,5.0+1.75*(t_**1.02)) for t_ in [k/14 for k in range(15)]]
        for dy,dr,r_ in ((0,0,.17),(-.16,.17,.085),(-.10,-.15,.07)): rohr([(xm+sx*max(0,u-dr*.6),AY+dy,z+dr*.8) for u,z in P],r_,sst,3)
        for (u0,z0),(u1,z1) in zip(P,P[1:]): netz('zwickel',[(xm+sx*u0,AY,z0),(xm+sx*w,AY,z0),(xm+sx*w,AY,z1),(xm+sx*u1,AY,z1)],[(0,1,2,3)],sst)
    kugel(xm,AY-.05,6.72,.24,sst,1.1); netz('oben',[(x0,AY,6.7),(x1,AY,6.7),(x1,AY,14),(x0,AY,14)],[(0,1,2,3)],sst)
DY,DZ=-1.6,1.039
def leuchter(x): # Leuchter an der Säule
    Y=0
    kiste(x,Y+.14,2.65,.20,.1,.62,gold,0,.03); rohr([(x,Y+.1,2.8),(x,Y-.12,2.72),(x,Y-.30,2.80),(x,Y-.32,3.0)],.032,gold); walze(x,Y-.32,3.0,.11,.05,gold,18,.14); walze(x,Y-.32,3.05,.05,.22,glatt('wachs',(.65,.55,.40),.4,0,.4,(1,.5,.2)),12); kugel(x,Y-.32,3.40,.05,leucht('fl',(1,.55,.16),30),2.2,10)
for x in LX: gruppe(lambda:leuchter(0),x,6.7+DY,DZ)
for n_,x,y,k,d,kp in (('GothicCommode_01',-3.54,6.1,1.25,.05,(0,0)),('vintage_grandfather_clock_01',-13.9,5.9,1.3,.35,(0,.03)),('WoodenChair_01',-6.0,5.1,1.3,.75,(1.45,0)),('ornate_mirror_01',4.32,Y+.16,1.25,0,(0,.05))): stell(n_,x,y,2.0 if 'mirror' in n_ else 0,k,d,None,kp)
stell('brass_candleholders',-3.1,6.0,1.22,1.0,0); stell('ceramic_vase_01',-4.0,6.0,1.22,1.4,0); stell('brass_candleholders',9.6,5.55,.10,1.0,1.2,None,(0,1.5))
def truhe(): stell('treasure_chest',0,0,0,1.5,0)
gruppe(truhe,9.56,6.35,0,.14); stell('antique_estoc',4.95,6.35,0,1.1,.2,None,(-.16,.10))
# Ein Schlüsselbund mit großem Schlüssel, Briefe, herabgebrannte Kerzen am Boden
def schl(x,y,d,k): c_,s_=math.cos(d),math.sin(d); L_=lambda u,v:(x+k*(u*c_-v*s_),y+k*(u*s_+v*c_),.05); rohr([L_(.11*math.cos(i*.4),.11*math.sin(i*.4)) for i in range(16)],.022*k,gold,2,True); rohr([L_(.11,0),L_(.62,0)],.022*k,gold); rohr([L_(.55,0),L_(.55,.13)],.022*k,gold); rohr([L_(.47,0),L_(.47,.10)],.022*k,gold)
schl(5.6,4.6,.5,1.1); schl(5.7,4.75,1.6,.7); schl(5.5,4.7,2.8,.7); pap=glatt('papier',(.42,.38,.29),.8)
for i in range(26): x,y=(-3.2+R.gauss(0,1.5),4.9+R.gauss(0,.55)); a=R.random()*6; netz('brief',[(x+.13*math.cos(a+k)*1.3,y+.13*math.sin(a+k),.02+(.02+R.random()*.05)) for k in (.6,2.5,3.75,5.65)],[(0,1,2,3)],pap)
wa=glatt('wachs2',(.42,.36,.27),.45,0,.3); fl_=leucht('fl2',(1,.55,.16),18)
for x,y,h_ in ((-11.9,5.5,.30),(-12.2,5.3,.18),(-11.6,5.35,.12),(8.7,5.9,.22),(8.5,5.75,.12),(13.7,6.0,.30),(13.9,5.8,.16)): kerze(x,y,0,h_,.06,R,wa,fl_)
ro=blattstoff('rosenblau',(.012,.016,.06),(.006,.008,.03),.5); blaetter([((x,y,.05),(R.gauss(0,.4),R.gauss(0,.4),1)) for x,y,p in nest(R,260,(-14,14,3.1,6.4),lambda x,y:.4+.6*math.exp(-((x+8.8)/2)**2),.7,5)],ro,R,(.05,.10),False)
for x0,z0,s_ in ((-11.05,4.55,1),(14.2,4.6,-1),(-5.0,4.6,1)): # Spinnweben in den Ecken
    sp=glatt('spinn',(.35,.37,.42),.6); D_=[(math.cos(-.1-i*.29)*s_,math.sin(-.1-i*.29)) for i in range(6)]; [rohr([(x0,Y+.16,z0),(x0+dx*1.1,Y+.12,z0+dz*1.1)],.004,sp,0) for dx,dz in D_]
    for k in range(2,9): rohr([(x0+dx*k*.13*(1-.10*(i%2)),Y+.13,z0+dz*k*.13*(1-.10*(i%2))) for i,(dx,dz) in enumerate(D_)],.003,sp,0)
setz('stone_fire_pit',-10.2,2.6,.02,1.05)
# Hohe Fenster im Rücken der Kamera: unsichtbar, aber Mond und Blitz werfen ihre Sprossen durch den ganzen Gang
nichts=glatt('nichts',(0,0,0),1); B=[]
for i in range(-7,9): B.append(kiste(i*5.6-.7,-13,0,3.0,.1,24,nichts)); c=i*5.6+2.1; B+= [kiste(c+d,-13,0,.10,.1,24,nichts) for d in (-.42,.42)]+[kiste(c,-13,h_,2.6,.1,.12,nichts) for h_ in (8,10.2,12.4,14.6,16.8,19)]+[kiste(c,-13,0,2.7,.1,6.2,nichts),kiste(c,-13,21,2.7,.1,3,nichts)]
for o in B: o.visible_camera=False; o.visible_glossy=False; o.visible_diffuse=False
X=vier(M=.30,mond=(-6,-14,14),F=.55,lampen=tuple((x,Y-.55+DY,3.4+DZ) for x in LX)+((-3.6,5.6,2.5),),wolke=(-6,-14,14)); X['M'][0][0].data.color=(.35,.50,1); X['M']=(X['M'][0],(.25,.38,.9),.02); X['S'][0][0].data.color=(.5,.66,1); X['S'][0][0].data.energy=5.5; X['S'][0][0].data.angle=.008; X['M'][0][0].data.angle=.008; X['S']=(X['S'][0],(.4,.5,1),.05)
for k_,w_ in (('M',1100),('S',15000)): X[k_][0].append(licht('AREA',(-9.6,13.5,8.4),(.38,.55,1),w_,.35,(-6.6,1.5,0),name=k_))
rechnen('gang',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
