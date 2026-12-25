import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *; import haus
# Die stille Stadt: Eine krumme Gasse kommt durchs alte Tor und fällt zum Platz hin ab. Die Häuser drängen sich an ihrer Biegung, der Markt wurde mitten im Abbau verlassen.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(12)
G_=Weg([(3.4,20),(2.6,15.5),(.4,12),(.2,9),(1.0,6),(-1.0,2.6),(-4.5,-1.0),(-8.5,-3.6),(-13,-8)]) # Gasse und Rinne in einem Zug
def hoch(x,y):
    d=G_.d(x,y); return .06*n2(x,y,.45)+.03*n2(x,y,1.4,3)-.05*math.exp(-(d/.5)**2)-.05*max(0,n2(x,y,.33,21)-.18)*2*ss(5.5,3,y)+.035*ss(3,0,d)*-1+max(0,y-6)*.10+.16*ss(4.6,5.6,y)*ss(1.8,2.3,d)
mat=zwei((('brown_mud_03',3.4),dict(ton=(.72,.80,.86),hell=.42,rau=.55,nass=.18,objekt=False,sat=.45,relief=1.0)),(('mossy_cobblestone',4.4),dict(ton=(.62,.74,.80),hell=.50,rau=.62,nass=.16,objekt=False,sat=.55,relief=1.4))); fleck(mat,.35,(.42,.48,.50),(1.25,1.18,1.08))
g=boden(hoch,mat,(620,700)); attribut(g,lambda x,y:ss(-.12,.35,n2(x,y,.4,5)+.4*n2(x,y,1.5,6)+.5*math.exp(-(G_.d(x,y)/.6)**2)-.12)); wasser(-.012,y1=5.4,rau=.03); H=lambda x,y:hoch(x,y)-.03
kopf=eigen(fleck(stoff('dark_rock',1.7,(.82,.90,1.0),2.3,.52,.16,.5,False,.35),.5,(.50,.58,.56),(1.2,1.14,1.05)),.50,1.5); KO=brocken(kopf,14,8,.62); fehlt=lambda x,y:.02+.95*ss(.22,.40,n2(x,y,.42,51)+.25*n2(x,y,1.6,52))*(1 if y<4.8 else .4)+.5*max(0,ss(6.2,7.6,y))
pflaster(KO,R,lambda x,y:hoch(x,y)+.035,G_,gr=.37,bogen=3.7,stich=.72,weg=fehlt)
haus.stoffe(); haus.PUTZ=[fleck(stoff('plastered_stone_wall',4.2,(1,.95,.85),.95,sat=.4),.9,(.42,.50,.46),(1.1,1.08,1.0)),fleck(stoff('damaged_plaster',3.0,(.80,.92,.95),.78,sat=.4),.8,(.45,.52,.5),(1.1,1.05,1.0)),fleck(stoff('red_brick_plaster_patch_02',3.4,(1,.86,.72),.62,sat=.5),.9,(.45,.5,.48),(1.1,1.05,1.0))]
haus.ZIEGEL=fleck(stoff('clay_roof_tiles_02',2.6,(.60,.68,.82),.42,.8,.10,1.6,sat=.45),1.0,(.45,.60,.50),(1.2,1.1,1.05)); haus.BALKEN=fleck(stoff('medieval_wood',1.6,(.75,.72,.70),.26,sat=.5),1.5,(.6,.62,.6),(1.2,1.1,1.0)); holz=fleck(stoff('medieval_wood',1.3,(.95,.88,.80),.55,sat=.6),1.2,(.5,.55,.5),(1.15,1.08,1)); eisen=glatt('eisen',(.02,.021,.024),.45,.8)
G=[leucht('gruen%d'%i,(.16,1,.44),k) for i,k in enumerate((1.3,.6,2.0))]; dunkel=glatt('scheibe',(.01,.015,.02),.12); f=lambda n_: R.choice(G) if R.random()<.34 else dunkel
moos=fleck(stoff('old_stone_wall_02',2.6,(.70,.80,.84),.62,sat=.4),.8,(.45,.58,.5),(1.1,1.1,1.05)); E=brocken(moos,10,3,.74); lb=blattstoff('efeu',(.026,.055,.024),(.065,.10,.032)); ast=stoff('pine_bark',1.4,(.7,.72,.78),.4,sat=.4)
Hs=((-13.2,7.0,4.2,3.6,2.4,5,1,.34),(-8.6,8.5,4.4,4.0,2.5,5.5,0,.10),(-3.9,8.3,3.9,3.5,2.3,5.5,2,.46),(5.5,8.2,3.9,3.7,2.3,5.5,0,-.42),(10.3,8.3,4.5,4.0,2.5,5.5,1,-.08),(14.6,6.3,4.0,3.5,2.4,5,2,-.46),(-2.4,13.8,4.2,3.6,2.5,5,1,.34),(6.6,14.0,4.2,3.6,2.5,5,2,-.30))
for i,(x,y,b,h,hg,t,p,d) in enumerate(Hs):
    ne=R.gauss(0,.035); hub=R.uniform(.05,.12)
    def krumm(v,ne=ne,hub=hub,k=i*3.7): return Vector((v.x+ne*v.z+.05*math.sin(v.z*1.1+k)+.04*n2(v.x,v.z,.5,k),v.y-.03*max(0,v.z-1.8),v.z+(.10*n2(v.x*.6,v.y*.6,.6,k)-hub*math.sin(max(0,min(1,(v.y+.4)/t))*3.14))*(1 if v.z>1.6 else .3)))
    gruppe(lambda:haus.giebel(0,0,b,h,hg,t,R,f,p),x,y,hoch(x,y-.4)-.06,d,(0,0),1,krumm)
    if i<6: # Schornstein, Stufen vor der Tür, Bank oder Kübel an der Wand
        def ding(): kiste(.9,2.2,h+hg*.35,.62,.62,1.9,moos,R.random(),.05); [walze(.9+dx,2.2,h+hg*.35+1.9,.13,.3,haus.SOCKEL,12) for dx in (-.14,.14)]
        gruppe(ding,x,y,hoch(x,y)-.05,d,(0,R.gauss(0,.04)))
