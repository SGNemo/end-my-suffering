import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Der Brunnengarten: Aus diesem Brunnen kam er einmal gekrochen und klopfte an die Tür dort oben. Sie haben ihm ein Bett versprochen und es vergessen. Der Garten ist zugewachsen, der Brunnen steht wieder schwarz und tief, und hinter der Tür brennt immer noch Licht.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(23)
BX,BY,BR=2.3,5.95,2.05; TX,TY=-6.9,9.75 # Brunnen (Mitte, Radius) und die Tür
W=Weg([(-23,-2.6),(-15,-1.8),(-9.8,.1),(-7.5,2.8),(-7.1,5.5),(-6.9,9.5)]) # Weg vom Tor herauf zur Tür
Q=Weg([(-9,.2),(-4,.9),(-.5,2.6),(1.6,3.9)]) # Abzweig zum Brunnen
def hoch(x,y):
    h=.09*n2(x,y,.28,3)+.03*n2(x,y,1.1,4)+.55*ss(7.5,14,abs(x))*ss(2,7,y)+max(0,y-12)*.10
    b=math.hypot(x-BX,y-BY); return h*(1-ss(4.2,2.8,b))-1.6*ss(BR,BR-.25,b)-.05*math.exp(-((y+.3+.8*n2(x,0,.2,4))/.9)**2)
mat=zwei((('leaves_forest_ground',3.8),dict(ton=(.66,.80,.58),hell=.62,rau=.95,nass=.10,objekt=False,sat=.7)),(('brown_mud_leaves_01',3.6),dict(ton=(.66,.70,.60),hell=.50,rau=.75,nass=.26,objekt=False,sat=.45))); fleck(mat,.4,(.45,.55,.45),(1.25,1.18,1.0))
g=boden(hoch,mat,(520,560)); nah=lambda x,y:min(W.d(x,y)-.5,Q.d(x,y)-.2,abs(math.hypot(x-BX,y-BY)-3.2)-.5); attribut(g,lambda x,y:1-ss(.6,2.4,nah(x,y)+.7*n2(x,y,.9,5))); H=lambda x,y:hoch(x,y)-.05
# Altes Pflaster in Bögen, zum Rand hin verschluckt es das Moos
ps=fleck(eigen(stoff('monastery_stone_floor',2.4,(.80,.86,.76),.74,.66,.06,sat=.30),.5,1.5,.08),.45,(.42,.52,.38),(1.25,1.2,1.1)); PS=brocken(ps,10,4,.80)
fehlt=lambda x,y:1 if math.hypot(x-BX,y-BY)<BR+.45 else min(.97,.03+.92*ss(10.4,15.5,math.hypot(x*.92,(y-.5)*1.45)+3.2*n2(x,y,.30,6))+.85*ss(.30,.50,n2(x,y,.55,9)))
pflaster(PS,R,lambda x,y:hoch(x,y)-.035,Q,gr=.40,bogen=3.8,stich=.42,weg=fehlt,feld=(-17,17,-12,9.6))
# Der Brunnen: zwei Stufen, gemauerter Schacht, breiter Rand, vorn rechts herausgebrochen
moos=fleck(eigen(stoff('mossy_brick',2.4,(.70,.80,.62),.72,sat=.5),.6,1.4,.08),.7,(.42,.56,.38),(1.2,1.2,1.05)); E=brocken(moos,10,3,.74); hell=fleck(eigen(stoff('castle_wall_slates',2.6,(.86,.88,.80),.72,.8,.04,sat=.3),.6,1.4,.06),.5,(.45,.52,.42),(1.25,1.2,1.12)); EH=brocken(hell,10,6,.80)
def ring(r,z,h,tief,E_,l,lueck=None,ruck=.02):
    n=int(math.tau*r/l)
    for i in range(n):
        a=(i+.5*(int(z*20)%2))*math.tau/n+R.gauss(0,.008)
        if lueck and lueck(a): continue
        block(E_,BX+r*math.cos(a),BY+r*math.sin(a),z+R.gauss(0,ruck*.4),tief*R.uniform(.92,1.06),math.tau*r/n*.985,h*R.uniform(.95,1.05),R,a+R.gauss(0,.025),(R.gauss(0,ruck),R.gauss(0,ruck)))
