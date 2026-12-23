"""Orte der Ereignisse und die Landschaft der Map: python orte.py <name|all> [vorschau]. Je Ort: _a Farbe, _n Normalen, _l farbiges Licht, _z Tiefe."""
import sys,math,os; import lib2 as lib; from lib2 import *
which=sys.argv[1]; PRE=len(sys.argv)>2; os.makedirs('orte',exist_ok=True)
s=reset(); lib.STYLE='plain'; s.view_settings.view_transform='Standard'; s.view_settings.look='None'; R=random.Random(5)
def ov(kind):
    m=bpy.data.materials.new(kind); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; N.clear(); e=N.new('ShaderNodeEmission'); o=N.new('ShaderNodeOutputMaterial'); L.new(e.outputs[0],o.inputs[0])
    if kind=='n':
        g=N.new('ShaderNodeNewGeometry'); v=N.new('ShaderNodeVectorMath'); v.operation='MULTIPLY_ADD'; v.inputs[1].default_value=v.inputs[2].default_value=(.5,.5,.5); L.new(g.outputs['Normal'],v.inputs[0]); L.new(v.outputs[0],e.inputs[0])
    else:
        c=N.new('ShaderNodeCameraData'); d=N.new('ShaderNodeMath'); d.operation='DIVIDE'; d.inputs[1].default_value=60; L.new(c.outputs['View Distance'],d.inputs[0]); L.new(d.outputs[0],e.inputs[0])
    return m
nm,zm=ov('n'),ov('z'); grey=bpy.data.materials.new('grey'); grey.use_nodes=True; b=grey.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.8,.8,.8,1); b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0
def shoot(name,loc,target,lens=50):
    camera(loc,target,lens).data.clip_end=300; vl=s.view_layers[0]; s.cycles.max_bounces=2; w,h=(640,360) if PRE else (1920,1080); vs=s.view_settings
    vs.view_transform='Standard'; vl.material_override=None; render(f'orte/{name}_a.png',w,h,8)
    vs.view_transform='Raw'; s.cycles.use_denoising=False; vl.material_override=nm; render(f'orte/{name}_n.png',w,h,8); vl.material_override=zm; render(f'orte/{name}_z.png',w,h,4)
    vs.view_transform='Standard'; vl.material_override=grey; s.cycles.use_denoising=True; render(f'orte/{name}_l.png',w if PRE else 1280,h if PRE else 720,24); vl.material_override=None
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
def ground(col,z=-.03): plate([(-60,-30),(60,-30),(60,80),(-60,80)],.02,mat(col),None,(0,0,z),(-90,0,0))
def grass(n,x,y,cols,h=(.2,.5),keep=lambda x,y:True):
    for _ in range(n):
        a,b_=R.uniform(*x),R.uniform(*y)
        if keep(a,b_):
            for k in(-.1,.02,.12): lathe([(.05,0),(0,R.uniform(*h))],mat(R.choice(cols)),None,(a+k,b_,-.03),(0,k*160,0),seg=4)
def arc(p,c,r,a0,a1,rad,m,flat=1,n=9):
    """Bogen in der YZ-Ebene (Gesicht blickt nach +X)."""
    tube([(c[0],c[1]+r*math.cos(math.radians(a0+(a1-a0)*i/n)),c[2]+flat*r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)],rad,m,p)

def brunnen():
    world('#2a3560',.25); ground('#26324e'); light('SUN',(-6,-6,9),.7,'#8fa8ff',.05,(0,0,0))
    st=['#8f97b8','#7c84a8','#a3aac6','#6d759a']
    q=fig((0,0,0),0)
    for ring in range(4):
        for i in range(16):
            a=2*math.pi*(i+.5*(ring%2))/16; o=sph((1.95*math.cos(a),1.95*math.sin(a),.25+.42*ring),(.24,.38,.23),mat(R.choice(st)),q,(0,0,math.degrees(a)),seg=14)
    lathe([(1.9,1.72),(2.25,1.74),(2.28,1.95),(1.9,1.98),(1.72,1.95),(1.72,1.72)],mat('#b3bad4'),q)
    lathe([(1.72,1.9),(1.72,1.99)],mat('#5fd8ff'),q); [lathe([(r0,1.99),(r0+.07,2.0),(r0+.07,1.99)],mat('#c8f6ff'),q) for r0 in()]
    for x in(-1.9,1.9): tube([(x,0,1.8),(x*.97,0,4.6)],[.15,.12],mat('#7a5a48'),q)
    tube([(-2.2,0,4.1),(2.2,0,4.1)],.12,mat('#8a6650'),q); tube([(0,0,4.1),(.03,0,3.1)],.035,mat('#d8c8a0'),q)
    lathe([(.24,0),(.32,.5)],mat('#a87850'),q,(0,0,2.6)); lathe([(.33,.12),(.33,.17)],mat('#d8dcec'),q,(0,0,2.6))
    for sg in(-1,1):
        for k in range(6):
            for j in range(7): plate([(-.24,0),(.24,0),(.24,.5),(0,.58),(-.24,.5)],.06,mat(R.choice(['#5a4a86','#6a5a9a','#4a3c74'])),q,(-1.55+.52*j,sg*(1.55-.24*k),4.35+.26*k),(sg*-42,0,0))
    lathe([(.0,-2.4),(.09,-2.35),(.09,2.35),(0,2.4)],mat('#8a7ab8'),q,(0,0,5.95),(0,90,0)); sph((2.45,0,6.0),.2,mat('#ffe08a'),q)
    # Etwas schaut heraus: Hände am Rand, Zylinder, Augen
    g=mat('#7ad0c0'); 
    for x in(-.95,.95):
        for k in range(4): tube([(x+.17*k-.25,-1.6,1.75),(x+.17*k-.25,-1.95,2.1),(x+.17*k-.25,-2.3,1.75)],[.075,.085,.07],g,q)
    sph((0,-.75,1.95),(.88,.7,.62),g,q); 
    for x in(-.34,.34): sph((x,-1.32,2.18),.23,mat('#fff6c8'),q); sph((x+.03,-1.53,2.17),.09,mat('#101428'),q)
    lathe([(.75,0),(.78,.05),(.75,.1)],mat('#2c2a58'),q,(0,-.7,2.5),(0,8,0)); lathe([(.46,.05),(.5,.95),(.0,.96)],mat('#3a3872'),q,(0,-.7,2.5),(0,8,0)); lathe([(.475,.12),(.485,.3)],mat('#ffc84a'),q,(0,-.7,2.5),(0,8,0))
    light('POINT',(0,-.6,1.5),260,'#40c8ff',.4); light('POINT',(0,-3.2,3),120,'#6ab8ff',.6); light('POINT',(3.4,-2.4,2.6),110,'#ffc060',.2)
    lathe([(.2,0),(.2,.5)],mat('#ffd070'),None,(3.4,-1.2,1.55)); tube([(3.4,-1.2,0),(3.42,-1.2,1.5)],.09,mat('#6a4a40')); lathe([(.27,.5),(0,.8)],mat('#4a3a4a'),None,(3.4,-1.2,1.55))
    for x,y,h in((-8,8,8),(-5,10,9),(-1.5,12,9),(3,11,8.5),(6.5,9,9),(10,11,9),(-11,6,8),(13,8,9),(-13,12,11),(8,15,12),(-7,15,12),(1,17,12)): fir((x,y,0),h,R.choice(['#2c4668','#34527a','#263c5c']),5)
    grass(260,(-12,12),(-6,7),['#3c5480','#48649a','#2f4470'],keep=lambda x,y:x*x+y*y>8)
    for i in range(24): a=R.uniform(0,6.28); r=R.uniform(2.7,4.5); sph((r*math.cos(a),r*math.sin(a),0),(R.uniform(.12,.3),.2,.1),mat(R.choice(st)),seg=10)
    shoot('brunnen',(2.6,-14.5,6.0),(2.2,0,3.3),36)