# Torbogen der alten Mauer am Ende der Gasse
gruppe(lambda:(mauer(Weg([(-3,0),(3,0)]),5.2,1.0,E,R,stein=(.4,.8),lage=.3,loch=lambda u,z:abs(u-3)<1.1 and z<1.9 or (u-3)**2+(z-1.9)**2<1.21),[block(E,1.2*math.cos(math.pi*i/11),-.1,1.9+1.2*math.sin(math.pi*i/11)-.15,.36,1.2,.3,R,0,(0,-math.pi*i/11+math.pi/2)) for i in range(12)]),1.2,10.7,.45,-.12)
# Gehsteig: alte Steinkante folgt der Biegung
for sx in (-1,1):
    u=5.5
    while u<13.2:
        l=R.uniform(.45,.8); x,y,a=G_.punkt(u+l/2,sx*2.05); u+=l+.03
        if y>4.9: block(E,x,y,hoch(x,y)-.12,l,.34,.26,R,a+R.gauss(0,.03),(0,R.gauss(0,.03)))
# Brunnen, abseits der Mitte, mit schiefem Dach, Kette und Eimer
def brunnen():
    for k in range(3):
        for i in range(13): a=(i+.5*(k%2))*6.2832/13; block(E,1.12*math.cos(a),1.12*math.sin(a),k*.29,.56,.40,.31,R,a+math.pi/2)
    for i in range(12): a=i*6.2832/12; block(E,1.14*math.cos(a),1.14*math.sin(a),.86,.62,.50,.14,R,a+math.pi/2)
    w=walze(0,0,.35,1.0,.05,dunkel); 
    for sx in (-1,1): kiste(sx*1.12,0,.8,.17,.17,1.95,holz,0,.02); rohr([(sx*1.12,0,2.2),(sx*.6,0,2.72)],.05,holz)
    rohr([(-1.3,0,1.75),(1.35,0,1.75)],.09,holz); rohr([(1.35,0,1.75),(1.35,0,1.5),(1.6,0,1.5)],.03,eisen); haengt((.1,-.09,1.75),(.1,-.09,1.15),0,.02,ast); stell('wooden_bucket_01',.1,-.09,.62,1.5,.4)
    for sx in (-1,1):
        for r_ in range(5):
            for i in range(11): o=kiste(-1.5+i*.3+R.gauss(0,.012),sx*(.15+.21*r_),2.98-.155*r_+R.gauss(0,.01),.29,.34,.035,holz,R.gauss(0,.03),.005); o.rotation_euler.x=-sx*.63+R.gauss(0,.03)
    kiste(0,0,3.05,3.2,.16,.09,holz,0,.02)