bruch=lambda k:(lambda a:abs((a-5.55+math.pi)%math.tau-math.pi)<k)
ring(BR+1.05,-.06,.20,.62,EH,.72); ring(BR+.60,.08,.22,.62,EH,.66)
for k,z in enumerate((-1.4,-1.05,-.7,-.35,0.,.28,.54)): ring(BR+.10,z,.32,.46,E,.55,bruch(.20+.09*(k-3)) if k>3 else None)
ring(BR+.14,.80,.17,.72,EH,.70,bruch(.46),.03); schutt(BX+2.55,BY-2.5,H,.9,16,EH,R,(.12,.42))
walze(BX,BY,-.80,BR+.3,.02,(lambda w:w)(wasser(-6).data.materials[0]),72)
# In der Mitte eine Säule mit einer Schale, aus der seit langem nichts mehr läuft; oben saß einmal eine goldene Kugel
walze(BX,BY,-1.2,.42,1.9,hell,12); [walze(BX,BY,z,r,h,hell,20,r2) for z,r,h,r2 in ((.55,.52,.12,None),(.67,.34,.55,.24),(1.22,.24,.20,.95),(1.42,.98,.10,None),(1.52,.28,.42,.18),(1.94,.18,.10,.30))]
halm=blattstoff('halm',(.050,.085,.035),(.13,.16,.060),.6); lb=blattstoff('efeu',(.022,.060,.026),(.060,.115,.045)); ast=stoff('pine_bark',1.4,(.64,.68,.56),.45,sat=.4); rinde=stoff('bark_brown_02',1.7,(.66,.72,.62),.55,sat=.4,relief=1.6)
for a0 in (.6,2.4,4.1): efeu((a0*.98,.0),lambda u,b_:(Vector((BX+(.99+.02*b_)*math.cos(u),BY+.99*math.sin(u),1.50-b_)),(math.cos(u),math.sin(u),.1)) if 0<b_<1.6 else None,R,lb,ast,18,4,s=(.07,.14))
for a0 in (3.3,4.35,.2): efeu((a0*2.62,.0),lambda u,b_:(Vector((BX+2.60*math.cos(u/2.62),BY+2.60*math.sin(u/2.62),b_+.1)),(math.cos(u/2.62),math.sin(u/2.62),.1)) if 0<b_<.86 else None,R,lb,ast,26,5,s=(.08,.17))
# Kreuzgang in einem Bogen um den Garten: Spitzbögen, rechts eingestürzt
st=fleck(eigen(stoff('medieval_blocks_05',2.8,(.74,.78,.70),.62,.8,.04,sat=.28),.55,1.45,.06),.42,(.42,.48,.40),(1.25,1.2,1.12)); EB=brocken(st,10,5,.76)
KG=[(-3.5,8.7),(-.4,9.2),(2.8,9.3),(6.0,9.0),(8.9,8.1),(11.5,6.6),(13.7,4.5),(15.2,1.9)]; HO=[1.9,1.9,1.9,1.9,1.2,1.9,1.9,.9]
def saeule(h):
    kiste(0,0,-.3,1.05,1.05,.62,st,0,.05); kiste(0,0,.32,.88,.88,.20,st,0,.05); z=.52
    for a in range(4): walze(.25*math.cos(a*math.pi/2+.785),.25*math.sin(a*math.pi/2+.785),.5,.17,h-.5,st,10)
    walze(0,0,.5,.27,h-.5,st,12)
    if h>1.5: walze(0,0,h,.34,.22,st,14,.52); kiste(0,0,h+.2,1.0,1.0,.20,st,0,.04)
