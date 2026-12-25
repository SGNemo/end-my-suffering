import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Über den Schlossdächern: Der alte First hängt durch und läuft schräg durchs Bild. Verwinkelte Türme und Dächer steigen dahinter im Nebel auf, auf dem Kamin sitzt ein verlassenes Nest, und jemand hat Sand verstreut.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(27)
n=lambda x,y,f,k=0: noise.noise(Vector((x*f,y*f,k)))
SF='grey_roof_tiles_02'; SH=2.4; pl=zwei((('dark_rock',3.1),dict(ton=(.74,.86,1.08),hell=SH,rau=.62,nass=.06,relief=.35,objekt=False,sat=.3)),(('dark_rock',3.1),dict(ton=(.66,.78,1.0),hell=SH*.55,rau=.16,nass=0,relief=.16,objekt=False,sat=.3))); pl.node_tree.nodes['zwei'].inputs['IOR'].default_value=2.0
for b_ in [k for k in pl.node_tree.nodes if k.type=='BSDF_PRINCIPLED']: # jede Platte hat ihre eigene Helligkeit
    N=pl.node_tree.nodes; L_=pl.node_tree.links; v_=b_.inputs['Base Color'].links[0].from_socket; at=N.new('ShaderNodeAttribute'); at.attribute_name='ton'; m_=N.new('ShaderNodeVectorMath'); m_.operation='SCALE'; L_.new(v_,m_.inputs[0]); L_.new(at.outputs['Fac'],m_.inputs['Scale']); L_.new(m_.outputs[0],b_.inputs['Base Color'])
st=stoff('castle_wall_slates',5.0,(.72,.80,.98),.8,sat=.35); sch=stoff(SF,4.6,(.66,.78,1.08),.95,.7,.12,1,True,.5); eisen=glatt('eisen',(.03,.03,.035),.4,.8); holz=stoff('dark_wood',1.6,(.9,.85,.8),.45,sat=.6); platte=stoff(SF,9,(.66,.76,1.0),.8,.7,.1,.3,True,.5)
# Der Kampfplatz ist selbst ein Dach: Schieferreihen, leicht durchgebogen, jede Reihe liegt ein Stück über der nächsten
TR=-5.75; RE=.56; FI=5.75; ver=lambda x:-.065*x+.42*math.sin(x*.21+.9)-.10; FY=lambda x:FI+ver(x); woelb=lambda x,y:.07*n(x,y,.22)+.02*n(x,y,.9,4)
def platten():
    """Jede Schieferplatte einzeln: eigene Neigung, Breite und Helligkeit, versetzte Reihen, hier und da fehlt eine."""
    V=[];F=[];W=[];H=[]; r=0; y=FI+.1
    while y>TR-.4:
        x=-16+R.random()*.6; RE=R.uniform(.47,.66); ph=R.random()*9; art=R.choice((.8,1,1.25)); wog=lambda a:.10*n(a,ph,.16)+.035*n(a,ph,.6)
        while x<16:
            b=R.uniform(.34,.82)*art; lose=R.random()<.05
            if R.random()<.012 and not (abs(x)<9 and -2<y<3.6): x+=b; continue
            dx=R.uniform(-.012,.012); l=RE*1.22+R.uniform(-.02,.03); z0=.012; z1=.055+R.uniform(0,.018)+(.05 if lose else 0); k=R.uniform(-.012,.012)+(R.uniform(-.05,.05) if lose else 0); dy=R.uniform(-.035,0) if lose else R.uniform(-.012,.012); g=.012; e=len(V); o=woelb(x+b/2,y)
            ecke=R.random()<.10; ex=R.uniform(.05,.14)
            P=[(x+g+dx,y+dy-l,z1-k),(x+b-g+dx-(ex if ecke else 0),y+dy-l,z1+k),(x+b-g+dx,y+dy-l+(ex if ecke else .001),z1+k),(x+b-g,y+dy,z0+k*.3),(x+g,y+dy,z0-k*.3)]
            V+=[(a,c+ver(a)+wog(a),d+o) for a,c,d in P]+[(a,c+ver(a)+wog(a),d+o-.04) for a,c,d in P]; F+=[(e,e+1,e+2,e+3,e+4)]+[(e+q_,e+5+q_,e+5+(q_+1)%5,e+(q_+1)%5) for q_ in range(5)]
            w=(n(x*1.3,y*.7,.24,2)+.4*n(x,y,.8,6)-.02)/.16+R.uniform(-.25,.25); h=R.choice((.55,.8,.9,1,1.05,1.15,1.45))*R.uniform(.9,1.1); W+=[max(0,min(1,w))]*10; H+=[h]*10; x+=b
        y-=RE; r+=1
    o=netz('platten',V,F,pl)
    for name,D in (('weg',W),('ton',H)): at=o.data.attributes.new(name,'FLOAT','POINT'); at.data.foreach_set('value',D)
