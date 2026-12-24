import sys; sys.path.insert(0,sys.argv[1]); from lib import *; from licht4 import *
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(17)
Y=6.7; TX=[1.7,6.94,12.18]; LX=[-11.4,-6.16,-.92,4.32,9.56]; WX=[-14.02,-8.78,-3.54]
par=stoff('dark_wood',2.4,(.95,.80,.72),.62,.50,.12,.8,True,.45); wand=stoff('beige_wall_001',5,(.10,.16,.34),.75,1,0,.6,True,.5); must=glatt('muster',(.085,.105,.17),.42,.35); holz=stoff('dark_wood',1.8,(.90,.72,.60),.52,.7,.08,.8,True,.6); stein=stoff('castle_wall_slates',5,(.62,.70,.9),.75,sat=.4); gold=glatt('gold',(.50,.33,.12),.30,1); eisen=glatt('eisen',(.05,.05,.06),.42,1)
# Dielen, längs verlegt, und ein blauer Läufer
for j in range(-40,17):
    x=-16+R.uniform(-3,0); y=j*.42
    while x<16: L=R.uniform(2.6,5.2); kiste(x+L/2,y,-.20+R.gauss(0,.006),.405,L-.015,.20,par,math.pi/2,.012); x+=L
tep=rauh(stoff('velour_velvet',2.6,(.10,.24,.95),.7,1.,-.1,.5,False,.15),40,.01,.4); kiste(0,-.35,.0,40,5.6,.035,tep)
def linie(y,b,m,z=.037): kiste(0,y,.0,40,b,z,m)
fad=rauh(glatt('faden',(.42,.30,.12),.65,.4),60,.01,.5)
for sy in (-1,1): linie(-.35+sy*2.55,.09,fad); linie(-.35+sy*2.32,.04,fad)
for i in range(-14,15):
    for sy in (-1,1): x=i*1.05; y=-.35+sy*1.95; rohr([(x+.34*math.cos(a)*(1+.35*math.cos(4*a)),y+.26*math.sin(a)*(1+.35*math.cos(4*a)),.036) for a in [k*math.tau/40 for k in range(40)]],.022,fad,1,True)
for i in range(-5,6): x=i*2.8; [rohr([(x+r*1.25*math.cos(a)*(1+.22*math.cos(8*a)),-.35+r*math.sin(a)*(1+.22*math.cos(8*a)),.036) for a in [k*math.tau/90 for k in range(90)]],.022,fad,1,True) for r in (.95,.62,.28)]
# Wand: Täfelung unten, Tapete oben, Gesims, Pfeiler; die Türplätze bleiben als Nischen frei
kiste(0,Y+.55,-.1,60,.3,20,wand)
kante=[-30]; 
def feld(x0,x1):
    w=x1-x0; c=(x0+x1)/2; kiste(c,Y+.36,0,w,.14,1.75,holz); kiste(c,Y+.26,0,w,.2,.32,holz,0,.03); kiste(c,Y+.24,1.70,w,.22,.13,holz,0,.03); k=max(1,round(w/1.0))
    for i in range(k): cx=x0+w*(i+.5)/k; kiste(cx,Y+.27,.48,w/k*.72,.07,1.02,holz,0,.03); kiste(cx,Y+.22,.62,w/k*.48,.06,.74,holz,0,.025)
G=[-30]+[v for x in TX for v in (x-1.35,x+1.35)]+[30]
for i in range(0,len(G),2): feld(G[i],G[i+1])
kiste(0,Y+.30,4.65,60,.34,.16,holz,0,.04); kiste(0,Y+.24,4.81,60,.46,.12,holz,0,.04); kiste(0,Y+.38,4.95,60,.2,1.4,stein)
for i in range(-26,27): # Tapete: gepresste Ranken
    for j in range(4):
        x=i*.62+(j%2)*.31; z=2.15+j*.66
        if any(abs(x-a)<1.75 for a in TX): continue
        for s_ in (-1,1): rohr([(x+s_*(.02+.17*math.sin(a)*(1-.35*a/math.pi)),Y+.385,z-.22+.46*a/math.pi) for a in [k*math.pi/12 for k in range(13)]],.014,must,1)
        rohr([(x,Y+.385,z-.18),(x,Y+.385,z+.10)],.018,must,1); kugel(x,Y+.385,z+.13,.035,must,1,8)
