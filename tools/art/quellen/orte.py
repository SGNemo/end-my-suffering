"""Orte der Ereignisse, düster: python orte.py <name,...|all> [vorschau]. Je Ort: _b beleuchtetes Bild, _a Farbe, _n Normalen, _z Tiefe.
   Ein Schritt in der Welt sind rund 113 Bildpunkte, die Hauptfigur steht bei x = 740, weil links der Held groß im Bild ist."""
import sys,math,os,random; import lib2 as lib; from lib2 import *
which=sys.argv[1]; PRE=len(sys.argv)>2; os.makedirs('orte',exist_ok=True); s=reset(); R=random.Random(5); TAU=2*math.pi
lerp=lambda a,b,t:a+(b-a)*t; ST=[]
def pm(col,rough=.6,emit=0,metal=0,bump=0,sc=6,spec=.4):
    """Stoff: Farbe, Rauheit, Leuchten, Unebenheit."""
    k=('pm',col,rough,emit,metal,bump,sc,spec)
    if k in lib._m: return lib._m[k]
    m=bpy.data.materials.new(col); m.use_nodes=True; nt=m.node_tree; N,L=nt.nodes,nt.links; b=N['Principled BSDF']; c=hexc(col); b.inputs['Base Color'].default_value=c; b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Specular IOR Level'].default_value=spec
    if emit: b.inputs['Emission Color'].default_value=c; b.inputs['Emission Strength'].default_value=emit
    if bump:
        g=N.new('ShaderNodeNewGeometry'); no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=sc; no.inputs['Detail'].default_value=8; no.inputs['Roughness'].default_value=.65; L.new(g.outputs['Position'],no.inputs['Vector'])
        f=no.outputs[0]; bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=min(1,bump); bp.inputs['Distance'].default_value=.12; L.new(f,bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
        r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.32; r.color_ramp.elements[1].position=.7; r.color_ramp.elements[0].color=tuple(x*.35 for x in c[:3])+(1,); r.color_ramp.elements[1].color=c; L.new(f,r.inputs[0]); L.new(r.outputs[0],b.inputs['Base Color'])
    lib._m[k]=m; return m
def over(kind):
    m=bpy.data.materials.new(kind); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; N.clear(); e=N.new('ShaderNodeEmission'); o=N.new('ShaderNodeOutputMaterial'); L.new(e.outputs[0],o.inputs[0])
    if kind=='n': g=N.new('ShaderNodeNewGeometry'); v=N.new('ShaderNodeVectorMath'); v.operation='MULTIPLY_ADD'; v.inputs[1].default_value=v.inputs[2].default_value=(.5,.5,.5); L.new(g.outputs['Normal'],v.inputs[0]); L.new(v.outputs[0],e.inputs[0])
    else: c=N.new('ShaderNodeCameraData'); d=N.new('ShaderNodeMath'); d.operation='DIVIDE'; d.inputs[1].default_value=60; L.new(c.outputs['View Distance'],d.inputs[0]); L.new(d.outputs[0],e.inputs[0])
    return m
nm,zm=over('n'),over('z')
def shoot(name,z=4.2,tz=4.2,lens=33,x0=740,ex=0):
    o=camera((0,-15.5,z),(0,0,tz),lens); o.data.clip_end=300; o.data.shift_x=(960-x0)/1920; vl=s.view_layers[0]; w,h=(960,540) if PRE else (1920,1080); vs=s.view_settings; vs.view_transform='Standard'; vs.look='None'; vs.exposure=ex
    import time; print("BAU",name,round(time.process_time())); vl.material_override=None; render(f"orte/{name}_b.png",w,h,16 if PRE else 40)
    if PRE: return
    vs.exposure=0; vs.view_transform='Raw'; s.cycles.use_denoising=False; s.cycles.max_bounces=0
    def rn(k,m,n): vl.material_override=m; s.cycles.samples=n; s.render.filepath=f'orte/{name}_{k}.png'; bpy.ops.render.render(write_still=True)
    rn('n',nm,8); rn('z',zm,4); vl.material_override=None
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
_b=bmesh.new(); bmesh.ops.create_uvsphere(_b,u_segments=20,v_segments=12,radius=1); KV=[v.co.copy() for v in _b.verts]; KF=[tuple(v.index for v in f.verts) for f in _b.faces]; _b.free()
def koerper(parts,m,p=None,vox=.035,glatt=6,disp=0,ds=.25,loc=(0,0,0),rot=(0,0,0),sc=1):
    """Verschmilzt Kugeln und Kapseln zu einem Leib. ('e',Ort,Maße[,Drehung]) oder ('c',a,b,r1,r2)."""
    vs=[];fs=[]
    def ball(c,r,ro=(0,0,0)):
        M=Matrix.Translation(c)@Matrix.Rotation(math.radians(ro[2]),4,'Z')@Matrix.Rotation(math.radians(ro[1]),4,'Y')@Matrix.Rotation(math.radians(ro[0]),4,'X')@Matrix.Diagonal((r[0],r[1],r[2],1)); k=len(vs); vs.extend(tuple(M@v) for v in KV); fs.extend(tuple(i+k for i in f) for f in KF)
    for q in parts:
        if q[0]=='e': r=q[2]; ball(q[1],(r,)*3 if isinstance(r,(int,float)) else r,*(q[3:] or ()))
        else:
            a,b,r1,r2=Vector(q[1]),Vector(q[2]),q[3],q[4]; n=max(2,int((b-a).length/max(.02,min(r1,r2)*.45)))
            for i in range(n+1): t=i/n; ball(a.lerp(b,t),(lerp(r1,r2,t),)*3)
    me=bpy.data.meshes.new('k'); me.from_pydata(vs,[],fs); me.update(); o=ob(me,'k',m,p); o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]; o.scale=(sc,)*3
    d=o.modifiers.new('r','REMESH'); d.mode='VOXEL'; d.voxel_size=vox; d.use_smooth_shade=True; d=o.modifiers.new('s','SMOOTH'); d.iterations=glatt; d.factor=.5
    if disp: t=bpy.data.textures.new('t','CLOUDS'); t.noise_scale=ds; t.noise_depth=4; d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=disp; d.mid_level=.5
    return o
def tuch(f,nu,nv,m,p=None,dick=.02,zu=False):
    """Stoff oder Haut als Fläche f(u,v), u und v von 0 bis 1."""
    vs=[f(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)]; W=nu+1; fs=[(j*W+i,j*W+i+1,(j+1)*W+i+1,(j+1)*W+i) for j in range(nv) for i in range(nu)]
    me=bpy.data.meshes.new('t'); me.from_pydata(vs,[],fs); me.update(); o=ob(me,'t',m,p); d=o.modifiers.new('s','SOLIDIFY'); d.thickness=dick; return o
