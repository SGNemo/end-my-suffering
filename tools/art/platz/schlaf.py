import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Das schlafende Schloss: Das Fest wurde vom Schlaf überrascht. Ein uralter Dornenstamm ist rechts durch Fenster und Boden gebrochen und greift quer durch den Saal nach der Tafel. Links steht noch das Spinnrad.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(14); BX,BY=9.6,5.6
b=fleck(stoff('rock_pitted_mossy',4.2,(.50,.51,.57),.62,.80,.10,1.0,True,.18),.5,(.55,.55,.55),(1.2,1.12,1.0)); auf=lambda x,y: math.exp(-(((x-BX)/3.4)**2+((y-BY)/1.7)**2)); H=lambda x,y: .03*n2(x,y,.3)+.26*auf(x,y)*(1+n2(x,y,1.1,4))
platten(R,b,.21,H,(-17,17,-14,9),(.85,1.35),(.9,2.1),lambda x,y:min(1,1.5*auf(x,y))+.12*max(0,n2(x,y,.3,8)),lambda x,y:.5*auf(x,y)**2)
erde=fleck(stoff('brown_mud_leaves_01',3,(.7,.55,.42),.5,sat=.6),.8); boden(lambda x,y:-.16+.30*auf(x,y)+.05*n2(x,y,1.5),erde,(300,280),(-18,18),(-15,9))
wand=fleck(stoff('castle_wall_slates',5.5,(.66,.67,.76),.62,sat=.5),.45,(.5,.52,.5),(1.2,1.1,1.0)); E=brocken(wand,8,5,.7); Y=0; W=3.3; zu,zk,zo=.9,3.5,5.2; blei=glatt('blei',(.01,.01,.012),.4); FX=[(-13.6,6.1,.34),(-8.2,7.45,.15),(-2.8,7.9,0),(2.6,7.9,0),(8.0,7.7,-.08),(13.4,6.7,-.28)]; bruch=4
def rund(xc,b,n=10): return [(xc+b/2*(1-(i/n)**1.55),zk+(zo-zk)*math.sin(i/n*math.pi/2)) for i in range(n+1)]
def fenster(nr_):
    xc=0
    P=rund(xc,W); U=[(xc+W/2,zu)]+P+[(2*xc-x,z) for x,z in P[:-1]][::-1]+[(xc-W/2,zu)]
    for r,y in ((.15,Y-.35),(.11,Y-.12)): rohr([(x,y,z) for x,z in U],r,wand)
    for i in range(1,6): (nr_==bruch and i>1) or kiste(xc-W/2+W*i/6,Y-.03,zu,.045,.05,(zk-zu)+(zo-zk)*math.sin(math.acos(min(1,abs(i/3-1)))) if False else (zk-zu)+(zo-zk)*(1-abs(i/3-1)**2.2),blei)
    for i in range(1,8): (nr_==bruch) or kiste(xc,Y-.03,zu+i*.55,W*(1 if zu+i*.55<zk else max(.1,1-((zu+i*.55-zk)/(zo-zk))**2)),.05,.045,blei)
    for sx in (1,-1):
        Q=[(xc+sx*(x-xc),z) for x,z in P]; A=xc+sx*2.72
        for i in range(len(P)-1): (x0,z0),(x1,z1)=Q[i],Q[i+1]; netz('m',[(x0,Y,z0),(A,Y,z0),(A,Y,z1),(x1,Y,z1)],[(0,1,2,3)],wand)
        netz('m',[(xc+sx*W/2,Y,0),(A,Y,0),(A,Y,zk),(xc+sx*W/2,Y,zk)],[(0,1,2,3)],wand)
    netz('m',[(xc-2.72,Y,zo),(xc+2.72,Y,zo),(xc+2.72,Y,40),(xc-2.72,Y,40)],[(0,1,2,3)],wand); netz('m',[(xc-W/2,Y,0),(xc+W/2,Y,0),(xc+W/2,Y,zu),(xc-W/2,Y,zu)],[(0,1,2,3)],wand); kiste(xc,Y-.25,zu-.12,W+.5,.5,.14,wand,0,.03)
for k,(xf,yf,df) in enumerate(FX): gruppe(lambda:fenster(k),xf,yf,0,df)
[kiste(sx*36,6.4,-1,39.5,.4,42,wand) for sx in (-1,1)]
def pfeiler():
    for i in range(6): a=i*math.pi/3+.3; walze(.32*math.cos(a),.32*math.sin(a),.6,.17,16,wand,20)
    walze(0,0,.6,.34,16,wand,28)
    for z,rr,h in ((0,.80,.30),(.30,.68,.18),(.48,.56,.14)): walze(0,0,z,rr,h,wand,8)