for (x,y),h in zip(KG,HO): gruppe(lambda:saeule(h),x,y,H(x,y),R.random()*.3,(R.gauss(0,.014),R.gauss(0,.014)))
def spitz(a,b,von=0,bis=1):
    ax,ay=a; bx,by=b; l=math.hypot(bx-ax,by-ay); d=math.atan2(by-ay,bx-ax); r=l*.72; n=13; z0=max(H(ax,ay),H(bx,by))+2.25
    for sx in (0,1):
        w1=math.acos((r-l/2)/r)
        for i in range(n):
            t=(i+.5)/n; u=t/2 if sx==0 else 1-t/2
            if not von<=u<=bis: continue
            w=w1*t; X=r-r*math.cos(w) if sx==0 else l-r+r*math.cos(w); Z=r*math.sin(w); block(EB,ax+(X)*math.cos(d),ay+X*math.sin(d),z0+Z-.18,.46,.72*R.uniform(.92,1.08),r*w1/n*1.05,R,d,(0,(w if sx==0 else -w)))
    for k in range(9): # Mauer über dem Bogen
        u=0
        while u<l:
            m=R.uniform(.4,.8); X=u+m/2; u+=m; t=X/l; e=(math.sqrt(max(0,r*r-(r-X)**2)) if X<l/2 else math.sqrt(max(0,r*r-(r-l+X)**2)))+.20; z=k*.36
            if z<e or not von<=t<=bis or z>2.9+.9*n2(ax+X,ay,.6,3): continue
            block(EB,ax+X*math.cos(d),ay+X*math.sin(d),z0+z,m*.98,.62*R.uniform(.92,1.08),.37,R,d+R.gauss(0,.02),(R.gauss(0,.02),R.gauss(0,.02)))
for i,(v,b) in enumerate(((0,1),(0,1),(0,1),(0,.34),(.78,1),(0,1),(0,.4))): v<b and spitz(KG[i],KG[i+1],v,b)
schutt(8.3,7.5,H,1.6,64,EB,R,(.14,.60)); schutt(14.0,2.2,H,1.3,30,EB,R,(.12,.5)); schutt(-13.8,-4.8,H,1.3,24,EB,R,(.12,.55)); schutt(13.4,-5.6,H,1.2,20,EB,R,(.12,.5)); schutt(5.2,8.3,H,.9,14,EB,R,(.1,.4))
for i,(a,b) in enumerate(((0,1),(1,2),(2,3),(5,6))):
    (ax,ay),(bx,by)=KG[a],KG[b]; d=math.atan2(by-ay,bx-ax); no=(math.sin(d),-math.cos(d),0)
    for u0 in (0,1): efeu((0,.3),lambda u,b_:(Vector((ax+(bx-ax)*u0+math.cos(d)*u+no[0]*.50,ay+(by-ay)*u0+math.sin(d)*u+no[1]*.50,b_+H(ax,ay))),no) if abs(u)<.42+.9*ss(2.1,3.2,b_) and 0<b_<4.6 else None,R,lb,ast,46,6,s=(.09,.19))
