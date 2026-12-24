import sys; sys.path.insert(0,sys.argv[1]); from lib import *; from licht4 import *
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(27)
n=lambda x,y,f,k=0: noise.noise(Vector((x*f,y*f,k)))
SF='grey_roof_tiles_02'; SH=2.4; pl=zwei((('dark_rock',3.1),dict(ton=(.74,.86,1.08),hell=SH,rau=.62,nass=.06,relief=.35,objekt=False,sat=.3)),(('dark_rock',3.1),dict(ton=(.66,.78,1.0),hell=SH*.55,rau=.16,nass=0,relief=.16,objekt=False,sat=.3))); pl.node_tree.nodes['zwei'].inputs['IOR'].default_value=2.0
for b_ in [k for k in pl.node_tree.nodes if k.type=='BSDF_PRINCIPLED']: # jede Platte hat ihre eigene Helligkeit
    N=pl.node_tree.nodes; L_=pl.node_tree.links; v_=b_.inputs['Base Color'].links[0].from_socket; at=N.new('ShaderNodeAttribute'); at.attribute_name='ton'; m_=N.new('ShaderNodeVectorMath'); m_.operation='SCALE'; L_.new(v_,m_.inputs[0]); L_.new(at.outputs['Fac'],m_.inputs['Scale']); L_.new(m_.outputs[0],b_.inputs['Base Color'])
st=stoff('castle_wall_slates',5.0,(.72,.80,.98),.8,sat=.35); sch=stoff(SF,4.6,(.66,.78,1.08),.95,.7,.12,1,True,.5); eisen=glatt('eisen',(.03,.03,.035),.4,.8); holz=stoff('dark_wood',1.6,(.9,.85,.8),.45,sat=.6); platte=stoff(SF,9,(.66,.76,1.0),.8,.7,.1,.3,True,.5)
# Der Kampfplatz ist selbst ein Dach: Schieferreihen, leicht durchgebogen, jede Reihe liegt ein Stück über der nächsten
RE=.56; FI=5.75; woelb=lambda x,y:.07*n(x,y,.22)+.02*n(x,y,.9,4)
def platten():
    """Jede Schieferplatte einzeln: eigene Neigung, Breite und Helligkeit, versetzte Reihen, hier und da fehlt eine."""
    V=[];F=[];W=[];H=[]; r=0; y=FI+.1
    while y>-12.5:
        x=-16+R.random()*.6
        while x<16:
            b=R.uniform(.44,.70); lose=R.random()<.05
            if R.random()<.012 and not (abs(x)<9 and -2<y<3.6): x+=b; continue
            dx=R.uniform(-.012,.012); l=RE*1.22+R.uniform(-.02,.03); z0=.012; z1=.055+R.uniform(0,.018)+(.05 if lose else 0); k=R.uniform(-.012,.012)+(R.uniform(-.05,.05) if lose else 0); dy=R.uniform(-.035,0) if lose else R.uniform(-.012,.012); g=.012; e=len(V); o=woelb(x+b/2,y)
            ecke=R.random()<.10; ex=R.uniform(.05,.14)
            P=[(x+g+dx,y+dy-l,z1-k),(x+b-g+dx-(ex if ecke else 0),y+dy-l,z1+k),(x+b-g+dx,y+dy-l+(ex if ecke else .001),z1+k),(x+b-g,y+dy,z0+k*.3),(x+g,y+dy,z0-k*.3)]
            V+=[(a,c,d+o) for a,c,d in P]+[(a,c,d+o-.04) for a,c,d in P]; F+=[(e,e+1,e+2,e+3,e+4)]+[(e+q_,e+5+q_,e+5+(q_+1)%5,e+(q_+1)%5) for q_ in range(5)]
            w=(n(x*1.3,y*.7,.24,2)+.4*n(x,y,.8,6)-.02)/.16+R.uniform(-.25,.25); h=R.choice((.55,.8,.9,1,1.05,1.15,1.45))*R.uniform(.9,1.1); W+=[max(0,min(1,w))]*10; H+=[h]*10; x+=b
        y-=RE; r+=1
    o=netz('platten',V,F,pl)
    for name,D in (('weg',W),('ton',H)): at=o.data.attributes.new(name,'FLOAT','POINT'); at.data.foreach_set('value',D)
netz('drunter',[(-20,-16,-.12),(20,-16,-.12),(20,FI,-.12),(-20,FI,-.12)],[(0,1,2,3)],glatt('pappe',(.01,.01,.012),1)); platten()
def schiefer(x,y,z=.09,k=1.): o=kiste(x,y,z,.46*k,.62*k,.035,platte,R.uniform(-.9,.9),.008,R.uniform(-.12,.16)); return o
for i in range(34):
    x,y=R.uniform(-14,14),R.uniform(-5.5,5.2)
    if abs(x)<8.5 and -1.8<y<3.6: continue
    schiefer(x,y)
