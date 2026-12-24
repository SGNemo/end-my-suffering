import sys; sys.path.insert(0,sys.argv[1]); from lib import *; from licht4 import *
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(14)
b=stoff('slab_tiles',6.5,(.95,.86,.76),.42,.75,.12,.6,False,.5); netz('b',[(-30,-30,0),(30,-30,0),(30,7.9,0),(-30,7.9,0)],[(0,1,2,3)],b)
Y=7.9; wand=stoff('castle_wall_slates',5.5,(.90,.80,.72),.7,sat=.5); FX=[-13.6,-8.2,-2.8,2.6,8.0,13.4]; W=3.3; zu,zk,zo=.9,3.5,5.2; blei=glatt('blei',(.01,.01,.012),.4)
def rund(xc,b,n=10): return [(xc+b/2*(1-(i/n)**1.55),zk+(zo-zk)*math.sin(i/n*math.pi/2)) for i in range(n+1)]
for xc in FX:
    P=rund(xc,W); U=[(xc+W/2,zu)]+P+[(2*xc-x,z) for x,z in P[:-1]][::-1]+[(xc-W/2,zu)]
    for r,y in ((.15,Y-.35),(.11,Y-.12)): rohr([(x,y,z) for x,z in U],r,wand)
    for i in range(1,6): kiste(xc-W/2+W*i/6,Y-.03,zu,.045,.05,(zk-zu)+(zo-zk)*math.sin(math.acos(min(1,abs(i/3-1)))) if False else (zk-zu)+(zo-zk)*(1-abs(i/3-1)**2.2),blei)
    for i in range(1,8): kiste(xc,Y-.03,zu+i*.55,W*(1 if zu+i*.55<zk else max(.1,1-((zu+i*.55-zk)/(zo-zk))**2)),.05,.045,blei)
    for sx in (1,-1):
        Q=[(xc+sx*(x-xc),z) for x,z in P]; A=xc+sx*2.72
        for i in range(len(P)-1): (x0,z0),(x1,z1)=Q[i],Q[i+1]; netz('m',[(x0,Y,z0),(A,Y,z0),(A,Y,z1),(x1,Y,z1)],[(0,1,2,3)],wand)
        netz('m',[(xc+sx*W/2,Y,0),(A,Y,0),(A,Y,zk),(xc+sx*W/2,Y,zk)],[(0,1,2,3)],wand)
    netz('m',[(xc-2.72,Y,zo),(xc+2.72,Y,zo),(xc+2.72,Y,40),(xc-2.72,Y,40)],[(0,1,2,3)],wand); netz('m',[(xc-W/2,Y,0),(xc+W/2,Y,0),(xc+W/2,Y,zu),(xc-W/2,Y,zu)],[(0,1,2,3)],wand); kiste(xc,Y-.25,zu-.12,W+.5,.5,.14,wand,0,.03)
[kiste(sx*36,Y+.2,-1,39.5,.4,42,wand) for sx in (-1,1)]
for x in (-10.9,-5.5,-.1,5.3,10.7):
    for dx,dy,r in ((0,-.45,.32),(-.33,-.25,.18),(.33,-.25,.18)): walze(x+dx,Y+dy,0,r,16,wand,28)
    kiste(x,Y-.4,0,1.4,1.2,.5,wand,0,.06); kiste(x,Y-.4,.5,1.15,1.0,.2,wand,0,.06)
# Die lange Tafel, Platz und Höhe wie TAFEL in world.ts, davor freie Kante für die dreizehn Teller
TX,TY,TL,TH=1.2,6.3,9.2,1.08; tuch=rauh(glatt('tuch',(.50,.44,.36),.9),9,.02,.4); holz=stoff('dark_wood',2.0,(.9,.8,.7),.5)
nx,ny=120,26; V=[]
for j in range(ny):
    for i in range(nx):
        u=i/(nx-1); v=j/(ny-1); x=TX-TL/2-.12+(TL+.24)*u
        if v<.45: k=v/.45; y=TY+.62-1.27*k; z=TH-.03
        else: k=(v-.45)/.55; fa=.07*math.sin(u*70+math.sin(u*19)*2)*k; y=TY-.65-.05-fa-.10*k; z=TH-.03-.80*k*(1+.05*math.sin(u*31))
        V.append((x,y,z))