def rau(seed): q=random.Random(seed); P=[(q.uniform(0,TAU),q.uniform(.6,1.4)) for _ in range(6)]; return lambda x:sum(math.sin(x*(k+1)*a+p)/(k+1) for k,(p,a) in enumerate(P))/1.8
def robe(lv,m,p=None,falten=11,tief=.10,seed=1,a0=0,a1=360,fetzen=0,nu=220,nv=60):
    """Gewand: lv = [(z, Mitte x, Mitte y, Breite, Tiefe)] von oben nach unten, Falten werden nach unten tiefer."""
    n=rau(seed); n2=rau(seed+9)
    def f(u,v):
        a=math.radians(lerp(a0,a1,u)); t=v*(len(lv)-1); i=min(len(lv)-2,int(t)); w=t-i; w=w*w*(3-2*w); z,cx,cy,rx,ry=(lerp(lv[i][k],lv[i+1][k],w) for k in range(5)); k=tief*(.15+v)*(math.sin(a*falten+2.2*n(a)+v*1.5)*.7+.5*n2(a*3))
        return (cx+(rx+k)*math.sin(a),cy-(ry+k)*math.cos(a),z+(fetzen*v**6*(n(a*7)+n2(a*13)) if fetzen else 0))
    return tuch(f,nu,nv,m,p)
def kapuze(c,r,m,p=None,oeff=52,spitz=.25,vor=.18,lang=.72,seed=3):
    """Kapuze um den Kopf c, offen nach vorn (-Y)."""
    n=rau(seed)
    def f(u,v):
        a=math.radians(lerp(oeff,360-oeff,u)); e=lerp(.02,lang,v)*math.pi; rand=abs(2*u-1)**5; q=r*(1+.05*n(a*2+v*5))*math.sin(e)**.8; y=-q*1.12*math.cos(a)-vor*rand*math.sin(e)
        return (c[0]+q*math.sin(a),c[1]+y+spitz*.5*(1-v)**3,c[2]+r*1.18*math.cos(e)+spitz*(1-v)**4)
    return tuch(f,90,40,m,p,.05)
def gesicht(loc,sc,m,p=None,rot=(0,0,0),lip=None,vox=.018,mager=0,rund=0):
    q=fig(loc,rot[2],sc); q.rotation_euler=[math.radians(a) for a in rot]; q.parent=p; P=[('e',(0,.06,.14),(.40,.47,.47)),('e',(0,-.08,-.20),(.255-.03*mager,.32,.30)),('e',(0,-.33+.05*rund,-.43+.06*rund),(.085,.07,.065)),('c',(0,-.41,.12),(0,-.50,-.07),.032,.042),('e',(0,-.47,-.10),(.062,.05,.035)),('e',(0,-.37,-.235),(.13,.06,.09))]
    for g in(-1,1): P+=[('e',(.19*g,-.27,-.05-.02*mager),(.10,.10,.065)),('c',(.05*g,-.40,.155),(.27*g,-.31,.165),.035,.03),('e',(.145*g,-.335,.055),(.085,.06,.05))]
    P+=[('e',(.17*g,-.24,-.20),(.15,.13,.14)) for g in(-1,1) if rund]; koerper(P,m,q,vox,4+4*rund)
    if lip: koerper([('e',(0,-.422,-.215),(.088,.028,.016)),('e',(.035,-.424,-.207),(.04,.026,.014)),('e',(-.035,-.424,-.207),(.04,.026,.014)),('e',(0,-.418,-.252),(.07,.032,.022))],lip,q,.009,3)
    return q
def hand(w,vor,auf,m,p=None,L=.55,r=.035,krumm=.5,seite=1,kralle=None):
    """Lange Hand ab Handgelenk w, vor: Richtung der Finger, auf: Handrücken."""
    w=Vector(w); v=Vector(vor).normalized(); u=Vector(auf); u=(u-v*u.dot(v)).normalized(); q=v.cross(u); P=[('c',w,w+v*L*.35,r*1.5,r*1.7)]; K=[]
    for i in range(4):
        x=(i-1.5)*r*1.75; a=w+v*L*.34+q*x*1.05; l=L*(.30,.36,.34,.27)[i]; b=a+v*l*.8+u*l*.35+q*x*.35; c=b+v*l*.62-u*l*krumm*1.1+q*x*.2; d=c+v*l*.22-u*l*(krumm+.35); P+=[('c',w+q*x*.5+v*L*.1,a,r*.9,r),('c',a,b,r*.95,r*.74),('c',b,c,r*.82,r*.6),('c',c,d,r*.6,r*.36)]; K.append((c.lerp(d,.7),d+(d-c)*.7))
    a=w+v*L*.12+q*seite*r*1.7; b=a+q*seite*L*.2+v*L*.2; c=b+v*L*.2-u*L*.10; P+=[('c',a,b,r,r*.85),('c',b,c,r*.8,r*.45)]; koerper(P,m,p,max(.009,r*.34),3)
    if kralle: [tube([a,b],[r*.4,.003],kralle,p) for a,b in K]
def baum(x,y,h,m,seed,dick=.3):
    q=random.Random(seed)
    def ast(a,d,l,r,n):
        pts=[Vector(a)]; dd=Vector(d)
        for _ in range(4): dd=(dd+Vector((q.uniform(-.35,.35),q.uniform(-.2,.2),q.uniform(-.12,.25)))).normalized(); pts.append(pts[-1]+dd*l/4)
        tube(pts,[r,r*.85,r*.68,r*.5,r*.22 if n==0 else r*.4],m,res=4)
        if n: [ast(pts[q.choice((2,3,4))],(dd+Vector((q.uniform(-1.1,1.1),q.uniform(-.4,.4),q.uniform(-.1,.7)))).normalized(),l*q.uniform(.5,.75),r*.42,n-1) for _ in range(3)]
    ast((x,y,-.2),(q.uniform(-.15,.15),0,1),h*.6,dick,3)
def boden(col,amp=.12,seed=2,bump=.8,rough=.9):
    n,n2=rau(seed),rau(seed+4); tuch(lambda u,v:(lerp(-26,30,u),lerp(-9,40,v),amp*(n(u*22+v*3)+n2(v*31+u*9))-.05),200,120,pm(col,rough,bump=bump,sc=2.2))
def halme(n,x,y,m,h,keep=lambda x,y:True):
    for _ in range(n):
        a,b=R.uniform(*x),R.uniform(*y)
        if keep(a,b):
            for _ in range(4): g=R.uniform(-.35,.35); H=R.uniform(*h); tube([(a+g*.2,b,-.1),(a+g*.5,b,H*.6),(a+g*1.3,b,H)],[.018,.014,.003],m,res=3)