for lx,ly,lb,lh in ((-3.4,4.55,1.5,.58),(12.0,1.2,1.9,1.16),(-13.2,-2.6,1.6,1.16)): # Löcher, darunter Latten
    kiste(lx,ly,.10,lb,lh,.012,glatt('loch',(.004,.004,.005),1)); [kiste(lx+R.uniform(-.05,.05),ly-lh/2+lh*(j+.5)/max(2,int(lh/.3)),.115,lb*.98,.07,.045,holz,R.uniform(-.02,.02)) for j in range(max(2,int(lh/.3)))]
    for j in range(5): schiefer(lx+R.uniform(-1,1)*lb*.75,ly-lh*R.uniform(.45,1.1),.12)
# First mit Firstziegeln und Eisenspitzen, dahinter fällt das Dach steil ab
for i in range(-34,35): walze_=rohr([(i*.44-.23,FI,.06+.07*n(i*.44,FI,.22)),(i*.44+.20,FI,.09+.07*n(i*.44,FI,.22))],.25,sch,6)
netz('hinten',[(-20,FI,.1),(20,FI,.1),(20,FI+4,-6),(-20,FI+4,-6)],[(0,1,2,3)],sch)
for i in range(-29,30):
    x=i*.5+.1
    if R.random()<.12: continue
    k=R.uniform(-.05,.05); rohr([(x,FI,.25),(x+k,FI,.78)],.022,eisen); kugel(x+k,FI,.62,.045,eisen); netz('spitz',[(x+k-.06,FI,.76),(x+k+.06,FI,.76),(x+k*1.4,FI,.98)],[(0,1,2)],eisen)
rohr([(-14.6,FI,.50),(14.8,FI,.50)],.018,eisen)
def turm(x,y,r,z0,h,hd,m=None,seg=30):
    d=2.2 if y>12 else .7; z0-=d; h-=d
    walze(x,y,z0,r,h-z0,st,seg); walze(x,y,h-.25,r*1.05,.35,st,seg,r*1.22); o=walze(x,y,h+.08,r*1.38,hd,sch,seg,.03); rohr([(x,y,h+hd),(x,y,h+hd+.7)],.035,eisen); kugel(x,y,h+hd+.15,.11,eisen)
    for a in (-1.9,-1.35,-.9): kiste(x+r*math.cos(a)*1.0,y+r*math.sin(a)*1.0,h-1.35,.26,.12,.62,R.choice(FE),a+math.pi/2)
WARM=[leucht('fe%d'%i,(1,.50,.16),k) for i,k in enumerate((2.2,1.2))]; dunkel=glatt('scheibe',(.012,.016,.025),.15); FE=WARM+[dunkel]*3
def dach(x,y,b,t,z0,h,hd,quer=False):
    d=4.6 if y>14 else 1.3; z0-=d; h-=d
    """Haus mit Satteldach, First quer oder zur Kamera."""
    kiste(x,y,z0,b,t,h-z0,st,0,.04); u=.35
    if quer: V=[(x-b/2-u,y-t/2-u,h-.1),(x+b/2+u,y-t/2-u,h-.1),(x+b/2+u,y,h+hd),(x-b/2-u,y,h+hd),(x-b/2-u,y+t/2+u,h-.1),(x+b/2+u,y+t/2+u,h-.1)]; F=[(0,1,2,3),(3,2,5,4),(0,3,4),(1,5,2)]
    else: V=[(x-b/2-u,y-t/2-u,h-.1),(x-b/2-u,y+t/2+u,h-.1),(x,y+t/2+u,h+hd),(x,y-t/2-u,h+hd),(x+b/2+u,y-t/2-u,h-.1),(x+b/2+u,y+t/2+u,h-.1)]; F=[(0,3,2,1),(3,4,5,2),(0,4,3),(1,2,5)]
    netz('d',V,F,sch); rohr([(x-b/2-u,y,h+hd+.02),(x+b/2+u,y,h+hd+.02)] if quer else [(x,y-t/2-u,h+hd+.02),(x,y+t/2+u,h+hd+.02)],.09,sch,2)
    if quer: # Dachgauben mit Licht
        for i in range(3):
            gx=x-b*.30+i*b*.30; gy=y-t*.30; gz=h+hd*.30; kiste(gx,gy,gz-.2,.62,.7,.78,st,0,.02); kiste(gx,gy-.36,gz+.02,.34,.06,.42,WARM[0] if R.random()<.5 else dunkel); netz('ga',[(gx-.45,gy-.5,gz+.52),(gx+.45,gy-.5,gz+.52),(gx,gy-.5,gz+1.0),(gx-.45,gy+.6,gz+.52),(gx+.45,gy+.6,gz+.52),(gx,gy+.6,gz+1.0)],[(0,1,2),(0,2,5,3),(1,4,5,2)],sch)
    nf=max(1,int(b/1.1))
    for i in range(nf):
        for k in range(2): 
            z=h-.95-1.25*k
            if z>z0: kiste(x-b/2+b*(i+.5)/nf,y-t/2-.02,z,.36,.08,.62,R.choice(FE)); kiste(x-b/2+b*(i+.5)/nf,y-t/2-.07,z-.08,.5,.14,.07,st)
    if R.random()<.8: c=x+R.uniform(-.3,.3)*b; walze(c,y+.2,h,.26,hd+.55,st,8); kiste(c,y+.2,h+hd+.5,.7,.6,.12,st,0,.03)