netz('drunter',[(-20,TR+1.4,-.12),(20,TR-1.2,-.12),(20,FI-1.6,-.12),(-20,FI+.7,-.12)],[(0,1,2,3)],glatt('pappe',(.01,.01,.012),1)); platten()
def schiefer(x,y,z=.09,k=1.): o=kiste(x,y,z,.46*k,.62*k,.035,platte,R.uniform(-.9,.9),.008,R.uniform(-.12,.16)); return o
for i in range(34):
    x,y=R.uniform(-14,14),R.uniform(-5.5,5.2)
    if abs(x)<8.5 and -1.8<y<3.6: continue
    schiefer(x,y)
for lx,ly,lb,lh in ((-3.4,4.55,1.5,.58),(12.0,1.2,1.9,1.16),(-13.2,-2.6,1.6,1.16)): # Löcher, darunter Latten
    kiste(lx,ly,.10,lb,lh,.012,glatt('loch',(.004,.004,.005),1)); [kiste(lx+R.uniform(-.05,.05),ly-lh/2+lh*(j+.5)/max(2,int(lh/.3)),.115,lb*.98,.07,.045,holz,R.uniform(-.02,.02)) for j in range(max(2,int(lh/.3)))]
    for j in range(5): schiefer(lx+R.uniform(-1,1)*lb*.75,ly-lh*R.uniform(.45,1.1),.12)
# First mit Firstziegeln und Eisenspitzen, dahinter fällt das Dach steil ab
for i in range(-34,35): walze_=rohr([(i*.44-.23,FY(i*.44-.23),.06+.07*n(i*.44,FI,.22)),(i*.44+.20,FY(i*.44+.20),.09+.07*n(i*.44,FI,.22))],.25,sch,6)
netz('hinten',[(x,FY(x),.1) for x in range(-20,21)]+[(x,FI+4,-6) for x in range(-20,21)],[(i,i+1,i+42,i+41) for i in range(40)],sch)
for i in range(-29,30):
    x=i*.5+.1
    if R.random()<.12: continue
    k=R.uniform(-.05,.05); fy=FY(x); rohr([(x,fy,.25),(x+k,fy,.78)],.022,eisen); kugel(x+k,fy,.62,.045,eisen); netz('spitz',[(x+k-.06,fy,.76),(x+k+.06,fy,.76),(x+k*1.4,fy,.98)],[(0,1,2)],eisen)
rohr([(x*.5,FY(x*.5),.50+.03*math.sin(x)) for x in range(-30,-3)],.018,eisen); rohr([(x*.5,FY(x*.5),.50-.10*ss(8,6,x)) for x in range(6,30)],.018,eisen)
def turm(x,y,r,z0,h,hd,m=None,seg=30):
    d=2.2 if y>12 else .7; z0-=d; h-=d
    walze(x,y,z0,r,h-z0,st,seg); walze(x,y,h-.25,r*1.05,.35,st,seg,r*1.22); o=walze(x,y,h+.08,r*1.38,hd,sch,seg,.03); rohr([(x,y,h+hd),(x,y,h+hd+.7)],.035,eisen); kugel(x,y,h+hd+.15,.11,eisen)
    for a in (-1.9,-1.35,-.9): kiste(x+r*math.cos(a)*1.0,y+r*math.sin(a)*1.0,h-1.35,.26,.12,.62,R.choice(FE),a+math.pi/2)
WARM=[leucht('fe%d'%i,(1,.50,.16),k) for i,k in enumerate((2.2,1.2))]; dunkel=glatt('scheibe',(.012,.016,.025),.15); FE=WARM+[dunkel]*3
def dach(x,y,b,t,z0,h,hd,quer=False):
    d=4.6 if VY>14 else 1.3; z0-=d; h-=d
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
def dach_(x,y,*w):
    def f():
        global VY; VY=y; dach(0,0,*w)
    gruppe(f,x,y,0,R.uniform(.12,.55)*R.choice((-1,1)),(0,R.gauss(0,.025)))