def shop():  # Nachtkiosk der Zahnfee: hohe Gestalt mit Mottenflügeln, Binde vor den Augen, Krone aus Zähnen
    world('#04040c',.5); boden('#0c0c16',.04,rough=.25); hz=pm('#1c1420',.7,bump=.7,sc=5); hd=pm('#120d18',.75,bump=.7,sc=4); mg=pm('#ff2a9a',.4,9); cy=pm('#25d8ff',.4,7); za=pm('#d9cdb4',.35,bump=.3,sc=18); st=pm('#0d0912',.55,bump=.3,sc=9,spec=.6); hu=pm('#b9a6a8',.42,bump=.12,sc=12)
    # Bude
    for i in range(9): plate([(-.33,0),(.33,0),(.33,1.8+R.uniform(-.02,.02)),(-.33,1.8)],.14,hz if i%2 else hd,None,(-2.72+.68*i,-1.2,0),(0,R.uniform(-.6,.6),0))
    plate([(-3.25,-.55),(3.25,-.55),(3.25,.5),(-3.25,.5)],.13,hz,None,(0,-1.25,1.86),(-90,0,0)); plate([(-3.1,0),(3.1,0),(3.1,6.7),(-3.1,6.7)],.1,pm('#0b0812',.9,bump=.5),None,(0,1.9,0))
    for x in(-3.05,3.05): tube([(x,-1.3,0),(x*1.01,-1.25,3.4),(x*.99,-1.2,6.9)],[.16,.13,.15],hz)
    tube([(-3.5,-1.2,6.85),(0,-1.2,6.95),(3.5,-1.2,6.82)],.13,hz)
    n=rau(3); tuch(lambda u,v:(lerp(-3.45,3.45,u),-1.35-.75*v-.08*math.sin(u*46)*v,6.85-.55*v**1.4-.10*math.sin(u*46+1)*v-(.30*max(0,n(u*40)) if v>.93 else 0)-.12*n(u*9)*v),240,16,pm('#241022',.8,bump=.5,sc=8))
    # Neon: schlichter Zahn, eine Röhre am Dach, eine an der Theke
    z=[(0,.42),(-.32,.55),(-.62,.42),(-.66,.05),(-.5,-.38),(-.42,-.85),(-.26,-.95),(-.16,-.55),(0,-.32),(.16,-.55),(.26,-.95),(.42,-.85),(.5,-.38),(.66,.05),(.62,.42),(.32,.55)]; tube([(x*.56,-2.1,7.40+y*.56) for x,y in z],.030,pm('#ff9ad8',.4,5),cyclic=True); [tube([(x*.55,-2.1,7.68),(x*.7,-1.9,8.9)],.012,hd) for x in(-.4,.4)]; tube([(-3.4,-2.15,6.22),(-1,-2.2,6.14),(1.6,-2.2,6.17),(3.3,-2.15,6.24)],.028,mg); tube([(-3.2,-1.85,1.8),(3.2,-1.85,1.8)],.026,cy)
    # Regale mit Gläsern voller Zähne
    for zz in(2.7,3.75,4.8): plate([(-3,-.3),(3,-.3),(3,.3),(-3,.3)],.07,hz,None,(0,1.5,zz),(-90,0,0))
    for zz in(2.74,3.79,4.84):
        for k in range(9):
            x=-2.65+.66*k+R.uniform(-.08,.08)
            if abs(x)<.75: continue
            g=R.choice(['#5a2f6a','#234a63','#6a2a50','#2f3a60']); H=R.uniform(.42,.68); lathe([(.19,0),(.22,.05),(.22,H*.8),(.14,H*.92),(.15,H)],pm(g,.12,.22,spec=.8),None,(x,1.38,zz),seg=20); [sph((x+R.uniform(-.13,.13),1.17,zz+.08+R.uniform(0,H*.5)),(.045,.03,.06),za,None,(R.uniform(-60,60),R.uniform(-60,60),0),seg=8) for _ in range(9)]
    # Flügel einer Motte
    for g in(-1,1):
        for (L,B,w,zz,sd) in((3.05,1.15,34,4.25,1),(2.0,1.0,-24,3.75,5)):
            nn=rau(sd+g); cw,sw=math.cos(math.radians(w)),math.sin(math.radians(w))
            def fl(u,v,dy=0,nn=nn,L=L,B=B,cw=cw,sw=sw,zz=zz,g=g):
                l=L*u*(1+.05*nn(v*30)*(u>.86)); q=(v-.5)*2*B*math.sin(math.pi*min(1,.10+u*.80))**.8*(1-.10*u)-(.25*u*u if v<.5 else 0); return (g*(.15+l*cw-q*sw),.75+.12*math.cos(u*5)+.03*math.sin(v*38)+dy,zz+l*sw+q*cw)
            tuch(fl,60,40,pm('#6a5a68',.75,.02,bump=1,sc=9),None,.02)
            for v in(.08,.26,.42,.58,.75,.93): tube([fl(k/8*.97+.02,lerp(.5,v,min(1,k/3)),-.04) for k in range(9)],[.022-.0019*k for k in range(9)],pm('#7a5a80',.5,.10))
            c=fl(.62,.56,-.05); sph(c,(.24,.02,.24),pm('#120a16',.6)); sph((c[0],c[1]-.02,c[2]),(.11,.02,.11),pm('#5a4a5c',.7)); sph((c[0],c[1]-.035,c[2]),(.07,.02,.07),pm('#0a060e',.6))
    # Gestalt
    robe([(4.62,0,.12,.15,.15),(4.42,0,.12,.30,.20),(4.22,0,.12,.62,.30),(3.6,0,.1,.60,.36),(2.8,0,.1,.50,.36),(1.5,0,.1,.78,.5)],st,falten=15,tief=.07)
    robe([(5.02,0,.2,.42,.34),(4.72,0,.18,.34,.30),(4.40,0,.15,.42,.32)],st,falten=9,tief=.05,a0=38,a1=322)
    koerper([('c',(0,.1,4.35),(0,.08,4.85),.13,.11)],hu); gesicht((0,.02,5.22),.86,hu,None,(3,0,-8),pm('#4a1026',.45,spec=.5),vox=.012)
    tuch(lambda u,v:((.375+.02*math.sin(v*9))*math.sin(math.radians(-100+200*u)),.03-(.405+.012*math.sin(v*19))*math.cos(math.radians(-100+200*u)),5.365-.235*v+.015*math.sin(u*9)),60,8,pm('#0a0610',.5,spec=.7),None,.03)
    for i in range(70):  # langes glattes Haar
        a=math.radians(R.uniform(72,288)); q=R.uniform(.33,.42); x,y=q*math.sin(a),.08-q*1.1*math.cos(a); g=1 if x>0 else -1; tube([(x*.4,.08,5.72),(x*1.02,y,5.45),(x*1.12,y+.02,4.9),(x*1.3+g*.06,y-.12,4.3),(x*1.45+g*R.uniform(0,.22),y-.18,R.uniform(2.9,3.8))],[.03,.045,.045,.035,.006],pm('#3a3040',.38,spec=.8),res=6)
    for i in range(13): a=math.radians(-100+200*i/12); h=.30+.34*math.cos(a)**2+(.12 if i%2 else 0); b=(.36*math.sin(a),.06-.38*math.cos(a),5.62); tube([b,(b[0]*1.12,b[1]*1.06,b[2]+h*.55),(b[0]*1.18,b[1]*1.0,b[2]+h)],[.05,.042,.008],za)
    tube([(.38*math.sin(t),.06-.40*math.cos(t),5.60) for t in [math.radians(-110+22*k) for k in range(11)]],.03,pm('#4a3a2a',.4,metal=.8))
    for r0,zz,n_ in((.36,4.18,13),(.52,3.98,17)): [sph((r0*math.sin(a),-.16-.18*math.cos(a),zz-.20*math.cos(a)**2),(.032,.03,.06),za,None,(0,R.uniform(-15,15),0),seg=10) for a in [math.radians(-75+150*i/(n_-1)) for i in range(n_)]]
    for g in(-1,1):
        E=(g*1.02,-.45,2.95); H=(g*.78,-1.25,2.12); robe_=tube([(g*.52,.1,4.12),(g*.86,-.05,3.5),E,(g*.90,-.95,2.45)],[.17,.17,.18,.24],st); tube([E,H],[.07,.05],hu)
    hand((.78,-1.25,2.12),(-.45,-1,-.12),(0,0,1),hu,None,.62,.034,.45,-1,pm('#1a0a14',.3)); hand((-.78,-1.2,2.18),(.75,-.55,.55),(-.4,-.3,1),hu,None,.6,.034,.5,1,pm('#1a0a14',.3))
    lathe([(.0,-.14),(.05,-.10),(.06,0),(.09,.07),(.06,.12),(0,.10)],pm('#fff0dc',.3,.8),None,(-.22,-1.55,2.62)); [sph((1.6+R.uniform(-.45,.45),-1.35+R.uniform(-.2,.15),1.96+R.uniform(0,.12)),(.05,.045,.075),za,None,(R.uniform(-80,80),R.uniform(-80,80),0),seg=10) for _ in range(38)]
    for x in(-2.35,2.5): lathe([(.11,0),(.12,.02),(.10,.34),(.03,.36)],pm('#6a5a4a',.6,bump=.4),None,(x,-1.4,1.93)); sph((x,-1.4,2.40),(.025,.025,.07),pm('#ffb060',.4,20))
    for i,(x,y,h) in enumerate(((-7,7,11),(-4.6,9,12),(5.2,8,12),(7.8,6,10),(10.5,8,12),(13,6,9))): baum(x,y,h,pm('#0a0a14',.9),i+3,.32)
    light('AREA',(0,-2.6,7.6),230,'#ff5ab4',1.6,(0,-.2,4.6)); light('AREA',(-3.4,-4.5,4.6),290,'#8ab4ff',1.2,(0,0,4.4)); light('AREA',(2.9,1.6,6.2),380,'#ff3aa0',.7,(0,.1,4.6)); light('AREA',(-2.9,1.6,6.2),340,'#38c8ff',.7,(0,.1,4.6)); light('POINT',(.1,-1.9,2.35),45,'#8ff0ff',.3)
    light('AREA',(-1.6,-3.6,5.9),80,'#ffd0e8',.35,(0,-.4,5.1)); shoot('shop',4.8,4.85,47,750)