for x,y in ((-10.9,6.65),(-5.5,7.45),(-.1,7.55),(5.3,7.55),(10.7,7.15)): gruppe(pfeiler,x,y,0,R.random())
# Die lange Tafel, Platz und Höhe wie TAFEL in world.ts, davor freie Kante für die dreizehn Teller
TX,TY,TL,TH=1.2,6.3,9.2,1.08; decke=fleck(stoff('velour_velvet',1.1,(.80,.66,.52),.34,1.2,0,.7,True,.42),1.3,(.42,.32,.24),(1.15,1.08,1.0)); holz=stoff('dark_wood',2.0,(.9,.8,.7),.5)
nx,ny=260,44; W1=lambda x,y: n2(x,y,.9,3); V=[]
for j in range(ny):
    for i in range(nx):
        u=i/(nx-1); v=j/(ny-1); x=TX-TL/2-.12+(TL+.24)*u
        if v<.45: k=v/.45; y=TY+.62-1.27*k; z=TH-.03+.030*max(0,n2(x+y*2.2,y*.5,2.6,5))*(1-.9*(1-abs(2*k-1)))+.012*n2(x,y,4)
        else: k=(v-.45)/.55; fa=(.13*math.sin(u*46+math.sin(u*11)*3.5+k*.7)+.07*math.sin(u*97+math.sin(u*23)*3))*k**.8; y=TY-.65-.05-fa-.16*k; z=TH-.03-(.80+.20*n2(x,3,.55,6)+.30*max(0,1-abs(x+2.3)/1.0)-.26*max(0,1-abs(x-4.9)/1.4))*k; z=max(z,.03); x+=.10*math.sin(u*46+1)*k*k
        V.append((x,y,z))
netz('tuch',V,[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)],decke,True)
for sx in (-1,1): kiste(TX+sx*(TL/2-.4),TY,0,.3,1.0,1.0,holz,0,.03)
for i in range(9): x=TX-4.2+i*1.05; setz('WoodenChair_01',x+R.gauss(0,.06),TY+1.0,0,1.25,math.pi+R.gauss(0,.15)) if i not in (2,6,8) else None
gold=glatt('gold',(.55,.36,.12),.32,1)
for i in range(12): setz('brass_goblets',TX-4.1+i*.75+R.gauss(0,.08),TY+.18+R.gauss(0,.08),TH-.03,.95,R.random()*6,R.randrange(3))
setz('brass_candleholders',TX-1.9,TY+.25,TH-.03,1.0,0); setz('brass_candleholders',TX+2.0,TY+.25,TH-.03,1.0,.3); setz('wooden_bowl_01',TX,TY+.15,TH-.03,2.0,0)
# Dreizehn Zinnteller, genau dort, wo das Spiel ihr Leuchten setzt
zinn=fleck(rauh(glatt('zinn',(.42,.39,.35),.36,.55),14,.004,.3),3,(.45,.42,.40),(1.1,1.05,1.0))
def teller():
    n=40; P_=((0,.012),(.13,.012),(.165,.03),(.235,.046),(.245,.040),(.235,.030),(.15,0)); V=[(r_*math.cos(2*math.pi*i/n),r_*math.sin(2*math.pi*i/n),z) for r_,z in P_ for i in range(n)]
    netz('teller',V,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(P_)-1) for i in range(n)],zinn,True)