for a in ((-13.2,9.6,4.4,3.4,-6,1.4,2.3,True),(-7.4,10.4,4.2,3.6,-6,.7,2.4,False),(-2.6,12.2,4.6,3.4,-7,-1.0,1.8,True),(3.2,10.8,4.0,3.6,-7,.4,2.4,False),(8.0,11.6,4.6,3.4,-7,.2,2.2,True),(13.4,10.0,4.4,3.6,-6,1.3,2.4,False),(-10.4,15.6,5,3.6,-8,.3,2.6,True),(-4.6,17.4,4.4,3.6,-9,-2.6,2.0,False),(1.2,17.2,4.6,3.6,-9,-1.2,2.4,True),(6.4,17.0,4.4,3.6,-9,-1.0,2.6,False),(11.8,16.0,4.8,3.6,-8,.1,2.4,True)): dach_(*a)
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
E=brocken(fleck(st,.7,(.5,.55,.58),(1.25,1.15,1.1)),9,5,.72)
def kamin(b_,h,toepfe=2,kaputt=0):
    z=-.3; k=0; t_=b_*.8
    while z<h:
        c_=.24
        for sx,sy,l_,w in ((0,-t_/2,b_,0),(0,t_/2,b_,0),(-b_/2,0,t_,1),(b_/2,0,t_,1)):
            m_=max(2,round(l_/.46)); 
            for i in range(m_):
                if kaputt and z>h-kaputt*(.4+.6*n(sx*2+i,sy,.9,k)) : continue
                p_=(i+.5+.5*(k%2)-.25)/m_*l_-l_/2; block(E,sx+(0 if w else p_),sy+(p_ if w else 0),z,l_/m_*1.02,.30,c_*1.04,R,w*math.pi/2)
        z+=c_; k+=1
    if not kaputt:
        for sx,sy,l_,w in ((0,-t_/2,b_,0),(0,t_/2,b_,0),(-b_/2,0,t_,1),(b_/2,0,t_,1)): [block(E,sx*1.1+(0 if w else (i-.5)*l_*.55),sy*1.1+((i-.5)*l_*.55 if w else 0),h,l_*.62,.40,.16,R,w*math.pi/2) for i in range(2)]
        kiste(0,0,h+.02,b_*.9,t_*.9,.1,st)
        for i in range(toepfe): dx=(i-(toepfe-1)/2)*b_*.46; walze(dx,0,h+.1,.17,.36+.22*R.random(),sch,14,.13)
gruppe(lambda:kamin(1.45,2.3,0),-12.7,5.3,0,.22,(0,-.03)); gruppe(lambda:kamin(1.4,2.2,3),13.0,4.5,0,-.30,(0,.04)); gruppe(lambda:kamin(1.0,1.6,0,.9),3.05,5.7,0,.35,(0,.05)); schutt(3.0,4.7,.08,.8,20,E,R,(.08,.30))
# Verlassenes Nest auf dem linken Kamin
ne_=stoff('pine_bark',1,(.75,.68,.60),.5,sat=.5); 
for i in range(230): a_=R.random()*6.28; r_=.62+R.gauss(0,.13); h_=2.42+.30*R.random(); w_=a_+math.pi/2+R.gauss(0,.45); l_=R.uniform(.25,.55); x_,y_=-12.75+r_*math.cos(a_),5.3+r_*math.sin(a_); rohr([(x_-l_*math.cos(w_),y_-l_*math.sin(w_),h_+R.gauss(0,.07)),(x_,y_,h_+.03),(x_+l_*math.cos(w_),y_+l_*math.sin(w_),h_+R.gauss(0,.07))],[.012,.020,.008],ne_,1)
def gaube(x,y,m,b_=1.5,h=1.35):
    kiste(x,y+.6,-.1,b_,1.6,h+.1,holz,0,.02); kiste(x,y-.21,.32,b_*.56,.05,h*.62,m); 
    for d in (-.29,0,.29): kiste(x+d*b_,y-.25,.28,.07,.08,h*.70,holz)
    for z in (.26,.70,.26+h*.66): kiste(x,y-.25,z,b_*.66,.08,.07,holz)
    u=.28; hz=h+.85; V=[(x-b_/2-u,y-.5,h-.18),(x+b_/2+u,y-.5,h-.18),(x,y-.5,hz),(x-b_/2-u,y+1.6,h-.18),(x+b_/2+u,y+1.6,h-.18),(x,y+1.6,hz)]
    netz('gd',V,[(0,2,5,3),(2,1,4,5)],sch); netz('gg',[(x-b_/2,y-.2,h-.12),(x+b_/2,y-.2,h-.12),(x,y-.2,hz-.12)],[(0,1,2)],holz); rohr([(x,y-.55,hz+.02),(x,y+1.6,hz+.02)],.08,sch,3)
    for s_ in (-1,1): rohr([(x+s_*(b_/2+u),y-.5,h-.18),(x,y-.5,hz)],.055,holz)