def riesenkind():
    world('#3a3f78',.4); ground('#3f7a5a'); light('SUN',(6,-5,8),1.6,'#ffe2b0',.08,(0,0,0)); light('POINT',(-7,-3,8),900,'#7a8cff',1)
    sk=mat('#f2b48e');ck=mat('#ff7a6a');ha=mat('#e8823a');pj=mat('#4a86d8');wh=mat('#f6efe0');ap=mat('#e85a78');ln=mat('#5a2a28');bl=mat('#ffd25a')
    # liegt auf der Seite, Kopf links auf dem Arm
    sph((-4.0,0,2.0),(2.0,1.85,1.9),sk); sph((-4.35,.35,2.45),(1.95,1.85,1.75),ha)
    for i in range(6): a=.5*i; tube([(-5.0+.3*i,-.8,4.0-.05*i),(-4.9+.35*i,-1.35,3.7),(-4.5+.32*i,-1.6,3.35)],[.2,.17,.03],ha)
    tube([(-4.4,-.2,4.1),(-4.6,-.3,4.8),(-4.1,-.3,5.0),(-4.0,-.3,4.65)],[.14,.12,.09,.03],ha)
    for x,c in((-4.75,-1),(-3.35,1)): tube([(x-.38,-1.72,2.25),(x,-1.86,2.05),(x+.38,-1.72,2.25)],.06,ln); sph((x-.1*c*0,-1.6,1.45),(.36,.22,.26),ck); [tube([(x+k*.25,-1.82,2.1),(x+k*.36,-1.9,1.92)],.03,ln) for k in(-1,0,1)]
    sph((-4.02,-1.9,1.8),(.24,.24,.2),mat('#ee9a78')); sph((-4.0,-1.72,1.15),(.42,.2,.36),mat('#7a2030')); sph((-4.0,-1.82,1.0),(.26,.14,.15),mat('#ff8a9a')); plate([(-.12,0),(.12,0),(.1,.16),(-.1,.16)],.06,wh,None,(-4.0,-1.88,1.32))
    for x in(-6.0,): sph((x,.0,1.9),(.25,.42,.5),sk)
    limb((-2.6,-.9,.75),(-4.4,-1.9,.35),.5,.38,pj,None); [sph((-4.9+.17*k,-2.25+.03*k,.35),(.15,.3,.14),sk,seg=14) for k in range(4)]; sph((-4.65,-2.0,.35),(.42,.32,.28),sk)
    # Bauch, Schürze mit Tasche
    sph((.1,0,1.9),(3.0,2.0,1.9),pj); sph((.1,-.32,1.75),(2.35,1.85,1.65),ap)
    plate([(-.9,0),(.9,0),(1.0,1.1),(-1.0,1.1)],.12,mat('#ffb0c0'),None,(.5,-2.2,1.05),(-14,0,0)); tube([(-.5,-2.08,2.14),(.5,-2.16,2.1),(1.5,-2.08,2.14)],.05,wh); sph((.5,-2.24,1.6),.17,mat('#e85a78')); sph((.36,-2.24,1.72),.13,mat('#e85a78')); sph((.64,-2.24,1.72),.13,mat('#e85a78'))
    plate([(-.33,0),(.33,0),(.33,.95),(-.33,.95)],.05,bl,None,(.75,-2.02,1.75),(-10,14,0),bev=.04); sph((.88,-2.1,2.35),.14,mat('#fffbe0'))
    for x in(-1.55,2.0): tube([(x,-1.5,2.9),(x*.8,-.6,3.75)],.13,mat('#ffb0c0'))
    for i in range(6): sph((-1.55+.62*i,-2.08+.22*abs(i-2.5)**1.3*.5,.55),.3,mat('#ffb0c0'),seg=14)
    # Decke mit Flicken, Füße
    sph((4.4,.2,1.35),(3.1,1.9,1.4),mat('#7a4aa8'))
    for i in range(8): a=[-1.7,-.6,.5,1.6,-1.2,0,1.1,-.2][i]; z=[.55,.7,.65,.5,-.15,-.05,-.15,1.15][i]; x=4.4+a; y=-1.9*math.sqrt(max(.05,1-(a/3.1)**2-(z/1.4)**2)); plate([(-.32,-.3),(.32,-.3),(.32,.3),(-.32,.3)],.05,mat(R.choice(['#ffd25a','#5ac8b0','#ff8a5a','#9a7ae0'])),None,(x,y+.12,1.35+z),(-25*z,0,a*14))
    for x,z in((7.6,.9),(8.1,.8)): sph((x,-.8,z),(.45,.6,.95),sk); [sph((x-.3+.2*k,-1.3,z+.9-.05*abs(k-1)),.16,sk,seg=12) for k in range(4)]
    # Teddy-Baum im Arm: eine ganze Tanne
    fir((2.6,-2.8,-.1),2.6,'#2f9a6a',4); fir((-7.6,-1.6,0),1.9,'#2f8a62',4); fir((9.6,.5,0),2.3,'#37a070',4)
    for x,y,h in((-9,6,4),(-6,8,5),(-2,8,4.4),(2,9,5),(6,7,4.2),(10,8,5),(13,6,4),(-13,7,5),(16,9,5)): fir((x,y,0),h,R.choice(['#2a6e70','#327a6a','#245a6a']),4)
    sph((9.5,22,13.5),2.3,mat('#fff0b0')); sph((10.7,20.5,14.1),2.0,mat('#1c1f4a'))
    grass(300,(-14,16),(-7,5),['#58a86a','#6cc07a','#44905e'],(.25,.6),lambda x,y:y<-2.4 or y>2.5)
    for i in range(16): x=R.uniform(-11,13); sph((x,R.uniform(-5,-3),.28),.14,mat(R.choice(['#ffe07a','#ff9ac0','#ffffff'])),seg=8)
    for x0,w,c in((-16,13,'#2f6a5a'),(6,16,'#35745e'),(26,13,'#2f6a5a')): sph((x0,22,-2),(w,4,5.5),mat(c))
    shoot('riesenkind',(1.6,-20,7.6),(1.6,0,3.0),38)

