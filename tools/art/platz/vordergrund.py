"""Unscharfer Vordergrund eines Orts: WERK=<arbeitsordner> python3 -I vordergrund.py <dieser ordner> <ort> <assets>
Schreibt platz_<ort>_v.webp, 960x1080: oben drei weiße Lichter in R (von links), G (Mond von hinten rechts), B (von oben), unten die Deckung. Große Dinge dicht vor der Kamera, nur in den Ecken und am unteren Rand, die Mitte bleibt frei."""
import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *; import cv2,OpenEXR
ort,ziel=sys.argv[2],sys.argv[3]; s=neu(960,540,20); s.render.film_transparent=True; R=random.Random(5)
def wo(px,py,y=-16): return (px-960)/69,y,1.3+((540-py)/69-y*.5446)/.8387
def da(n,px,py,k,dreh=0,teil=None,kipp=(0,0),y=-16): x,y,z=wo(px,py,y); return stell(n,x,y,z,k,dreh,teil,kipp)
def um(fn,px,py,k=1,dreh=0,kipp=(0,0),y=-16): x,y,z=wo(px,py,y); return gruppe(fn,x,y,z,dreh,kipp,k)
holz=stoff('dark_wood',1.6,sat=.4); stei=stoff('castle_wall_slates',2,hell=.45,sat=.3); eis=glatt('eis',(.10,.10,.11),.35,.7); wachs=glatt('wa',(.5,.42,.3),.5); E=brocken(stei,8,3)
def zweige(px,py,l,zahl,m,blatt=None,rechts=1):
    """Äste, die von oben ins Bild hängen."""
    for i in range(zahl):
        x,y=px+R.uniform(0,l)*rechts,py; P=[wo(x,y)]; w=R.uniform(.5,1.2)
        for k in range(9): x+=rechts*R.uniform(8,44); y+=R.uniform(8,34)*w; P.append(wo(x,y)); 
        n=len(P); rohr([Vector(p) for p in P],[.11*(1-.85*k/n)+.012 for k in range(n)],m)
        for k in range(2,n): 
            q=Vector(P[k]); d=Vector((R.gauss(0,.6),0,-R.uniform(.3,1.1))); rohr([q,q+d*.5+Vector((R.gauss(0,.1),0,0)),q+d],[.03,.02,.008],m)
            if blatt: blaetter([(tuple(q+d*R.random()+Vector((R.gauss(0,.12),-.05,R.gauss(0,.12)))),(R.gauss(0,.5),-1,R.gauss(0,.5))) for _ in range(9)],blatt,R,(.16,.34),False)
borke=stoff('pine_bark',1.4,(.7,.72,.78),.5,sat=.4)
def wald():
    um(lambda:grab(0,0,0,1.6,1.05,.26,1,stei,R),120,1120,3.0,.35,(0,.15)); da('fern_02',330,1130,6,0); da('fern_02',30,1040,5.5,2); da('fern_02',620,1190,5,1)
    P=[wo(1905,1200),wo(1880,900),wo(1915,600),wo(1890,250),wo(1950,-60)]; rohr([Vector(p) for p in P],[2.0,1.35,1.1,1.0,1.1],borke,6); da('root_cluster_01',1770,1190,2.6,1); da('fern_02',1560,1150,6.5,3); da('fern_02',1180,1200,4.5,1); zweige(-60,-30,330,6,borke); zweige(1930,120,60,3,borke,None,-1)
def dorn():
    """Dicke Dornenranken in den unteren Ecken und eine, die oben links hereinhängt."""
    V=[];F=[]; m=glatt('dv',(.16,.09,.06),.5)
    def kante(P,r):
        P=[Vector(wo(*p)) for p in P]; P=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; Q=[]
        for i in range(1,len(P)-2):
            a,b,c,d=P[i-1:i+3]
            for k in range(14): t=k/14; Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        n=len(Q); rohr(Q,[r*(1-.6*i/n) for i in range(n)],borke,4)
        for i in range(2,n-1,2):
            t=(Q[i+1]-Q[i-1]).normalized(); w=Vector((-t.z,0,t.x))*R.choice((-1,1))+Vector((0,-.3,0)); w.normalize(); rr=r*(1-.6*i/n); l=rr*R.uniform(1.6,2.8); p=Q[i]+w*rr*.8; k=len(V); s_=t*rr*.55; V.extend([tuple(p-s_),tuple(p+s_),tuple(p+Vector((0,rr*.5,0))),tuple(p+w*l+t*l*.35)]); F.extend([(k,k+1,k+3),(k+1,k+2,k+3),(k+2,k,k+3)])
    kante([(-80,760),(60,860),(150,1000),(330,1050),(470,1160)],.62); kante([(-60,1010),(110,960),(260,930),(330,1010),(300,1140)],.34); kante([(1990,640),(1880,800),(1850,950),(1690,1010),(1560,1150)],.66); kante([(1980,980),(1830,900),(1720,900),(1640,980),(1690,1120)],.36); kante([(-70,60),(90,60),(230,20),(380,-50)],.32); kante([(120,-60),(130,60),(90,160),(120,230)],.16)
    netz('dv',V,F,m); da('fern_02',560,1190,4.6,1); da('fern_02',1420,1200,4.6,3)