gruppe(lambda:gaube(0,0,WARM[0]),-8.3,4.65,0,.12,(0,.035)); gruppe(lambda:gaube(0,0,WARM[1],1.7,1.5),9.3,4.55,0,-.20,(0,-.05))
# Offene Dachluke mit Leiter: von hier kam der Held herauf
def luke():
    kiste(0,0,.05,1.15,1.25,.05,glatt('loch2',(.004,.004,.005),1)); [kiste(sx*.60,0,.0,.09,1.3,.20,holz,0,.01) for sx in (-1,1)]; [kiste(0,sy*.65,.0,1.28,.09,.20,holz,0,.01) for sy in (-1,1)]
    def klappe(): [kiste(-.5+.25*i,.62,0,.235,1.24,.05,holz,0,.01) for i in range(5)]; [kiste(0,y_,.05,1.2,.09,.05,holz) for y_ in (.2,1.05)]
    gruppe(klappe,0,.66,.18,0,(1.05,0)); [rohr([(sx*.22,-.1,-.8),(sx*.20,.36,.95)],.035,holz) for sx in (-1,1)]; [rohr([(-.21,.05+.1*i,-.2+.35*i),(.21,.05+.1*i,-.2+.35*i)],.022,holz) for i in range(4)]
gruppe(luke,-.75,4.5,.02,-.16)
grau=fleck(stoff('castle_wall_slates',4,(.72,.80,.95),1.0,sat=.2),.9); neuerstoff('gothic_statue',grau)
block(E,6.5,5.45,-.2,1.3,1.2,.8,R,-.25); setz('gothic_statue',6.5,5.45,.55,1.35,-.4)
W=-3.33; FI=FY(W)-.0; rohr([(W,FI,0),(W,FI,5.6)],.04,eisen); kugel(W,FI,4.1,.10,eisen); kugel(W,FI,5.6,.05,eisen)
for a_,b2 in (((W-.75,FI,4.35),(W+.75,FI,4.35)),((W,FI-.7,4.35),(W,FI+.7,4.35))): rohr([a_,b2],.025,eisen)
netz('pfeil',[(W-1.25,FI-.05,4.65),(W-.9,FI-.05,4.53),(W-.9,FI-.05,4.77)],[(0,1,2)],eisen); rohr([(W-1,FI-.05,4.65),(W+1,FI-.05,4.65)],.03,eisen); netz('fahne',[(W+.85,FI-.05,4.46),(W+1.3,FI-.05,4.40),(W+1.15,FI-.05,4.65),(W+1.3,FI-.05,4.90),(W+.85,FI-.05,4.84)],[(0,1,2,3,4)],eisen)
H=[(-.46,.36),(-.40,.44),(-.36,.56),(-.27,.60),(-.18,.55),(-.14,.42),(-.02,.32),(.14,.30),(.26,.40),(.34,.60),(.48,.70),(.60,.60),(.62,.42),(.54,.24),(.42,.14),(.28,.05),(.10,-.02),(-.08,-.02),(-.22,.06),(-.30,.18),(-.32,.30),(-.38,.34)]
netz('hahn',[(W+u_*1.15,FI-.06,4.72+v_*1.15) for u_,v_ in H],[tuple(range(len(H)))],eisen)
# Laterne am Haken, Feuerstelle auf Brettern
kiste(-5.92,5.3,0,.12,.12,2.9,eisen); rohr([(-5.92,5.3,2.85),(-5.92,5.2,3.0),(-5.92,5.12,2.85)],.03,eisen); setz('wooden_lantern_01',-5.92,5.12,2.1,1.15,.4)
for j in range(7): kiste(-10.2,2.6+(j-3)*.36,.08,2.9+R.uniform(-.3,.3),.31,.07,holz,R.uniform(-.03,.03),.01)
for n_,x,y,k,d in (('wooden_crate_01',-14.0,2.6,1.3,.4),('wine_barrel_01',14.3,2.6,1.2,0)): setz(n_,x,y,.05,k,d)
neuerstoff('wooden_crate_01',stoff('dark_wood',1.6,(1,.85,.7),.8,sat=.6)); setz('stone_fire_pit',-10.2,2.6,.13,1.05)
# Moos in den Fugen, welkes Laub, vom Wind gegen den First gedrückt, und die Sandspur des Sandmanns
for x,y,p in nest(R,170,(-15,15,-8,5.4),lambda x,y:.15+.85*ss(3.0,5.2,abs(y-.5)),.6,7): gras(x,y,.05,R.uniform(.10,.24),R)
lb=blattstoff('welk',(.10,.060,.022),(.05,.035,.016),.6); blaetter([((x,y,.13),(R.gauss(0,.4),R.gauss(0,.4),1)) for x,y,p in nest(R,620,(-14.5,14.5,-7,5.5),lambda x,y:.12+.85*ss(3.6,5.4,y-ver(x)),.8,40)],lb,R,(.07,.15),False)
sand=rauh(glatt('sand',(.42,.33,.20),.9),60,.006,.5); V=[];F=[]; nx,ny=150,50
for j in range(ny):
    for i in range(nx): x=3.6+4.4*i/(nx-1); y=3.4+2.2*j/(ny-1); d_=((x-5.4-.5*(y-4.4))/1.7)**2+((y-4.75)/.55)**2; V.append((x,y,-.05+.36*math.exp(-d_*1.4)+.10*n(x,y,1.1,3)*math.exp(-d_*.5)+.012*math.sin(x*16+y*9)))
