import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *; import haus
from scipy import ndimage as nd
# Das erfrorene Dorf: Eine einzelne Fußspur kommt zwischen den Häusern hervor und führt am Brunnen vorbei quer über den Platz. Wo er vorbeiging, blieb alles mitten in der Bewegung stehen: das Wasser, die Wäsche, der Schlitten. Nur hinter einem Fenster brennt noch Licht.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(31)
W=Weg([(2.4,21),(1.6,16),(.3,12.4),(-.6,9.4),(.6,6.6),(2.4,4.2),(.8,1.4),(-3.6,-.9),(-8.6,-2.6),(-15,-6.4)]) # seine Spur
PF=((3.6,-1.6,2.6,.8),(-6.6,1.3,1.9,.6),(9.6,.7,1.7,.7)) # zugefrorene Pfützen
def pf(x,y): return max(math.exp(-(((x-a)/c)**2+((y-b)/d)**2)*1.3*(1+.7*n2(x,y,.8,a))) for a,b,c,d in PF)
def hoch(x,y):
    d=W.d(x,y); rand=ss(4.6,8.5,y)+.6*ss(-5.2,-8.5,y); h=.13*n2(x,y,.30)+.040*n2(x*.8,y*1.0,.8,3)+.010*n2(x,y,2.2,5)
    h+=(.18+.34*max(0,n2(x,y,.26,7)+.2))*rand*ss(.9,2.6,d)-.10*(1-ss(.55,1.25,d))+.06*math.exp(-((d-1.35)/.3)**2)*(.6+n2(x,y,1.1,8)); return h+max(0,y-7)*.085-.17*pf(x,y)
# Fußstapfen
TR=[]; u=0; i=0
while u<W.lang: x,y,a=W.punkt(u,.17*(1 if i%2 else -1)); TR.append((x,y,a)); u+=.62+R.gauss(0,.03); i+=1
TB={}
for t in TR:
    for i in range(-1,2):
        for j in range(-1,2): TB.setdefault((math.floor(t[0]*2)+i,math.floor(t[1]*2)+j),[]).append(t)
def tritt(x,y):
    for a,b,w in TB.get((math.floor(x*2),math.floor(y*2)),()):
        if abs(x-a)<.3 and abs(y-b)<.3:
            c,s_=math.cos(w),math.sin(w); p=(x-a)*c+(y-b)*s_; k=-(x-a)*s_+(y-b)*c; e=(p/.23)**2+(k/.115)**2; return -.17*math.exp(-e**2)+.035*math.exp(-((e-2.0)/.8)**2)
    return 0
SB=1.0
def schneestoff(name,hell=SB):
    """Sauberer, gefrorener Schnee: Farbe nur in großen weichen Flecken, das Korn kommt vom Relief. Das Foto vom Schnee war voller Erde."""
    m=rauh(glatt(name,(.50*hell,.60*hell,.71*hell),.78,0,.18,(.35,.6,1)),26,.030,.75); N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; 
    g=N.new('ShaderNodeNewGeometry'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=60; n.inputs['Detail'].default_value=3; L.new(g.outputs['Position'],n.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.40; r.color_ramp.elements[0].color=(.92,)*3+(1,); r.color_ramp.elements[1].position=.66; r.color_ramp.elements[1].color=(.62,)*3+(1,); L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],p.inputs['Roughness']); return m
