import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Das Scherbenschloss: der Thronsaal der Spiegelkönigin nach dem Bruch. Die Fenster stehen im Halbrund, davor der leere Thron, alle Spiegel sind zersprungen, der Leuchter ist gefallen.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(4); s.cycles.max_bounces=6; Y=0
b=fleck(rauh(glatt('schwarz',(.062,.062,.078),.24),3,.02,.22),.6,(.6,.62,.7),(1.2,1.15,1.1)); hell=fleck(rauh(glatt('hellstein',(.30,.29,.32),.32),3,.02,.22),.6,(.6,.62,.7),(1.1,1.1,1.1)); wand=fleck(stoff('castle_wall_slates',5.5,(.62,.66,.82),.7,sat=.5),.5,(.55,.6,.6),(1.2,1.12,1.05)); E=brocken(wand,8,5,.7); Em=brocken(b,8,6,.8)
# Boden: Platten im Halbrund um den Thron, jeder Ring versetzt, dazwischen ein heller Fries. Einige gesprungen, gehoben oder weg.
MX,MY=.6,9.4; netz('unter',[(-60,-40,-.36),(60,-40,-.36),(60,60,-.36),(-60,60,-.36)],[(0,1,2,3)],glatt('erde',(.012,.011,.012),.95))
r=2.2; k=0
while r<31:
    br=(1.5,1.7,.42,1.8,1.6)[k%5]; mt=hell if k%5==2 else b; n=max(8,int(6.2832*(r+br/2)/(1.9 if br>1 else .9)))
    for i in range(n):
        a0=(i+.5*(k%2))*6.2832/n; a1=a0+6.2832/n; am=(a0+a1)/2; x,y=MX+(r+br/2)*math.cos(am),MY+(r+br/2)*math.sin(am)
        if abs(x)>17 or y<-14 or y>10: continue
        fr=y<4.4 and n2(x,y,.33,7)>.42; f=.018/r; H=R.gauss(0,.007)+(R.gauss(0,.05) if fr else 0); tx,ty=(R.gauss(0,.05),R.gauss(0,.05)) if fr else (R.gauss(0,.004),R.gauss(0,.004)); K=[]
        for rr,aa in ((r+.018,a0+f),(r+br-.018,a0+f),(r+br-.018,am),(r+br-.018,a1-f),(r+.018,a1-f),(r+.018,am)): K.append((MX+rr*math.cos(aa),MY+rr*math.sin(aa)))
        T=[K] if not (fr or R.random()<.07) else [[K[0],K[1],((K[1][0]+K[2][0])/2,(K[1][1]+K[2][1])/2),K[5]],[((K[1][0]+K[2][0])/2,(K[1][1]+K[2][1])/2),K[2],K[3],K[4],K[5]]]
        for P in T:
            if fr and R.random()<.10: continue
            h2=H+(R.gauss(0,.03) if fr else 0); g=.02 if len(T)>1 else 0; cx,cy=sum(p[0] for p in P)/len(P),sum(p[1] for p in P)/len(P); P=[(px+(cx-px)*g,py+(cy-py)*g) for px,py in P]; m=len(P)
            o=netz('platte',[(px,py,h2+(px-x)*tx+(py-y)*ty) for px,py in P]+[(px,py,-.3) for px,py in P],[tuple(range(m))]+[(i2,i2+m,(i2+1)%m+m,(i2+1)%m) for i2 in range(m)],mt)
            md=o.modifiers.new('f','BEVEL'); md.width=.016; md.segments=2; md.limit_method='ANGLE'
    r+=br; k+=1
