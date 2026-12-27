import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *; import haus
# Das geduckte Dorf: Er ist schon durchgegangen. Eine Spur aus Stiefelabdrücken, jeder so lang wie ein Karren, kommt vom Kirchturm herunter und drückt das Pflaster ein. Ein Dach liegt zertreten in der Gasse, dem Haus rechts fehlt die ganze Stirnwand. Nur hinter einem Fenster hat jemand vergessen, das Licht zu löschen.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(41)
G_=Weg([(-16,-6.5),(-9,-3.4),(-3.4,-1),(-.2,2.4),(.2,6.0),(-1.6,9.6),(-3.6,13),(-4.4,22)]) # die Gasse
TR=[(-7.2,-4.6,.72),(1.5,-2.5,1.0),(-1.5,2.9,1.35),(.9,7.6,1.75)] # Stiefelabdrücke: Ort, Richtung
def tritt(x,y):
    """Eingedrückte Sohle mit Absatz, 1 ganz unten."""
    t=0
    for a,b,w in TR:
        c,s_=math.cos(w),math.sin(w); p=(x-a)*c+(y-b)*s_; k=-(x-a)*s_+(y-b)*c
        if abs(p)<2.2 and abs(k)<1.2:
            e=max(ss(1,.72,((p-.45)/1.15)**2+(k/.60)**2),ss(1,.72,((p+1.15)/.50)**4+(k/.50)**4)); t=max(t,e)
    return t
def hoch(x,y): h=.10*n2(x,y,.28,3)+.03*n2(x,y,1.0,4)+.5*ss(8,15,abs(x))*ss(3,8,y)+max(0,y-9)*.12; return h-.05*math.exp(-(G_.d(x,y)/.5)**2)-.20*tritt(x,y)
mat=zwei((('brown_mud_leaves_01',3.6),dict(ton=(.70,.76,.80),hell=.50,rau=.80,nass=.20,objekt=False,sat=.4)),(('brown_mud_03',3.2),dict(ton=(.66,.72,.78),hell=.46,rau=.62,nass=.34,objekt=False,sat=.4))); fleck(mat,.4,(.45,.50,.55),(1.25,1.18,1.05))
g=boden(hoch,mat,(620,620)); attribut(g,lambda x,y:max(tritt(x,y),1-ss(1.5,3.6,G_.d(x,y)+.8*n2(x,y,.8,5)))); H=lambda x,y:hoch(x,y)-.05
ps=fleck(eigen(stoff('monastery_stone_floor',2.4,(.80,.86,.94),.66,.56,.14,sat=.28),.5,1.5,.06),.45,(.42,.48,.52),(1.25,1.18,1.08)); PS=brocken(ps,10,4,.80)
pflaster(PS,R,lambda x,y:hoch(x,y)-.035,G_,gr=.38,bogen=3.6,stich=.44,weg=lambda x,y:min(.97,.02+.9*ss(7.6,12.5,G_.d(x,y)+2.6*n2(x,y,.30,6)-(3 if x>0 and y<3 else 0))+.45*tritt(x,y)+.8*ss(.34,.52,n2(x,y,.55,9))),feld=(-17,17,-12,13))
for a,b,w in TR: # aufgeworfener Rand
    for i in range(46):
        t=i*math.tau/46; p,k=.0+2.0*math.cos(t),.86*math.sin(t); x,y=a+p*math.cos(w)-k*math.sin(w),b+p*math.sin(w)+k*math.cos(w)
        if R.random()<.72: block(PS,x,y,hoch(x,y)-.05,R.uniform(.22,.42),R.uniform(.2,.34),.16,R,R.random()*6,(R.gauss(0,.45),R.gauss(0,.45)))