# Das Schloss dahinter: Treppe, Mauer und die eine Tür, die einen Spalt offen steht
PW=Weg([(-19,5.6),(-15,8.0),(-10,9.6),(-6,9.95),(-3.2,9.9)]); tb=1.02; loch=lambda m,z:abs(m-PW.u(TX,TY+.1))<1.12 and z<3.0-.95*(abs(m-PW.u(TX,TY+.1))/1.12)**2; mauer(PW,6.5,.9,EB,R,z=lambda x,y:.55,lage=.42,stein=(.6,1.2),deck=False,loch=loch)
dun=glatt('dunkel',(.006,.007,.006),1); netz('hinter',[(-20,7,0),(-3.4,11.6,0),(-3.4,11.6,9),(-20,7,9)],[(0,1,2,3)],dun)
for k in range(4): kiste(TX+R.gauss(0,.02),7.75+.44*k,hoch(TX,8)-.25,3.7-.24*k,.52+(.9 if k==3 else 0),.40+.17*k,st,R.gauss(0,.01),.03)
gl=leucht('tuer',(1,.50,.16),3.4); netz('schein',[(TX-1.2,10.7,.5),(TX+1.2,10.75,.5),(TX+1.2,10.75,4.2),(TX-1.2,10.7,4.2)],[(0,1,2,3)],gl)
holz=fleck(stoff('medieval_wood',1.3,(.72,.62,.48),.5,.6,.1,sat=.6),1,(.5,.5,.45),(1.2,1.1,1)); 
def fluegel():
    for k in range(4): kiste(.14+.27*k,0,0,.265,.09,2.35+.18*k,holz,0,.012)
    for z in (.4,1.2,2.0): kiste(.54,-.06,z,1.04,.05,.12,rauh(glatt('eis',(.10,.095,.09),.5,.8),14,.02,.5),0,.01)
gruppe(fluegel,TX-1.10,9.55,.62,-.12); gruppe(fluegel,TX+1.10,9.55,.62,math.pi+1.05)
FE=(-11.6,8.55); netz('fenster',[(FE[0]-.42,FE[1]-.1,2.3),(FE[0]+.42,FE[1]-.02,2.3),(FE[0]+.42,FE[1]-.02,3.3),(FE[0],FE[1]-.06,3.75),(FE[0]-.42,FE[1]-.1,3.3)],[(0,1,2,3,4)],gl); [rohr(p,.045,dun,1) for p in ([(FE[0],FE[1]-.16,2.3),(FE[0],FE[1]-.16,3.75)],[(FE[0]-.44,FE[1]-.2,2.85),(FE[0]+.44,FE[1]-.14,2.85)])]
# Bäume, verwilderte Rosenstöcke, Farn, Gras in den Fugen
baum(9,10.6,10.4,1.2,rinde,8.8,.50,1.2); baum(14,-15.4,3.6,1.0,rinde,7.5,.44,1.0)
for x,y,z,d,k in ((-12.3,3.4,.0,.35,1.5),(-10.9,4.3,.0,-.5,.9),(11.6,-5.2,.0,.9,1.3),(9.9,5.0,.0,-.25,1.1)): # umgestürzte Säulenstücke
    w=walze(0,0,0,.40,k,st,16); w.rotation_euler=(math.pi/2,R.random()*3,d); w.location=(x,y,H(x,y)+.33)