F=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]; netz('sand',V,F,sand,True)
# Traufe: Das Dach hört auf. Eine durchhängende Rinne, Moos und Laub darin, darunter weit unten die Gasse mit letzten Lichtern
import haus; TY=lambda x:TR+ver(x)-.62; kupf=fleck(glatt('rinne',(.075,.11,.10),.42,.75),1.2,(.45,.6,.6),(1.2,1.0,.85)); dz=lambda x:-.14-.10*n(x,3,.21)-.16*math.exp(-((x-3.2)/2.2)**2)
V=[(x*.25,TY(x*.25)-.17*math.cos(k*math.pi/8),dz(x*.25)-.17*math.sin(k*math.pi/8)) for x in range(-66,67) for k in range(9)]; netz('rinne',V,[(9*i+k,9*i+k+1,9*i+k+10,9*i+k+9) for i in range(132) for k in range(8)],kupf,True)
for sy in (-1,1): rohr([(x*.5,TY(x*.5)+sy*.17,dz(x*.5)+.01) for x in range(-33,34)],.022,kupf)
for i in range(-15,16): x=i*1.05+.2; rohr([(x,TY(x)-.19,dz(x)+.02),(x,TY(x)-.10,dz(x)-.19),(x,TY(x)+.3,dz(x)-.10)],.024,eisen)
blaetter([((x,TY(x)+R.gauss(0,.07),dz(x)-.05+.05*R.random()),(R.gauss(0,.5),R.gauss(0,.5),1)) for x in (R.uniform(-15,15) if R.random()<.4 else R.gauss(R.choice((-9,-2.5,3.2,10)),.7) for _ in range(900))],lb,R,(.07,.16),False)
wand=fleck(stoff('castle_brick_broken_06',4.2,(.74,.82,1.0),.8,.8,.05,1.2,False,.4),.5,(.45,.50,.55),(1.2,1.15,1.05)); kiste(0,TR+1.1,-9.5,42,1.0,9.3,wand,-.065); WY=lambda x:TR+.59-.065*x
for i,x in enumerate((-14.2,-10.6,-6.4,-1.8,2.9,7.1,11.0,14.6)): # Fenster unter der Traufe, manche noch wach
    y=WY(x); an=i in (1,3,4,6); kiste(x,y,-2.62,.92,.10,1.35,leucht('unten%d'%i,(1,.46,.15),.30+.14*(i%3)) if an else dunkel); [kiste(x+d,y-.05,-2.70,w_,.14,1.5,holz,0,.01) for d,w_ in ((-.5,.12),(.5,.12),(0,.05))]; [kiste(x,y-.05,z_,1.1,.14,h_,holz,0,.01) for z_,h_ in ((-1.98,.05),(-1.33,.14))]; kiste(x,y-.16,-2.84,1.4,.4,.14,wand,0,.03)
    for d in (-1,1): o=kiste(x+d*.86,y-.10,-2.66,.56,.05,1.36,holz,0,.01); o.rotation_euler.z=d*R.uniform(.1,.5)
for x in range(-16,17): kiste(x*1.02,WY(x)-.32,-.62,.13,.9,.16,holz,0,.02)
for x in (-8.4,9.1): rohr([(x,TY(x),-.35),(x,WY(x)-.12,-.95),(x,WY(x)-.12,-9)],.085,kupf)
sitz((13.0,4.4),(-12.75,5.3),(6.5,5.3),(9.3,4.6),(-8.3,4.7),(3.05,5.7),(W-.6,FI))
X=vier(M=.20,F=.9,lampen=((-5.92,4.9,2.3),(-8.3,4.0,.9),(9.3,4.1,.9)),mond=(-4,17,12.5),wolke=(9,17,12)); X['M'][0][0].data.color=(.52,.70,1); X['M']=(X['M'][0],(.10,.16,.34),.10)
rechnen('dach',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