# Häuser: grauer Bruchstein, Schiefer, dunkles Holz
haus.stoffe(); haus.PUTZ=[fleck(stoff('old_stone_wall_02',3.0,(.84,.88,.94),.66,sat=.4),.9,(.45,.50,.55),(1.12,1.08,1.0)),fleck(stoff('damaged_plaster',3.0,(.84,.88,.92),.62,sat=.35),.8,(.45,.50,.52),(1.1,1.05,1.0)),fleck(stoff('medieval_wall_02',3.0,(.84,.86,.90),.62,sat=.4),.9,(.45,.5,.52),(1.1,1.05,1.0))]
haus.ZIEGEL=fleck(stoff('roof_slates_02',2.6,(.66,.76,.92),.52,.72,.12,1.5,sat=.4),1.0,(.45,.52,.58),(1.2,1.12,1.05)); haus.BALKEN=fleck(stoff('medieval_wood',1.6,(.72,.72,.74),.24,sat=.5),1.5,(.6,.62,.64),(1.2,1.12,1.05)); haus.RAHMEN=stoff('medieval_wood',1.2,(.70,.70,.72),.32,sat=.4)
holz=fleck(stoff('medieval_wood',1.3,(.92,.88,.84),.48,sat=.55),1.2,(.5,.53,.55),(1.15,1.08,1)); moos=fleck(eigen(stoff('castle_wall_slates',2.6,(.82,.88,.96),.72,.8,.06,sat=.35),.55,1.45,.06),.7,(.45,.52,.52),(1.2,1.16,1.08)); E=brocken(moos,10,3,.76)
warm=leucht('warm',(1,.52,.17),7.5); dunkel=glatt('scheibe',(.02,.03,.045),.10); schwarz=glatt('schwarz',(.004,.005,.007),1)
def bauhaus(i,x,y,b,h,hg,t,p,d,f=lambda n:dunkel):
    ne=R.gauss(0,.03); hub=R.uniform(.05,.12)
    def krumm(v,k=i*3.7): return Vector((v.x+ne*v.z+.05*math.sin(v.z*1.1+k)+.04*n2(v.x,v.z,.5,k),v.y-.03*max(0,v.z-1.8),v.z+(.10*n2(v.x*.6,v.y*.6,.6,k)-hub*math.sin(max(0,min(1,(v.y+.4)/t))*3.14))*(1 if v.z>1.6 else .3)))
    gruppe(lambda:haus.giebel(0,0,b,h,hg,t,R,f,p),x,y,hoch(x,y-.4)-.08,d,(0,0),1,krumm)
    gruppe(lambda:kiste(.9,2.2,h+hg*.35,.66,.66,1.7,moos,R.random(),.05),x,y,hoch(x,y)-.05,d,(0,R.gauss(0,.04)))
for i,(x,y,b,h,hg,t,p,d) in enumerate(((-13.6,5.4,4.6,4.2,2.6,5.5,0,.42),(-7.6,7.6,4.6,3.6,2.5,5.5,0,.34),(-9.6,13.2,4.2,3.4,2.4,5,1,.2),(3.4,12.6,4.0,3.3,2.4,5,2,-.36),(15.6,8.6,4.4,3.8,2.6,5.5,1,-.4))): bauhaus(i,x,y,b,h,hg,t,p,d,(lambda n:warm if n=='unten' else dunkel) if i==1 else (lambda n:dunkel))
# Die Kirche oben am Ende der Gasse, klein gegen ihn
def kirche():
    k=haus.PUTZ[0]; kiste(0,0,0,2.2,2.2,6.2,k,0,.05); kiste(3.2,.5,0,5.2,2.6,2.6,k,0,.05); netz('kd',[(.6,-1.1,2.5),(6.1,-1.1,2.5),(6.1,2.1,2.5),(.6,2.1,2.5),(.6,.5,4.4),(6.1,.5,4.4)],[(0,1,5,4),(2,3,4,5),(1,2,5)],haus.ZIEGEL)
    netz('kt',[(-1.35,-1.35,6.1),(1.35,-1.35,6.1),(1.35,1.35,6.1),(-1.35,1.35,6.1),(0,0,10.6)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],haus.ZIEGEL)
    for z in (4.6,2.4): kiste(0,-1.12,z,.55,.08,1.0,schwarz,0,.02); kiste(0,-1.16,z-.12,.8,.12,.1,moos)
    for sx in (-1,1): kiste(sx*1.05,-1.05,0,.35,.35,6.0,moos,0,.04)
    for z in (3.9,6.0): kiste(0,0,z,2.45,2.45,.16,moos,0,.03)
    rohr([(0,0,10.5),(0,0,11.6)],.035,schwarz); rohr([(-.28,0,11.2),(.28,0,11.2)],.035,schwarz)