feld=lambda x,y:-13+n2(y,0,.5)<x<13 and -4.2+.9*n2(x,1,.5)<y<3.2+.9*n2(x,5,.45); brn=lambda x,y:math.hypot(x-BX,y-BY)<BR+1.4; frei=lambda x,y:0 if feld(x,y) or brn(x,y) or W.d(x,y)<1.0 and y>2 else 1
for x,y,p in nest(R,330,(-16,16,-8.8,12),lambda x,y:frei(x,y)*(.4+.6*ss(3,7,abs(x)+y*.3)),.4,9): gras(x,y,H(x,y)+.02,R.uniform(.8,1.5),R)
for x,y,p in nest(R,90,(-13,13,-4,5),lambda x,y:0 if brn(x,y) else fehlt(x,y)**2,.8,19): gras(x,y,H(x,y)-.02,R.uniform(.35,.6),R)
for x,y,p in nest(R,80,(-15,15,-8.5,11),frei,.35,4): stell('fern_02',x,y,H(x,y)+.02,R.uniform(1.0,1.8),R.random()*6,R.randrange(4),wind=True)
for i,(x,y,k) in enumerate(((-13.4,5.6,1.2),(-3.4,7.6,.8),(-9.6,7.6,.9),(5.9,8.0,.8),(12.6,3.6,1.1),(-9.6,-6.2,1.1),(10.4,-6.4,1.2))): stell('shrub_0%d'%(1+i%4),x,y,H(x,y)-.03,k,i*1.3,wind=True)
rose=blattstoff('rosen',(.62,.58,.50),(.86,.82,.72),.5); RO=[]
for x,y,h in ((-9.6,8.0,1.5),(-4.4,8.2,1.5),(10.4,6.5,1.4),(-.4,8.4,1.2),(12.6,4.9,1.3),(-13.6,4.4,1.3)):
    for i in range(7):
        a=R.random()*6.3; P=[Vector((x+R.gauss(0,.2),y+R.gauss(0,.2),H(x,y)))]; d=Vector((.35*math.cos(a),.35*math.sin(a),1))
        for k in range(12): P.append(P[-1]+d.normalized()*.17*h); d+=Vector((R.gauss(0,.12)+.05*math.cos(a),R.gauss(0,.12)+.05*math.sin(a),-.13))
        rohr([tuple(p) for p in P],[.022*(1-.6*k/12) for k in range(13)],ast,1); blaetter([(p+Vector((R.gauss(0,.08),R.gauss(0,.08),R.gauss(0,.06))),(R.gauss(0,1),R.gauss(0,1)-.5,1)) for p in P[2:] for _ in range(6)],lb,R,(.06,.12)); RO+=[(p+Vector((R.gauss(0,.04),-.03,.03)),(R.gauss(0,.5),-1,.7)) for p in P[5:] if R.random()<.30 for _ in range(7)]
blaetter([(p+Vector((R.gauss(0,.035),R.gauss(0,.035),R.gauss(0,.03))),n_) for p,n_ in RO],rose,R,(.05,.10)); blaetter([((x,y,H(x,y)+.07),(R.gauss(0,.2),R.gauss(0,.2),1)) for x,y,p in nest(R,420,(-14,14,-6,9),lambda x,y:0 if brn(x,y) else .6,.6,40)],lb,R,(.06,.12),False)
# Was von ihrem Versprechen übrig ist: Teller und Becher auf dem Brunnenrand
stell('brass_goblets',BX-1.50,BY-1.55,.99,1.6,.4,0); stell('brass_goblets',BX-1.08,BY-1.86,.99,1.6,2.1,1)
sitz((BX+1.9,BY-1.05),(8.9,8.1),(15.2,1.9),(BX-2.15,BY+.3))
X=vier(M=.62,mond=(9,-1,13),wolke=(-7,18,12)); X['F'][0][0].hide_render=True; X['M'][0][0].data.color=(.62,.86,.78); mk=[licht('AREA',(5.5,9.0,3.3),(.55,.88,.74),330,2.2,(2.0,5.6,.8),name='M'),licht('AREA',(-13,4,7),(.55,.80,.76),260,2.5,(-6,9,2),name='M')]
for l_ in mk: l_.visible_glossy=False
X['M']=(X['M'][0]+mk,(.24,.42,.38),.045)
# Tief im Schacht glimmt es moosgrün, aus der Tür fällt ein warmer Streifen über die Treppe
v=[licht('POINT',(BX+.6,BY-1.0,-.45),(.42,1,.42),150,.5,name='F'),licht('POINT',(BX-.9,BY+.3,-.5),(.50,1,.38),130,.5,name='F'),licht('POINT',(BX,BY+1.1,.1),(.46,1,.42),60,.5,name='F'),licht('SPOT',(TX-.2,10.6,2.6),(1,.46,.14),2300,.4,(TX+1.0,4.8,.0),name='F'),licht('POINT',(TX,9.0,2.2),(1,.50,.18),46,.3,name='F'),licht('POINT',(FE[0]+.1,FE[1]-.6,3.0),(1,.50,.18),30,.2,name='F')]
for l_ in v: l_.visible_glossy=False
X['F']=(v,(0,0,0),0)
rechnen('brunnen',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