def suppe():
    world('#3a1a4a',.35); ground('#6a3a7a'); ir=mat('#2c2440');gr=mat('#8aff3a');sk=mat('#b8e07a');cl=mat('#d8348a');c2=mat('#8a1e68');ht=mat('#4a2aa0');hr=mat('#f0f0ff')
    light('POINT',(0,-.3,3.6),700,'#a0ff50',.4); light('POINT',(0,-1.6,.5),420,'#ff8a30',.4); light('SUN',(7,-6,6),.8,'#ff9ad8',.05,(0,0,0))
    lathe([(.5,.35),(1.35,.6),(1.75,1.25),(1.75,1.85),(1.45,2.3),(1.62,2.45),(1.62,2.58),(1.4,2.58)],ir); lathe([(1.4,2.5),(1.4,2.61)],gr)
    for a in range(3): t=.6+a*2.09; limb((1.1*math.cos(t),1.1*math.sin(t),.7),(1.35*math.cos(t),1.35*math.sin(t),0),.16,.1,ir,None)
    for x in(-1.72,1.72): arc2=[(x,-.1,1.9),(x*1.17,-.1,1.7),(x,-.1,1.45)]; tube(arc2,.07,mat('#c8a040'))
    for x,y,r in((-.7,-.6,.26),(.3,-.8,.2),(.75,-.3,.3),(-.2,.2,.22),(-.95,.0,.16),(.1,-.35,.13)): sph((x,y,2.6),r,mat('#c8ff7a'))
    sph((.35,-1.0,2.7),.2,mat('#ffffff')); sph((.38,-1.18,2.74),.09,mat('#e02a4a')); tube([(-.6,-1.05,2.5),(-.75,-1.35,2.95),(-.55,-1.4,3.2)],[.09,.07,.02],mat('#ff6a4a'))
    for i in range(7): a=i*.9; tube([(1.3*math.cos(a),1.3*math.sin(a)-.2,.05),(.2,-.2,.35)],.12,mat('#8a4a2a'))
    for i in range(9): x=-1.1+.28*i; lathe([(.2,0),(.13,.3),(0,.75+.25*(i%3))],mat('#ff9a2a' if i%2 else '#ffd84a'),None,(x,-1.0-.2*(i%2),.02),(0,x*8,0),seg=10)
    # Hexe hinter dem Kessel, blickt über den Rand zur Seite
    p=fig((-2.5,.9,0),-48,1.25)
    lathe([(1.25,0),(1.05,1.0),(.8,1.9),(.45,2.6)],cl,p,(0,0,0),(0,8,0)); lathe([(.85,1.75),(.95,1.9),(.6,2.55)],c2,p,(.05,0,.1),(0,10,0))
    sph((.62,0,3.0),(.56,.52,.6),sk,p); tube([(1.05,0,3.05),(1.45,0,3.0),(1.62,0,2.72)],[.17,.13,.05],sk,p); sph((1.36,-.16,3.0),.06,mat('#6a9a3a'),p); tube([(.9,-.3,2.62),(1.13,0,2.66),(.9,.3,2.62)],.05,mat('#5a1030'),p); sph((.95,0,2.5),(.22,.2,.18),sk,p)
    for y in(-.24,.24): sph((1.05,y,3.2),.15,mat('#fff27a'),p); sph((1.17,y,3.19),.06,mat('#200818'),p); tube([(1.1,y*1.7,3.42),(1.2,y*.4,3.32)],.045,hr,p)
    for y in(-.5,-.38,.38,.5): tube([(.45,y,3.3),(.4,y*1.25,2.7),(.55,y*1.2,2.0)],[.16,.14,.03],hr,p)
    lathe([(1.25,0),(1.28,.05),(.7,.14),(.5,.3)],ht,p,(.5,0,3.42),(0,-8,0)); tube([(.45,0,3.5),(.3,0,4.3),(-.1,0,4.9),(-.75,0,4.85)],[.55,.36,.2,.03],ht,p); lathe([(.57,0),(.52,.22)],mat('#ffd84a'),p,(.44,0,3.6),(0,-10,0))
    limb((.35,-.6,2.2),(1.2,-.9,2.0),.26,.2,cl,p); limb((1.2,-.9,2.0),(1.7,-.25,2.0),.2,.16,cl,p); sph((1.82,-.12,2.05),.17,sk,p)
    tube([(-.05,-.5,4.2),(-.45,-.35,2.45)],.07,mat('#c88a4a'));  sph((-.03,-.5,4.3),.13,mat('#c88a4a'))
    # Hocker, Schalen, Regal im Baum
    lathe([(.75,.7),(.75,.86)],mat('#b8683a'),None,(3.0,-1.3,0)); [tube([(3.0+.5*math.cos(t),-1.3+.5*math.sin(t),.7),(3.0+.65*math.cos(t),-1.3+.65*math.sin(t),0)],.08,mat('#8a4a2a')) for t in(.4,2.5,4.6)]
    lathe([(.2,.86),(.45,1.1),(.5,1.25),(.42,1.25)],mat('#f0f0ff'),None,(3.0,-1.3,0)); lathe([(.4,1.2),(.4,1.27)],gr,None,(3.0,-1.3,0)); tube([(3.2,-1.3,1.25),(3.7,-1.2,1.75)],.05,mat('#c88a4a'))
    gnarl((-7.2,5,0),9,1,'#3a1f52'); gnarl((6.2,6,0),9.5,-1,'#452460'); gnarl((-12,8,0),10,-1,'#2f1a44'); gnarl((12,9,0),11,1,'#2f1a44')
    for x,y,k,c in((-4.6,-1.8,1.6,'#ff4a6a'),(-5.2,-1.2,1.0,'#ff4a6a'),(4.9,-.4,1.4,'#ff7a3a'),(5.6,.2,.9,'#ff7a3a'),(-3.2,3.8,1.3,'#ffc83a')): shroom((x,y,0),k,False,c)
    for i in range(5): x=-6.5+3.1*i; tube([(x,4.6,7.5),(x+.05,4.6,5.5-.4*(i%2))],.025,mat('#c8b0e0')); lathe([(.05,.7),(.2,.55),(.32,0),(.3,-.25),(0,-.3)],mat(['#ff5a9a','#5ae0ff','#ffd84a','#8aff3a','#ff8a3a'][i]),None,(x+.05,4.6,4.9-.4*(i%2)))
    grass(170,(-9,11),(-5,5),['#8a4a9a','#a45ab4','#5a2f70'],(.2,.5),lambda x,y:abs(x+.5)>3.2 or y<-2.6)
    shoot('suppe',(1.9,-14.5,5.4),(1.7,0,3.15),37)