def brunnen():  # Etwas Altes steigt aus dem Brunnen, Münzen auf den Augen
    world('#0a1230',.5); boden('#2a3048',.10); st=pm('#6a7086',.85,bump=1,sc=5); s2=pm('#4a5068',.9,bump=1,sc=4); hu=pm('#aab4c8',.38,bump=.35,sc=10); go=pm('#d89a3a',.28,.12,metal=.9); hr=pm('#141a2c',.3,spec=.9)
    for ring in range(5):
        for i in range(17): a=TAU*(i+.5*(ring%2))/17+R.uniform(-.03,.03); koerper([('e',(0,0,0),(.33+R.uniform(-.03,.03),.30,.20)),('e',(.12,0,.03),(.24,.28,.19)),('e',(-.13,0,-.02),(.22,.28,.18))],R.choice((st,s2)),None,.06,3,.08,.2,(1.85*math.sin(a),-1.85*math.cos(a),.18+.38*ring),(0,0,math.degrees(a)))
    robe([(2.02,0,0,1.55,1.55),(1.2,0,0,1.5,1.5),(.1,0,0,1.45,1.45)],pm('#05070f',1),tief=0,nu=60,nv=8); lathe([(0,1.78),(1.6,1.78)],pm('#04060c',.05,spec=1))
    # Brunnenhaus: zwei krumme Pfosten, zerfallenes Dach, Kette
    hz=pm('#39303a',.8,bump=1,sc=6)
    for x,k in((-2.05,.12),(2.05,-.18)): tube([(x,.2,0),(x+k,.25,2.6),(x*.97,.2,5.3),(x*.9+k,.2,6.7)],[.20,.16,.17,.13],hz)
    tube([(-2.7,.2,6.2),(0,.2,6.32),(2.6,.2,6.1)],.13,hz)
    for g in(-1,1):
        for j in range(11):
            if R.random()<.8: x=-2.6+.52*j; L=R.uniform(1.2,1.9); plate([(-.2,0),(.2,0),(.18,-L),(-.05,-L-.12),(-.2,-L+.05)],.06,hz,None,(x,g*.05+.2,7.7),(g*38,R.uniform(-3,3),0))
    for k in range(26): z=6.2-.16*k; lathe([(.055,-.02),(.075,0),(.055,.02)],pm('#8a90a8',.35,metal=.9),None,(1.05+.02*math.sin(k),-.1,z),(90 if k%2 else 0,0,0),seg=12)
    # Gestalt: Kopf im Nacken, langes nasses Haar, Münzen statt Augen
    koerper([('c',(0,.15,1.6),(0,-.1,2.9),.42,.52),('c',(-.85,-.15,3.05),(.85,-.15,3.05),.17,.17),('c',(0,-.1,3.0),(0,-.35,3.55),.17,.14),('e',(0,-.30,2.75),(.50,.25,.42))]+[('c',(g*.08,-.5,3.02),(g*.78,-.32,3.13),.05,.05) for g in(-1,1)]+[('c',(g*.12,-.58,2.75-.17*i),(g*.46,-.36,2.68-.17*i),.035,.03) for g in(-1,1) for i in range(5)],hu,None,.03,4)
    gesicht((0,-.55,4.0),1.0,hu,None,(12,0,9),pm('#5a6a88',.3),mager=1)
    q=fig((0,-.55,4.0)); q.rotation_euler=[math.radians(a) for a in(12,0,9)]
    for g in(-1,1): lathe([(0,-.012),(.074,-.012),(.080,0),(.074,.012),(.058,.008),(0,.012)],go,q,(.148*g,-.405,.055),(80,0,g*20),seg=30)
    koerper([('e',(0,-.40,-.255),(.075,.05,.035))],pm('#02030a',1),q,.012,2)
    for i in range(230):
        a=math.radians(R.uniform(16,336)); r=R.uniform(.40,.48); x,y=r*math.sin(a),-.47-r*1.1*math.cos(a); tube([(x*.10,-.42+R.uniform(-.1,.25),4.63),(x*.92,y*.94-.03,4.36),(x*(1.12+.25*max(0,-math.cos(a+math.pi))),y+.02,3.65),(x*1.5,y-.05,3.0),(x*R.uniform(1.3,2.0),y-R.uniform(0,.35),R.uniform(1.9,2.5))],[.02,.035,.032,.026,.005],hr,res=6)
    for g in(-1,1):
        tube([(g*.86,-.15,3.05),(g*1.42,-.75,3.15),(g*1.30,-1.55,2.35)],[.15,.10,.075],hu); sph((g*1.42,-.75,3.15),.125,hu); hand((g*1.30,-1.55,2.33),(-g*.10,-.75,-.38),(0,-.35,1),hu,None,.80,.044,.75,g,pm('#1a2034',.3))
    for i in range(26): a=R.uniform(-1.3,1.3); r=R.uniform(1.6,2.02); lathe([(0,0),(.09,0),(.09,.02),(0,.022)],go,None,(r*math.sin(a),-r*math.cos(a),2.02+R.uniform(0,.04)),(R.uniform(-14,14),R.uniform(-14,14),0),seg=16)
    halme(110,(-8,13),(-4,5),pm('#1c2a3a',.9),(.25,.7),lambda x,y:abs(x)>2.3 or y<-2.3)
    for i,(x,y,h) in enumerate(((-6.5,6,11),(-4,9,12),(5.4,7,12),(8,6,10),(11,8,12))): baum(x,y,h,pm('#0c1226',.9),i+13,.34)
    light('AREA',(-5,-5.5,9),620,'#a8c4ff',1.4,(0,-.3,3.4)); light('AREA',(3.6,3.2,6.5),520,'#5a9aff',1,(0,0,3.6)); light('POINT',(0,-.9,1.95),42,'#5ae0ff',.5); light('POINT',(.3,-2.6,1.4),22,'#ffc070',.3)
    shoot('brunnen',4.0,3.9,45,750)