def eisstoff():
    """Dickes Eis auf der Pfütze: dunkel in der Tiefe, weiße Sprünge, spiegelnd."""
    m=glatt('eisb',(.10,.20,.29),.09); N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; g=N.new('ShaderNodeNewGeometry'); d=N.new('ShaderNodeTexNoise'); d.inputs['Scale'].default_value=1.7; L.new(g.outputs['Position'],d.inputs['Vector']); a=N.new('ShaderNodeVectorMath'); a.operation='MULTIPLY_ADD'; L.new(d.outputs[1],a.inputs[0]); a.inputs[1].default_value=(.6,)*3; L.new(g.outputs['Position'],a.inputs[2])
    v=N.new('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=.95; L.new(a.outputs[0],v.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=0; e[0].color=(.42,.56,.66,1); e[1].position=.045; e[1].color=(.05,.10,.15,1); x=e.new(.010); x.color=(.16,.26,.34,1); L.new(v.outputs[0],r.inputs[0]); L.new(r.outputs[0],p.inputs['Base Color']); return m
schnee=fleck(schneestoff('s'),.32,(.66,.74,.84),(1.08,1.05,1.02)); eisb=eisstoff()
g=boden(lambda x,y:hoch(x,y)+tritt(x,y),schnee,(800,800),(-18,18),(-14,24)); H=lambda x,y:hoch(x,y)-.04
def eisflaeche(z,k):
    X=np.linspace(-14,14,700); Y=np.linspace(-5,4,240); V=[(a,b,-.125+.004*n2(a,b,2)) for b in Y for a in X]; netz('eisfl',V,[(j*700+i,j*700+i+1,(j+1)*700+i+1,(j+1)*700+i) for j in range(239) for i in range(699) if pf(X[i],Y[j])>.12],z,True)
eisflaeche(eisb,0)
haus.stoffe(); haus.PUTZ=[fleck(stoff('plastered_stone_wall',4.2,(.86,.94,1),.62,sat=.35),.9,(.45,.52,.58),(1.1,1.08,1.05)),fleck(stoff('damaged_plaster',3.0,(.78,.90,1),.52,sat=.35),.8,(.45,.52,.58),(1.1,1.05,1.0)),fleck(stoff('red_brick_plaster_patch_02',3.4,(.86,.88,.95),.46,sat=.35),.9,(.45,.5,.55),(1.1,1.05,1.0))]
haus.ZIEGEL=stoff('grey_roof_tiles_02',2.6,(.62,.72,.90),.42,.8,.05,sat=.4); haus.BALKEN=fleck(stoff('medieval_wood',1.6,(.72,.78,.86),.20,sat=.4),1.5,(.6,.62,.66),(1.2,1.15,1.1)); holz=fleck(stoff('medieval_wood',1.3,(.86,.88,.92),.40,sat=.5),1.2,(.5,.55,.6),(1.15,1.1,1.05)); haus.RAHMEN=stoff('medieval_wood',1.2,(.62,.70,.80),.30,sat=.3); eisen=glatt('eisen',(.02,.021,.024),.45,.8)
eis=glatt('eis',(.46,.72,.86),.10,0,.55,(.25,.6,1)); eis.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value=.35; klar=rauh(eis,9,.02,.5)
warm=leucht('warm',(1,.56,.20),7.5); dunkel=glatt('scheibe',(.02,.035,.05),.10); reif=leucht('reif',(.20,.62,1),.55); moos=fleck(stoff('old_stone_wall_02',2.6,(.74,.84,.95),.50,sat=.3),.8,(.45,.55,.62),(1.1,1.1,1.1)); E=brocken(moos,10,3,.74); rinde=stoff('bark_brown_02',1.7,(.70,.78,.90),.55,sat=.35,relief=1.6); ast=stoff('pine_bark',1.4,(.7,.76,.86),.42,sat=.3)
# Häuser drängen sich um den Platz, jedes anders verzogen. Nur im dritten brennt Licht
Hs=((-13.4,7.0,4.3,3.4,2.7,5,1,.36),(-8.7,9.0,4.2,3.7,2.8,5.4,0,.16),(-4.2,10.6,3.9,3.3,2.6,5,2,.30),(5.6,9.4,4.3,3.6,2.8,5.4,0,-.30),(10.6,8.2,4.4,3.5,2.8,5.4,1,-.14),(15.0,6.0,4.1,3.3,2.6,5,2,-.48),(-1.6,16.4,4.0,3.4,2.6,5,1,.26),(6.0,16.6,4.2,3.4,2.6,5,2,-.22))
for i,(x,y,b,h,hg,t,p,d) in enumerate(Hs):
    ne=R.gauss(0,.035); hub=R.uniform(.05,.12); licht_={'n':0}
    def f(n_,i=i): return warm if i==2 and n_ in('unten','oben') else reif if R.random()<.16 else dunkel
    def krumm(v,ne=ne,hub=hub,k=i*3.7): return Vector((v.x+ne*v.z+.05*math.sin(v.z*1.1+k)+.04*n2(v.x,v.z,.5,k),v.y-.03*max(0,v.z-1.8),v.z+(.10*n2(v.x*.6,v.y*.6,.6,k)-hub*math.sin(max(0,min(1,(v.y+.4)/t))*3.14))*(1 if v.z>1.6 else .3)))
    gruppe(lambda:haus.giebel(0,0,b,h,hg,t,R,f,p),x,y,hoch(x,y-.4)-.10,d,(0,0),1,krumm)
    if i<6: gruppe(lambda:kiste(.9,2.2,h+hg*.35,.66,.66,1.8,moos,R.random(),.05),x,y,hoch(x,y)-.05,d,(0,R.gauss(0,.04)))
# Der Brunnen: Das Wasser steht im Strahl, das Becken ist eine Eisplatte, Zapfen hängen am Rand
def brunnen():
    for l in range(4):
        n=15
        for i in range(n): a=(i+.5*(l%2))*6.2832/n; block(E,1.28*math.cos(a),1.28*math.sin(a),l*.24,.56,.40,.25,R,a+math.pi/2)
    walze(0,0,.70,1.12,.10,eis,40); block(E,0,0,.4,.55,.55,1.0,R); walze(0,0,1.3,.20,.95,moos,16,.15); walze(0,0,2.2,.62,.16,moos,28,.50)
    for i in range(5): # vier Strahlen, im Fallen erstarrt, dazu eine Säule
        a=.5+i*1.2566; P=[]; w=[]
        for j in range(15): t=j/14; r=.42+.62*t; P.append((r*math.cos(a+.06*math.sin(j)),r*math.sin(a+.06*math.cos(j*1.3)),2.36+.42*t-1.95*t*t)); w.append(.055+.05*math.sin(j*1.9+i)**2+.07*t**3)
        rohr(P,w,eis,4)
        for j in range(3,14,1): L=R.uniform(.10,.42)*(1-.35*j/14); p=P[j]; rohr([p,(p[0],p[1],p[2]-L*.6),(p[0]+R.gauss(0,.01),p[1],p[2]-L)],[.040,.022,.003],eis,2)
    for i in range(46): a=R.random()*6.2832; r=.60; L=R.uniform(.10,.46); rohr([(r*math.cos(a),r*math.sin(a),2.25),(r*1.02*math.cos(a),r*1.02*math.sin(a),2.25-L*.6),(r*math.cos(a),r*math.sin(a),2.25-L)],[.042,.022,.003],eis,2)
    for i in range(9): a=i*.7+R.random()*.3; L=R.uniform(.35,.8); o=rohr([(0,0,2.34),(.10*math.cos(a),.10*math.sin(a),2.34+L*.6),(.20*math.cos(a)*L*1.4,.20*math.sin(a)*L*1.4,2.34+L)],[.09,.05,.004],eis,3)
gruppe(brunnen,4.9,5.7,hoch(4.9,5.7)-.10,.3,(.02,.035),1.05)
# Ein beladener Schlitten, stehen gelassen. Die Kufen stecken fest
def schlitten():
    for sx in (-.52,.52): rohr([(-1.5,sx,.10),(.9,sx,.09),(1.35,sx,.20),(1.62,sx,.52),(1.55,sx,.80)],.045,holz); [rohr([(k,sx,.10),(k,sx*.92,.52)],.035,holz) for k in (-1.2,-.3,.6)]
    for i in range(8): kiste(-1.35+i*.29,0,.52+R.gauss(0,.01),.26,1.22,.05,holz,R.gauss(0,.02),.01)
    for k in range(4):
        for i in range(6-k): o=walze(0,0,0,.115+R.random()*.03,2.0,rinde,10); o.rotation_euler=(0,math.pi/2,R.gauss(0,.03)); o.location=(-1.35,-.52+i*.21+k*.1,.68+k*.19)
    haengt((1.5,-.5,.75),(2.7,-.9,.12),.12,.02,ast)
gruppe(schlitten,-5.5,5.6,hoch(-5.5,5.6)-.08,.42,(.05,.03),1.05)
# Steif gefrorene Wäsche an der Leine, vom Wind schräg gestellt, seither unbewegt
wL=glatt('waesche',(.40,.46,.52),.8); a_,b_=(-9.6,6.4,2.5),(-6.2,7.5,2.7)
for p in (a_,b_): rohr([(p[0],p[1],hoch(*p[:2])-.2),(p[0]+.03,p[1],p[2]+.12)],.05,holz)
haengt(a_,b_,.16,.014,ast)
for t,br,ho in ((.2,.62,.95),(.44,.5,.7),(.7,.8,1.1)):
    p=Vector(a_).lerp(Vector(b_),t); z=p.z-.16*4*t*(1-t); tuch(((p.x-br/2,p.y-.1,z+.02),(p.x+br/2,p.y+.1,z),(p.x+br/2+.42,p.y-.26,z-ho*.86),(p.x-br/2+.40,p.y-.44,z-ho*.86)),wL,R,14,14,.05,.02,1.4)
    for k in range(6): x_=p.x+(k/5-.5)*br+.41; zz=z-ho*.86; rohr([(x_,p.y-.35,zz+.03),(x_,p.y-.35,zz-R.uniform(.08,.3))],[.02,.003],eis,2)
# Zaun, Fässer, Holzstoß, Laternen. In den Laternen steht jetzt Eis, es glimmt blau
for k in range(15):
    x=8.2+k*.50; y=4.9+.5*math.sin(k*.35)-.02*k; 
    if k in (4,5,11): continue
    o=kiste(x,y,hoch(x,y)-.2,.15,.06,1.15+R.gauss(0,.07),holz,R.gauss(.05,.06),.012); o.rotation_euler=(R.gauss(0,.05),R.gauss(0,.06),R.gauss(.05,.06))
for z in (.40,.78): rohr([(8.1+j*.62,4.95+.5*math.sin(j*.434)-.025*j,hoch(8.1+j*.62,4.9)+z) for j in range(12)],.035,holz,2)
for x,y in ((-7.35,4.3),(7.6,5.9)):
    setz('street_lamp_01',x,y,hoch(x,y)-.02,.80,0 if x<0 else math.pi)
neuerstoff('wooden_crate_01',holz)
for n_,x,y,k,d in (('wine_barrel_01',-12.0,5.4,1.25,0),('wine_barrel_01',-11.0,5.7,1.15,1),('wooden_crate_01',-13.7,4.2,1.5,.5),('wine_barrel_01',13.6,4.3,1.2,.6),('wooden_bucket_01',3.0,4.9,1.5,.4),('wooden_bucket_02',-3.0,7.4,1.5,0),('wooden_crate_01',12.6,4.9,1.3,.9)): stell(n_,x,y,hoch(x,y)-.12,k,d,None,(R.gauss(0,.05),R.gauss(0,.05)))
# Kahle Bäume und Tannen dahinter
for x,y,k,sd,ne_ in ((-15.2,9.6,1.05,44,.12),(13.4,11.8,1.1,12,-.10),(1.6,13.6,.85,8,.05)): o=baum(sd,x,y,k,rinde,6.4,.40,.95,ne_); o.location.z=hoch(x,y)-.1; o.pass_index=0
for i,(x,y,k) in enumerate(((-11.2,14.4,1.1),(-6.6,15.2,.95),(3.4,19.4,1.1),(9.0,14.6,1.15),(17.0,10.4,1.05),(-16.6,13.2,1.2),(12.0,17.4,1.2))):
    stell('fir_tree_01',x,y,H(x,y)-.15,k*1.0,i*2.1,('trunk_a','trunk_b','trunk_c')[i%3],(R.gauss(0,.05),R.gauss(0,.06)))
    for j in range(14): a=R.random()*6.3; z=R.uniform(.8,6.4)*k; stell('fir_tree_01',x+.2*k*math.cos(a),y+.2*k*math.sin(a),H(x,y)+z,R.uniform(1.3,2.2)*k,a-1.57,'dead_branch_%s'%R.choice('aehij'),(R.uniform(-1.9,-1.3),0))
for i in range(22):
    x,y=R.uniform(-17,17),R.uniform(12.0,18.0)
    if abs(x-1)>2.2: stell('fir_sapling_medium',x,y,H(x,y)-.1,R.uniform(.9,2.0),R.random()*6,R.randrange(len(modell('fir_sapling_medium'))))
for x,y,p in nest(R,60,(-15,15,-9,9),lambda x,y:(0 if W.d(x,y)<1.4 else 1)*(ss(4.6,6.0,y)+.5*ss(-5.4,-7,y)),.6,9): gras(x,y,H(x,y)-.05,R.uniform(.25,.5),R)
# Schneedecke: von oben abtasten, was frei liegt, trägt Schnee, an steilen Kanten hängen Zapfen
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); st=.055; X=np.arange(-17.5,17.5,st); Y=np.arange(3.0,21,st); Z=np.full((len(Y),len(X)),-9.,np.float32); NZ=np.zeros_like(Z); FR=np.zeros(Z.shape,bool)
for j,y in enumerate(Y):
    for i,x in enumerate(X):
        r=s.ray_cast(dg,Vector((x,y,16)),Vector((0,0,-1)))
        if r[0]: Z[j,i]=r[1].z; NZ[j,i]=abs(r[2].z); FR[j,i]=r[4].name.split('.')[0] not in('boden','eisfl')