for i in range(13): gruppe(teller,TX+(i-6)*9.2/13.6,TY-.45+R.gauss(0,.015),TH+.0,R.random()*6,(R.gauss(0,.03),R.gauss(0,.03)))
# Was vom Fest blieb: umgefallene Kelche, Brot, Äpfel, Krug, Wachs
for n_,x,y,k,kp in (('food_apple_01',-2.6,.1,1.6,(0,0)),('food_apple_01',-2.45,.3,1.6,(1,0)),('food_apple_01',3.4,.2,1.6,(0,0)),('jug_01',-.9,.3,1.5,(0,0)),('wine_bottles_01',2.7,.35,1.0,(0,0)),('ceramic_vase_01',.75,.35,1.3,(0,0)),('croissant',-3.6,.0,2.2,(0,0)),('croissant',4.4,.1,2.2,(0,0))): stell(n_,TX+x,TY+y,TH-.02,k,R.random()*6,None,kp)
for x,y,d,k in ((-6.4,4.95,.5,(1.45,0)),(-4.35,5.75,1.1,(0,0)),(3.6,4.65,-.4,(-1.35,0)),(6.6,4.9,.9,(0,1.4)),(13.2,4.3,-1.2,(1.45,0)),(-12.9,4.7,.9,(0,0))): stell('WoodenChair_01',x,y,H(x,y)+.02,1.3,d,None,k)
# Das Spinnrad, an dem alles begann: abseits im Abendlicht, der Faden läuft noch über den Boden
stell('spinning_wheel_01',-8.2,5.55,H(-8.2,5.55),1.85,2.5); stell('wicker_basket_01',-9.5,5.2,.0,1.9,.4); fa=glatt('faden',(.55,.08,.06),.7); P=[(-8.0,5.4,.9),(-7.7,5.1,.3)]; a=-.3
for i in range(60): P.append((P[-1][0]+.10*math.cos(a),P[-1][1]+.07*math.sin(a),.045)); a+=R.gauss(0,.32)-(P[-1][1]-4.7)*.05
rohr(P,.011,fa,1)
wolle=glatt('wolle',(.42,.38,.32),.95); [kugel(-9.5+dx,5.2+dy,.30+dz,.13,wolle,.9,14) for dx,dy,dz in ((-.12,0,0),(.13,.05,.0),(0,-.04,.12))]
# Schwere Vorhänge, halb von der Stange gerissen
vor=fleck(stoff('velour_velvet',1.6,(.55,.10,.08),.45,sat=.7),1.0,(.4,.38,.36),(1.2,1.1,1.0)); gst=glatt('stange',(.10,.07,.03),.4,.8)
def vorhang(x,y,d,b_,h_,ab=0,zug=.35):
    def f(): rohr([(-b_*.6,0,5.05-ab),(b_*.6,0,5.05)],.045,gst); tuch(((-b_/2,-.05,5.02-ab),(b_/2,-.05,5.02),(b_/2-zug,-.12,5.02-h_),(-b_/2+zug*.3,-.10,5.02-h_*.93)),vor,R,40,46,.10,.03,5.2)
    gruppe(f,x,y,0,d)
vorhang(-10.0,6.65,.24,1.5,4.6); vorhang(-6.25,7.35,.1,1.3,4.7,.0,.5); vorhang(-.95,7.6,0,1.2,3.3,.9,.7); vorhang(4.4,7.6,0,1.3,4.5); vorhang(14.6,5.9,-.3,1.4,4.4)
liegt=tuch(((-4.6,5.35,.06),(-3.4,5.75,.05),(-3.1,4.9,.04),(-4.5,4.7,.05)),vor,R,40,40,.16,-.10,3.0)
# Wappenschild und Hellebarde der eingeschlafenen Wache
stell('kite_shield',-4.75,6.75,.0,1.0,.1,None,(-.28,0)); stell('antique_estoc',6.25,6.7,.0,1.05,0,None,(-.2,.12))

# Zerschlissener Festläufer, schräg durch den Saal zur Tafel, von Motten zerfressen
lf=fleck(stoff('velour_velvet',1.4,(.27,.045,.05),.42,sat=.7),1.6,(.35,.32,.34),(1.25,1.1,1.0)); bo=fleck(glatt('borte',(.34,.22,.08),.5,.6),2,(.4,.4,.4),(1.1,1,1)); LA=lambda u,v:(-15+22.5*u+.35*math.sin(u*9)-v*.55,-6.2+10.6*u**1.15+v*.95+.12*math.sin(u*17))
falte=lambda x,y: sum(h_*math.exp(-((x-x0-k_*y)/b_)**2) for x0,k_,h_,b_ in ((-7.2,.5,.20,.24),(-6.3,.3,.12,.2),(.9,.6,.17,.22),(4.6,-.4,.15,.25)))
nx,ny=420,60; V=[]; Q=[]
for j in range(ny):
    for i in range(nx): x,y=LA(i/(nx-1),(j/(ny-1)-.5)*3.6); V.append((x,y,H(x,y)+.035+.05*max(0,n2(x,y,1.1,31))**2+falte(x,y)+.02*n2(x,y,2.5,32)))
for j in range(ny-1):
    for i in range(nx-1):
        x,y,_=V[j*nx+i]; rand=min(j,ny-2-j)/ny
        if n2(x,y,1.3,41)+.55*n2(x,y,4,42)>.80 or rand<.03+.035*max(0,n2(x,y,2.2,43)): continue
        Q.append((j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i))