# Fünf Spitzbogenfenster mit durchgehendem Bild
XF=[(-11.3,4.4,5.7,.5),(-5.75,4.8,7.9,.25),(0,5.0,8.6,0),(5.75,4.8,7.9,-.25),(11.3,4.4,5.7,-.5)]; zu,zk,zo=.45,3.2,5.35 # Mitte, Breite, Tiefe, Drehung
def bogen(xc,b,n=10,rand=0):
    b=b/2+rand; h=zo-zk+rand; P=[]
    for i in range(n+1): t=i/n; P.append((xc+b*(1-t**1.55),zk+h*math.sin(t*math.pi/2)))
    L=[(2*xc-x,z) for x,z in P[:-1]][::-1]; return P,L
wv=[];wf=[]
def flaeche(P,m,y,name): V=[(x,y,z) for x,z in P]; return netz(name,V,[tuple(range(len(V)))],m)
g=bpy.data.materials.new('glas'); g.use_nodes=True; N=g.node_tree.nodes; L=g.node_tree.links; N.remove(N['Principled BSDF']); po=N.new('ShaderNodeNewGeometry'); se=N.new('ShaderNodeSeparateXYZ'); L.new(po.outputs[0],se.inputs[0]); co=N.new('ShaderNodeCombineXYZ')
for k,(a,c) in enumerate(((1/28,.5),(None,None),(1/5.4,-.25/5.4))):
    if a: q_=N.new('ShaderNodeMath'); q_.operation='MULTIPLY_ADD'; q_.inputs[1].default_value=a; q_.inputs[2].default_value=c; L.new(se.outputs[k],q_.inputs[0]); L.new(q_.outputs[0],co.inputs[0 if k==0 else 1])
im=N.new('ShaderNodeTexImage'); im.image=bild(S+'tex/glas.png'); im.extension='EXTEND'; L.new(co.outputs[0],im.inputs[0]); tr=N.new('ShaderNodeBsdfTransparent'); L.new(im.outputs[0],tr.inputs[0]); gl=N.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.12; gl.inputs[0].default_value=(.5,.5,.55,1); mx=N.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.10; L.new(tr.outputs[0],mx.inputs[1]); L.new(gl.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],N['Material Output'].inputs[0])
nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=5; bu=N.new('ShaderNodeBump'); bu.inputs['Distance'].default_value=.05; L.new(nz.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],gl.inputs['Normal'])
def fenster(xc,b):
    P,L_=bogen(xc,b); flaeche([(xc-b/2,zu),(xc+b/2,zu)]+P+L_[:0]+[(2*xc-x,z) for x,z in P[:-1]][::-1],g,Y,'f')
    # Laibung und Rippen
    U=[(xc+b/2,zu)]+P+[(2*xc-x,z) for x,z in P[:-1]][::-1]+[(xc-b/2,zu)]
    for k,(dk,y,w) in enumerate(((.13,Y-.35,wand),(.10,Y-.12,wand))):
        c=bpy.data.curves.new('r','CURVE'); c.dimensions='3D'; c.bevel_depth=dk; z=c.splines.new('POLY'); z.points.add(len(U)-1)
        for i,(x,zz) in enumerate(U): z.points[i].co=(x,y,zz,1)
        o=bpy.data.objects.new('r',c); c.materials.append(w); s.collection.objects.link(o)
    blei=bpy.data.materials.get('blei') or bpy.data.materials.new('blei'); blei.use_nodes=True; blei.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.01,.01,.012,1); blei.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.4
    for dx in (-b/6,b/6): kiste(xc+dx,Y-.04,zu,.07,.07,(zo-zk)*.80+zk-zu,blei)
    for zz in (1.4,2.4,3.35): kiste(xc,Y-.04,zz,b,.06,.05,blei)
    # Mauer rund ums Fenster
    n=len(P)
    for sx in (1,-1):
        Q=[(xc+sx*(x-xc),z) for x,z in P]; A=xc+sx*2.95
        for i in range(n-1): (x0,z0),(x1,z1)=Q[i],Q[i+1]; netz('m',[(x0,Y,z0),(A,Y,z0),(A,Y,z1),(x1,Y,z1)],[(0,1,2,3)],wand)
        netz('m',[(xc+sx*b/2,Y,0),(A,Y,0),(A,Y,zk),(xc+sx*b/2,Y,zk)],[(0,1,2,3)],wand)
    netz('m',[(xc-2.95,Y,zo),(xc+2.95,Y,zo),(xc+2.95,Y,40),(xc-2.95,Y,40)],[(0,1,2,3)],wand); netz('m',[(xc-b/2,Y,0),(xc+b/2,Y,0),(xc+b/2,Y,zu),(xc-b/2,Y,zu)],[(0,1,2,3)],wand)