print('SCHNEE abgetastet',flush=True)
Zm=nd.median_filter(Z,3); tr=FR&(NZ>.34)
gx=np.abs(np.diff(Zm,axis=1,prepend=Zm[:,:1])); gy=np.abs(np.diff(Zm,axis=0,prepend=Zm[:1])); tr&=(np.maximum(gx,gy)<.17); tr=nd.binary_opening(tr,iterations=1); lb_,n_=nd.label(tr); gr=nd.sum(tr,lb_,range(n_+1)); tr=tr&(gr[lb_]>26)
ab=nd.distance_transform_edt(tr)*st; rng=np.random.default_rng(5); ru=nd.zoom(rng.random((40,70)),(len(Y)/40,len(X)/70),order=3)[:len(Y),:len(X)]; dicke=.30*(1-np.exp(-ab/.13))*(.55+.75*ru); O=nd.gaussian_filter(np.where(tr,Zm,0),1.1)/np.maximum(nd.gaussian_filter(tr.astype(np.float32),1.1),1e-3); oben=np.where(tr,.45*Zm+.55*O+dicke,Zm)
idx=-np.ones(tr.shape,int); rand_=nd.binary_dilation(tr,iterations=1); idx[rand_]=np.arange(rand_.sum()); Zr=np.where(tr,oben,0); nah=nd.distance_transform_edt(~tr,return_distances=False,return_indices=True); unten=Zm[nah[0],nah[1]]-.05
V=[]; F=[]
for j,i in zip(*np.nonzero(rand_)): V.append((float(X[i]),float(Y[j]),float(oben[j,i] if tr[j,i] else unten[j,i])))
for j,i in zip(*np.nonzero(rand_[:-1,:-1]&rand_[1:,:-1]&rand_[:-1,1:]&rand_[1:,1:])):
    e=[(j,i),(j,i+1),(j+1,i+1),(j+1,i)]; z=[V[idx[a]][2] for a in e]
    if max(z)-min(z)<.75: F.append(tuple(int(idx[a]) for a in e))