gruppe(kirche,.1,10.6,hoch(.1,10.6)-.1,.20,(0,0),.60)
# Das Haus ohne Stirnwand: Bruchstein, Stein für Stein, darin ein Loch vom Boden bis unters Dach. Dahinter ist nichts als Dunkel, dort sieht er herein (Umriss des Lochs auch in chef/menschenfresser.ts)
HX,HY,HB_=7.5,3.9,10.6
def loch(u,z):
    x=u-HB_/2; a=(abs(x)/(3.25+.30*n2(z,1,1.1,3)+.16*n2(z,1,3.1,4)))**3+(max(0,z-3.2)/(3.7+.45*n2(x,2,.9,5)))**3+(max(0,3.2-z)/(2.75+.30*n2(x,3,1.2,6)))**5; return a<1
def dachlinie(p): return min(1,.70+.55*(1-abs(p-.5)*2))
def ruine():
    mauer(Weg([(-HB_/2,0),(HB_/2,0)]),9.4,.62,E,R,hoehe=dachlinie,stein=(.40,.86),lage=.29,loch=loch)
    for sx in (-1,1): mauer(Weg([(sx*HB_/2,.3),(sx*HB_/2,5.5)]),6.4,.5,E,R,stein=(.5,.9),lage=.32)
    kiste(0,3.4,0,HB_-.4,.1,8.6,schwarz); kiste(0,1.85,-.02,HB_-.5,3.0,.24,schwarz)
    # Was vom Dach noch steht: Sparren, die ins Leere ragen, ein Rest Schiefer rechts
    for i in range(9):
        t=i/8; x=-HB_/2+HB_*t; z=9.4*dachlinie(t); l=R.uniform(.8,1.8); rohr([(x,.1,z-.3),(x+R.gauss(0,.12),-.9-l*.3,z-.35+R.gauss(0,.2))],[.10,.08],holz,2)
    for i in range(70):
        sx=R.choice((-1,1)); t=R.uniform(0,.72); x=sx*HB_/2*(1-t); z=9.4*(.70+.55*t)+.12; o=kiste(x,R.uniform(-.55,.9),z,.42,.5,.05,haus.ZIEGEL,R.gauss(0,.12),.01); o.rotation_euler=(R.gauss(.0,.1),-sx*-.72+R.gauss(0,.08),R.gauss(0,.12))
    # Zersplitterte Balken im Rand des Lochs, ein Rest Fensterrahmen
    for x,z,dx,dz in ((-3.0,4.4,1.05,-.25),(3.1,4.5,-1.3,.15),(3.0,2.2,-.7,.35),(-2.9,1.6,.65,.3),(-2.2,6.2,.45,-.8),(2.1,6.4,-.5,-.7)):
        rohr([(x-dx*.4,-.1,z),(x+dx*.5,-.25,z+dz*.5),(x+dx+R.gauss(0,.05),-.32,z+dz)],[.15,.13,.03],holz,2); rohr([(x+dx*.3,-.2,z+.05),(x+dx*.8,-.4,z+dz+.22)],[.08,.012],holz,1)