for xf,bf,yf,df in XF: gruppe(lambda:fenster(0,bf),xf,yf,0,df)
gold=fleck(glatt('gold',(.30,.19,.07),.32,1),2,(.35,.33,.3),(1.2,1.1,1)); eisen=glatt('eisen',(.015,.015,.018),.4,.8); glas=glatt('spiegelglas',(.80,.85,.92),.02,1); wachs=glatt('wachs',(.42,.36,.27),.45,0,.3); flamme=leucht('flamme',(1,.50,.16),14); docht=glatt('docht',(.01,.01,.01),.9)
# Bündelpfeiler an den Knicken, vorn rechts einer, der bis aus dem Bild ragt
def pfeiler(k=1.):
    for i in range(8): a=i*math.pi/4+.39; walze(.40*k*math.cos(a),.40*k*math.sin(a),.7,.20*k,16,wand,20)
    walze(0,0,.7,.40*k,16,wand,28)
    for z,rr,h in ((0,.98,.34),(.34,.84,.22),(.56,.70,.16)): w=walze(0,0,z,rr*k,h,wand,8)
for x,y in ((-14.2,4.0),(-8.5,6.95),(-2.9,8.35),(2.9,8.35),(8.5,6.95)): gruppe(pfeiler,x,y,0,R.random()*.4)
gruppe(lambda:pfeiler(1.25),14.0,3.9,0,.2)
[kiste(sx*34,6,-1,40,.4,42,wand) for sx in (-1,1)]
# Podest mit drei runden Stufen und Thron, leicht schief abgesackt
import lib
for n_,(rr,h) in enumerate(((3.5,.17),(2.95,.17),(2.4,.17))): w=lib.walze(MX,MY-.2,n_*.17,rr,h,hell if n_==2 else b,72); md=w.modifiers.new('f','BEVEL'); md.width=.03; md.segments=2; md.limit_method='ANGLE'
samt=stoff('velour_velvet',.8,(.55,.05,.07),.35,sat=.8)
def thron():
    kiste(0,0,.0,1.25,1.05,.16,gold,0,.03); kiste(0,-.03,.16,1.05,.9,.42,samt,0,.08); kiste(0,.42,.5,1.0,.10,1.75,samt,0,.05)
    for sx in (-1,1):
        rohr([(sx*.60,.42,0),(sx*.60,.42,1.6),(sx*.52,.42,2.15),(sx*.30,.42,2.5),(0,.42,2.95)],[.08,.07,.06,.05,.02],gold); rohr([(sx*.60,.42,1.02),(sx*.62,-.1,1.05),(sx*.62,-.48,.98),(sx*.62,-.55,.78),(sx*.60,-.42,.3),(sx*.6,-.5,0)],.07,gold); kugel(sx*.62,-.50,1.0,.11,gold)
        for t in range(6): p=.2+t*.42; rohr([(sx*.60,.42,p+1.1),(sx*(.78+.05*(t%2)),.42,p+1.34+.25)],[.035,.006],gold,2)
    for i in range(9): a=math.pi*i/8; rohr([(.42*math.cos(a),.40,2.15+.42*math.sin(a)),((.75+.35*(1-abs(i-4)/4))*math.cos(a),.40,2.15+(.80+.45*(1-abs(i-4)/4))*math.sin(a))],[.03,.005],gold,2)
