import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Der Bootsschuppen: Hier hat sie mit ihrem Mann gewohnt, bevor der Butt ihr alles gab. Sie wollte immer mehr, und das Meer hat alles wieder geholt. Geblieben sind der alte Schuppen, ein Thron aus Wrackholz auf zwei Kähnen und drei Leuchter aus Treibholz, die brennen, solange sie sich noch etwas wünscht. Die Rückwand hat der Sturm herausgerissen, dahinter steht schwarz die See.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(1812)
bo=[fleck(stoff('dark_wood',2.8,t_,h_,.46,.42,1.0,True,.28),.45,(.46,.54,.56),(1.22,1.14,1.04)) for t_,h_ in (((.78,.82,.82),.62),((.74,.80,.84),.44),((.88,.86,.80),.78),((.66,.76,.80),.52))]
grau=fleck(stoff('medieval_wood',2.0,(.68,.72,.72),.50,.85,0,1.0,True,.25),.7); balk=fleck(stoff('dark_wood',2.4,(.78,.80,.78),.62,.8,.05,1.2,True,.28),.8); wrack=fleck(stoff('medieval_wood',1.4,(.80,.80,.76),.62,.8,.05,1.2,True,.25),1.1); nassh=fleck(stoff('dark_wood',1.4,(.60,.68,.70),.40,.35,.35,1.0,True,.3),.9); lack=fleck(stoff('wood_planks_dirt',1.6,(.42,.66,.68),.62,.65,.05,1.0,True,.55),1.1,(.45,.5,.5),(1.3,1.2,1.1))
eisen=rauh(glatt('eisen',(.035,.037,.042),.45,.8),20,.006,.4); seil=rauh(glatt('seil',(.13,.105,.07),.9),60,.006,.6); garn=rauh(glatt('garn',(.17,.155,.115),.9),60,.004,.6); kork=rauh(glatt('kork',(.30,.17,.085),.85),26,.02,.8); wachs=glatt('wachs',(.60,.55,.44),.5,0,.4,(.9,.6,.35))
def faeden(L,r,m):
    """Viele dünne Fäden als ein Gegenstand."""
    c=bpy.data.curves.new('f','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=1
    for P in L:
        z=c.splines.new('POLY'); z.points.add(len(P)-1)
        for i,p in enumerate(P): z.points[i].co=(*p,1)
    o=bpy.data.objects.new('f',c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); return o
def fischnetz(f,nx,ny,r=.011,riss=.05,korken=True):
    """Netz mit Rauten: f(u,v) nennt den Ort (v=0 oben). Gerissene Maschen fehlen."""
    K=[[Vector(f((i+(.5 if j%2 else 0))/nx,j/ny)) for i in range(nx+1)] for j in range(ny+1)]; L=[]
    for j in range(ny):
        for i in range(nx+1):
            for d in ((0,1) if j%2 else (-1,0)):
                if 0<=i+d<=nx and R.random()>riss*(1+2*(j/ny)**3): a,b=K[j][i],K[j+1][i+d]; m_=a.lerp(b,.5)+Vector((0,0,-.02)); L.append([tuple(a),tuple(m_),tuple(b)])
    faeden(L,r,garn); oben=[tuple(K[0][i]) for i in range(nx+1)]; unten=[tuple(K[ny][i]) for i in range(nx+1)]; rohr(oben,r*2.6,seil,1); rohr(unten,r*2.0,seil,1)
    if korken:
        for i in range(2,nx,4): p=K[ny][i]; gruppe(lambda:walze(0,0,-.13,.085,.26,kork,14),p.x,p.y,p.z,R.random()*6,(1.3+R.gauss(0,.3),R.gauss(0,.4)))
def brett(a,b,br,dick,m,dreh=0,spitz=True):
    """Ein Brett von a nach b, oben abgesplittert."""
    a,b=Vector(a),Vector(b); t=(b-a).normalized(); q_=t.cross(Vector((math.sin(dreh),-math.cos(dreh),0))).normalized(); n=t.cross(q_).normalized(); l=(b-a).length; ob=[R.uniform(-.45,.12)*br*2 if spitz else 0 for _ in range(6)]; V=[]
    for y in (-1,1):
        for i in range(6): V.append(tuple(a+q_*((i/5-.5)*br*(1+.05*R.gauss(0,1)))+n*y*dick/2))
        for i in range(6): V.append(tuple(a+t*(l+ob[i])+q_*((i/5-.5)*br*.94)+n*y*dick/2))
    F=[]
    for i in range(5): F+=[(i,i+1,i+7,i+6),(12+i+1,12+i,18+i,18+i+1),(6+i,7+i,19+i,18+i),(i+1,i,12+i,13+i)]
    F+=[(0,6,18,12),(11,5,17,23)]; o=netz('brett',V,F,m); f=o.modifiers.new('f','BEVEL'); f.width=.012; f.segments=1; return o
# Dielen: jede einzeln, viele geworfen; hinten, wo die See hereinschlägt, sind sie abgebrochen
offen=lambda x:ss(-8.6,-7.4,x)*(1-ss(2.2,3.4,x)); ende=lambda x:9.0-1.7*offen(x)-.7*offen(x)*n2(x,3,.9,4)
DR=-.13; cd,sd=math.cos(DR),math.sin(DR)
for j in range(-46,46):
    v=j*.56; u=-24+R.uniform(0,2.5)
    while u<24:
        L=R.uniform(2.2,5.6); m=u+L/2; x,y=m*cd-v*sd,m*sd+v*cd
        if -16<y<ende(x)+R.uniform(-.35,.5) and abs(x)<20 and R.random()>.005:
            h=(R.uniform(.02,.07) if R.random()<.10 else 0)+R.gauss(0,.008); kiste(x,y,-.16+h,.542,L-.016,.16,R.choice(bo),DR-math.pi/2+R.gauss(0,.003),.016,R.gauss(0,.004))
        u+=L
boden(lambda x,y:-.75,glatt('unten',(.010,.012,.013),.35),(20,20),(-22,22),(-19,9))
# Die See: schwere Wellen, auf den Kämmen Schaum
def see(x,y): return -.75+.95*(abs(math.sin(y*.62+.22*x+1.6*n2(x,y,.16,3)))**1.8-.35)+.35*n2(x,y,.35,5)+.10*n2(x,y,1.3,6)
wm=bpy.data.materials.new('see'); wm.use_nodes=True; p=wm.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(.012,.034,.036,1); p.inputs['Roughness'].default_value=.30; p.inputs['IOR'].default_value=1.6; rauh(wm,3.2,.10,.8)
N_=wm.node_tree.nodes; L_=wm.node_tree.links; at=N_.new('ShaderNodeAttribute'); at.attribute_name='schaum'; sf=N_.new('ShaderNodeBsdfPrincipled'); sf.inputs['Base Color'].default_value=(.50,.58,.57,1); sf.inputs['Roughness'].default_value=.8; mx=N_.new('ShaderNodeMixShader'); L_.new(at.outputs['Fac'],mx.inputs[0]); L_.new(p.outputs[0],mx.inputs[1]); L_.new(sf.outputs[0],mx.inputs[2]); L_.new(mx.outputs[0],N_['Material Output'].inputs['Surface'])
g=boden(see,wm,(560,330),(-22,22),(6.4,20)); attribut(g,lambda x,y:max(0,min(1,ss(-.42,.10,see(x,y)+.45*n2(x,y,1.5,8))*ss(-.22,.22,n2(x*.6,y*1.8,2.6,9)+.5*n2(x,y,6.5,4))*.95+.7*ss(8.9,7.5,y)*ss(-.1,.25,n2(x,y,2.6,3)+.4*n2(x,y,7,3)))),'schaum')
# Rückwand aus Brettern: in der Mitte herausgerissen, rechts und links mit Ritzen
x=-19.0
while x<19:
    b=R.uniform(.38,.62); o=offen(x+b/2); h=6.6 if o<.05 else 6.6*(1-o)*R.uniform(.5,1.1)
    if (o<.95 and h>3 or o<.05) and R.random()>.05: brett((x+b/2,9.35+R.gauss(0,.03),-.4),(x+b/2+R.gauss(0,.05)+(.25*o if x<0 else -.25*o),9.35+R.gauss(0,.05)+.5*o,h),b*.97,.09,R.choice((grau,bo[1],bo[3])),R.gauss(0,.05),o>.05)
    x+=b+(R.uniform(.05,.14) if R.random()<.35 else .018)
for z in (1.5,3.7): 
    for a,b_ in ((-19,-8.0),(3.2,19)): kiste((a+b_)/2,9.18,z,b_-a,.12,.26,balk,0,.02,0)
def balken(a,b,d,m=balk,wuchs=.05):
    a,b=Vector(a),Vector(b); n=9; k=R.random()*9; P=[a.lerp(b,i/n)+Vector((wuchs*noise.noise(Vector((i*.5,k,0))),0,wuchs*noise.noise(Vector((i*.5,k,5))))) for i in range(n+1)]; V=[];F=[]; t=(b-a).normalized(); s1=t.cross(Vector((0,1,0))).normalized() if abs(t.y)<.9 else Vector((1,0,0)); s2=t.cross(s1)
    for i,p in enumerate(P):
        for x_,y_ in ((-1,-1),(1,-1),(1,1),(-1,1)): V.append(tuple(p+(s1*x_+s2*y_)*d/2*(1+.12*noise.noise(Vector((i*.8,x_,y_+k))))))
    for i in range(n):
        for j in range(4): F.append((i*4+j,i*4+(j+1)%4,(i+1)*4+(j+1)%4,(i+1)*4+j))
    o=netz('balken',V,F+[(0,1,2,3),(n*4+3,n*4+2,n*4+1,n*4)],m); f=o.modifiers.new('f','BEVEL'); f.width=.03; f.segments=2; return o
# Pfosten, Kopfbänder, der gebrochene Querbalken
balken((-9.0,7.9,-.3),(-9.1,7.9,7.5),.46); balken((-15.6,6.4,-.3),(-15.4,6.4,7.5),.48); balken((3.6,8.5,-.3),(3.75,8.4,7.5),.44); balken((12.9,7.4,-.3),(13.0,7.4,7.5),.48)
balken((-9.0,7.8,3.0),(-7.4,7.8,4.7),.24); balken((-9.0,7.8,3.0),(-10.7,7.8,4.7),.24); balken((12.9,7.3,3.0),(11.3,7.3,4.6),.24)
balken((-19,7.7,4.55),(-4.6,7.75,4.35),.40); balken((-4.9,7.8,4.40),(-2.7,7.9,3.25),.34); balken((1.6,7.7,4.75),(19,7.6,4.55),.40)
for k in range(5): brett((-2.75+R.gauss(0,.05),7.9,3.28),(-2.45+.2*R.random(),7.9+R.gauss(0,.1),2.95+R.gauss(0,.12)),.07,.05,wrack,R.random())
# Der Thron: Wrackholz auf zwei Kähnen, Netze darüber
TX,TY=7.6,6.9
gruppe(lambda:boot(lack,nassh,R),TX-.5,TY-.2,.02,.10,(.05,.03),1.75); gruppe(lambda:boot(wrack,nassh,R),TX+1.5,TY+1.0,.42,-.42,(-.10,.07),1.5); gruppe(lambda:boot(lack,nassh,R),-12.0,6.9,.40,1.05,(.9,.10),1.35)
Z0=.95; kiste(TX,TY,Z0-.55,1.75,1.35,.62,wrack,.03,.03); kiste(TX,TY-.05,Z0+.05,1.62,1.25,.14,grau,-.02,.03)
for sx in (-1,1):
    balken((TX+sx*.86,TY-.62,Z0-.5),(TX+sx*.90,TY-.62,Z0+.86),.20,wrack); balken((TX+sx*.86,TY+.55,Z0-.5),(TX+sx*.92,TY+.6,Z0+1.0),.20,wrack); balken((TX+sx*.92,TY-.85,Z0+.90),(TX+sx*.94,TY+.68,Z0+.98),.22,wrack)
for i,(w_,l_) in enumerate(((-.98,1.5),(-.72,2.1),(-.50,2.5),(-.30,3.0),(-.10,3.3),(.09,3.6),(.28,3.2),(.50,2.7),(.74,2.2),(1.0,1.6),(-.40,1.8),(.18,2.3),(.62,1.9),(-.02,2.6))):
    brett((TX+.95*math.sin(w_),TY+.62+.09*(i%3),Z0+.1),(TX+(l_*.92)*math.sin(w_)+.1*R.gauss(0,1),TY+.75+.10*(i%3),Z0+.1+l_*math.cos(w_)),R.uniform(.30,.46),.10,R.choice((wrack,grau,nassh)),R.gauss(0,.1))
for z in (1.3,1.75): rohr([(TX-1.15+i*.23,TY+.48-.10*(i%2),Z0+z+.06*math.sin(i*2.2)) for i in range(11)],.045,seil,2)
fischnetz(lambda u,v:(TX+.95+.35*u+.55*v+.05*math.sin(v*9+u*5),TY-.95+1.5*u-.95*v,Z0+1.05-1.35*v**.8+.10*math.sin(u*7)*v),12,16,.012)
fischnetz(lambda u,v:(TX-.9+3.6*u+.3*math.sin(v*4),TY-1.25-1.0*v-.25*math.sin(u*5),max(.05,.98-1.6*v+.10*math.sin(u*11+v*3))),20,11,.012)
# Netze im Gebälk
fischnetz(lambda u,v:(-14.9+5.8*u+.12*math.sin(v*5+u*8),7.35-.15*math.sin(u*9),4.45-1.0*4*u*(1-u)-(1.5+.7*math.sin(u*7+1))*v),26,13)
fischnetz(lambda u,v:(3.7+2.6*u-.5*v,7.9,4.6-.5*4*u*(1-u)-(2.3-1.2*u)*v),14,14); fischnetz(lambda u,v:(10.4+3.4*u,7.0-.1*math.sin(u*6),4.45-.7*4*u*(1-u)-(1.9+.6*math.sin(u*5))*v),18,13)
# Drei Leuchter aus Treibholz, wie Kronen: Ihre Kerzen zündet erst das Spiel an (LEUCHTER in world.ts, gleiche Zahlen)
LE=((-6.2,6.9,2.75,.80),(-1.9,7.1,3.15,.92),(2.6,6.8,2.70,.80)); flammen=[]
for x,y,z,r in LE:
    P=[(x+r*math.cos(i*math.tau/22)*(1+.05*R.gauss(0,1)),y+r*math.sin(i*math.tau/22)*(1+.05*R.gauss(0,1)),z+.03*R.gauss(0,1)) for i in range(22)]; rohr(P,[.075*R.uniform(.8,1.3) for _ in P],wrack,2,True); rohr([(a,b,c+.02) for a,b,c in P],.03,seil,1,True)
    for i in range(3): a=i*math.tau/3+.5; haengt((x+r*math.cos(a),y+r*math.sin(a),z),(x+.02,y,z+1.7),.03,.022,seil,8)
    haengt((x,y,z+1.7),(x+.05,y,z+6),0,.032,seil,4)
    for i in range(6): a=i*math.tau/6+.25; X_,Y_=x+r*math.cos(a),y+r*math.sin(a); h=R.uniform(.20,.42); walze(X_,Y_,z+.05,.11,.05,eisen,14); kerze(X_,Y_,z+.10,h,.062,R,wachs,None); flammen.append((round(X_,2),round(Y_,2),round(z+.10+h+.07,2)))
print('LEUCHTER',flammen,flush=True)
# Ihr alter Eimer steht vorn im Weg: das Einzige, was ihr wirklich gehört. Dazu Fässer, Kisten, Körbe, Treibgut
stell('wooden_bucket_01',-4.6,5.2,.02,2.3,.4)
stell('wine_barrel_01',-13.9,4.4,0,1.5,.3); stell('wine_barrel_01',-12.7,5.1,0,1.4,1.9); stell('wooden_crate_01',13.6,4.9,0,1.5,.35); stell('wooden_crate_02',13.3,5.0,1.05,1.15,.8,None,(0,.08)); stell('wine_barrel_01',11.9,5.9,0,1.5,.9); stell('wicker_basket_01',12.1,4.1,0,1.5,.8); stell('wicker_basket_01',-14.8,2.4,0,1.5,2.2); stell('Lantern_01',-9.05,7.35,2.65,2.6,.2)
haengt((-9.05,7.35,3.75),(-9.05,7.8,4.4),.02,.02,seil,3)
for x,y,l,d,k in ((-6.9,6.9,2.6,.35,.05),(-3.2,7.2,2.2,-.5,.10),(1.6,7.3,2.8,.22,-.06),(-11.9,-6.4,3.0,.5,.03),(10.9,-6.7,3.2,-.35,.04),(12.9,1.6,2.4,1.2,.03),(-13.9,-1.6,2.3,-1.1,.02)): gruppe(lambda:brett((-l/2,0,0),(l/2,0,0),.30,.08,R.choice((nassh,bo[1])),0),x,y,.10,d,(math.pi/2+k,0))
def riemen(): rohr([(-1.7,0,0),(1.0,0,0)],.045,wrack,2); brett((.9,0,0),(2.0,0,0),.30,.05,wrack,0)
gruppe(riemen,-13.0,7.2,1.7,.1,(0,-1.35)); gruppe(riemen,11.5,2.9,.08,2.6,(1.5,0))
for x,y,r in ((-11.8,3.2,.55),(10.4,4.7,.5),(-7.0,5.6,.42)): rohr([(x+(r-.004*i)*math.cos(i*.5),y+(r-.004*i)*math.sin(i*.5)*.95,.06+.0045*i) for i in range(60)],.045,seil,2)
fischnetz(lambda u,v:(-10.6+3.4*u+.4*math.sin(v*4),4.2+1.9*v+.3*math.sin(u*5),.06+.10*abs(math.sin(u*9+v*7))),20,12,.012)
stell('stone_fire_pit',-10.2,2.6,.02,1.05)
# Licht: kaltes Sturmlicht durch das Loch in Wand und Dach, warm nur Laterne und Feuer
sitz((-9.0,7.8),(TX+.92,TY-.1),(13.4,5.0))
X=vier(M=.8,mond=(-3,15,12),F=.5,lampen=((-8.95,6.95,2.9),),wolke=(-4,18,11)); X['F'][0][1].data.energy=110
sonne=X['M'][0][0]; sonne.data.color=(.46,.76,.74); sonne.data.angle=.02; sonne.data.energy=2.0; X['S'][0][0].data.energy=6
X['M']=([sonne,licht('AREA',(TX-2.4,3.0,9),(.46,.80,.76),420,1.6,(TX,TY,1.5),'M'),licht('AREA',(TX+1.0,2.5,4.5),(.50,.82,.76),200,2.0,(TX,TY+.4,2.6),'M'),licht('AREA',(-2,-8,13),(.40,.62,.70),620,8,(-1,4,0),'M'),licht('AREA',(-3,13,5),(.42,.80,.76),420,4,(-3,8,.5),'M')],(.22,.38,.40),.040)
rechnen('kueste',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