for x in TX:
    # Steinrahmen mit Bogen, darin die eiserne Tür zeichnet das Spiel
    kiste(x,Y+.38,-.05,2.3,.1,4.1,glatt('loch',(.004,.004,.006),.9))
    for sx in (-1,1): kiste(x+sx*1.32,Y+.18,0,.42,.5,3.45,stein,0,.05); kiste(x+sx*1.32,Y+.10,0,.56,.66,.35,stein,0,.05); kiste(x+sx*1.32,Y+.10,3.35,.56,.62,.2,stein,0,.04)
    for i in range(13): a=math.pi*i/12; o=kiste(x+1.32*math.cos(a),Y+.18,3.5+.86*math.sin(a),.34,.5,.40,stein,0,.04); o.rotation_euler=(0,-(a-math.pi/2),0)
    kugel(x,Y-.10,4.42,.24,stein,1.2)
for x in WX+[4.32,9.56,-.92,-6.16,-11.4]:
    if x in WX: # Bilderrahmen, verhängt mit dunklem Tuch
        setz('fancy_picture_frame_01',x,Y+.20,2.25,1.9,0) if os.path.exists(S+'mod/fancy_picture_frame_01') else None
for x in LX: # Wandleuchter
    kiste(x,Y+.14,2.65,.20,.1,.62,gold,0,.03); rohr([(x,Y+.1,2.8),(x,Y-.12,2.72),(x,Y-.30,2.80),(x,Y-.32,3.0)],.032,gold); walze(x,Y-.32,3.0,.11,.05,gold,18,.14); walze(x,Y-.32,3.05,.05,.22,glatt('wachs',(.65,.55,.40),.4,0,.4,(1,.5,.2)),12); kugel(x,Y-.32,3.40,.05,leucht('fl',(1,.55,.16),30),2.2,10)
for n_,x,y,k,d in (('GothicCommode_01',-3.54,6.1,1.25,0),('vintage_grandfather_clock_01',-13.8,6.1,1.25,0),('WoodenChair_01',-8.0,5.9,1.3,.25),('ornate_mirror_01',-8.9,Y+.22,1.5,0)):
    if os.path.exists(S+f'mod/{n_}'): setz(n_,x,y,2.1 if 'mirror' in n_ else 0,k,d)
setz('brass_candleholders',-3.54,6.0,1.22,1.0,0) if os.path.exists(S+'mod/GothicCommode_01') else None
setz('stone_fire_pit',-10.2,2.6,.02,1.05)
# Hohe Fenster im Rücken der Kamera: unsichtbar, aber Mond und Blitz werfen ihre Sprossen durch den ganzen Gang
nichts=glatt('nichts',(0,0,0),1); B=[]
for i in range(-7,9): B.append(kiste(i*5.6-.7,-13,0,3.0,.1,24,nichts)); c=i*5.6+2.1; B+= [kiste(c+d,-13,0,.10,.1,24,nichts) for d in (-.42,.42)]+[kiste(c,-13,h_,2.6,.1,.12,nichts) for h_ in (8,10.2,12.4,14.6,16.8,19)]+[kiste(c,-13,0,2.7,.1,6.2,nichts),kiste(c,-13,21,2.7,.1,3,nichts)]
for o in B: o.visible_camera=False; o.visible_glossy=False; o.visible_diffuse=False
X=vier(M=.30,mond=(-6,-14,14),F=.55,lampen=tuple((x,Y-.55,3.4) for x in LX)+((-3.6,5.6,2.5),),wolke=(-6,-14,14)); X['M'][0][0].data.color=(.35,.50,1); X['M']=(X['M'][0],(.25,.38,.9),.02); X['S'][0][0].data.color=(.5,.66,1); X['S'][0][0].data.energy=5.5; X['S'][0][0].data.angle=.008; X['M'][0][0].data.angle=.008; X['S']=(X['S'][0],(.4,.5,1),.05)
rechnen('gang',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