def riesenkind():  # Ein Riesenkind aus Porzellan schläft zwischen Bäumen, die ihm bis zur Schulter reichen
    world('#0a0a12',.5); boden('#2c2c30',.25,8); ha=pm('#b4aea6',.36,bump=.10,sc=1.2,spec=.6); dk=pm('#0a0a0c',.9); kl=pm('#3a3a42',.85,bump=.6,sc=4)
    q=gesicht((.05,-.6,2.35),4.6,ha,None,(4,68,-4),pm('#6a4448',.45),.04,rund=1)
    for g in(-1,1): koerper([('c',(g*.145+(.075*math.cos(t)),-.392+.016*abs(math.cos(t)),.052-.030*math.sin(t)),(g*.145+(.075*math.cos(t+.35)),-.392+.016*abs(math.cos(t+.35)),.052-.030*math.sin(t+.35)),.006,.006) for t in [k*.35 for k in range(9)]],dk,q,.004,1); [tube([(g*.145+.075*math.cos(t),-.395,.05-.030*math.sin(t)),(g*.145+.105*math.cos(t),-.43,.028-.052*math.sin(t))],[.0045,.001],dk,q,res=3) for t in [.35+k*.35 for k in range(8)]]
    def riss(a,d,n,r):  # Sprünge im Porzellan
        x,z=a; P=[]
        for k in range(n):
            P.append((x,z)); w=d+R.uniform(-.8,.8); x+=math.cos(w)*.045; z+=math.sin(w)*.045
            if r>.004 and R.random()<.4: riss((x,z),d+R.choice((-1,1))*R.uniform(.7,1.2),n//2,r*.6)
        ST.append((P,r))
    ST.clear(); riss((.20,.38),-1.9,8,.007); riss((.22,.36),-2.7,7,.006); riss((.24,.36),-1.2,7,.006); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); leib=[o for o in q.children if o.type=='MESH'][0].evaluated_get(dg)
    for P,r in ST:
        Z=[]
        for x,z in P:
            ok,h,_,_=leib.ray_cast(Vector((x,-2,z)),Vector((0,1,0)))
            if ok: Z.append(tuple(h))
        if len(Z)>1: tube(Z,[r*(1-.7*k/len(Z)) for k in range(len(Z))],dk,q,res=2)
    M=q.matrix_world; n=rau(8)  # Haar in schweren Strähnen vom Scheitel über den Hinterkopf auf den Boden
    for i in range(260):
        a=math.radians(R.uniform(-100,100)); h=R.uniform(0,1); lp=Vector((.42*math.sin(a),.04-.30*math.cos(a)*(1-h)+.25*h,.14+.47*math.cos(a)*(.9-.25*h))); w0=M@Vector((0,.05,.63)); w1=M@(lp*1.02); g=R.uniform(-.25,.25); d=(w1-w0)*.25; b_=Vector((w1.x+d.x*1.1+.35,min(w1.y,-.3)-.45+g,max(.25,w1.z-1.3))); e=Vector((b_.x+R.uniform(-.2,.9),b_.y-R.uniform(.1,.7),R.uniform(.03,.10)))
        tube([tuple(w0),tuple((w0+w1)/2+(w1-M@Vector((0,0,.14))).normalized()*.12),tuple(w1),tuple(b_),tuple(e)],[.05,.075,.08,.06,.01],pm('#1c181a',.4,spec=.7),None,res=8)
    # Hand unter der Wange, Körper unter Moosdecke
    hand((1.9,-3.1,.35),(-1,-.05,.12),(0,-.4,1),ha,None,2.5,.17,.35,1)
    nn=rau(21); tuch(lambda u,v:(lerp(1.7,12,u),lerp(-3.2,5,v),max(-.1,(3.1*math.sin(math.pi*min(1,.08+.9*v))**.7*(1-.35*u)*min(1,.35+3*u)+.16*nn(u*30+v*9)+.12*nn(v*26))-.1)),160,90,pm('#38403a',.95,bump=1,sc=5),None,.05)
    lathe([(.0,-.05),(.09,0),(0,.05)],pm('#ffcf6a',.3,14),None,(.62,-3.75,.22));
    for i,(x,y,h) in enumerate(((-4.6,1.5,5.2),(-6,4,7),(-2.9,4.5,6.5),(-1.2,5.5,8),(1.4,5,7),(3.2,4.6,6.4),(5.6,5.6,7.5),(8,5,6.5),(10.5,6,8))): baum(x,y,h,pm('#141418',.9),i+31,.16)
    for x,y in((-2.4,-3.2),(-3.4,-2.6),(1.2,-3.9),(-1.3,-4.1)): baum(x,y,1.5,pm('#26262a',.9),int(x*10)+77,.05)
    for i,(x,z) in enumerate(((.9,4.55),(1.5,4.35),(1.85,4.2))): koerper([('e',(0,0,0),(.13,.07,.075)),('e',(-.12,0,.07),.05),('c',(.1,0,-.01),(.27,0,-.05),.04,.02),('c',(-.15,0,.07),(-.23,0,.055),.02,.006)],dk,None,.015,2,0,.2,(x,-1.0,z))
    halme(160,(-7,12),(-5,-2.6),pm('#222622',.9),(.15,.5))
    light('AREA',(-4.5,-6,8.5),900,'#e4ecff',1.2,(0,-1,2.2)); light('AREA',(3,5,7),700,'#9ab0ff',1.5,(0,0,3)); light('POINT',(.62,-3.9,.45),34,'#ffb850',.12)
    shoot('riesenkind',3.6,3.2,33,770)