def fuchs():
    world('#1a2a4a',.35); ground('#2a4a4a'); fu=mat('#ff8a2a');wh=mat('#fff0d8');bk=mat('#2a1a2a');ve=mat('#2f8a5a');go=mat('#ffd23a')
    light('POINT',(1.55,-1.0,3.5),420,'#ffc060',.15); light('SUN',(-7,-5,8),.7,'#7aa8ff',.05,(0,0,0)); light('POINT',(-3,-3.5,3),160,'#ffa050',.5)
    tb=mat('#a8552a'); plate([(-2.9,-1.15),(2.9,-1.15),(2.9,1.15),(-2.9,1.15)],.22,mat('#1f7a50'),None,(0,-.6,1.7),(-90,0,0)); plate([(-3.05,-1.3),(3.05,-1.3),(3.05,1.3),(-3.05,1.3)],.16,tb,None,(0,-.6,1.58),(-90,0,0))
    for x in(-2.5,2.5): tube([(x,-1.5,1.6),(x*1.08,-1.6,0)],.15,tb); tube([(x,.3,1.6),(x,.3,0)],.15,tb)
    p=fig((-.2,1.0,.35),-78,1.3)
    sph((0,0,1.35),(.72,.82,1.1),ve,p); sph((.42,0,1.45),(.42,.45,.9),wh,p); tube([(.72,-.2,2.05),(.86,0,1.98),(.72,.2,2.05)],[.13,.06,.13],mat('#e03a4a'),p); [sph((.8,.0,z),.06,go,p,seg=10) for z in(1.2,1.5)]
    sph((.15,0,2.75),(.7,.78,.66),fu,p); sph((.6,0,2.6),(.5,.42,.32),wh,p); tube([(.65,0,2.68),(1.05,0,2.6),(1.3,0,2.56)],[.34,.2,.1],fu,p); tube([(.75,0,2.52),(1.2,0,2.47)],[.26,.09],wh,p); sph((1.36,0,2.6),.12,bk,p)
    for y in(-.5,.5):
        lathe([(.34,0),(.3,.3),(0,.95)],fu,p,(.1,y,3.15),(y*-16,-6,0),seg=16); lathe([(.2,0),(.17,.25),(0,.66)],bk,p,(.26,y,3.2),(y*-16,-6,0),seg=12); sph((.42,y*1.15,2.5),(.34,.36,.3),wh,p)
    for y in(-.28,.28): sph((.74,y,2.92),(.13,.17,.13),go,p); sph((.86,y,2.9),(.045,.05,.11),bk,p,seg=10); tube([(.78,y*1.75,3.12),(.9,y*.45,2.98)],.055,bk,p)
    tube([(1.18,-.28,2.42),(1.1,0,2.34),(1.05,.36,2.52)],.03,bk,p)
    limb((.25,-.8,1.75),(.85,-1.05,1.15),.25,.2,ve,p); limb((.85,-1.05,1.15),(1.35,-.75,1.45),.18,.15,fu,p); sph((1.42,-.7,1.5),.19,bk,p); limb((.25,.8,1.75),(.85,1.1,1.2),.25,.2,ve,p); limb((.85,1.1,1.2),(1.4,.85,1.15),.18,.15,fu,p); sph((1.45,.82,1.15),.19,bk,p)
    tube([(-1.4,1.5,.3),(-2.9,1.5,.5),(-3.5,1.5,1.7),(-2.9,1.6,2.9),(-2.5,1.6,3.5)],[.25,.5,.72,.5,.08],fu); sph((-2.72,1.55,3.2),(.38,.36,.5),wh)
    # Hut mit Feder
    lathe([(.95,0),(.97,.06),(.5,.12)],mat('#7a2a5a'),p,(.02,0,3.28),(0,-6,0)); lathe([(.5,.08),(.46,.55),(.3,.66),(0,.66)],mat('#8a3468'),p,(.02,0,3.28),(0,-6,0)); tube([(-.1,-.48,3.45),(-.35,-.75,4.0),(-.8,-.8,4.3)],[.05,.14,.02],mat('#5ae0ff'),p)
    # Karten: Fächer in der Hand, Reihe auf dem Tisch, Münzen, Lampe
    cs=['#ff4a4a','#ffd23a','#4ac8ff','#7ae05a','#c87aff']
    for i in range(5): a=-34+17*i; o=plate([(-.26,0),(.26,0),(.26,.86),(-.26,.86)],.03,wh,None,(-1.45+.1*i,-.95-.02*i,2.1),(-8,a,0),bev=.02); plate([(-.14,.3),(0,.16),(.14,.3),(0,.62)],.04,mat(cs[i]),None,(-1.45+.1*i,-.985-.02*i,2.1),(-8,a,0),bev=0)
    for i in range(3): plate([(-.34,-.5),(.34,-.5),(.34,.5),(-.34,.5)],.04,mat(['#b03a8a','#3a5ab8','#b03a8a'][i]) if i!=1 else wh,None,(-.55+.85*i,-1.15,1.86),(-90,0,-6+7*i)); plate([(-.16,-.22),(.16,-.22),(.16,.22),(-.16,.22)],.05,go if i!=1 else mat('#ff4a4a'),None,(-.55+.85*i,-1.15,1.88),(-90,0,39))
    for x,y,n in((-2.3,-1.0,5),(-2.6,-.6,3),(2.4,-1.3,4),(1.95,-1.45,2)): lathe([(.2,0),(.2,.07*n)],go,None,(x,y,1.82),seg=16)
    lathe([(.24,1.82),(.2,1.9),(.07,1.95),(.07,2.4),(.2,2.45)],mat('#c88a3a'),None,(1.75,-.4,0)); lathe([(.13,2.45),(.12,3.0)],wh,None,(1.75,-.4,0)); lathe([(.09,0),(.11,.14),(0,.48)],mat('#fff27a'),None,(1.75,-.4,3.02),seg=10); lathe([(.12,1.82),(.2,2.0),(.2,2.35),(.09,2.55),(.09,2.85)],mat('#4ac890'),None,(2.45,-.3,0),seg=16)
    for x,y,h in((-7,5,7),(-4.6,7,8),(-1.8,8,8),(1.5,8.5,8.5),(4.6,7,8),(7.5,5.5,7.5),(-9.5,7,9),(10.5,7,9),(13,9,10)): fir((x,y,0),h,R.choice(['#1f5a6a','#246a64','#1a4a62']),5)
    lathe([(1.0,0),(.95,1.2),(1.0,1.25),(0,1.3)],mat('#8a5a3a'),None,(4.6,.2,0)); lantern(fig((4.6,.0,1.3)),(0,0,0),1.5,60)
    grass(170,(-9,11),(-5,5),['#3a7a6a','#4a947a','#2a5a5a'],(.2,.5),lambda x,y:abs(x)>3.4 or y<-2.6)
    shoot('fuchs',(2.2,-14,5.2),(2.0,0,2.75),39)