netz('laeufer',V,Q,lf,True)
for v in (-1.52,-1.36,1.36,1.52):
    P=[]
    for i in range(300):
        x,y=LA(i/299,v)
        if n2(x,y,1.3,41)>.42 or R.random()<.01: len(P)>2 and rohr(P,.022,bo,1); P=[]
        else: P.append((x,y,H(x,y)+.06+.05*max(0,n2(x,y,1.1,31))**2+falte(x,y)))
    len(P)>2 and rohr(P,.022,bo,1)
# Der Dornenstamm: ein Ursprung, dicke verdrehte Äste, die sich verzweigen und der Wand entlang zur Tafel greifen
dorn=fleck(stoff('pine_bark',1.2,(.62,.55,.50),.42,sat=.4),1.4,(.5,.5,.45),(1.2,1.1,1)); spitz=glatt('spitz',(.10,.05,.03),.4); lb=blattstoff('dornlaub',(.030,.055,.018),(.10,.060,.020)); rb=blattstoff('rosen',(.26,.008,.014),(.13,.004,.010),.5)
blaetterliste=[]; rosen=[]
def ast(p,a,e,r,n_,t,ziel=None):
    P=[p]; rr=[r]; dr=R.uniform(-.25,.25)
    for i in range(n_):
        l=.34 if t<2 else .24; q0=P[-1]
        if ziel: a+=max(-.3,min(.3,(math.atan2(ziel[1]-q0[2],ziel[0]-q0[0])-a+math.pi)%math.tau-math.pi))*.35
        a+=R.gauss(0,.20)+dr*.25; x,y,z=q0[0]+l*math.cos(a),q0[1]+e*l*.4+R.gauss(0,.05),q0[2]+l*math.sin(a)
        ymax=(7.35 if x<11 else 6.6 if x<13 else 6.1)-r; y=min(ymax,max(4.75,y)); zmin=H(x,y)+r*.6
        if z<zmin: z=zmin; a=abs(a) if math.cos(a)>0 else math.pi-abs(math.pi-a)*1
        P.append((x,y,z)); rr.append(r*(1-.72*(i+1)/n_))
        if t<3 and i>2 and R.random()<(.34 if t<2 else .18): ast((x,y,z),a+R.choice((-1,1))*R.uniform(.5,1.1),R.uniform(-.6,.4),rr[-1]*.62,int(n_*R.uniform(.35,.6)),t+1)
        if t>=1:
            for _ in range(2): blaetterliste.append(((x+R.gauss(0,.10),y-.08+R.gauss(0,.06),z+R.gauss(0,.10)),(R.gauss(0,.5),-1,R.gauss(.3,.5)))) if R.random()<.55 else None
    if r>.10:
        rohr(P,rr,dorn,4)
        for i in range(1,len(P)-1):
            for _ in range(2): w=R.random()*6.28; k=rr[i]; rohr([(P[i][0]+k*.8*math.cos(w),P[i][1]-k*.6*abs(math.sin(w)),P[i][2]+k*.8*math.sin(w)),(P[i][0]+(k+.20)*math.cos(w),P[i][1]-(k+.10)*abs(math.sin(w)),P[i][2]+(k+.20)*math.sin(w))],[.045,.003],spitz,2)
    else: ranke(P,r,dorn,spitz,R)
    if t>=1 and R.random()<.6: rosen.append(P[-1])
for r,a,ziel,n_ in ((.42,2.2,(6.6,3.4),15),(.34,1.5,(8.2,6.2),15),(.30,2.7,(3.4,.35),18),(.36,.9,(13.0,4.6),15),(.24,.3,(14.8,.8),14),(.20,2.95,(5.6,.2),14),(.22,2.4,(5.2,5.0),20),(.18,1.9,(9.6,6.4),18),(.20,.7,(14.6,3.2),18),(.16,2.8,(2.0,.25),24),(.14,.1,(15,.3),18)): ast((BX+R.gauss(0,.35),BY+R.gauss(0,.2),-.2),a,.15,r,n_,0,ziel)
for x0,a,zl in ((-14.8,1.2,(-11.2,4.6)),(-5.4,1.7,(-6.0,4.4)),(-11.3,1.9,(-12.6,3.6))): ast((x0,6.0 if x0<-10 else 6.9,-.1),a,.1,.12,16,1,zl)
def bluete(x,y,z,r):
    B=[]
    for k in range(4):
        for i in range(6): w=i*1.047+k*.5; rk=r*(1-.22*k); B.append(((x+rk*.62*math.cos(w),y-.05-.04*k,z+rk*.62*math.sin(w)+.02),(math.cos(w)*(1.1-.25*k),-.8-.4*k,math.sin(w)*(1.1-.25*k)+.2)))
    blaetter(B,rb,R,(r*.85,r*1.2),False)