def suppe():  # Die Hexe über dem Kessel, Licht nur von unten
    world('#0a0610',.4); boden('#1a1420',.06); st=pm('#17101c',.8,bump=.5,sc=7); hu=pm('#8f9a7c',.5,bump=.6,sc=9); ei=pm('#1c1c22',.35,metal=.7,bump=.5,sc=6); br=pm('#7aff3a',.2,3.2); kn=pm('#c8c0a4',.5,bump=.4,sc=12); hz=pm('#2a2026',.8,bump=.9,sc=6)
    KX=1.0
    lathe([(.0,.35),(.7,.42),(1.12,.85),(1.22,1.35),(1.08,1.85),(.98,1.98),(1.16,2.08),(1.14,2.16),(.98,2.12)],ei,None,(KX,-1.2,0),seg=64); lathe([(0,2.0),(1.0,2.0)],br,None,(KX,-1.2,0)); [sph((KX+R.uniform(-.8,.8),-1.2+R.uniform(-.7,.4),2.0),R.uniform(.05,.16),br,seg=16) for _ in range(22)]
    for a in(30,150,270): tube([(KX+.85*math.cos(math.radians(a)),-1.2+.85*math.sin(math.radians(a)),.6),(KX+1.05*math.cos(math.radians(a)),-1.2+1.05*math.sin(math.radians(a)),0)],[.09,.06],ei)
    for i in range(11): a=TAU*i/11; tube([(KX+.3*math.cos(a),-1.2+.3*math.sin(a),.2),(KX+1.3*math.cos(a),-1.2+1.3*math.sin(a),.05)],[.08,.06],hz)
    for i in range(16): a=R.uniform(0,TAU); r=R.uniform(.1,.9); tube([(KX+r*math.cos(a),-1.3+r*math.sin(a),.05),(KX+r*.9*math.cos(a),-1.3+r*.9*math.sin(a),R.uniform(.2,.42))],[.07,.004],pm('#ff7a2a',.5,6))
    koerper([('e',(0,0,.12),(.19,.22,.19)),('e',(0,-.10,-.06),(.12,.13,.11))],kn,None,.012,2,0,.2,(KX+.42,-1.75,2.10),(10,25,-14)); [sph((KX+.42+g*.07,-1.98,2.17),.05,pm('#050805',1)) for g in(-1,1)]
    # Hexe: groß, gebeugt, breiter Hut, Gesicht im Schatten der Krempe
    robe([(5.0,-.70,.2,.36,.32),(4.55,-1.0,.25,.72,.5),(3.7,-1.25,.3,.78,.6),(2.2,-1.35,.3,.85,.65),(0,-1.5,.3,1.5,1.0)],st,falten=13,tief=.12,fetzen=.12)
    q=gesicht((-.36,-.26,5.0),1.06,hu,None,(10,0,50),pm('#3a4030',.5),mager=1); koerper([('c',(0,-.40,.10),(0,-.62,-.03),.045,.055),('c',(0,-.62,-.03),(0,-.68,-.20),.055,.022),('c',(0,-.34,-.42),(0,-.50,-.45),.06,.03),('e',(.03,-.62,.03),.022)],hu,q,.014,3)
    [sph((g*.150,-.400,.050),(.052,.024,.019),pm('#d8ff7a',.3,9),q,seg=14) for g in(-1,1)]
    h=fig((-.52,-.05,5.50)); h.rotation_euler=[math.radians(a) for a in(2,3,30)]; nn=rau(6); tuch(lambda u,v:((.36+1.05*v)*math.cos(u*TAU),(.40+1.0*v)*math.sin(u*TAU),.05-.22*v*v+.13*nn(u*TAU)*v),90,14,st,h,.03); tube([(0,0,-.02),(.02,.05,.42),(-.12,.22,.95),(-.42,.42,1.25),(-.70,.42,1.12)],[.42,.30,.17,.08,.01],st,h); lathe([(.425,.02),(.415,.14)],pm('#4a2050',.6),h)
    for i in range(60): a=math.radians(R.uniform(88,262)); x,y=.38*math.sin(a),-.40*math.cos(a); tube([(x*.8,y*.8,.35),(x*1.05,y,.0),(x*1.2,y*1.05,-.5),(x*1.3+R.uniform(-.1,.1),y*1.1,R.uniform(-1.4,-.8))],[.02,.026,.02,.003],pm('#6a6a66',.45),q,res=5)
    tube([(-.35,-.1,4.45),(-.15,-.9,3.75),(.45,-1.15,3.55)],[.24,.24,.30],st); hand((.42,-1.15,3.55),(1,-.1,-.25),(0,-.2,1),hu,None,.66,.040,.9,-1,pm('#20260f',.4)); tube([(-1.5,-.1,4.3),(-1.25,-1.0,3.4),(-.35,-1.45,3.05)],[.24,.24,.30],st); hand((-.38,-1.45,3.05),(1,-.05,.15),(0,-.3,1),hu,None,.66,.040,.8,-1,pm('#20260f',.4))
    tube([(.62,-1.3,4.35),(.80,-1.3,3.3),(1.05,-1.2,1.9)],[.05,.055,.06],hz)
    # Hütte: Balken, Bündel, Käfig, Fenster
    plate([(-7,0),(16,0),(16,9.5),(-7,9.5)],.1,pm('#1c1420',.95,bump=.9,sc=2),None,(0,3.2,0)); [plate([(-.17,0),(.17,0),(.17,9.5),(-.17,9.5)],.2,hz,None,(x,3.0,0)) for x in(-3.4,2.9,6.5,10.5)]; plate([(-7,0),(16,0),(16,.35),(-7,.35)],.35,hz,None,(0,1.6,7.1))
    for i in range(12):
        x=-3+.75*i+R.uniform(-.15,.15); L=R.uniform(.5,1.3); tube([(x,1.4,7.1),(x,1.4,7.1-L)],.015,hz)
        if i%3==1: koerper([('e',(0,0,0),(.17,.2,.18)),('e',(0,-.08,-.16),(.10,.12,.09))],kn,None,.02,2,0,.2,(x,1.35,6.9-L))
        else: [tube([(x,1.4,7.1-L),(x+R.uniform(-.2,.2),1.4,6.8-L),(x+R.uniform(-.3,.3),1.4,6.3-L)],[.03,.035,.004],pm('#2c3420',.9)) for _ in range(9)]
    light('POINT',(KX,-1.2,2.45),620,'#8aff4a',.7); light('AREA',(-4.5,-.5,8),700,'#a050ff',1.2,(-.8,0,4.4)); light('AREA',(3.4,2.4,6.5),520,'#8a4aff',1,(-.5,0,4.8)); light('POINT',(KX,-2.2,.4),60,'#ff7a2a',.3)
    light('POINT',(.35,-1.6,4.1),38,'#9aff5a',.25); shoot('suppe',4.0,3.75,41,770)