def galgen():
    world('#5a4a8a',.5); light('SUN',(3,9,6),2.2,'#ffd890',.1,(0,0,0)); light('SUN',(-6,-6,7),1.1,'#9ab0ff',.1,(0,0,0))
    ground('#3a6a4a'); wd=mat('#8a4a2a');w2=mat('#6a3420');fe=mat('#2a3a9a');f2=mat('#4a5ad0');f3=mat('#7a4ac8');go=mat('#ffc02a');rd=mat('#d82a3a')
    sph((3.4,46,9),11,mat('#ffb84a')); sph((3.4,40,9),7.2,mat('#ffe27a'))
    for x0,z,w,c in((-26,2,16,'#5a3a8a'),(-6,1,20,'#6a48a0'),(20,2,22,'#5a3a8a'),(40,1,18,'#6a48a0')): sph((x0,34,0),(w,3,z+5),mat(c))
    for x0,w,c in((-10,12,'#2f7a52'),(9,14,'#3a8a5a'),(24,10,'#2f7a52')): sph((x0,14,-1),(w,4,3),mat(c))
    tube([(-3.4,.3,0),(-3.4,.3,7.6)],[.34,.28],wd); tube([(-4.0,.3,7.3),(3.4,.3,7.3)],[.26,.22],wd); tube([(-3.4,.3,5.3),(-1.4,.3,7.3)],.17,w2); sph((-3.4,.3,.1),(1.5,1.0,.5),mat('#4a8a5a'))
    tube([(2.75,.3,7.2),(2.75,.3,5.3)],.06,mat('#e8c88a')); q=fig((2.75,.3,3.9)); lathe([(.5,0),(.52,.1)],go,q); lathe([(.52,1.05),(.3,1.35),(0,1.45)],go,q); lathe([(.36,.1),(.42,.5),(.36,1.05)],mat('#ff7a3a'),q); [tube([(.5*math.cos(t),.5*math.sin(t),.05),(.5*math.cos(t),.5*math.sin(t),1.1)],.045,w2,q) for t in(.3,1.35,2.4,3.44,4.5,5.5)]
    # Rabe verbeugt sich auf einem Grabstein
    plate([(-1.35,0),(1.35,0),(1.35,1.5),(.9,2.0),(0,2.2),(-.9,2.0),(-1.35,1.5)],.8,mat('#8a92c0'),None,(-.6,-.6,0),bev=.05); plate([(-.12,0),(.12,0),(.12,.5),(.4,.5),(.4,.72),(.12,.72),(.12,1.0),(-.12,1.0),(-.12,.72),(-.4,.72),(-.4,.5),(-.12,.5)],.1,mat('#5a62a0'),None,(-.6,-1.03,.6))
    p=fig((-.7,-.6,2.15),-14,1.25)
    sph((0,0,1.35),(1.05,.72,.8),fe,p,(0,24,0)); sph((.35,0,1.05),(.72,.62,.6),f3,p,(0,24,0)); sph((1.15,0,1.05),(.6,.52,.52),fe,p); tube([(1.5,0,1.05),(2.1,0,.85),(2.45,0,.45)],[.27,.17,.02],go,p); tube([(1.5,0,.88),(2.0,0,.62)],[.18,.03],mat('#d8902a'),p)
    sph((1.42,-.4,1.22),.17,mat('#fff6d0'),p); sph((1.47,-.54,1.2),.08,mat('#180a2a'),p); arcm=[(1.42+.25*math.cos(t),-.52,1.22+.25*math.sin(t)) for t in [i*.63 for i in range(10)]]; tube(arcm,.035,go,p,cyclic=True); tube([(1.4,-.55,.98),(1.2,-.62,.3),(.7,-.62,.35)],.022,go,p)
    for i in range(6): tube([(-.75,-.12+.06*i,1.75),(-1.5,-.3+.13*i,2.3+.05*i),(-2.25,-.5+.2*i,2.75-.1*abs(i-2))],[.18,.17,.03],f2 if i%2 else fe,p)
    for i in range(6): tube([(-.1,-.72,1.75-.1*i),(.25+.03*i,-1.02,1.2-.14*i),(1.0+.16*i,-1.1,.62-.17*i)],[.17,.19,.04],[f2,f3,fe][i%3],p)
    for y in(-.28,.28): tube([(-.05,y,.75),(0,y,.05)],.075,go,p); [tube([(0,y,.06),(.35,y+k,.03)],.05,go,p) for k in(-.16,0,.16)]
    # gezogener Zylinder in der anderen Schwinge
    for i in range(3): tube([(-.3,.55,1.9),(.2,.9,2.6+.1*i),(.75+.12*i,.8,3.15+.12*i)],[.17,.2,.05],[fe,f2,f3][i],p)
    o=fig((.95,.7,3.35),0); o.parent=p; o.rotation_euler=(0,math.radians(38),0); lathe([(.72,0),(.74,.06),(.72,.1)],mat('#3a1a5a'),o); lathe([(.45,.08),(.5,.95),(0,.96)],mat('#4a2470'),o); lathe([(.465,.14),(.475,.34)],rd,o)
    for x,y,r in((-6.2,2,-6),(5.4,3.4,7),(7.4,2,-5),(-8.4,4,5)): plate([(-.6,0),(.6,0),(.6,1.3),(.35,1.75),(0,1.9),(-.35,1.75),(-.6,1.3)],.3,mat('#7a84b8'),None,(x,y,0),(0,r,0))
    grass(120,(-10,12),(-5,5),['#5aa86a','#7ac07a','#3a8a5a'],(.3,.7),lambda x,y:abs(x)>1.8)
    for i in range(14): x=R.uniform(-9,11); sph((x,R.uniform(-4.5,-2.5),.35),.17,mat(R.choice(['#ff5a5a','#ffe07a','#ff9ad0'])),seg=8)
    shoot('galgen',(2.3,-15.5,4.2),(2.1,0,4.1),37)