def birken():
    """Links ein Birkenstamm dicht vor der Kamera, darüber hängende Zweige, rechts unten eine zerbrochene Lanze mit Fahnenrest im Farn."""
    w=birkenrinde('vbirke',(.34,.32,.31)); z=glatt('vzweig',(.05,.035,.03),.6); L=blattstoff('vlaub',(.20,.13,.03),(.12,.07,.015),.6); B=[]
    rohr([wo(-30,-80),wo(10,300),wo(-14,700),wo(-60,1180)],[1.25,1.35,1.5,1.9],w,8)
    for x0,y0,x1,l in ((40,-40,210,330),(120,-50,330,240),(60,-30,130,420),(1900,-50,1760,300),(1960,-40,1840,410),(1800,-60,1640,190)):
        P=[wo(x0+(x1-x0)*min(1,k/4),y0+l*(k/8)**1.5+12*R.gauss(0,1)) for k in range(9)]; rohr(P,[.10*(1-k/10) for k in range(9)],z,2)
        for k in range(2,9):
            for _ in range(3): B.append((tuple(Vector(P[k])+Vector((R.gauss(0,.35),0,R.gauss(-.2,.35)))),(R.gauss(0,.6),-1,R.gauss(.2,.5))))
    blaetter(B,L,R,(.34,.62),False); rohr([wo(1700,1180),wo(1760,900),wo(1800,760)],[.17,.17,.16],borke,4); t=glatt('vband',(.13,.016,.02),.85); tuch([wo(1796,775),wo(1690,800),wo(1660,960),wo(1770,890)],t,R,20,14,.3,.3,2.4,lambda u:.25+.3*abs(math.sin(u*9)))
    da('fern_02',120,1200,5.0,1); da('fern_02',1640,1210,5.0,3); da('fern_02',1880,1180,4.4,0)
def brunnen():
    """Verwilderte Kletterrosen hängen von oben links herein und kriechen rechts unten über eine umgestürzte Säule, dazwischen Farn."""
    z=glatt('vrose',(.05,.07,.035),.6); L=blattstoff('vrosenblatt',(.04,.08,.03),(.05,.09,.03),.6); K=blattstoff('vbluete',(.42,.36,.32),(.24,.18,.15),.6); B=[]; C=[]
    for P0,r in (([(-60,-30),(70,60),(150,40),(240,130),(215,250)],.17),([(-70,170),(40,200),(80,330),(50,460)],.14),([(120,-60),(260,30),(390,10),(470,95)],.10),([(1990,760),(1880,850),(1790,810),(1700,900),(1690,1010)],.15),([(1990,930),(1850,960),(1740,1050),(1600,1040),(1540,1130)],.13)):
        P=[Vector(wo(*p)) for p in P0]; Q=[]
        for i in range(len(P)-1):
            for k in range(9): Q.append(P[i].lerp(P[i+1],k/9)+Vector((R.gauss(0,.05),0,.22*math.sin(k/9*math.pi)*(1 if i%2 else -1))))
        n=len(Q); rohr(Q,[r*(1-.75*i/n) for i in range(n)],z,3)
        for i in range(3,n):
            for _ in range(3): B.append((tuple(Q[i]+Vector((R.gauss(0,.26),-.1,R.gauss(-.08,.26)))),(R.gauss(0,.6),-1,R.gauss(.2,.5))))
            if i%9==5:
                m=Q[i]+Vector((R.gauss(0,.2),-.35,R.gauss(-.1,.15)))
                for a in range(11): w=a*2.4; q=.05+.026*a; C.append((tuple(m+Vector((q*math.cos(w),-.03*(11-a),q*math.sin(w)))),(math.cos(w)*.7,-1,math.sin(w)*.7)))
    blaetter(B,L,R,(.24,.44),False); blaetter(C,K,R,(.17,.26),False)
    rohr([wo(1590,1190),wo(1800,1130),wo(2010,1050)],[1.05,1.0,1.02],stei,20); da('fern_02',90,1200,5.0,1); da('fern_02',330,1220,4.2,0); da('fern_02',1470,1210,4.4,3)
