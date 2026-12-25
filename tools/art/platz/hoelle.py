import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *; from mathutils import noise as _n
# Des Teufels Stube: Vor dem Riesenkamin steht noch der Sessel, aus dem er eben aufgestanden ist. Der Boden ist vom Kamin her gerissen, darunter glüht es. Links fällt durch den versiegten Brunnen der Oberwelt ein letzter kalter Mondstrahl.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(33)
KX,KY,KD=1.1,6.9,-.10 # Kamin: Mitte, Drehung
RISS=[Weg([(1.3,7.4),(.4,5.4),(-2.6,4.7),(-5.3,4.1),(-8.0,4.9),(-11.6,3.7),(-17,4.4)]),Weg([(1.3,7.4),(2.2,5.2),(4.4,4.5),(8.2,4.9),(10.6,3.9),(12.6,1.2),(13.6,-3.5),(16,-9)])]
def rd(x,y): return min(w.d(x,y)*(1+.5*n2(x,y,1.7,i)) for i,w in enumerate(RISS))
breit=lambda x,y:.16+.34*ss(.0,.5,n2(x,y,.33,9)+.15)
H=lambda x,y:.03*n2(x,y,.3)-.05*math.exp(-(rd(x,y)/.7)**2)
def glutriss(m,f,k,wo,farbe=(1,.13,.012),streck=(1,1,1),dick=.035):
    T=m.node_tree; N=T.nodes; L=T.links; p=N['Principled BSDF']; g=N.new('ShaderNodeNewGeometry'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=streck; L.new(g.outputs['Position'],mp.inputs['Vector'])
    st=N.new('ShaderNodeTexNoise'); st.inputs['Scale'].default_value=f*1.7; st.inputs['Detail'].default_value=4; L.new(mp.outputs[0],st.inputs['Vector']); ad=N.new('ShaderNodeVectorMath'); ad.operation='MULTIPLY_ADD'; L.new(st.outputs['Color'],ad.inputs[0]); ad.inputs[1].default_value=(.5,.5,.5); L.new(mp.outputs[0],ad.inputs[2])
    v=N.new('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=f; L.new(ad.outputs[0],v.inputs['Vector']); a=N.new('ShaderNodeMapRange'); a.inputs[1].default_value=dick; a.inputs[2].default_value=0; L.new(v.outputs[0],a.inputs[0])
    n_=N.new('ShaderNodeTexNoise'); n_.inputs['Scale'].default_value=.55; n_.inputs['Detail'].default_value=3; L.new(g.outputs['Position'],n_.inputs['Vector']); b=N.new('ShaderNodeMapRange'); b.inputs[1].default_value=wo-.06; b.inputs[2].default_value=wo+.10; L.new(n_.outputs[0],b.inputs[0])
    c=N.new('ShaderNodeMath'); c.operation='MULTIPLY'; L.new(a.outputs[0],c.inputs[0]); L.new(b.outputs[0],c.inputs[1]); mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; L.new(c.outputs[0],mx.inputs[0]); mx.inputs[6].default_value=(0,0,0,1); mx.inputs[7].default_value=(*farbe,1); L.new(mx.outputs[2],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=0; AN.setdefault('F',[]).append((p,k)); return m
# Boden: rußige Platten, am Riss verkantet und eingebrochen
bs=fleck(eigen(stoff('rock_pitted_mossy',4.0,(.62,.59,.66),.36,.74,.10,1.1,True,.10),.62,1.4,.05),.5,(.36,.33,.37),(1.25,1.12,1.05))
platten(R,bs,-.24,H,(-17,17,-14,9),(.8,1.45),(.9,2.2),lambda x,y:min(1,math.exp(-(rd(x,y)/.55)**2)*1.1)+.10*max(0,n2(x,y,.3,8)),lambda x,y:1.0 if rd(x,y)<breit(x,y)+.55 else 0)
BR=brocken(bs,9,44,.62)
for _ in range(2600): # Bruchkante des Risses: Scherben der Platten, dichter Rand, dazwischen offen
    w=R.choice(RISS); x,y,_a=w.punkt(R.random()*w.lang,R.gauss(0,.75)); d=rd(x,y)-breit(x,y)
    if abs(x)<17 and y<8 and .10<d<1.1: g=R.uniform(.16,.48)*(.7+.5*d); block(BR,x,y,H(x,y)-.20-.10*R.random()*(d<.3),g*R.uniform(1,1.7),g,.24,R,R.random()*6,(R.gauss(0,.10),R.gauss(0,.10)))
lava=rauh(glatt('lava',(.018,.012,.010),.6),5,.10,1); glutriss(lava,1.35,2.6,.36,(1,.115,.010),(1,1,1),.13); boden(lambda x,y:-.30+.07*n2(x,y,1.1)+.03*n2(x,y,3.2),lava,(260,240),(-18,18),(-15,9))
# Mauer und Pfeiler, der Raum biegt sich um den Kamin
stw=fleck(eigen(stoff('dark_rock',2.6,(.80,.74,.80),.62,.9,sat=.2),.62,1.45,.06),.4,(.40,.38,.42),(1.25,1.12,1.05)); E=brocken(stw,10,5,.72); eck=brocken(stw,6,8,.86)
WAND=Weg([(-19,4.0),(-14.4,6.6),(-9.5,7.9),(-4.5,8.4),(1,8.6),(6.4,8.3),(11,7.4),(15.2,5.6),(19,2.6)]); mauer(WAND,6.6,.7,E,R,lage=.42,stein=(.55,1.15),deck=False)
kern=glatt('kern',(.006,.005,.006),1); P=[WAND.punkt(WAND.lang*i/40,.5)[:2] for i in range(41)]
for (x0,y0),(x1,y1) in zip(P,P[1:]): netz('kern',[(x0,y0,-1),(x1,y1,-1),(x1,y1,12),(x0,y0,12)],[(0,1,2,3)],kern)
def pfeiler(r=.62):
    for z,k,h in ((0,1.65,.34),(.34,1.42,.20),(.54,1.22,.14),(4.35,1.2,.16),(4.51,1.42,.18),(4.69,1.6,.22)): walze(0,0,z,r*k,h,stw,8)
    z=.68
    while z<4.3: h=R.uniform(.42,.66); h=min(h,4.36-z); walze(R.gauss(0,.012),R.gauss(0,.012),z,r*R.uniform(.96,1.03),h-.015,stw,14); z+=h
def bogen(a,b,h=2.6,r=.24):
    a,b=Vector((*a,4.9)),Vector((*b,4.9)); m=(a+b)/2; w=(b-a).length/2
    for dy,rr in ((0,r),(-.22,r*.55),(.22,r*.55)):
        for sx in (-1,1):
            P_=[m.lerp(a if sx<0 else b,(1-t)**.6 if t<1 else 0)+Vector((0,dy,h*t**1.05)) for t in [k/12 for k in range(13)]]; rohr([tuple(p) for p in P_],rr,stw,3)
PF=[(-13.6,4.7),(-8.4,6.35),(-3.35,6.9),(5.75,6.9),(9.8,6.15),(13.9,4.1)]
for i,(x,y) in enumerate(PF): gruppe(pfeiler,x,y,0,R.random(),(R.gauss(0,.012),R.gauss(0,.012)))
for a,b in zip(PF,PF[1:]): bogen(a,b,1.6 if b[0]-a[0]<6 else 2.6)
# Der Kamin: ein Maul aus schwarzem Stein, die Haube steigt aus dem Bild
sk=fleck(stoff('dark_rock',2.2,(.72,.66,.72),.5,.7,sat=.2),.8,(.35,.33,.36),(1.3,1.15,1.05)); SE=brocken(sk,8,14,.85); ruß=glatt('russ',(.010,.008,.008),.95); eis=rauh(glatt('eisen',(.045,.040,.042),.42,.85),14,.01,.5); gold=glatt('gold',(.55,.34,.10),.35,1)
def kamin():
    B,HO=2.35,2.75
    for sx in (-1,1):
        z=0
        while z<HO-.05: h=min(R.uniform(.36,.52),HO-z); block(SE,sx*(B+.42),-.18+R.gauss(0,.02),z,.95+R.gauss(0,.03),1.15,h,R,R.gauss(0,.02)); z+=h
        for z_,k,h_ in ((HO-.10,1.0,.16),(HO+.06,1.18,.16)): kiste(sx*(B+.42),-.22,z_,1.05*k,1.3*k,h_,sk,0,.04)
        # Kragsteine mit Köpfen, die den Sims tragen
        setz('lion_head',sx*(B+.40),-.86,HO-.95,2.3 if False else 2.0,0)
    for i in range(7): a=(i-3)/3; block(SE,a*(B-.05),-.10,HO-.08+.34*(1-a*a),(2*B/6.4),1.05,.62,R,0,(0,a*.24))
    kiste(0,-.26,HO+.72,2*B+2.7,1.5,.20,sk,0,.05); kiste(0,-.30,HO+.92,2*B+3.0,1.7,.14,sk,0,.05)
    for k in range(9): # Haube
        z=HO+1.06+k*.42; w=(2*B+1.9)*(1-.085*k); n=max(3,int(w/.72)); [block(E,(i-(n-1)/2)*w/n,.10+.05*k,z,w/n*.99,1.25,.44,R) for i in range(n)]
    netz('rueck',[(-B-.3,1.35,0),(B+.3,1.35,0),(B+.3,1.35,4),(-B-.3,1.35,4)],[(0,1,2,3)],ruß); [netz('seite',[(sx*(B+.02),.3,0),(sx*(B-.5),1.35,0),(sx*(B-.5),1.35,4),(sx*(B+.02),.3,4)],[(0,1,2,3)],ruß) for sx in (-1,1)]
    kohle=rauh(glatt('kohle',(.020,.013,.011),.7),8,.05,1); glutriss(kohle,2.4,1.5,.30,(1,.17,.018),dick=.12); KE=brocken(kohle,7,21,.5)
    for _ in range(170): x=R.gauss(0,.85); y=.55+R.gauss(0,.27); g=R.uniform(.12,.34); abs(x)<B-.3 and block(KE,x,y,.04+.42*math.exp(-(x/1.0)**2)*R.random(),g*1.3,g,g*.9,R,R.random()*6,(R.gauss(0,.5),R.gauss(0,.5)))
    sch=rauh(glatt('scheit',(.020,.013,.010),.8),6,.05,1); glutriss(sch,2.2,1.7,.42,(1,.17,.018),(1,1,1),.10)
    for x0,y0,z0,x1,y1,z1,r in ((-1.5,.35,.22,1.0,.75,.62,.17),(1.55,.30,.20,-.7,.8,.75,.19),(-.95,.75,.12,.5,.35,1.15,.13),(.9,.85,.2,-.15,.4,1.25,.12)): rohr([(x0+(x1-x0)*i/6+R.gauss(0,.03),y0+(y1-y0)*i/6,z0+(z1-z0)*i/6+R.gauss(0,.03)) for i in range(7)],[r*(1-.05*i+R.gauss(0,.03)) for i in range(7)],sch,3)
    for sx in (-1,1): # Feuerböcke
        rohr([(sx*1.75,-.35,0),(sx*1.75,-.30,.55),(sx*1.75,-.32,1.05)],.05,eis); rohr([(sx*1.75,-.3,.32),(sx*1.75,.9,.30)],.045,eis); kugel(sx*1.75,-.32,1.14,.11,eis); [rohr([(sx*1.75,-.35,0),(sx*1.75+d,-.52,0)],.04,eis,2) for d in (-.22,.22)]
    # Kessel an der Kette, schief
    def kessel():
        n=26; Q=[(.0,.02),(.30,.04),(.52,.20),(.62,.44),(.58,.68),(.50,.80),(.58,.86),(.60,.90),(.52,.90),(.46,.80)]; V=[(r*math.cos(i*math.tau/n),r*math.sin(i*math.tau/n),z) for r,z in Q for i in range(n)]; netz('kessel',V,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(Q)-1) for i in range(n)],eis,True); rohr([(-.56*math.cos(a),0,.86+.62*math.sin(a)) for a in np.linspace(0,math.pi,12)],.025,eis)
    gruppe(kessel,-.55,.25,1.28,.3,(.05,.07)); kette((-.55,.25,2.75),(-.60,.25,4.0),eis,.075)
def kette(a,b,m,r=.09):
    a,b=Vector(a),Vector(b); l=(b-a).length; n=max(2,int(l/(r*2.5)))
    for i in range(n):
        p=a.lerp(b,(i+.5)/n); d=(b-a).normalized(); x=d.orthogonal().normalized(); x=x if i%2 else d.cross(x); rohr([tuple(p+d*r*1.65*math.cos(t)+x*r*.8*math.sin(t)) for t in np.linspace(0,math.tau,11)[:-1]],r*.24,m,1,True)
gruppe(kamin,KX,KY,0,KD)
schutt(KX-2.7,KY-1.0,0,.9,26,brocken(bs,6,3,.7),R,(.06,.26))
# Asche quillt aus dem Kamin
asche=fleck(stoff('burned_ground_01',2.2,(.7,.66,.66),.55,sat=.2),.9)
o=boden(lambda x,y:-.10+.30*math.exp(-((x-KX)/2.4)**2-((y-6.5)/1.0)**2)*(1+.6*n2(x,y,1.3,3)),asche,(150,90),(-3,5),(4.8,8.2))
# Der Sessel, eben noch besetzt, davor ein Schemel. Fell über der Lehne
def toenen(ob,f,rau=None):
    """Färbt ein Modell um, ohne sein Foto zu verlieren."""
    for o in ob:
        o.data=o.data.copy()
        for i,m in enumerate(o.data.materials):
            if not m: continue
            m=m.copy(); o.data.materials[i]=m; N=m.node_tree.nodes; L=m.node_tree.links
            for p in [n for n in N if n.type=='BSDF_PRINCIPLED']:
                k=p.inputs['Base Color']; x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[7].default_value=(*f,1)
                if k.links: L.new(k.links[0].from_socket,x.inputs[6])
                else: x.inputs[6].default_value=tuple(k.default_value)
                L.new(x.outputs[2],k)
                if rau is not None: [L.remove(l) for l in list(p.inputs['Roughness'].links)]; p.inputs['Roughness'].default_value=rau
    return ob
gruppe(lambda:toenen(setz('ArmChair_01',0,0,0,1.95,0),(.11,.055,.06),.38),6.35,5.35,0,-.62,(0,.02))
toenen(setz('Ottoman_01',4.75,4.75,0,1.25,.4),(.30,.16,.16),.4)
toenen(stell('WoodenTable_01',8.25,5.35,0,.95,.35),(.32,.24,.22)); 
for n_,x,y,z,k,d in (('wooden_candlestick',8.0,5.45,.86,1.2,0),('brass_goblets',8.45,5.2,.86,1.3,.4),('book_encyclopedia_set_01',8.55,5.6,.86,1.1,1.1)): stell(n_,x,y,z,k,d,0 if 'brass' in n_ else 'book20' if 'book' in n_ else None)
# Kirchenbücher und Verträge: seine Buchführung stapelt sich zwischen den Pfeilern
for x0,y0,n_ in ((11.4,5.1,7),(12.1,4.75,4),(-5.9,6.6,6),(-6.5,6.2,3)):
    for i in range(n_): stell('book_encyclopedia_set_01',x0+R.gauss(0,.05),y0+R.gauss(0,.05),i*.115,1.55,R.random()*6,'book20',(math.pi/2,0)) if False else kiste(x0+R.gauss(0,.05),y0+R.gauss(0,.05),i*.15,.62,.46,.14,[glatt('bd%d'%k,c,.6) for k,c in enumerate(((.05,.012,.010),(.03,.022,.014),(.018,.020,.028)))][i%3],R.random()*1.2-.6,.02)
pap=glatt('papier',(.40,.35,.26),.85)
for x,y,p in nest(R,64,(-14,14,3.2,6.6),lambda x,y:(.9*math.exp(-((x-11)/2.2)**2)+.8*math.exp(-((x+6)/2)**2))*(rd(x,y)>.6),.8,5):
    a=R.random()*6; netz('brief',[(x+.17*math.cos(a+k),y+.13*math.sin(a+k),H(x,y)+.03+R.random()*.06) for k in (.6,2.5,3.75,5.65)],[(0,1,2,3)],pap)
# Ketten hängen aus dem Gewölbe, ein leerer Käfig
for x,y,z in ((-11.2,5.3,3.3),(-10.75,5.4,2.2),(4.2,6.0,4.3),(11.9,5.0,2.6),(12.25,4.9,3.7),(-1.75,6.1,4.5)): kette((x,y,z),(x+R.gauss(0,.1),y,9),eis,.10); rohr([(x,y,z),(x,y-.02,z-.16),(x+.10,y-.02,z-.30),(x+.22,y-.02,z-.22),(x+.22,y-.02,z-.10)],.03,eis,2)
def kaefig():
    for z,r in ((0,.62),(.9,.62),(1.5,.45)): rohr([(r*math.cos(a),r*math.sin(a),z) for a in np.linspace(0,math.tau,25)[:-1]],.03,eis,2,True)
    for i in range(12): a=i*math.tau/12; rohr([(.62*math.cos(a),.62*math.sin(a),0),(.62*math.cos(a),.62*math.sin(a),.95),(.45*math.cos(a),.45*math.sin(a),1.5),(.04*math.cos(a),.04*math.sin(a),1.95)],.018,eis,1)
    walze(0,0,-.03,.62,.05,eis,24)
gruppe(kaefig,10.9,4.7,2.6,.2,(.04,.07)); kette((11.02,4.7,4.55),(11.1,4.7,9),eis,.10)
# Der versiegte Brunnen: durch ein Loch im Gewölbe hängen Seil und Eimer, darunter Schutt und Wurzeln der Oberwelt
BX,BY=-10.4,5.2
rohr([(BX,BY,2.1),(BX+.03,BY,5),(BX-.02,BY,9)],.035,glatt('seil',(.26,.20,.12),.9)); stell('wooden_bucket_01',BX,BY,1.35,1.9,.3,None,(.1,.12)); schutt(BX-.4,BY+.3,0,1.3,54,E,R,(.10,.42))
w_=stoff('pine_bark',1.2,(.7,.66,.62),.5,sat=.4)
for i in range(9): x=BX+R.gauss(-.2,1.1); z=7.5; Q=[(x,6.6+R.gauss(0,.3),z)]; [Q.append((Q[-1][0]+R.gauss(0,.14),Q[-1][1]-.04,Q[-1][2]-.34)) for _ in range(R.randrange(5,13))]; rohr(Q,[.07*(1-k/len(Q))+.008 for k in range(len(Q))],w_,2)
# Herabgebrannte Kerzen, Schürhaken
wa=glatt('wachs2',(.10,.022,.018),.45,0,.3); fl_=leucht('fl2',(1,.50,.14),16)
for x,y,h_ in ((-12.0,4.55,.34),(-12.3,4.35,.20),(-7.0,5.75,.26),(-6.7,5.6,.14),(12.9,3.6,.32),(13.15,3.4,.18),(7.3,6.2,.22),(3.95,5.95,.30),(4.15,5.8,.16)): kerze(x,y,H(x,y),h_,.07,R,wa,fl_)
for x,k in ((4.35,.10),(4.55,.16)): rohr([(x,6.05,.02),(x+k,6.3,1.75)],.028,eis,2)
schwarz=fleck(stoff('burned_ground_01',2,(.8,.76,.76),.5,sat=.2),.9); SE2=brocken(schwarz,6,31,.6)
for x,y,p in nest(R,230,(-15,15,-8,7),lambda x,y:.9*math.exp(-((rd(x,y)-.55)/.35)**2)+.05,.7,12): g=.04+.20*R.random()**3; block(SE2,x,y,H(x,y)-g*.2,g*1.5,g,g*.8,R,R.random()*6,(R.gauss(0,.3),R.gauss(0,.3)))
setz('stone_fire_pit',-10.2,2.6,.02,1.05)
X=vier(M=.0,F=.45,lampen=())
for o_ in X['M'][0]+X['S'][0]: bpy.data.objects.remove(o_) # Sonnen von vier(): sonst schienen sie in jeder Lage mit
F_=X['F'][0]; c_,s_=math.cos(KD),math.sin(KD); k_=lambda x,y,z:(KX+x*c_-y*s_,KY+x*s_+y*c_,z)
F_+= [licht('POINT',k_(x,.15,z),(1,.19,.03),w,.35,name='F') for x,z,w in ((-.7,.75,330),(.75,.85,330),(0,1.5,420))]+[licht('AREA',k_(0,-.65,1.25),(1,.17,.025),380,2.2,k_(0,-6,-.6),'F')]
for w in RISS: # Schein aus dem Riss
    for i in range(1,12):
        x,y,_=w.punkt(w.lang*i/12)
        if abs(x)<15 and y<6: F_.append(licht('POINT',(x,y,.10),(1,.13,.02),16+26*breit(x,y),.22,name='F'))
F_+=[licht('AREA',(4.2,2.4,3.4),(1,.26,.07),70,1.2,(6.35,5.3,.9),'F'),licht('POINT',(7.6,4.9,1.9),(1,.45,.16),42,.12,name='F')]
X['F']=(F_,(1,.25,.10),.004)
m_=licht('SPOT',(BX+1.6,BY-1.5,17),(.50,.66,1),16000,.4,(BX-.1,BY-.1,0),'M'); m_.data.spot_size=.27; m_.data.spot_blend=.55
X['M']=([m_,licht('AREA',(6,-9,14),(.55,.50,.95),900,9,(2,3,0),'M')],(.40,.34,.62),.028)
g1=licht('SPOT',(BX+1.6,BY-1.5,17),(.62,.78,1),60000,.6,(BX,BY,0),'S'); g1.data.spot_size=.5; g1.data.spot_blend=.7
so=licht('SUN',(9,-9,13),(1,.80,.66),1.5,.05,(0,3,0),'S'); X['S']=([g1,so]+[licht('AREA',k_(0,-.65,1.4),(1,.55,.25),2600,2.4,k_(0,-6,-.4),'S')],(.75,.55,.52),.10)
rechnen('hoelle',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