def shop():  # Nachtkiosk der Zahnfee
    world('#0a0a1e',.3); ground('#101024'); light('SUN',(-6,-6,9),.6,'#8f9cff',.05,(0,0,0)); light('POINT',(0,-1.2,4.2),420,'#ff9ad8',.3); light('POINT',(-3,-5,3),160,'#5ad8ff',.6)
    pk=mat('#ff3fa8');cy=mat('#2fe0ff');vi=mat('#8a4aff');dk=mat('#2a1c54');wh=mat('#fff2ff');gn=mat('#5affa0');go=mat('#ffd24a')
    # Bude: Theke, Pfosten, Rückwand, Markise, Dach
    plate([(-3.1,0),(3.1,0),(3.1,1.75),(-3.1,1.75)],.2,dk,None,(0,-1.2,0)); plate([(-3.35,-.45),(3.35,-.45),(3.35,.45),(-3.35,.45)],.16,cy,None,(0,-1.25,1.8),(-90,0,0))
    for k in range(5): plate([(-.46,0),(.46,0),(.46,1.15),(-.46,1.15)],.06,mat('#3a2470'),None,(-2.4+1.2*k,-1.34,.3))
    plate([(-3.0,0),(3.0,0),(3.0,5),(-3.0,5)],.1,mat('#1a1238'),None,(0,1.4,0))
    for x in(-3.05,3.05): plate([(-.12,0),(.12,0),(.12,5.2),(-.12,5.2)],.2,vi,None,(x,-1.1,0))
    for k in range(9): plate([(-.37,0),(.37,0),(.37,1.25),(-.37,1.25)],.07,pk if k%2 else wh,None,(-2.96+.74*k,-2.05,4.6),(-48,0,0)); sph((-2.96+.74*k,-2.08,4.6),(.37,.08,.2),pk if k%2 else wh,seg=16)
    plate([(-3.4,0),(3.4,0),(3.0,.5),(-3.0,.5)],.3,vi,None,(0,-.6,5.42))
    # Schild: großer Zahn mit Flügeln
    z=[(-.55,1.5),(-.85,1.25),(-.9,.8),(-.7,.35),(-.6,-.35),(-.4,-.6),(-.22,-.35),(-.12,.1),(0,.22),(.12,.1),(.22,-.35),(.4,-.6),(.6,-.35),(.7,.35),(.9,.8),(.85,1.25),(.55,1.5),(.2,1.42),(0,1.34),(-.2,1.42)]
    plate(z,.16,wh,None,(0,-.8,6.62),bev=.03)
    for sg in(-1,1):
        for k,(l,h,a) in enumerate(((1.9,.36,24),(1.6,.32,4),(1.15,.28,-16))): plate([(0,0),(l*.5*sg,h*.55),(l*sg,h*.3),(l*.9*sg,0),(l*.5*sg,-h*.35)],.08,cy,None,(.95*sg,-.8,7.32-.28*k),(0,-a*sg,0))
    # Regal mit Gläsern voller Zähne
    for zz in(2.75,3.75): plate([(-2.8,-.3),(2.8,-.3),(2.8,.3),(-2.8,.3)],.08,vi,None,(0,1.0,zz),(-90,0,0))
    for i,(x,zz,m) in enumerate(((-2.45,2.8,cy),(-1.8,2.8,gn),(1.75,2.8,pk),(2.4,2.8,go),(-2.4,3.8,pk),(-1.75,3.8,go),(1.8,3.8,cy),(2.45,3.8,gn))): lathe([(.24,0),(.27,.08),(.27,.5),(.17,.6),(.17,.68)],m,None,(x,.95,zz),seg=18); lathe([(.2,.68),(.2,.78),(0,.8)],wh,None,(x,.95,zz),seg=16)
    # Zahnfee: Dutt, Brille, breites Lückengrinsen, Flügel
    sk=mat('#ffb48a');ha=mat('#b48aff');kl=mat('#ff5ab0')
    for sg in(-1,1): plate([(0,0),(.7*sg,.95),(1.35*sg,1.05),(1.5*sg,.55),(1.0*sg,.05),(1.2*sg,-.45),(.7*sg,-.6)],.06,mat('#7af0ff'),None,(.42*sg,.45,2.75),(0,0,0))
    sph((0,.1,2.05),(.98,.75,.95),kl); sph((0,-.1,3.35),(.86,.74,.76),sk); sph((0,.18,3.62),(.95,.75,.72),ha); sph((.05,.15,4.42),(.42,.4,.36),ha); tube([(-.42,-.05,4.55),(.55,.0,4.35)],.045,go)
    for x in(-.36,.36): sph((x,-.78,3.42),(.27,.1,.27),mat('#e8fbff')); sph((x+.03,-.88,3.4),.085,mat('#1a0f2a')); tube([(x+.3*math.cos(t*math.pi/8),-.86,3.42+.3*math.sin(t*math.pi/8)) for t in range(17)],.04,go)
    tube([(-.07,-.9,3.44),(.07,-.9,3.44)],.035,go); sph((0,-.86,3.14),(.13,.14,.11),mat('#ff8a78'))
    sph((0,-.66,2.86),(.46,.16,.15),mat('#4a0f34')); [plate([(-.055,0),(.055,0),(.05,.13),(-.05,.13)],.04,wh,None,(x,-.83,2.85),bev=.01) for x in(-.27,-.13,.15,.28)]
    for sg in(-1,1): limb((.8*sg,-.1,2.45),(1.25*sg,-.95,2.1),.22,.17,kl,None); limb((1.25*sg,-.95,2.1),(.85*sg,-1.5,2.05),.15,.12,sk,None); sph((.78*sg,-1.55,2.06),(.2,.17,.15),sk)
    # Auf der Theke: Waage, Kasse, Zahnhaufen
    for i in range(16): sph((-2.2+R.uniform(-.45,.45),-1.45+R.uniform(-.2,.2),1.98+.1*(i%4)),(.1,.08,.13),wh,None,(R.uniform(-60,60),R.uniform(-60,60),0),seg=10)
    plate([(-.5,0),(.5,0),(.42,.62),(-.42,.62)],.5,vi,None,(2.15,-1.3,1.9)); plate([(-.32,0),(.32,0),(.32,.26),(-.32,.26)],.1,gn,None,(2.15,-1.6,2.5)); [sph((1.9+.17*k,-1.62,2.12),.055,(pk,go,cy,pk)[k],seg=8) for k in range(4)]
    # Laternenketten, Hocker, Wald, Pfützen
    for k in range(11): x=-6.2+1.24*k; zz=6.0-.9*math.cos((k-5)*.34) if abs(x)>3.2 else 6.05; sph((x,-1.6,zz-.45),(.16,.16,.2),(pk,cy,go,gn)[k%4],seg=12)
    for x in(-4.4,4.5): lathe([(.5,1.0),(.5,1.14),(0,1.16)],pk,None,(x,-2.2,0)); tube([(x,-2.2,0),(x,-2.2,1.0)],.07,cy); lathe([(.42,0),(.4,.06),(0,.08)],cy,None,(x,-2.2,0))
    for x,y,h in((-8,5,8),(-5.4,6,9.5),(-11,7,10),(5.6,6,9),(8.2,5,8),(11,7,10),(14,8,10),(-14,9,11),(17,9,11),(-2,9,11),(2.5,9,11)): fir((x,y,0),h,R.choice(['#1a2a6a','#2a1f6a','#143a6a']),5)
    grass(90,(-11,14),(-1,5),['#2a3a8a','#3a2a8a'],(.2,.5),lambda x,y:abs(x)>3.8)
    shoot('shop',(2.4,-15.5,4.4),(2.7,0,4.15),33)