gruppe(brunnen,3.7,6.3,hoch(3.7,6.3)-.06,-.32,(0,.025))
# Verlassener Markt: gekippter Karren, Körbe, verstreute Äpfel, Stand mit durchhängender Plane
gruppe(lambda:karren(holz,eisen,R),-3.4,5.6,hoch(-3.4,5.6),2.72,(0,.235),1.05)
apf=lambda x,y,z: stell('food_apple_01',x,y,z,1.75,R.random()*6,None,(R.random(),R.random()))
for i in range(15): apf(-3.9+R.gauss(0,.42),5.7+R.gauss(0,.22),1.02+R.random()*.12)
for i in range(16): x,y=-2.0+R.gauss(0,.9),4.4+R.gauss(0,.35); apf(x,y,hoch(x,y)-.01)
stell('wicker_basket_01',-1.9,4.8,hoch(-1.9,4.8)+.1,2.0,.6,None,(1.2,0)); stell('wicker_basket_02',-4.9,4.8,H(-4.9,4.8),1.9,.5)
plane=fleck(glatt("plane",(.16,.15,.10),.9),1.5,(.5,.55,.5),(1.1,1.1,1.05))
def stand():
    for x,y,h in ((-1.3,-.6,1.9),(1.3,-.6,1.8),(-1.3,.7,2.4),(1.3,.7,2.35)): rohr([(x,y,-.1),(x+R.gauss(0,.04),y,h)],.05,holz)
    tuch(((-1.5,.8,2.45),(1.5,.8,2.4),(1.45,-.9,1.86),(-1.45,-.9,1.98)),plane,R,30,18,.05,.10); kiste(0,-.1,.78,2.5,1.0,.06,holz,0,.01); [kiste(dx,-.1,0,.08,.8,.8,holz) for dx in (-1.1,1.1)]
    [stell('wicker_basket_01',dx,-.15,.84,1.7,R.random()) for dx in (-.75,.05)]; stell('ceramic_vase_01',.8,-.1,.84,1.5,0); [apf(-.75+R.gauss(0,.16),-.15+R.gauss(0,.12),1.0) for _ in range(9)]
neuerstoff('ceramic_vase_01',glatt('ton',(.20,.085,.045),.7)); gruppe(stand,12.6,5.1,hoch(12.6,5.1)-.02,-.32)
# Laternen, Fässer, Kisten, Holzstapel, Leiter
for x,y in ((-6.55,6.3),(8.75,6.3)): setz('street_lamp_01',x,y,hoch(x,y)-.02,.82,0 if x<0 else math.pi)
neuerstoff('wooden_crate_01',holz)
for n_,x,y,k,d,kp in (('wine_barrel_01',-12.2,5.9,1.25,0,(0,0)),('wine_barrel_01',-11.2,5.5,1.2,1,(0,0)),('wooden_crate_01',-13.6,4.9,1.5,.5,(0,0)),('wine_barrel_01',7.5,6.7,1.2,.6,(1.57,0)),('wooden_crate_01',14.6,3.7,1.4,.9,(0,0)),('wine_barrel_01',-14.5,3.2,1.25,1,(0,0)),('wooden_bucket_02',-9.6,6.6,1.5,0,(0,0)),('wine_barrel_01',6.4,6.9,1.2,0,(0,0))): stell(n_,x,y,hoch(x,y)-.03,k,d,None,kp)
def leiter(): [rohr([(sx*.24,0,0),(sx*.20,0,3.3)],.04,holz) for sx in (-1,1)]; [rohr([(-.24,0,.3+.33*i),(.24,0,.3+.33*i)],.025,holz) for i in range(9)]
gruppe(leiter,-7.4,7.2,hoch(-7.4,7.2),.1,(-.30,.05))
for k in range(4):
    for i in range(8-k): o=walze(0,0,0,.10+R.random()*.03,.75,ast,9); o.rotation_euler=(math.pi/2+R.gauss(0,.04),0,R.gauss(0,.05)); o.location=(11.2-.8+i*.215+k*.1+.02*R.random()-1.6,7.35,hoch(9.6,7.4)+.10+k*.18)
stell('stone_fire_pit',-10.2,2.6,hoch(-10.2,2.6)-.04,1.05)
# Wäsche und Girlande quer über die Gasse, Schilder an krummen Eisen
wL=glatt('waesche',(.30,.30,.27),.9); a_,b_=(-2.2,7.3,4.15),(3.9,7.5,4.35); haengt(a_,b_,.30,.014,ast)
for t,br,ho in ((.16,.7,1.0),(.31,.5,.7),(.44,.9,1.15),(.62,.45,.8),(.76,.75,.95)):
    p=Vector(a_).lerp(Vector(b_),t); z=p.z-.3*4*t*(1-t); o=tuch(((p.x-br/2,p.y,z+.02),(p.x+br/2,p.y,z),(p.x+br/2-.04,p.y-.05,z-ho),(p.x-br/2+.05,p.y-.05,z-ho)),wL,R,14,14,.05,.02,1.4); o.pass_index=1