def fuchs():  # Falschspieler im Mantel, nur Kerze, Augen und Karten im Licht
    world('#070a18',.6); boden('#141420',.08); fe=pm('#b5541c',.75,bump=.7,sc=16); ws=pm('#c9b8a0',.75,bump=.6,sc=16); sw=pm('#17100e',.7,bump=.5,sc=14); ma=pm('#0b0912',.8,bump=.4,sc=8); kr=pm('#1a0e1e',.75,bump=.4,sc=8); hz=pm('#4a2a1a',.6,bump=.7,sc=5); fi=pm('#12352a',.9,bump=.4,sc=10); ka=pm('#e4d8bc',.5); ro=pm('#b01c2a',.5)
    KP=(0,-.40,5.12)
    robe([(4.55,0,.2,.42,.36),(4.25,0,.2,.98,.55),(3.4,0,.2,1.10,.7),(2.0,0,.2,1.25,.8),(0,0,.2,1.5,1.0)],ma,falten=10,tief=.10); robe([(5.05,0,.25,.78,.60),(4.7,0,.2,.62,.48),(4.35,0,.15,.60,.44)],kr,falten=5,tief=.05,a0=48,a1=312)
    q=fig(KP,0,1.32); q.rotation_euler=[math.radians(a) for a in(9,-7,16)]
    koerper([('e',(0,.08,.10),(.47,.46,.42)),('c',(0,-.20,.02),(0,-.95,-.17),.27,.09),('e',(.27,-.10,-.10),(.20,.22,.20)),('e',(-.27,-.10,-.10),(.20,.22,.20)),('c',(.06,-.34,.21),(.32,-.18,.30),.05,.05),('c',(-.06,-.34,.21),(-.32,-.18,.30),.05,.05)],fe,q,.022,3,.03,.06)
    koerper([('c',(0,-.30,-.18),(0,-.90,-.27),.19,.06),('e',(.30,-.10,-.24),(.19,.20,.16)),('e',(-.30,-.10,-.24),(.19,.20,.16)),('e',(0,.0,-.32),(.28,.28,.18))],ws,q,.022,3,.03,.06); sph((0,-1.03,-.15),(.075,.06,.055),pm('#080606',.25),q)
    tube([(-.17,-.62,-.23),(-.06,-.90,-.235),(0,-.97,-.22),(.06,-.90,-.235),(.20,-.58,-.20)],.010,pm('#050303',.9),q)
    for g in(-1,1):
        koerper([('c',(g*.27,.08,.40),(g*.42,.10,1.12),.20,.035),('c',(g*.36,.10,.40),(g*.43,.10,1.10),.16,.03)],fe,q,.022,3); koerper([('c',(g*.29,-.09,.46),(g*.42,.03,1.0),.11,.02)],sw,q,.02,3)
        o=sph((g*.205,-.40,.135),(.085,.035,.030),pm('#ffb52a',.25,3.5),q,(0,g*-24,g*22)); sph((g*.205,-.435,.135),(.014,.02,.030),pm('#050302',.5),q); tube([(g*.09,-.47,.115),(g*.20,-.455,.195),(g*.32,-.36,.24)],[.02,.034,.012],sw,q)
        for k in range(3): tube([(g*.08,-.80,-.20-.02*k),(g*.42,-.80,-.17-.09*k),(g*.70,-.62,-.22-.15*k)],[.007,.006,.002],pm('#a89a88',.5),q)
    # Tisch, Karten, Münzen, Kerze, Messer
    plate([(-3.4,-.95),(3.6,-.95),(3.6,1.0),(-3.4,1.0)],.12,fi,None,(0,-1.6,2.05),(-90,0,0)); tube([(-3.5,-2.6,2.05),(0,-2.62,2.06),(3.7,-2.6,2.05)],.10,hz); [tube([(x,-2.2,2.0),(x*1.03,-2.3,-.1)],[.15,.11],hz) for x in(-3.1,3.2)]
    def karte(M_,zei): o=plate([(-.19,-.28),(.19,-.28),(.19,.28),(-.19,.28)],.012,ka,None,(0,0,0),bev=.004); o.matrix_basis=M_@o.matrix_basis; p_=plate([(0,.11),(.075,0),(0,-.11),(-.075,0)],.008,zei,None,(0,-.014,0),bev=.001); p_.matrix_basis=M_@p_.matrix_basis
    T=lambda l,x,y,z:Matrix.Translation(l)@Matrix.Rotation(math.radians(z),4,'Z')@Matrix.Rotation(math.radians(y),4,'Y')@Matrix.Rotation(math.radians(x),4,'X')
    for i in range(5): a=-34+17*i; karte(T((-1.28+.0,-1.55-.012*i,3.02),-6,0,10)@Matrix.Rotation(math.radians(a),4,'Y')@Matrix.Translation((0,0,.36)),ro if i%2 else sw)
    for i,(x,w) in enumerate(((-.35,-8),(.25,5),(.85,-3))): karte(T((x,-2.0,2.13),-86,0,w),ro if i==1 else sw)
    tube([(-.92,.0,4.05),(-1.55,-.45,3.35),(-1.32,-1.15,3.02)],[.27,.27,.22],ma); hand((-1.32,-1.15,2.95),(-.05,-.75,.35),(-.3,-.4,1),sw,None,.46,.055,.9,1,pm('#2a2422',.3)); tube([(.92,.0,4.05),(1.62,-.5,3.05),(1.25,-1.35,2.40)],[.27,.27,.22],ma); hand((1.22,-1.4,2.36),(-.75,-.55,-.10),(0,0,1),sw,None,.50,.055,.5,-1,pm('#2a2422',.3))
    for x,y,k in((1.35,-2.3,7),(1.62,-2.2,4),(2.35,-2.2,3)): [lathe([(0,0),(.12,0),(.12,.03),(0,.03)],pm('#d8a030',.3,metal=.9),None,(x+R.uniform(-.015,.015),y,2.12+.034*j),seg=20) for j in range(k)]
    lathe([(.16,0),(.17,.03),(.05,.06),(.045,.2),(.12,.24)],pm('#6a5030',.35,metal=.9),None,(1.95,-1.9,2.11)); lathe([(.085,.22),(.08,.80),(.05,.83)],ka,None,(1.95,-1.9,2.11)); sph((1.95,-1.9,3.05),(.035,.035,.10),pm('#ffc060',.4,26))
    plate([(0,-.035),(.62,-.03),(.75,.0),(.62,.04),(0,.035)],.015,pm('#a8b0bc',.25,metal=1),None,(-2.4,-2.2,2.25),(-70,-12,0)); tube([(-2.42,-2.2,2.25),(-2.75,-2.25,2.18)],.045,hz)
    for i,(x,y,h) in enumerate(((-6.5,5,11),(-3.6,7,12),(2.4,8,12),(5.2,6,11),(8,7,12),(11,6,10),(-1,10,13))): baum(x,y,h,pm('#0d1830',.9),i+51,.42)
    light('POINT',(1.8,-2.35,3.15),150,'#ff9a3a',.18); light('POINT',(-.2,-2.7,2.6),45,'#ff8a30',.4); light('AREA',(-3.8,2.6,7.5),620,'#4a7aff',1.2,(0,0,4.8)); light('AREA',(-4,-6,8),130,'#6a8aff',2,(0,0,4.5))
    shoot('fuchs',4.4,4.25,46,760)