def karte():
    """Die ganze Reise von oben: links der Karren, rechts der Glockenturm im Moor."""
    world('#7a88b8',.3); light('SUN',(-7,-4,9),2.4,'#ffffff',.04,(0,0,0)); ground('#3c6a58',-.1)
    def H(x,y): return 0
    # Moor rechts: Wasser und Inseln
    def blob(cx,cy,rx,ry,col,z,n=48,j=.07): plate([(cx+rx*(1+R.uniform(-j,j))*math.cos(2*math.pi*i/n),cy+ry*(1+R.uniform(-j,j))*math.sin(2*math.pi*i/n)) for i in range(n)],.01,mat(col),None,(0,0,z),(-90,0,0),bev=0)
    for cx,cy,rx,ry in((25,2,11,9),(16,-7,7,3.6),(17,9,6,3.4),(31,-9,9,5)): blob(cx,cy,rx,ry,'#4a6a4a',-.07); blob(cx,cy,rx*.93,ry*.9,'#2f6a78',-.05)
    for i in range(34):
        x,y=R.uniform(12,36),R.uniform(-13,12); blob(x,y,R.uniform(.7,2.0),R.uniform(.4,1.0),'#5f7a4c',-.03,24)
        if i%2: gnarl((x,y,0),R.uniform(1.8,3.0),R.choice((-1,1)),'#4a3f58')
    # Fluss durch die Mitte
    pts=[(1,26),(2.5,16),(.5,9),(3,3),(1.2,-4),(4,-11),(2,-20),(4,-34)]; tube([(x,y,-.25) for x,y in pts],[.9,.9,1.0,.85,1.0,1.1,1.3,1.5],mat('#2f6a88'))
    for x,y in((1.9,6.0),(2.0,-1.0),(2.6,-8.0)):
        q=fig((x,y,.35),8); [plate([(-.14,-.55),(.14,-.55),(.14,.55),(-.14,.55)],.07,mat('#9a6a44'),q,(-1.5+.3*k,0,.25*math.sin(math.pi*k/10)),(-90,0,0)) for k in range(11)]
    # Berge oben
    for i in range(26):
        x=-44+3.6*i+R.uniform(-1,1); y=R.uniform(19,27); h=R.uniform(3,6); lathe([(h*.75,0),(h*.5,h*.3),(h*.34,h*.6),(h*.1,h*.9),(0,h)],mat(R.choice(['#6a6488','#7a7298','#5a5678'])),None,(x,y,-.1),(0,R.uniform(-5,5),R.uniform(0,90)),seg=9); lathe([(h*.2,h*.8),(h*.09,h*.94),(0,h*1.03)],mat('#dfe4f4'),None,(x,y,-.1),seg=9)
    c=['#2b6a66','#24595c','#347a6c','#1f4d55','#3f8a70']
    for i in range(1900):
        x,y=R.uniform(-44,14),R.uniform(-27,18)
        d=min(math.hypot(x-a,(y-b_)) for a,b_ in((-28,0),(-6,-9)))
        if x>9 and R.random()<(x-9)/5: continue
        if abs(x-(1.8+1.0*math.sin(y*.42)))<2.0: continue
        dens=.5+.5*math.sin(x*.33+1.3*math.sin(y*.31))*math.cos(y*.37+.5*x*.2)
        if d<3.6 or R.random()>dens*1.25: continue
        fir((x,y,-.05),R.uniform(1.5,2.7),R.choice(c),3)
    # Lager links
    q=fig((-29.3,2.2,0),0,1.5); tube([(-1.3,0,.75),(1.3,0,.75)],.35,mat('#8a5a34'),q); lathe([(1.0,-1.25),(1.05,0),(1.0,1.25)],mat('#e0cfa0'),q,(0,0,1.35),(0,90,0))
    for x in(-.8,.8): lathe([(.5,-.07),(.5,.07)],mat('#5a3820'),q,(x,-.95,.5),(90,0,0))
    for a in range(9): t=a*.7; sph((-27.6+.8*math.cos(t),-.9+.8*math.sin(t),.05),.22,mat('#8f8394'),seg=8)
    lathe([(.4,0),(.32,.5),(0,1.5)],mat('#ffb04a'),None,(-27.6,-.9,.1),seg=10)
    # Häuser, Gräber, Steinkreis, Pilze
    for x,y,r in((-17,-9.5,12),(-15,-10.6,-20),(-13.2,-9.2,30)):
        q=fig((x,y,0),r,1.0); plate([(-.9,0),(.9,0),(.9,1.2),(0,2.3),(-.9,1.2)],1.6,mat('#b8a888'),q); [plate([(-1.1,-.0),(1.1,0),(1.1,1.6),(-1.1,1.6)],.1,mat('#8a4a3a'),q,(sg*.5,0,1.75),(-90,0,0)) and None for sg in()]
        for sg in(-1,1): tube([(sg*1.05,-1.0,1.0),(0,-1.0,2.4)],.14,mat('#9a5040'),q); tube([(sg*1.05,1.0,1.0),(0,1.0,2.4)],.14,mat('#9a5040'),q)
        lathe([(1.5,0),(.05,1.5)],mat('#9a5040'),q,(0,0,1.15),(0,0,45),seg=4)
    for i in range(9): a=i*.7; plate([(-.3,0),(.3,0),(.24,1.5),(-.2,1.4)],.3,mat('#8a90aa'),None,(-9+1.9*math.cos(a),9+1.3*math.sin(a),0),(0,R.uniform(-8,8),R.uniform(-30,30)))
    for i in range(12): plate([(-.25,0),(.25,0),(.25,.6),(0,.85),(-.25,.6)],.14,mat('#8a90aa'),None,(9.5+R.uniform(-2.4,2.4),11+R.uniform(-1.3,1.3),0),(0,R.uniform(-12,12),0))
    for i in range(16): shroom((R.uniform(4,14),R.uniform(-14,-10),0),R.uniform(.7,1.5),False,'#d0506a')
    # Glockenturm
    q=fig((28.8,2.6,0),18,1.5); blob(28.8,2.0,5.2,2.8,'#6a7a58',.0)
    lathe([(1.7,0),(1.45,1.0),(1.35,4.6)],mat('#8a86a0'),q,seg=8); lathe([(1.55,4.6),(1.6,4.9),(1.3,4.95)],mat('#a8a4bc'),q,seg=8)
    for a in range(4): t=.78+a*1.57; tube([(1.15*math.cos(t),1.15*math.sin(t),4.9),(1.15*math.cos(t),1.15*math.sin(t),6.9)],.17,mat('#8a86a0'),q)
    lathe([(.75,0),(.6,.4),(.45,.8),(0,.95)],mat('#e0a03a'),q,(0,0,5.4)); lathe([(1.75,6.85),(1.0,7.8),(.0,10.0)],mat('#5a3a5a'),q,seg=8); plate([(-.35,0),(.35,0),(.35,.8),(0,1.15),(-.35,.8)],.2,mat('#ffb84a'),q,(0,-1.42,2.4)); 
    grass(800,(-38,36),(-26,17),['#4a8a70','#5a9a7c','#3a7560'],(.2,.45))
    shoot('karte',(.5,-52,46),(.5,-.8,0),36)

for n in(['brunnen','riesenkind','suppe','fuchs','galgen','shop','karte'] if which=='all' else which.split(',')): clear(); globals()[n]()