def machandel():
    """Wacholderzweige mit blauen Beeren hängen oben herein, unten eine Wurzel und Gras."""
    z=glatt('vzweig',(.05,.035,.03),.6); L=blattstoff('vnadel',(.03,.06,.05),(.08,.13,.10),.6); beere=glatt('vbeere',(.05,.07,.15),.45); B=[]
    for x0,y0,x1,l in ((30,-50,230,300),(130,-60,380,210),(-20,-30,90,440),(1900,-50,1700,330),(1960,-40,1850,470),(1780,-60,1560,190)):
        P=[wo(x0+(x1-x0)*min(1,k/6),y0+l*(k/9)**1.4+9*R.gauss(0,1)) for k in range(10)]; rohr(P,[.10*(1-k/11) for k in range(10)],z,2)
        for k in range(2,10):
            for _ in range(3):
                q=Vector(P[k]); d=Vector((R.gauss(0,.7),0,R.gauss(-.25,.45))); rohr([q,q+d],[.022,.006],z,2)
                for i in range(34): u=i/34; n=Vector((R.gauss(0,1),-.3,R.gauss(0,1))).normalized(); a=q+d*u; e=a+(d.normalized()*.8+n*.7)*.17; rohr([a,e],[.030,.008],L,1)
                if R.random()<.5: kugel(*(q+d*.6+Vector((0,-.05,-.07))),.075,beere,1,10)
    def wurzel(P,r0,r1):
        P=[Vector(wo(*p)) for p in P]; P=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; Q=[]
        for i in range(1,len(P)-2):
            a,b,c,d=P[i-1:i+3]
            for k in range(8): t=k/8; Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        n=len(Q); rohr(Q,[(r0+(r1-r0)*i/n)*(1+.22*math.sin(i*.9)*R.random()) for i in range(n)],borke,7)
    wurzel([(1990,900),(1900,985),(1790,1000),(1690,1052),(1570,1060),(1450,1130)],.85,.22); wurzel([(1960,1010),(1840,1060),(1740,1130)],.8,.5); wurzel([(-40,1010),(60,1040),(170,1035),(280,1110)],.55,.2)
    da('fern_02',1620,1200,4.6,2); da('fern_02',60,1190,5.2,1); da('fern_02',300,1220,4.4,3)
def moor():
    h=glatt('halm',(.16,.17,.08),.7); k=glatt('kolben',(.10,.05,.025),.9)
    for px,py,z,g in ((40,1120,16,2.6),(230,1150,10,2.0),(1650,1130,12,2.4),(1790,1120,16,3.4),(1890,1100,18,4.2),(1440,1170,7,1.9)): um(lambda:schilf(0,0,0,R,h,k,z,(1.2,2.2)),px,py,g)
    da('tree_stump_01',560,1230,3,2); zweige(-60,-40,420,8,borke,blattstoff('weide',(.05,.07,.03),(.09,.10,.04)))
def stadt():
    da('wine_barrel_01',60,1200,4.4,.4); da('wooden_crate_01',330,1230,3,.5); um(lambda:rad(1.0,holz,eis),1770,960,3.0,.5,(.15,.2)); da('wine_barrel_01',1900,1190,5.4,1); da('wicker_basket_01',1470,1150,4.4,1); rohr([Vector(wo(-20,10)),Vector(wo(260,66)),Vector(wo(620,-30))],.03,eis)
def dach():
    def kam():
        for l in range(12):
            for i in range(5): block(E,-.8+i*.4,-.4,l*.3,.40,.4,.29,R); block(E,-.8+i*.4,.4,l*.3,.4,.4,.29,R)
        for dx in (-.45,.35): walze(dx,0,3.6,.26,.9,glatt('topf%d'%int(dx>0),(.24,.10,.05),.7),20,.21)
    um(kam,1880,1250,2.3,-.3); um(lambda:[(rohr([(i*.5,0,0),(i*.5+R.gauss(0,.04),0,1.3)],.035,eis),kugel(i*.5,0,1.36,.07,eis)) for i in range(-3,4)]+[rohr([(-1.6,0,.9),(1.6,0,.85)],.03,eis),rohr([(-1.6,0,.35),(1.6,0,.4)],.03,eis)],150,1090,2.6,.1,(0,.05)); rohr([Vector(wo(1500,-20)),Vector(wo(1700,40)),Vector(wo(1960,20))],.03,eis)
