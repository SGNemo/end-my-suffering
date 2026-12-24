import sys; sys.path.insert(0,sys.argv[1]); from lib import *; from licht4 import *
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(27)
n=lambda x,y,f,k=0: noise.noise(Vector((x*f,y*f,k)))
pl=zwei((('medieval_blocks_02',6.5),dict(ton=(.62,.72,.95),hell=.72,rau=.85,nass=.12,relief=.45,objekt=False,sat=.3)),(('medieval_blocks_02',6.5),dict(ton=(.60,.70,.92),hell=.42,rau=.06,nass=-.03,relief=.05,objekt=False,sat=.3))); pl.node_tree.nodes['zwei'].inputs['IOR'].default_value=2.4; st=stoff('castle_wall_slates',5.0,(.72,.80,.98),.8,sat=.35); sch=stoff('roof_slates_02',3.2,(.70,.80,1.05),.75,.75,.12,1,True,.5); eisen=glatt('eisen',(.03,.03,.035),.4,.8)
# Terrasse, dahinter fällt es ab in die Tiefe
g=boden(lambda x,y:.03*n(x,y,.5),pl,(420,220),(-20,20),(-16,6.2)); attribut(g,lambda x,y:(n(x,y*1.5,.24,2)+.35*n(x,y*1.5,.8,6)-.06)/.14); kiste(0,6.6,-9,60,.8,9.02,st)
# Zinnen und Balustrade
for i in range(-9,10):
    x=i*1.72+.4
    if -1.4<x<0.4: continue
    kiste(x,6.45,0,1.72,.62,.62,st,0,.04)
    if i%2: kiste(x,6.45,.60,1.12,.66,.72,st,0,.06); kiste(x,6.45,1.30,1.26,.80,.12,st,0,.04)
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
# Vorn: Schornsteine, Wasserspeier, Laterne, Kram
for x,y in ((-13.0,5.2),(12.9,5.0)): kiste(x,y,0,1.5,1.2,2.3,st,0,.05); kiste(x,y,2.3,1.75,1.45,.18,st,0,.04); [walze(x+d,y,2.45,.2,.55,sch,14) for d in (-.36,.36)]
grau=stoff('castle_wall_slates',4,(.72,.80,.95),1.0,sat=.2); neuerstoff('gothic_statue',grau); neuerstoff('lion_head',grau)
for x,d in ((-7.8,.3),(8.5,-.3)): kiste(x,5.9,0,1.5,1.3,.8,st,0,.05); setz('gothic_statue',x,5.9,.8,1.45,d)
kiste(-5.92,5.6,0,.14,.14,2.9,eisen); rohr([(-5.92,5.6,2.85),(-5.92,5.35,3.0),(-5.92,5.15,2.85)],.03,eisen); setz('wooden_lantern_01',-5.92,5.12,2.1,1.15,.4)
for n_,x,y,k,d in (('wooden_crate_01',-14.2,3.4,1.4,.4),('wine_barrel_01',14.2,3.0,1.2,0),('wooden_crate_01',11.2,5.2,1.3,-.2)): setz(n_,x,y,0,k,d)
neuerstoff('wooden_crate_01',stoff('dark_wood',1.6,(1,.85,.7),.8,sat=.6)); setz('stone_fire_pit',-10.2,2.6,-.02,1.05)
X=vier(M=.22,F=.9,lampen=((-5.92,4.9,2.3),),mond=(-4,17,12.5),wolke=(9,17,12)); X['M'][0][0].data.color=(.52,.70,1); X['M']=(X['M'][0],(.10,.16,.34),.10)
rechnen('dach',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