def galgen():  # Ein riesiger Rabe auf dem Galgenbalken, er verbeugt sich
    world('#141a3a',.8); boden('#1a1a28',.15); sw=pm('#141624',.35,bump=.3,sc=14,spec=.9); fd=[pm(c,.3,spec=.9) for c in('#10121e','#181c30','#141a34','#1c1830')]; hz=pm('#3a2c2a',.8,bump=1,sc=5); sn=pm('#1c1c24',.35,bump=.4,sc=10,spec=.9); se=pm('#8a7450',.8,bump=.6,sc=20); kn=pm('#c8c0ac',.5,bump=.4,sc=12)
    tube([(-2.55,.5,-.2),(-2.5,.5,4),(-2.55,.5,8.6)],[.27,.24,.22],hz); tube([(-3.0,.5,7.75),(.5,.5,7.9),(3.2,.5,7.8)],[.21,.20,.18],hz); tube([(-2.5,.5,6.1),(-1.0,.5,7.8)],.13,hz)
    pts=[(2.3,.5,7.8),(2.3,.5,6.4),(2.3,.5,5.75)]; tube(pts,.05,se); tube([(2.3+.36*math.sin(t),.5,5.2-.50*math.cos(t)) for t in [math.radians(180+30*k) for k in range(12)]],.05,se,cyclic=True); [lathe([(.10,-.03),(.11,0),(.10,.03)],se,None,(2.3,.5,5.75+.075*k)) for k in range(7)]
    # Grabstein als Sitz
    plate([(-1.0,0),(1.0,0),(1.0,1.5),(.75,2.0),(0,2.25),(-.75,2.0),(-1.0,1.5)],.6,pm('#4a4c60',.85,bump=1,sc=4),None,(-.55,0,0),(0,-3,0)); plate([(-2.0,0),(2.0,0),(1.9,.3),(-1.9,.3)],1.2,pm('#3a3c50',.9,bump=1,sc=4),None,(-.55,0,-.05))
    # Rabe: Leib steigt nach links oben auf, Kopf beugt sich nach rechts unten
    koerper([('e',(-.75,0,3.75),(.95,.80,1.15),(0,28,0)),('c',(-.45,-.05,4.3),(.55,-.25,5.05),.72,.50),('e',(.95,-.30,5.0),(.52,.44,.44)),('c',(-1.3,0,3.2),(-2.3,.1,2.1),.45,.15)],sw,None,.045,5)
    koerper([('c',(1.25,-.32,5.0),(1.95,-.40,4.55),.24,.13),('c',(1.95,-.40,4.55),(2.22,-.42,4.18),.13,.025)],sn,None,.022,3); koerper([('c',(1.22,-.32,4.80),(1.85,-.38,4.36),.15,.04)],sn,None,.022,3)
    sph((1.20,-.70,5.10),(.095,.06,.095),pm('#e8b02a',.15,1.6)); sph((1.215,-.745,5.10),(.045,.03,.045),pm('#030304',.1)); lathe([(.10,-.01),(.13,0),(.10,.012)],sn,None,(1.20,-.70,5.10),(80,0,10))
    def feder(p,d,l,b,m,seite=(0,-1,0)):
        d=Vector(d).normalized(); u=Vector(seite); u=(u-d*u.dot(d)).normalized(); w=d.cross(u); p=Vector(p); tuch(lambda a,c:tuple(p+d*l*c+w*(a-.5)*2*b*math.sin(math.pi*min(1,.12+c*.86))**.6+u*(.05*math.sin(c*3)-.10*b*abs(2*a-1))),4,10,m,None,.008)
    for i in range(330):  # kleine Federn an Hals und Brust
        t=R.random(); a=R.uniform(-1.3,2.3); c=Vector((-1.0,0,3.4)).lerp(Vector((1.0,-.28,5.1)),t); r=lerp(.95,.47,t)*(1-.18*(t<.2)); ax=Vector((.75,-.1,.62)).normalized(); sd=Vector((0,-1,0)); up=ax.cross(sd); p=c+(sd*math.cos(a)+up*math.sin(a))*r*.97; feder(p,Vector((-.55,-.25,-.85))+Vector((R.uniform(-.2,.2),0,R.uniform(-.2,.2))),R.uniform(.32,.55)*(1.2-.5*t),.085,R.choice(fd),p-c)
    for lage,(n,L,B,yy_) in enumerate(((11,2.7,.17,-.70),(10,1.7,.16,-.86),(9,1.0,.15,-.98))):  # Schwinge
        for i in range(n): t=i/(n-1); feder((lerp(.10,-1.45,t),yy_+.10*t,lerp(4.65,4.0,t)-.05*lage),(-.62-.42*t+.1*lage,.0,-1+.30*t),L*(.72+.40*math.sin(1+t*1.6)),B,fd[(i+lage)%4])
    for i in range(7): feder((-1.75+.03*i,-.25+.08*i,2.75),(-.75-.05*i,.05,-.72+.06*i),1.9,.17,fd[i%4])
    for i in range(26): a=R.uniform(-.9,.9); feder((.72+R.uniform(-.12,.15),-.45+.1*a,4.72),(-.25+R.uniform(-.3,.3),-.35,-1),R.uniform(.35,.6),.05,R.choice(fd))
    for x in(-.75,-.25):
        tube([(x,-.1,2.85),(x+.02,-.2,2.55),(x+.02,-.25,2.22)],[.16,.085,.075],sn); [tube([(x,-.25,2.24),(x+dx*.6,-.25+dy*.6,2.33),(x+dx,-.25+dy,2.16)],[.07,.055,.015],sn) for dx,dy in((.32,-.15),(.12,-.38),(-.15,-.30),(-.25,.2))]
    robe([(4.62,-.05,.05,.80,.74),(4.2,-.55,.05,1.0,.92),(3.3,-1.2,.1,1.15,1.0)],pm('#3a1030',.8,bump=.5,sc=8),falten=9,tief=.10,a0=95,a1=265,fetzen=.3)
    [lathe([(.05,-.02),(.07,0),(.05,.02)],pm('#c89a3a',.3,metal=.9),None,(.50+.055*k,-.74+.02*abs(k-3),4.35+.10*k),(70,0,30),seg=12) for k in range(7)]
    for x,y,r_,h in((-5,3,-6,1.7),(4.4,3.5,7,1.6),(6.2,2.5,-5,1.9),(8.8,4,4,1.5),(2.9,1.6,-4,1.2)): plate([(-.6,0),(.6,0),(.6,h*.75),(.35,h*.95),(0,h),(-.35,h*.95),(-.6,h*.75)],.3,pm('#3a3c50',.9,bump=.8),None,(x,y,-.1),(0,r_,0))
    koerper([('e',(0,0,.12),(.19,.22,.19)),('e',(0,-.10,-.06),(.12,.13,.11))],kn,None,.012,2,0,.2,(1.5,-1.4,.2),(0,10,20)); halme(140,(-8,13),(-3,4),pm('#1c2438',.9),(.25,.7))
    o=sph((1.6,18,6.3),2.9,pm('#ffc46a',.5,1.6)); [baum(x,y,h,pm('#0e1024',.9),i+71,.34) for i,(x,y,h) in enumerate(((-7,8,12),(5.8,9,12),(9,7,11),(13,8,12)))]
    light('AREA',(-5,-6,9),620,'#9ab0ff',1.3,(0,0,4.2)); light('AREA',(4,5,7.5),900,'#ffb860',1.4,(0,0,4.4)); light('POINT',(1.9,-2.2,2.2),50,'#c070ff',.4)
    shoot('galgen',4.4,4.45,38,800)

for n in(['brunnen','riesenkind','suppe','fuchs','galgen','shop'] if which=='all' else which.split(',')): clear(); globals()[n]()