gruppe(thron,MX,MY-1.75,.48,-.10,(-.03,.035),.92)
# Zerbrochene Spiegel lehnen an den Pfeilern, der größte liegt
def an(x,y,z,d,kp,b_,h_): gruppe(lambda:spiegel(b_,h_,gold,glas,R),x,y,z,d,kp)
an(-7.4,5.95,.02,.42,(-.20,.05),1.25,2.3); an(-3.75,7.35,.02,.18,(-.16,-.04),1.0,1.9); an(7.2,6.0,.02,-.36,(-.22,-.06),1.35,2.5); an(3.95,7.3,.0,-.15,(-.14,.05),.9,1.6); an(12.2,4.1,.10,-.7,(-1.36,0),1.1,2.0)
# Eine Statue hält noch, die andere ist vom Sockel gestürzt
grau=fleck(stoff('castle_wall_slates',4,(.72,.80,.92),1.0,sat=.25),.8); neuerstoff('gothic_statue',grau)
kiste(-9.6,5.55,0,1.3,1.2,.85,wand,.35,.06); setz('gothic_statue',-9.6,5.55,.85,1.45,.45); kiste(9.7,5.5,0,1.3,1.2,.85,wand,-.3,.06); stell('gothic_statue',9.9,4.55,.02,1.3,1.1,None,(1.50,.0)); schutt(9.7,5.0,0,1.1,26,E,R,(.08,.34)); schutt(12.9,3.9,0,1.0,14,E,R,(.06,.26)); schutt(-13.2,4.2,0,.9,16,E,R,(.06,.28))
# Gefallener Kronleuchter
def leuchter():
    for rr,z in ((1.05,0),(.62,.42)):
        rohr([(rr*math.cos(i*6.2832/40),rr*math.sin(i*6.2832/40),z) for i in range(40)],.045,gold,2,True)
        for i in range(10 if rr>1 else 6):
            a=i*6.2832/(10 if rr>1 else 6); x,y=rr*math.cos(a),rr*math.sin(a); rohr([(.06*math.cos(a),.06*math.sin(a),z+.55),(.55*rr*math.cos(a),.55*rr*math.sin(a),z+.05),(x,y,z)],.022,gold,2); walze(x,y,z+.03,.10,.05,gold,14)
            if R.random()<.6: walze(x,y,z+.08,.045,.12+.2*R.random(),wachs,12)
    walze(0,0,-.1,.09,1.35,gold,14); kugel(0,0,1.0,.17,gold); kugel(0,0,-.12,.15,gold)
gruppe(leuchter,5.0,4.75,.42,.4,(.34,-.30)); K=[]; p=Vector((5.35,5.15,1.6))
for i in range(26): K.append(tuple(p)); p=p+Vector((.10*math.cos(i*.45),.07*math.sin(i*.3),-.11 if p.z>.12 else 0)); p.z=max(p.z,.05)
rohr(K,.035,eisen)
# Zerrissene Banner
bann=fleck(stoff('velour_velvet',1.4,(.42,.06,.09),.5,sat=.7),1.2,(.4,.4,.45),(1.2,1.1,1.1))
riss=lambda k: (lambda t:.25+.75*abs(math.sin(t*9+k))**.6)
for x,y,z,b_,h_,d in ((-8.45,6.22,4.3,1.0,2.6,.35),(8.45,6.22,4.4,1.0,2.9,-.35),(2.9,7.62,4.5,.8,1.9,-.1)):
    c_,s_=math.cos(d)*b_/2,math.sin(d)*b_/2; rohr([(x-c_*1.2,y-s_*1.2,z+.03),(x+c_*1.2,y+s_*1.2,z)],.03,gold); o=tuch(((x-c_,y-s_,z),(x+c_,y+s_,z),(x+c_*.9,y+s_*.9-.1,z-h_*R.uniform(.7,1)),(x-c_*.8,y-s_*.8-.1,z-h_)),bann,R,24,40,.07,.0,2.5); o.pass_index=1