netz('tuch',V,[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)],tuch,True)
for sx in (-1,1): kiste(TX+sx*(TL/2-.4),TY,0,.3,1.0,1.0,holz,0,.03)
for i in range(9): x=TX-4.2+i*1.05; setz('WoodenChair_01',x+R.gauss(0,.06),TY+1.0,0,1.25,math.pi+R.gauss(0,.15)) if i not in (2,6) else None
gold=glatt('gold',(.55,.36,.12),.32,1)
for i in range(12): setz('brass_goblets',TX-4.1+i*.75+R.gauss(0,.08),TY+.18+R.gauss(0,.08),TH-.03,.95,R.random()*6,R.randrange(3))
setz('brass_candleholders',TX-1.9,TY+.25,TH-.03,1.0,0); setz('brass_candleholders',TX+2.0,TY+.25,TH-.03,1.0,.3); setz('wooden_bowl_01',TX,TY+.15,TH-.03,2.0,0)
for x,y,d,k in ((-11.6,5.9,.5,(0,0)),(13.6,4.7,-1.2,(1.45,0)),(8.2,5.2,.8,(0,1.4)),(-5.9,5.8,2.4,(0,0))): setz('WoodenChair_01',x,y,.02,1.3,d,None,k)
# Dornen wachsen aus dem Boden, um die Pfeiler und durch die Fenster, mit Rosen
dorn=stoff('bark_brown_02',1.2,(.72,.70,.62),.55); spitz=glatt('spitz',(.10,.05,.03),.4); rose=glatt('rose',(.50,.012,.02),.55); blatt=glatt('blatt',(.035,.09,.025),.5)
def bluete(x,y,z,r):
    for k in range(3):
        for i in range(5): a=i*1.2566+k*.6; o=kugel(x+math.cos(a)*r*(.62-.2*k),y+math.sin(a)*r*(.62-.2*k),z+r*.18*k,r*(.55-.10*k),rose,.75,10)
for i in range(46):
    x0=R.choice([-10.9,-5.5,5.3+1.5,10.7,-14.4,14.6,12.4,-8.4])+R.gauss(0,.8); y0=Y-.7-R.random()*1.4; h=R.uniform(1.4,5.6); P=[(x0,y0,-.1)]; a=R.random()*6; sx=R.uniform(-1.6,1.6)
    m=6
    for k in range(1,m+1): t=k/m; P.append((x0+sx*t+.45*math.cos(a+t*7),min(Y-.12,y0+.3*math.sin(a+t*7)+t*.5),h*t))
    ranke(P,R.uniform(.05,.11),dorn,spitz,R)
    if R.random()<.55: bluete(P[-1][0],P[-1][1]-.1,P[-1][2],R.uniform(.13,.2))
    if R.random()<.4: bluete(P[3][0],P[3][1]-.2,P[3][2],R.uniform(.12,.17))
for i in range(22):
    x=R.uniform(-15,15); y=R.choice([R.uniform(5.0,6.2),R.uniform(-8,-5.6)]); 
    if abs(x-TX)<5.2 and y>4.6: continue
    P=[(x,y,0)]; a=R.uniform(-.4,.4)
    for k in range(5): P.append((P[-1][0]+math.cos(a)*.6,P[-1][1]+math.sin(a)*.35,abs(R.gauss(0,.12))+.05)); a+=R.gauss(0,.7)
    ranke(P,.055,dorn,spitz,R); bluete(*P[-1],.13) if R.random()<.5 else None
schwarz=glatt('schwarz',(.012,.006,.004),.9)
for i,(x,y,k) in enumerate(((-12.4,11.5,.62),(-7.0,12.5,.7),(4.2,12.0,.66),(9.4,11.4,.62),(14.6,12.6,.7))): baum(80+i,x,y,k,schwarz,7,.34,1.2,R.uniform(-.3,.3)).pass_index=0
X=vier(M=0,F=0); m=X['M'][0][0]; so=(5.5,19,8.6); m.data.energy=5.0; m.data.color=(1,.42,.14); m.data.angle=.03; m.rotation_euler=(Vector((0,0,0))-Vector(so)).to_track_quat('-Z','Y').to_euler()
S_=X['S'][0][0]; S_.data.energy=16; S_.data.color=(1,.80,.62); S_.data.angle=.02; S_.rotation_euler=(Vector((0,0,0))-Vector((-5,19,10))).to_track_quat('-Z','Y').to_euler()
nt=s.world.node_tree; lp=nt.nodes.new('ShaderNodeLightPath'); bg=nt.nodes['Background']; mu=nt.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY_ADD'; mu.inputs[1].default_value=.94; mu.inputs[2].default_value=.06; va=nt.nodes.new('ShaderNodeMath'); va.operation='MULTIPLY'; nt.links.new(lp.outputs['Is Camera Ray'],mu.inputs[0]); nt.links.new(mu.outputs[0],va.inputs[0]); nt.links.new(va.outputs[0],bg.inputs[1])
tc=nt.nodes.new('ShaderNodeTexCoord'); se=nt.nodes.new('ShaderNodeSeparateXYZ'); ra=nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Window'],se.inputs[0]); nt.links.new(se.outputs[1],ra.inputs[0]); e=ra.color_ramp.elements; e[0].position=.74; e[0].color=(1.5,.62,.22,1); e[1].position=1.; e[1].color=(.30,.10,.10,1); e_=e.new(.86); e_.color=(1.0,.34,.09,1)
mz=nt.nodes.new('ShaderNodeMix'); mz.data_type='RGBA'; mz.blend_type='MULTIPLY'; mz.inputs[0].default_value=1; nt.links.new(ra.outputs[0],mz.inputs[6]); nt.links.new(mz.outputs[2],bg.inputs[0])
import lib
def him(f,k): mz.inputs[7].default_value=(*f,1); va.inputs[1].default_value=k
lib.himmel=him
rechnen('schlaf',{'M':(X['M'][0],(1,.92,.85),.55),'F':([],(0,0,0),0),'S':(X['S'][0],(1.3,1.8,2.6),1.1)},q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