for x,y,d,z in ((-6.35,7.7,.1,2.45),(8.0,7.9,-.1,2.5)):
    def sch(): rohr([(0,0,0),(0,-.5,.10),(0,-1.0,0)],.025,eisen); rohr([(0,0,-.35),(0,-.35,-.12),(0,-.55,.06)],.018,eisen); [rohr([(0,-.35-.4*j,.02),(0,-.35-.4*j,-.16)],.01,eisen) for j in (0,1)]; kiste(0,-.55,-.68,.05,.62,.52,holz,0,.03)
    gruppe(sch,x,y,hoch(x,y)+z,d+.7,(0,.03))
# Efeu an zwei Häusern, Unkraut in Fugen und an Mauerfüßen, Moos zieht zur Rinne
def ran(x,y,d,b,top):
    M=Matrix.Translation((x,y,hoch(x,y)-.1))@Matrix.Rotation(d,4,'Z'); return lambda u,v:(M@Vector((u,-.10-(.36 if v>1.95 else 0)+.03*n2(u,v,2),v)),M.to_3x3()@Vector((0,-1,0))) if abs(u)<b/2+.1 and 0<v<top else None
efeu((-1.7,.06),ran(-3.9,8.3,.46,3.9,3.6),R,lb,ast,48,7,s=(.09,.18)); efeu((1.8,.06),ran(10.3,8.3,-.08,4.5,3.9),R,lb,ast,44,6,s=(.09,.18)); efeu((-1.8,.06),ran(-13.2,7.0,.34,4.2,3.5),R,lb,ast,36,5,s=(.09,.18))
rand=lambda x,y: (0 if G_.d(x,y)<1.7 else 1)*(ss(5.2,6.4,y)+.25*ss(-6,-7.5,y))
for x,y,p in nest(R,130,(-15,15,-9,9),rand,.6,9): gras(x,y,H(x,y)+.01,R.uniform(.28,.6),R)
for x,y,p in nest(R,60,(-15,15,4.5,8.6),rand,.6,19): stell('nettle_plant',x,y,H(x,y),R.uniform(.6,1.2),R.random()*6,R.randrange(3),wind=True)
for x,y,p in nest(R,120,(-14,14,-8,7),lambda x,y:.25+.6*math.exp(-(G_.d(x,y)/.8)**2),.7,35): g_=.04+.12*R.random()**3; block(E,x,y,hoch(x,y)-g_*.3,g_*1.4,g_,g_*.8,R,R.random()*6)
welk=blattstoff('welk',(.10,.060,.022),(.05,.035,.016),.6); L=[((x,y,hoch(x,y)+.02),(R.gauss(0,.35),R.gauss(0,.35),1)) for x,y,p in nest(R,1100,(-14.5,14.5,-7,7.5),lambda x,y:.15+.9*math.exp(-(G_.d(x,y)/.6)**2)+.5*ss(4.4,5.4,y),.8,40)]; blaetter(L,welk,R,(.07,.15),False)
stroh=glatt('stroh',(.24,.17,.07),.8)
for i in range(420): x,y=-3.2+R.gauss(0,1.3),4.9+R.gauss(0,.5); a=R.random()*3.2; l=R.uniform(.1,.28); rohr([(x,y,hoch(x,y)+.02),(x+l*math.cos(a),y+l*math.sin(a),hoch(x,y)+.03+.05*R.random())],.007,stroh,0)
sitz((3.7,6.3),(12.6,5.6),(-13.6,4.9),(-3.0,5.5))
lampen=((-6.55,5.95,2.95),(8.75,5.95,2.95)); X=vier(M=.24,lampen=lampen,lf=(.55,1,.72),F=1,mond=(-6,9,13),wolke=(9,-8,10)); X['M'][0][0].data.color=(.45,.80,.78)
for o in (licht('POINT',(1.0,12.6,1.5),(.12,1,.42),300,.5,name='F'),licht('POINT',(2.6,16.6,1.6),(.14,1,.45),260,.5,name='F'),licht('POINT',(-10.8,6.0,2.6),(.14,1,.45),34,.5,name='F'),licht('POINT',(10.5,6.0,2.6),(.14,1,.45),34,.5,name='F')): X['F'][0].append(o)
for o in X['F'][0][1:]: o.visible_glossy=False
X['M']=(X['M'][0],(.22,.50,.5),.016)
rechnen('stadt',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