gruppe(ruine,HX,HY,hoch(HX,HY)-.05,-.05,(0,0),1)
# Schutt davor, niedrig, damit das Feld frei bleibt
for x,y,r,n in ((4.0,3.3,.9,34),(11.2,3.2,1.1,46),(7.8,3.5,1.2,30)): schutt(x,y,hoch,r,n,E,R,(.14,.48))
# Das zertretene Dach links in der Gasse
def dach():
    for sx in (-1,1):
        for i in range(6): rohr([(sx*1.7,-1.5+.6*i,.0),(sx*R.uniform(.0,.25),-1.5+.6*i+R.gauss(0,.12),R.uniform(.7,1.15)-.1*i)],[.075,.06],holz,2)
        for i in range(64): t=R.random(); o=kiste(sx*1.75*(1-t),R.uniform(-1.6,1.7),.10+.95*t*(1-.1*R.random()),.40,.44,.045,haus.ZIEGEL,0,.01); o.rotation_euler=(R.gauss(0,.12),sx*(.55+R.gauss(0,.12)),R.gauss(0,.2))
    for i in range(12): a=R.random()*6.3; rohr([(1.6*math.cos(a),1.6*math.sin(a),.05),(2.6*math.cos(a)+R.gauss(0,.3),2.4*math.sin(a),R.uniform(.05,.5))],[.06,.03],holz,1)
    for i in range(50): a=R.random()*6.3; r=R.uniform(1.5,3.0); o=kiste(r*math.cos(a),r*.8*math.sin(a),.03,.34,.4,.04,haus.ZIEGEL,R.random()*6,.01); o.rotation_euler=(R.gauss(0,.25),R.gauss(0,.25),R.random()*6)
gruppe(dach,-11.2,3.4,hoch(-11.2,3.4)-.05,.7,(0,.06))
# Kleines: umgestürzter Karren, Fässer, Zaun, Laterne ohne Licht
gruppe(lambda:karren(holz,schwarz,R),-3.9,6.6,hoch(-3.9,6.6)+.55,2.4,(1.9,.1),.9)
for n_,x,y,k,d,ki in (('wine_barrel_01',-5.6,5.5,1.2,0,(0,0)),('wine_barrel_01',-4.9,4.9,1.15,1,(1.5,0)),('wooden_bucket_01',2.4,7.4,1.5,.4,(1.4,.3)),('wooden_crate_01',13.4,3.6,1.4,.5,(.2,.1)),('wine_barrel_01',14.4,4.4,1.25,2,(0,0))): stell(n_,x,y,hoch(x,y)-.05,k,d,None,ki)
setz('street_lamp_01',2.6,6.2,hoch(2.6,6.2)-.05,.82,.3,None,(.12,.32))
lb=blattstoff('efeu',(.026,.050,.028),(.060,.09,.036)); ast=stoff('pine_bark',1.4,(.7,.72,.78),.4,sat=.4)
for x,y,p in nest(R,90,(-16,16,-9,12),lambda x,y:(0 if G_.d(x,y)<2.6 or tritt(x,y)>0 else 1)*(ss(3.6,5.0,y)+.6*ss(-5,-7,y)),.6,9): gras(x,y,H(x,y)-.03,R.uniform(.3,.6),R)
efeu((-1.2,0),lambda a,b:None if b>5 or abs(a)>2 else ((HX-4.4+a*.35,HY-.40,hoch(HX-4.4,HY)+b),(0,-1,.1)),R,lb,ast,46,7)
for x,y,k,sd,ne_ in ((-16.6,10.6,1.05,44,.12),(10.6,13.6,1.1,12,-.10),(-.4,20.5,.85,8,.05)): o=baum(sd,x,y,k,ast,6.6,.40,.95,ne_); o.location.z=hoch(x,y)-.1
sitz((-7.6,7.4),(3.0,4.0),(12.4,3.9),(-11.2,3.4))
X=vier(M=.60,mond=(-9,7,13),wolke=(8,18,12)); X['F'][0][0].hide_render=True; X['M'][0][0].data.color=(.58,.72,1)
mk=[licht('AREA',(-1,13,6),(.52,.66,.95),420,3,(-3,16,4),name='M'),licht('AREA',(-14,2,8),(.52,.68,.95),260,2.6,(-6,7,2),name='M')]
for l_ in mk: l_.visible_glossy=False
X['M']=(X['M'][0]+mk,(.22,.34,.52),.040)
# Das eine Fenster wirft seinen Schein aufs Pflaster
v=[licht('SPOT',(-6.4,8.2,2.4),(1,.48,.15),2100,.4,(-4.2,3.4,0),name='F'),licht('POINT',(-6.2,6.3,1.6),(1,.50,.17),80,.3,name='F'),licht('POINT',(-7.9,6.5,1.7),(1,.50,.17),40,.3,name='F')]
for l_ in v: l_.visible_glossy=False
X['F']=(v,(0,0,0),0)
rechnen('dorf',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