decke=netz('decke',V,F,schnee,True); print('SCHNEE',len(V),len(F),flush=True)
# Zapfen an Traufen und Giebeln, wo es zur Kamera hin tief hinuntergeht
fall=np.zeros_like(tr); fall[3:]=tr[3:]&(Zm[3:]-Zm[:-3]>.8); fall|=np.roll(tr,0)&((Zm-np.roll(Zm,4,1)>1.0)|(Zm-np.roll(Zm,-4,1)>1.0)); n=0
VI=[];FI=[]
for j,i in zip(*np.nonzero(fall)):
    if R.random()>.42 or n>2600: continue
    n+=1; x,y,z=float(X[i])+R.gauss(0,.015),float(Y[j])-.05,float(Zm[j,i])-.04; L=.10+.62*R.random()**2.2*(.5+float(ru[j,i])); r=.022+.045*L; k=len(VI); dx=R.gauss(0,.012)
    for t,w in ((0,1.25),(.22,.80),(.55,.50),(.82,.24)):
        for a in range(6): VI.append((x+dx*t+r*w*math.cos(a*1.047),y+r*w*math.sin(a*1.047),z-L*t))
    VI.append((x+dx,y,z-L)); FI+=[(k+6*l+a,k+6*l+(a+1)%6,k+6*l+6+(a+1)%6,k+6*l+6+a) for l in range(3) for a in range(6)]+[(k+18+a,k+18+(a+1)%6,k+24) for a in range(6)]
netz('zapfen',VI,FI,eis,True); print('ZAPFEN',n,flush=True)
sitz((-5.2,5.6),(12.6,4.9),(4.9,5.7),(8.7,4.95))
lampen=((-7.35,3.95,2.9),(7.6,5.55,2.9)); X_=vier(M=.40,lampen=lampen,lf=(.25,.66,1),F=1,mond=(-8,9,13),wolke=(9,-8,10)); X_['M'][0][0].data.color=(.50,.72,1)
hx,hy=-4.2,10.6; X_['F'][0][0].hide_render=True; F_=[o for o in X_['F'][0][1:]]
F_+=[licht('POINT',(-3.4,9.0,1.5),(1,.50,.17),190,.4,name='F'),licht('POINT',(-4.6,9.2,3.2),(1,.50,.17),60,.4,name='F'),licht('POINT',(1.4,15.5,1.6),(.22,.60,1),260,.5,name='F'),licht('POINT',(4.9,5.2,1.35),(.25,.66,1),26,.3,name='F')]
X_['F']=(F_,(0,0,0),0); X_['M']=(X_['M'][0],(.24,.40,.62),.018)
rechnen('winter',X_,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