for x,y,z in rosen[:46]: bluete(x,y-.05,z,R.uniform(.10,.17))
blaetter(blaetterliste,lb,R,(.08,.17)); schutt(BX,BY-.7,H(BX,BY)-.05,2.1,60,E,R,(.08,.40)); schutt(BX-.4,7.0,.1,1.3,26,E,R,(.12,.45))
blaetter([((x,y,H(x,y)+.03),(R.gauss(0,.35),R.gauss(0,.35),1)) for x,y,p in nest(R,420,(-14,14,-7,6),lambda x,y:.12+.9*math.exp(-((x-7)/4)**2-((y-3.8)/1.6)**2),.7,12)],rb,R,(.05,.10),False)
blaetter([((x,y,H(x,y)+.03),(R.gauss(0,.4),R.gauss(0,.4),1)) for x,y,p in nest(R,620,(-14.5,14.5,-7.5,6.6),lambda x,y:.15+.8*ss(4,5.5,y),.7,22)],blattstoff('welk',(.12,.07,.025),(.06,.035,.015),.6),R,(.07,.15),False)
setz('stone_fire_pit',-10.2,2.6,0,1.05); sitz((-8.2,5.6),(9.6,5.6),(6.6,4.9),(-1.7,4.9),(-12.9,4.8))
schwarz=glatt('schwarz',(.012,.006,.004),.9)
for i,(x,y,k) in enumerate(((-12.4,11.5,.62),(-7.0,12.5,.7),(4.2,12.0,.66),(9.4,11.4,.62),(14.6,12.6,.7))): gruppe(lambda:baum(80+i,0,0,k,schwarz,9,.34,1.2,R.uniform(-.3,.3)),x,y,-3.4)
X=vier(M=0,F=0); m=X['M'][0][0]; so=(5.5,19,8.6); m.data.energy=5.0; m.data.color=(1,.42,.14); m.data.angle=.03; m.rotation_euler=(Vector((0,0,0))-Vector(so)).to_track_quat('-Z','Y').to_euler()
S_=X['S'][0][0]; S_.data.energy=16; S_.data.color=(1,.80,.62); S_.data.angle=.02; S_.rotation_euler=(Vector((0,0,0))-Vector((-5,19,10))).to_track_quat('-Z','Y').to_euler()
nt=s.world.node_tree; lp=nt.nodes.new('ShaderNodeLightPath'); bg=nt.nodes['Background']; mu=nt.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY_ADD'; mu.inputs[1].default_value=.94; mu.inputs[2].default_value=.06; va=nt.nodes.new('ShaderNodeMath'); va.operation='MULTIPLY'; nt.links.new(lp.outputs['Is Camera Ray'],mu.inputs[0]); nt.links.new(mu.outputs[0],va.inputs[0]); nt.links.new(va.outputs[0],bg.inputs[1])
tc=nt.nodes.new('ShaderNodeTexCoord'); se=nt.nodes.new('ShaderNodeSeparateXYZ'); ra=nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Window'],se.inputs[0]); nt.links.new(se.outputs[1],ra.inputs[0]); e=ra.color_ramp.elements; e[0].position=.74; e[0].color=(1.5,.62,.22,1); e[1].position=1.; e[1].color=(.30,.10,.10,1); e_=e.new(.86); e_.color=(1.0,.34,.09,1)
mz=nt.nodes.new('ShaderNodeMix'); mz.data_type='RGBA'; mz.blend_type='MULTIPLY'; mz.inputs[0].default_value=1; kal=nt.nodes.new('ShaderNodeMix'); kal.data_type='RGBA'; kal.inputs[6].default_value=(1.0,1.35,2.6,1); nt.links.new(lp.outputs['Is Camera Ray'],kal.inputs[0]); nt.links.new(ra.outputs[0],kal.inputs[7]); nt.links.new(kal.outputs[2],mz.inputs[6]); # sehen: Abendhimmel, auf die Dinge fällt die blaue Stunde
nt.links.new(mz.outputs[2],bg.inputs[0])
import lib
def him(f,k): mz.inputs[7].default_value=(*f,1); va.inputs[1].default_value=k
lib.himmel=him
rechnen('schlaf',{'M':(X['M'][0],(1,.92,.85),.55),'F':([],(0,0,0),0),'S':(X['S'][0],(1.3,1.8,2.6),1.1)},q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