def lebkuchen():
    zu=[glatt('z%d'%i,c,.35) for i,c in enumerate(((.45,.06,.08),(.5,.45,.4)))]
    def stange():
        P=[(0,0,z*.1) for z in range(20)]+[(.45-.45*math.cos(a*.2),0,2+.45*math.sin(a*.2)) for a in range(16)]
        for i in range(len(P)-1): rohr(P[i:i+2],.13,zu[i//2%2])
    um(stange,1930,1210,2.7,3.0,(0,.10)); um(stange,40,1130,2.4,.2,(.05,.10)); um(stange,1780,1230,2.0,.3,(0,-.3)); da('fern_02',300,1150,5,2); da('fern_02',1480,1150,5.5,1); zweige(-60,-40,360,7,borke)
def schloss():
    da('brass_candleholders',40,1130,8,.4); da('ornate_mirror_01',1830,1130,5.2,-.5,None,(-.1,.14)); um(lambda:[block(E,R.gauss(0,1.2),0,R.random()*.2,.5,.5,.4,R,R.random()*3,(R.random(),R.random())) for _ in range(9)],1450,1120,1.8); t=glatt('samt',(.22,.05,.07),.95); tuch((wo(-60,-40),wo(330,-60),wo(120,330),wo(-60,520)),t,R,40,30,.35,.3,3.2)
def gang():
    da('WoodenChair_01',1800,1210,5.6,2.4); da('GothicCommode_01',90,1290,3.6,.5); da('wooden_candlestick',300,1080,5,0); t=glatt('samt',(.10,.08,.20),.95); tuch((wo(1990,-60),wo(1640,-60),wo(1860,300),wo(1990,560)),t,R,40,30,.35,.3,3.2)
def schlaf():
    d=glatt('dorn',(.12,.085,.06),.7); bl=blattstoff('rl',(.05,.07,.03),(.08,.09,.04)); ro=glatt('rose',(.45,.03,.05),.6)
    for a,b,c in (((-60,1000),(330,800),(680,1150)),((-60,760),(120,940),(420,1130)),((1980,420),(1700,820),(1430,1150)),((1980,900),(1700,760),(1300,1150)),((1990,-40),(1760,330),(1960,760)),((-60,330),(60,60),(520,-60)),((840,1130),(1080,1010),(1290,1125))):
        P=[]
        for i in range(26): t=i/25; x=(1-t)**2*a[0]+2*t*(1-t)*b[0]+t*t*c[0]; y=(1-t)**2*a[1]+2*t*(1-t)*b[1]+t*t*c[1]; P.append(tuple(np.array(wo(x,y))+np.array((n2(t*4,x*.01,1.1),0,n2(t*5,3,1.3)))*.25))
        ranke(P,.15,d,d,R,.40,.42); blaetter([((p[0]+R.gauss(0,.25),p[1]-.2,p[2]+R.gauss(0,.25)),(R.gauss(0,.5),-1,R.gauss(0,.5))) for p in P for _ in range(5)],bl,R,(.2,.42),False)
        for p in P[4::9]: [kugel(p[0]+R.gauss(0,.12),p[1]-.4+.03*k,p[2]+.1+R.gauss(0,.08),.30-.05*k,ro,.8,12) for k in range(3)]
def rosen():
    """Rosenranken voller Dornen in den unteren Ecken und oben links, links mit weißen, rechts mit roten Blüten, Schnee auf den Trieben."""
    from garten import busch,rose,rosenstoff
    t=glatt('vtrieb',(.045,.032,.030),.55); d=glatt('vdorn',(.10,.035,.035),.4); L=blattstoff('vlaub',(.030,.055,.034),(.014,.03,.02),.45); S=blattstoff('vschnee',(.50,.58,.70),(.42,.50,.62),.7); wm=rosenstoff('vw',(.15,.15,.16),(.05,.05,.05)); rm=rosenstoff('vr',(.085,.08,.08),(.02,.02,.02))
    for P,m,n in (([(-60,1000),(60,930),(190,985),(330,1075),(420,1130)],wm,2),([(-40,860),(50,900),(110,1010),(230,1100)],wm,1),([(1990,1010),(1860,925),(1720,975),(1590,1070),(1510,1130)],rm,2),([(1960,850),(1880,900),(1800,1020),(1680,1110)],rm,1),([(-40,60),(90,40),(230,-10),(330,-60)],wm,0),([(1960,120),(1850,50),(1700,20),(1560,-50)],rm,0)):
        Q=[wo(*p) for p in P]; ranke(Q,.17,t,d,R,.36,.12); B=[(Vector(Q[k]).lerp(Vector(Q[k+1]),R.random())+Vector((R.gauss(0,.16),-.12,R.gauss(0,.16))),(R.gauss(0,.4),-1,.5)) for k in range(len(Q)-1) for _ in range(6)]; blaetter(B,L,R,(.26,.44),False); blaetter([(b[0]+Vector((0,0,.08)),(0,-.6,1)) for b in B[::3]],S,R,(.22,.36),False)
        for k in range(n): rose(Vector(Q[1+k])+Vector((R.gauss(0,.1),-.35,.15)),R.uniform(.46,.60),m,R)
def winter():
    eis=glatt('eisz',(.42,.62,.78),.12,0,.5,(.25,.6,1)); schn=glatt('schn',(.10,.12,.15),.8)
    da('wine_barrel_01',1900,1330,5.0,2.4)
    da('wine_barrel_01',70,1200,5.2,.4); um(lambda:kugel(0,0,0,.78,schn,.42,20),92,958,1.25); da('wooden_bucket_01',330,1185,3.0,1)
    zweige(1990,-50,430,7,borke,None,-1); zweige(-70,-60,300,5,borke)
    for i in range(22): # Traufe voller Eiszapfen, links oben und schmal rechts
        px=-40+i*24+R.gauss(0,5) if i<15 else 1960-(i-15)*30; h=(2.1-.12*min(i,14)+.8*R.random()) if i<15 else 1.0+1.0*R.random(); x,y,z=wo(px,-20)
        P=[(x+.02*n2(j*.7,i,1.),y,z-h*j/9) for j in range(10)]; rohr(P,[max(.004,.16*(1-j/9)**.8*(.8+.3*R.random())) for j in range(10)],eis,3)
def hoehle():
    f=glatt('do',(.02,.02,.02),1)
    for px,h,r in ((20,2.9,.36),(130,1.9,.32),(240,1.2,.36),(350,.6,.32),(1890,5.2,.40),(1790,3.3,.34),(1690,2.2,.38),(1590,1.3,.34),(1500,.6,.3)): um(lambda:kerze(0,0,0,h,r,R,wachs,f),px,1110,2.2)
    for px,h in ((60,3.2),(170,2.0),(300,1.2),(1860,2.8),(1760,1.6)): x,y,z=wo(px,-40); walze(x,y,z-h,.03,h,stei,14,.42)
def theater():
    # Leere Sitzreihe unten (verdeckt den Graben vor der Rampe), Vorhang in den oberen Ecken, zwei lose Seile
    t=glatt('samt',(.06,.17,.17),.95); g=glatt('messing',(.42,.30,.12),.4,.8)
    def sitz(w,h):
        P=[(-w,0,0)]+[(-w*math.cos(a*math.pi/12),0,h+.42*math.sin(a*math.pi/12)) for a in range(13)]+[(w,0,0)]
        for i in range(len(P)-1): rohr([P[i],P[i+1]],.075,g)
        for k in range(9): x=-w+w*.11+k*w*.2225; rohr([(x,.05,-.6),(x,.05,h+.34*math.sqrt(max(0,1-(x/w)**2)))],w*.135,t)
    for i in range(11):
        px=-30+i*198+R.uniform(-8,8); fehlt=i in (4,)
        if not fehlt: um(lambda:sitz(1.18,.42),px,1052+R.uniform(-5,7),1,R.gauss(0,.03),(0,R.gauss(0,.05) if i!=7 else .24))
    block(E,0,-15.4,wo(960,1108)[2]-1.7,44,.5,2.4,R)
    tuch((wo(-60,-60),wo(330,-60),wo(70,250),wo(-60,600)),t,R,40,30,.4,.35,3.2); tuch((wo(1990,-60),wo(1600,-60),wo(1850,230),wo(1990,520)),t,R,40,30,.4,.35,3.2)
    for px,py in ((452,150),(1480,96)): rohr([Vector(wo(px,-60)),Vector(wo(px+6,py))],.04,holz); x,y,z=wo(px+6,py+26); kugel(x,y,z,.30,stoff('burlap' if False else 'dark_wood',.8,sat=.2),1.25)
def teich():
    h=glatt('halm',(.10,.17,.12),.7); k=glatt('kolben',(.10,.05,.025),.9); bl=blattstoff('weide',(.05,.10,.07),(.10,.15,.09)); rost=glatt('rost',(.22,.10,.05),.7,.5)
    for px,py,z,g in ((40,1130,14,2.8),(210,1170,9,2.0),(1780,1140,15,3.2),(1890,1110,18,4.4),(1600,1190,8,1.9)): um(lambda:schilf(0,0,0,R,h,k,z,(1.2,2.2)),px,py,g)
    V=[];F=[] # Weidenruten hängen oben in die Ecken
    for i in range(46):
        links=i%5<3; px=(-60+430*R.random()**1.5) if links else (1985-330*R.random()**1.5); lang=(520*(1-px/520) if links else 420*(1-(1985-px)/460))*R.uniform(.45,1)+40; a,b=Vector(wo(px,-70)),Vector(wo(px+R.uniform(-30,30),lang)); n=max(4,int((b-a).length/.30))
        for j in range(n):
            p=a.lerp(b,j/n)+Vector((.10*math.sin(j*.5+i),0,0))
            for sx in (-1,1): l=R.uniform(.34,.55); e=Vector((sx*R.uniform(.25,.5),0,-.85)).normalized()*l; q=Vector((-e.z,0,e.x)).normalized()*l*.10; m=len(V); V+=[tuple(p),tuple(p+e*.45+q),tuple(p+e),tuple(p+e*.45-q)]; F.append((m,m+1,m+2,m+3))
    o=netz('ruten',V,F,bl); o.data.attributes.new('zufall','FLOAT','POINT').data.foreach_set('value',[(i//4*7%10)/10 for i in range(len(V))])
    a,b=Vector(wo(1700,-60)),Vector(wo(1716,150)); n=int((b-a).length/.40)
    for i in range(n):
        p=a.lerp(b,(i+.5)/n); t=np.linspace(0,math.tau,15)[:-1]; rohr([tuple(p+Vector((.14*math.sin(v)*(1 if i%2 else .25),-.12*math.sin(v)*(0 if i%2 else 1),.29*math.cos(v)))) for v in t],.045,rost,2,True)
    rohr([tuple(b+Vector((x*1.1,0,z*1.1))) for x,z in ((0,.05),(0,-.45),(.03,-.80),(.20,-1.04),(.46,-1.02),(.60,-.80),(.58,-.55))],[.09,.09,.10,.10,.08,.06,.008],rost,3)
def hoelle():
    def ket(px,y0,y1,k=1):
        a,b=Vector(wo(px,y0)),Vector(wo(px+R.uniform(-30,30),y1)); n=int((b-a).length/(.42*k))
        for i in range(n):
            p=a.lerp(b,(i+.5)/n); t=np.linspace(0,math.tau,15)[:-1]; rohr([tuple(p+Vector((.15*k*math.sin(v)*(1 if i%2 else .25),-.13*k*math.sin(v)*(0 if i%2 else 1),.31*k*math.cos(v)))) for v in t],.05*k,eis,2,True)
    ket(70,-60,470); ket(190,-60,250,.8); ket(1850,-60,380); ket(1735,-60,170,.8)
    def boecke(): [rohr([(x,0,0),(x*1.05,0,1.0),(x*.8,0,1.9),(x*1.1,0,2.4)],[.12,.10,.08,.02],eis) for x in (-.5,0,.5)]; rohr([(-.7,0,.75),(.7,0,.75)],.09,eis)
    um(boecke,1880,1130,2.6,.2,(0,-.12)); um(lambda:[block(E,R.gauss(0,1.3),0,R.random()*.25,.6,.5,.42,R,R.random()*3,(R.random(),R.random())) for _ in range(11)],70,1130,2.4); um(lambda:[block(E,R.gauss(0,.9),0,R.random()*.15,.5,.5,.36,R,R.random()*3,(R.random(),R.random())) for _ in range(7)],1560,1150,1.9)
def hohlweg():
    # Eine Buchenwurzel greift links ins Bild, rechts lehnt ein altes Kutschenrad am Stamm, oben hängen kahle Äste
    def wur(px,py,w,l,d):
        P=[]; a=w; x,y=px,py
        for k in range(12): P.append(Vector(wo(x,y))); a+=R.gauss(0,.16); x+=l/12*math.cos(a); y+=l/12*math.sin(a)
        rohr(P,[d*(1-.8*k/12) for k in range(12)],borke,4)
    rohr([Vector(wo(*p)) for p in ((-70,1160),(-40,860),(-75,560),(-50,250),(-90,-60))],[2.1,1.35,1.1,1.0,1.1],borke,6)
    for w,l,d in ((.55,430,.34),(.30,360,.26),(.85,330,.30),(.12,250,.20)): wur(-20,960,w,l,d)
    um(lambda:rad(1.0,holz,eis,12),1800,985,3.0,.45,(.16,.12)); da('fern_02',330,1165,5.0,0); da('fern_02',1560,1150,5.5,3); da('fern_02',1900,1140,5.5,1); zweige(-60,-40,440,8,borke); zweige(1980,-50,400,7,borke,None,-1)
def thronsaal():
    # Riesenkerzen links, Stein mit Strichliste rechts, oben Fetzen vom Banner
    wx=glatt('wx',(.46,.36,.22),.5); do=glatt('do',(.02,.02,.02),.9); kr=glatt('kr',(.55,.45,.30),.8); t=glatt('ban',(.02,.09,.06),.9)
    for px,py,h,r in ((70,1240,4.6,.95),(255,1250,2.7,.72),(-20,1230,6.6,.7)):
        x,y,z=wo(px,py); kerze(x,y,z,h,r,R,wx,do,do)
    def klotz():
        block(E,0,0,0,3.4,1.6,3.0,R,.1,(0,.05)); block(E,1.6,.2,0,2.2,1.6,4.2,R,-.1,(0,-.03)); block(E,-1.9,-.1,0,1.3,1.2,1.1,R,.5)
        for g in range(2):
            for j in range(4): rohr([(-1.05+g*1.15+j*.20+R.gauss(0,.02),-1.02,1.0),(-1.0+g*1.15+j*.20,-1.06,1.5),(-.98+g*1.15+j*.20+R.gauss(0,.03),-1.02,2.05)],[.012,.045,.012],kr,1)
            rohr([(-1.2+g*1.15,-1.05,1.25),(-.62+g*1.15,-1.09,1.55),(-.18+g*1.15,-1.05,1.85)],[.012,.045,.012],kr,1)
    um(klotz,1800,1200,1.25)
    for j in range(5): a=1560+j*82; l=R.uniform(130,360)*(1 if j>1 else .5); tuch((wo(a,-70),wo(a+74,-70),wo(a+60+R.gauss(0,14),l),wo(a+18+R.gauss(0,14),l*R.uniform(.86,1.05))),t,R,8,24,.10,.0,1.4)
def speicher():
    # Bauklötze und ein gestürzter Nussknacker dicht vor der Kamera, oben Sparren mit einem Strick
    lk=glatt('lk',(.16,.10,.06),.45); rt=glatt('rt',(.18,.05,.04),.42); bl=glatt('bl',(.06,.09,.15),.42); sw=glatt('sw',(.02,.02,.025),.25); gd=glatt('gd',(.40,.30,.12),.35,.7); hv=glatt('hv',(.46,.34,.24),.5)
    def kl(m,a=1.5): kiste(0,0,0,a,a,a,m,0,a*.06); kiste(0,-a*.5,a*.16,a*.66,.03,a*.66,lk,0,.01)
    def kopf(): walze(0,0,0,.62,1.1,hv,28); walze(0,0,.95,.74,.16,sw,28); walze(0,0,1.05,.60,1.15,sw,28); walze(0,0,1.02,.63,.10,gd,28); kiste(0,-.56,.30,.62,.22,.16,sw,0,.03); kiste(0,-.60,.46,.40,.20,.13,glatt('zahn',(.7,.66,.56),.4),0,.02); walze(0,-.72,.60,.10,.22,hv,12); [kugel(x,-.60,.80,.07,sw) for x in (-.22,.22)]
    um(lambda:kl(bl,1.7),70,1130,1,.35,(.05,.06)); um(lambda:kl(rt,1.25),330,1168,1,-.5,(0,.12)); um(lambda:kl(lk,1.1),105,925,1,.9,(.04,-.05))
    um(kopf,1810,1100,1.35,.35,(.10,1.05)); um(lambda:kl(rt,1.3),1560,1165,1,.4,(.08,0))
    for px,py,qx,qy,r in ((-60,250,520,-90,.42),(1990,330,1500,-90,.40)): p=Vector(wo(px,py)); q=Vector(wo(qx,qy)); rohr([p.lerp(q,i/7)+Vector((R.gauss(0,.05),0,R.gauss(0,.05))) for i in range(8)],r,holz)
    x0,z0=wo(1700,-60)[0],wo(1700,-60)[2]; rohr([Vector((x0+.10*math.sin(i*.6),wo(1700,0)[1],z0-i*.28)) for i in range(11)],.05,holz)
def kueste():
    # Bug eines Kahns links unten, ein nasses Netz mit Korken oben rechts, Pfahl mit Tau rechts unten
    hz=glatt('khz',(.15,.12,.09),.55); ta=glatt('kta',(.26,.21,.14),.9); ko=glatt('kko',(.34,.20,.10),.85); ga=glatt('kga',(.24,.21,.15),.9)
    um(lambda:boot(hz,hz,R,3.6,1.4,.8),60,1120,2.5,.75,(.25,-.28))
    um(lambda:walze(0,0,-2,.42,3.4,hz,18),1850,1080,1.35,0,(.05,.08))
    for h in range(4): x,y,z=wo(1846,905+h*30); rohr([(x+.62*math.cos(a*.5),y+.62*math.sin(a*.5),z+.03*a+R.gauss(0,.015)) for a in range(14)],.11,ta,2)
    def nk(px0,px1,h,s):
        n,m=9,6; P=lambda i,j:Vector(wo(px0+(px1-px0)*i/n,-40+h*(j/m)*(.55+.45*math.sin(math.pi*min(1,.15+.8*i/n)))+22*math.sin(i*1.7+s)*(j/m)))
        for j in range(m):
            for i in range(n):
                for d in ((0,1) if j%2 else (1,0)): rohr([P(i+d*.5,j),P(i+.5-d*.5+.5*(j%2),j+1)],.030,ga,1)
        for i in range(n): rohr([P(i,m),P(i+1,m)],.075,ta,2)
        for i in range(0,n+1,2): q_=P(i,m); gruppe(lambda:walze(0,0,-.22,.17,.46,ko,14),q_.x,q_.y,q_.z,R.random()*6,(1.3+R.gauss(0,.3),R.gauss(0,.5)))
    nk(1420,2010,250,1); nk(-90,330,170,4)
def gruft():
    # Bauchige Flaschen links und rechts, eine liegt, Eichenwurzeln hängen von oben herein
    gl=glatt('fgl',(.10,.12,.11),.10,.1); ko=glatt('fko',(.30,.20,.12),.9); PR=((0,.0),(0,.62),(.10,.74),(.45,.80),(.85,.76),(1.12,.52),(1.28,.27),(1.45,.22),(1.95,.21),(1.98,.29),(2.10,.29),(2.12,.18))
    def fl():
        n=40; V=[(r*math.cos(a*math.tau/n),r*math.sin(a*math.tau/n),z) for z,r in PR for a in range(n)]; o=netz('fl',V,[(j*n+a,j*n+(a+1)%n,(j+1)*n+(a+1)%n,(j+1)*n+a) for j in range(len(PR)-1) for a in range(n)],gl,True); walze(0,0,1.95,.19,.42,ko,20)
    um(fl,105,1150,2.9,0,(0,-.07)); um(fl,330,1165,1.7,0,(0,.10)); um(fl,1845,1155,2.5,0,(0,.09)); um(fl,1600,1135,1.5,.4,(0,1.35)); um(lambda:[block(E,R.gauss(0,1.1),0,R.random()*.2,.55,.5,.36,R,R.random()*3,(R.random(),R.random())) for _ in range(9)],1740,1165,2.0)
    for px,l,r,d in ((40,520,.34,1),(215,260,.17,1),(1880,430,.30,-1),(1700,210,.15,-1),(1790,300,.10,-1)):
        P=[Vector(wo(px,-70))]; x,y=px,-70; w=0
        while y<l: w=w*.7+R.gauss(0,9); x+=w; y+=R.uniform(26,44); P.append(Vector(wo(x,y)))
        n=len(P); rohr(P,[r*(1-.9*k/n)*(1+.18*noise.noise(Vector((k*.6,px,0))))+.012 for k in range(n)],borke,5)
        for k in range(2,n,2): d_=Vector((R.gauss(0,.8),0,-R.uniform(.5,1.6))); rohr([P[k],P[k]+d_*.5+Vector((R.gauss(0,.16),0,0)),P[k]+d_],[r*.28,r*.16,.01],borke,2)
def ballsaal():
    # Umgestürzter Stuhl links, Arm eines gestürzten Leuchters rechts, oben schwere Vorhänge
    st=glatt('stl',(.16,.12,.09),.5); neuerstoff('WoodenChair_01',st); gd=glatt('gd',(.40,.29,.10),.35,.8); wx=glatt('wx',(.46,.36,.22),.5); do=glatt('do',(.02,.02,.02),.9); t=glatt('vh',(.07,.055,.10),.9)
    da('WoodenChair_01',40,1050,3.7,2.5,None,(1.35,.30))
    def arm(w,l): rohr([(0,0,0),(l*.35*math.cos(w),-.1,l*.35*math.sin(w)-.25),(l*.8*math.cos(w),0,l*.8*math.sin(w)-.10),(l*math.cos(w),.1,l*math.sin(w)+.12)],[.13,.10,.08,.06],gd,4); x,z=l*math.cos(w),l*math.sin(w)+.12; walze(x,.1,z,.10,.12,gd,20,.32); walze(x,.1,z+.12,.12,.55,wx,18)
    um(lambda:[arm(w,l) for w,l in ((2.75,3.6),(2.2,3.1),(1.6,2.6),(1.0,2.8))],1850,1130,1.15,0,(.1,-.12)); um(lambda:kugel(0,0,0,.62,gd),1850,1140)
    for x0,b,L_ in ((-60,150,(430,300,190)),(1985,-150,(520,330,210))):
        for j,l in enumerate(L_): a=x0+b*j*.72; tuch((wo(a,-80),wo(a+b,-80),wo(a+b*.86,l),wo(a+b*.12,l*R.uniform(.9,1.12))),t,R,14,26,.26,.0,2.0)
def dorf():
    """Links unten ein Stück zertretenes Schieferdach mit gebrochenen Sparren, rechts unten ein umgeknickter Zaun und Bruchstein, oben links hängt eine Dachkante herein."""
    sch=stoff('roof_slates_02',1.6,(.8,.9,1),.5,sat=.4); hl=stoff('medieval_wood',1.3,sat=.4)
    def platten(P0,P1,reihen,k):
        a,b=Vector(wo(*P0)),Vector(wo(*P1)); d=(b-a); n=int(d.length/.62)
        for j in range(reihen):
            for i in range(n+1):
                if R.random()<.10: continue
                p=a+d*(i+.5*(j%2))/n; o=kiste(p.x+R.gauss(0,.05),p.y-.05*j,p.z-k*.5*j,.72,.10,.78,sch,0,.03); o.rotation_euler=(R.gauss(.25,.05),math.atan2(-d.z,d.x)+R.gauss(0,.06),0)
    platten((-120,790),(330,1090),3,1); platten((-80,-70),(330,-40),2,1)
    for p,q_,r in (((60,1120),(210,690),.17),((250,1160),(420,880),.13),((-20,900),(-10,560),.15),((330,-60),(352,70),.13),((180,-60),(196,48),.12)): rohr([Vector(wo(*p)),Vector(wo((p[0]+q_[0])/2+R.gauss(0,8),(p[1]+q_[1])/2)),Vector(wo(*q_))],[r,r*.92,r*.35],hl,3)
    for x,h_,k in ((1600,900,.10),(1700,840,-.05),(1800,800,.16),(1890,745,-.10)): rohr([Vector(wo(x,1130)),Vector(wo(x+k*260,h_))],[.22,.19],hl,2)
    rohr([Vector(wo(1540,1010)),Vector(wo(1960,870))],.13,hl,2)
    for x,y,g_ in ((1480,1090,1.3),(1590,1110,1.6),(1720,1100,1.5),(1850,1090,1.8),(1930,1000,1.4)): X,Y,Z=wo(x,y,-16.6); block(E,X,Y,Z-g_/2,g_*1.4,g_,g_,R,R.random(),(R.gauss(0,.3),R.gauss(0,.3)))
globals()[ort]()
L=[]
for name,o,z,w,g in (('R',(-15,-19,8),(0,-16,-2),2600,1.5),('G',(16,-3,13),(6,-16,-4),5200,2),('B',(2,-22,16),(0,-16,-3),2600,3)): L.append(licht('AREA',o,(1,1,1),w,g,z,name))
A=None; B=[]
for l in L:
    for k in L: k.hide_render=k is not l
    p=S+f'aus/{ort}_vor.exr'; s.render.image_settings.color_mode='RGBA'; s.render.filepath=p; bpy.ops.render.render(write_still=True); q=OpenEXR.File(p).channels(); I=np.nan_to_num(np.float32(q['RGBA'].pixels)); A=I[...,3]; B.append(I[...,:3].mean(2))
g=lambda b:cv2.GaussianBlur(b,(0,0),2.8); A=g(A); I=np.dstack([g(b) for b in B]); k=np.percentile(I[A>.5],99) if (A>.5).any() else 1; I=np.clip(I/k,0,1)**.5
b=np.vstack([I[...,::-1],np.dstack([A]*3)]); cv2.imwrite(f'{ziel}/platz_{ort}_v.webp',np.uint8(np.clip(b,0,1)*255+.5),[cv2.IMWRITE_WEBP_QUALITY,88]); print('ok',ort)