# Kerzen auf den Stufen und Ständern, Wachs läuft
def stand(x,y,k=1.): kiste(x,y,0,.46,.46,.10,eisen,.3,.03); rohr([(x,y,.1),(x,y,1.9*k)],[.05,.03],eisen); setz('brass_candleholders',x,y,1.95*k,.9,R.random()*3)
stand(-5.6,5.6); stand(12.5,5.0)
for x,y,z,h in [(MX-2.55,MY-2.3,.17,.34),(MX-2.35,MY-2.6,.17,.22),(MX-2.75,MY-2.45,0,.48),(MX-2.15,MY-1.7,.34,.40),(MX+2.35,MY-2.15,.17,.30),(MX+2.6,MY-2.3,0,.18),(MX+2.05,MY-2.0,.34,.46)]: kerze(x,y,z,h,.055+R.random()*.03,R,wachs,flamme,docht)
# Scherben: dicht an den Spiegeln, einzelne bis aufs Feld. Rosenblätter um den Thron.
Q=[]
for x,y,n_,w in ((-7.2,5.0,60,.75),(-3.6,6.5,34,.6),(7.0,5.0,70,.8),(3.7,6.6,30,.5),(12.0,3.7,40,.7),(5.0,4.3,34,.9)): Q+=[(x+R.gauss(0,w),y+R.gauss(0,w*.6)-.1,0) for _ in range(n_)]
scherben([(x,y,z) for x,y,z in Q if y<7.4],glas,R); scherben([(R.uniform(-13,13),R.uniform(-8,4),0) for _ in range(46)],glas,R,(.03,.11))
ros=blattstoff('rosen',(.10,.006,.010),(.05,.004,.008),.5); blaetter([((x,y,.02 if (x-MX)**2+(y-MY+.2)**2>12.2 else .36),(R.gauss(0,.4),R.gauss(0,.4),1)) for x,y in ((R.gauss(MX,2.2),R.gauss(6.0,.9)) for _ in range(190))],ros,R,(.05,.10),False)
setz('stone_fire_pit',-10.2,2.6,0,1.05); sitz((-9.6,5.55),(12.2,4.1),(5.0,4.75),(9.7,5.7),(-3.75,7.35),(.5,7.9))
X=vier(M=.0,F=.8,B=.6,lampen=((-5.6,5.2,2.7),(12.5,4.6,2.7),(3.1,6.6,1.0),(-2.0,6.5,1.0)),wolke=(3.4,19,11.5)); mo=X['M'][0][0]
mo.data.energy=.55; mo.rotation_euler=(Vector((0,0,0))-Vector((3.4,19,11.5))).to_track_quat('-Z','Y').to_euler(); mo.data.angle=.02
sk=X['S'][0][0]; sk.data.energy=24; sk.data.angle=.012; sk.data.color=(.95,.97,1)
# Himmel hinter dem Glas: für das Auge hell, für den Raum nur ein Hauch
nt=s.world.node_tree; lp=nt.nodes.new('ShaderNodeLightPath'); bg=nt.nodes['Background']; mu=nt.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY_ADD'; mu.inputs[1].default_value=.93; mu.inputs[2].default_value=.07; va=nt.nodes.new('ShaderNodeMath'); va.operation='MULTIPLY'; nt.links.new(lp.outputs['Is Camera Ray'],mu.inputs[0]); nt.links.new(mu.outputs[0],va.inputs[0]); nt.links.new(va.outputs[0],bg.inputs[1])
import lib
def him(f,k): bg.inputs[0].default_value=(*f,1); va.inputs[1].default_value=k
lib.himmel=him; import licht4; licht4.himmel=him
rechnen('schloss',{'M':(X['M'][0],(.7,.8,1),.07),'F':X['F'],'S':(X['S'][0],(1,1,1),1.6)},q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