for a in ((-13.2,9.6,4.4,3.4,-6,1.4,2.3,True),(-7.4,10.4,4.2,3.6,-6,.7,2.4,False),(-2.6,12.2,4.6,3.4,-7,-1.0,1.8,True),(3.2,10.8,4.0,3.6,-7,.4,2.4,False),(8.0,11.6,4.6,3.4,-7,.2,2.2,True),(13.4,10.0,4.4,3.6,-6,1.3,2.4,False),(-10.4,15.6,5,3.6,-8,.3,2.6,True),(-4.6,17.4,4.4,3.6,-9,-2.6,2.0,False),(1.2,17.2,4.6,3.6,-9,-1.2,2.4,True),(6.4,17.0,4.4,3.6,-9,-1.0,2.6,False),(11.8,16.0,4.8,3.6,-8,.1,2.4,True)): dach(*a)
for a in ((-10.2,8.7,1.15,-6,2.3,2.7),(5.9,8.9,1.0,-6,1.9,2.6),(11.0,8.4,1.2,-6,2.5,2.8),(-8.4,14.2,1.1,-7,2.6,3.4),(1.0,14.8,1.0,-7,2.4,3.0),(8.4,14.6,1.2,-7,3.0,3.6),(15.4,13.0,1.3,-7,2.2,3.0),(-15.2,13.4,1.3,-7,2.4,3.0)): turm(*a)
# Himmel: ziehende Wolken, hell nur, wenn es dahinter blitzt
wo=glatt('wolken',(.3,.34,.45),1); nt=wo.node_tree; nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=.16; nz.inputs['Detail'].default_value=9; nz.inputs['Distortion'].default_value=.6; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.45,1,1.5); ra=nt.nodes.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position=.40; ra.color_ramp.elements[0].color=(.03,.04,.07,1); ra.color_ramp.elements[1].position=.68; ra.color_ramp.elements[1].color=(.55,.62,.80,1)
nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],nz.inputs[0]); nt.links.new(nz.outputs[0],ra.inputs[0]); nt.links.new(ra.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
netz('himmel',[(-40,34,-45),(40,34,-45),(40,34,15),(-40,34,15)],[(0,1,2,3)],wo)
# Mondsichel steht groß hinter den Türmen
MO=leucht('mond',(.80,.92,1),2.4,'M'); 
def scheibe():
    P=[(math.cos(a),math.sin(a)) for a in [math.radians(-90+180*i/40) for i in range(41)]]; I=[(.58*math.cos(a),.999*math.sin(a)) for a in [math.radians(90-180*i/40) for i in range(41)]]; c,s_=math.cos(2.5),math.sin(2.5); r=1.15; cx,cy,cz=-3.33,30,0; zz=(1080/2-120)/69 # Bildhöhe
    e=math.radians(33); up=Vector((0,math.sin(e),math.cos(e))); re=Vector((1,0,0)); O=Vector((-3.33,30,0)); hoch_=(540-112)/69; O+=up*(hoch_-(30*math.sin(e)-1.3*math.cos(e))); V=[tuple(O+re*(x*c-y*s_)*r+up*(x*s_+y*c)*r) for x,y in P+I]; n=len(P); netz('mond',V,[(i,i+1,2*n-2-i,2*n-1-i) for i in range(n-1)],MO)
scheibe()
# Auf dem Dach: Schornsteine mit Töpfen, Gauben mit Licht, Wasserspeier am First, die Wetterfahne steht vor dem Mond
for x,y,h,b_ in ((-12.7,5.0,2.5,1.5),(13.0,4.9,2.3,1.5),(3.05,6.0,1.5,1.05)):
    kiste(x,y,-.2,b_,b_*.8,h+.2,st,0,.05); kiste(x,y,h-.45,b_*1.12,b_*.92,.14,st,0,.03); kiste(x,y,h,b_*1.2,b_*1.0,.18,st,0,.04); [walze(x+d*b_,y,h+.15,.17,.55,sch,14,.14) for d in (-.26,.26)]
def gaube(x,y,m,b_=1.5,h=1.35):
    kiste(x,y+.6,-.1,b_,1.6,h+.1,holz,0,.02); kiste(x,y-.21,.32,b_*.56,.05,h*.62,m); 
    for d in (-.29,0,.29): kiste(x+d*b_,y-.25,.28,.07,.08,h*.70,holz)
    for z in (.26,.70,.26+h*.66): kiste(x,y-.25,z,b_*.66,.08,.07,holz)
    u=.28; hz=h+.85; V=[(x-b_/2-u,y-.5,h-.18),(x+b_/2+u,y-.5,h-.18),(x,y-.5,hz),(x-b_/2-u,y+1.6,h-.18),(x+b_/2+u,y+1.6,h-.18),(x,y+1.6,hz)]
    netz('gd',V,[(0,2,5,3),(2,1,4,5)],sch); netz('gg',[(x-b_/2,y-.2,h-.12),(x+b_/2,y-.2,h-.12),(x,y-.2,hz-.12)],[(0,1,2)],holz); rohr([(x,y-.55,hz+.02),(x,y+1.6,hz+.02)],.08,sch,3)
    for s_ in (-1,1): rohr([(x+s_*(b_/2+u),y-.5,h-.18),(x,y-.5,hz)],.055,holz)
gaube(-8.3,4.6,WARM[0]); gaube(9.3,4.7,WARM[1]); gaube(-.55,5.0,dunkel,1.3,1.1)
grau=stoff('castle_wall_slates',4,(.72,.80,.95),1.0,sat=.2); neuerstoff('gothic_statue',grau)
for x,d in ((6.7,-.3),): kiste(x,5.7,-.2,1.2,1.1,.75,st,0,.05); setz('gothic_statue',x,5.7,.55,1.35,d)
W=-3.33; rohr([(W,FI,0),(W,FI,5.6)],.04,eisen); kugel(W,FI,4.1,.10,eisen); kugel(W,FI,5.6,.05,eisen)
for a_,b2 in (((W-.75,FI,4.35),(W+.75,FI,4.35)),((W,FI-.7,4.35),(W,FI+.7,4.35))): rohr([a_,b2],.025,eisen)
netz('pfeil',[(W-1.25,FI-.05,4.65),(W-.9,FI-.05,4.53),(W-.9,FI-.05,4.77)],[(0,1,2)],eisen); rohr([(W-1,FI-.05,4.65),(W+1,FI-.05,4.65)],.03,eisen); netz('fahne',[(W+.85,FI-.05,4.46),(W+1.3,FI-.05,4.40),(W+1.15,FI-.05,4.65),(W+1.3,FI-.05,4.90),(W+.85,FI-.05,4.84)],[(0,1,2,3,4)],eisen)
H=[(-.46,.36),(-.40,.44),(-.36,.56),(-.27,.60),(-.18,.55),(-.14,.42),(-.02,.32),(.14,.30),(.26,.40),(.34,.60),(.48,.70),(.60,.60),(.62,.42),(.54,.24),(.42,.14),(.28,.05),(.10,-.02),(-.08,-.02),(-.22,.06),(-.30,.18),(-.32,.30),(-.38,.34)]
netz('hahn',[(W+u_*1.15,FI-.06,4.72+v_*1.15) for u_,v_ in H],[tuple(range(len(H)))],eisen)
# Laterne am Haken, Feuerstelle auf Brettern
kiste(-5.92,5.3,0,.12,.12,2.9,eisen); rohr([(-5.92,5.3,2.85),(-5.92,5.2,3.0),(-5.92,5.12,2.85)],.03,eisen); setz('wooden_lantern_01',-5.92,5.12,2.1,1.15,.4)
for j in range(7): kiste(-10.2,2.6+(j-3)*.36,.08,2.9+R.uniform(-.3,.3),.31,.07,holz,R.uniform(-.03,.03),.01)
for n_,x,y,k,d in (('wooden_crate_01',-14.0,2.6,1.3,.4),('wine_barrel_01',14.3,2.6,1.2,0)): setz(n_,x,y,.05,k,d)
neuerstoff('wooden_crate_01',stoff('dark_wood',1.6,(1,.85,.7),.8,sat=.6)); setz('stone_fire_pit',-10.2,2.6,.13,1.05)
X=vier(M=.20,F=.9,lampen=((-5.92,4.9,2.3),(-8.3,4.0,.9),(9.3,4.1,.9)),mond=(-4,17,12.5),wolke=(9,17,12)); X['M'][0][0].data.color=(.52,.70,1); X['M']=(X['M'][0],(.10,.16,.34),.10)
rechnen('dach',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
