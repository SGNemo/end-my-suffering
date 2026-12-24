"""Gemeinsames für die Kampfplatz-Proben: Kamera wie im Spiel (33 Grad, ohne Fluchtpunkt), Modelle und Stoffe von Poly Haven (CC0), Licht in getrennten Lagen."""
import bpy, math, random, os, numpy as np
from mathutils import Vector, Matrix, noise
import os; S=os.environ.get('WERK','.').rstrip('/')+'/'
def neu(W=1920,H=1080,spp=48):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=spp; c.use_denoising=True; c.max_bounces=3; c.transparent_max_bounces=14; c.use_adaptive_sampling=True; c.adaptive_threshold=.04; c.adaptive_min_samples=6; c.sample_clamp_indirect=4; c.caustics_reflective=False; c.caustics_refractive=False
    s.render.resolution_x=W; s.render.resolution_y=H; s.view_settings.view_transform='Raw'; s.render.image_settings.file_format='OPEN_EXR'; s.render.use_persistent_data=True
    s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True
    k=bpy.data.cameras.new('k'); k.type='ORTHO'; k.ortho_scale=1920/69; k.clip_end=300; o=bpy.data.objects.new('k',k); s.collection.objects.link(o); e=math.radians(33); d=Vector((0,-math.cos(e),math.sin(e)))
    o.location=Vector((0,0,1.3))+d*80; o.rotation_euler=(math.pi/2-e,0,0); s.camera=o; return s
_M={}
def modell(n,nur=None):
    if n in _M: return _M[n]
    p=S+f'mod/{n}/{n}.blend'
    with bpy.data.libraries.load(p) as (a,b): b.objects=list(a.objects)
    ob=[o for o in b.objects if o and o.type=='MESH' and '_LOD' not in o.name or o and o.type=='MESH' and '_LOD0' in o.name]; _M[n]=ob; return ob
def setz(n,x,y,z=0,s=1,dreh=0,teil=None,kipp=(0,0)):
    """Stellt ein Modell hin. teil: Nummer des Einzelteils, sonst alle; der Fuß liegt auf z."""
    ob=modell(n); ob=[ob[teil%len(ob)]] if teil is not None else ob; r=[]; bpy.context.view_layer.update()
    P=[o.matrix_basis@Vector(c) for o in ob for c in o.bound_box]; mi=min(p.z for p in P); cx=(min(p.x for p in P)+max(p.x for p in P))/2; cy=(min(p.y for p in P)+max(p.y for p in P))/2
    M=Matrix.Translation((x,y,z))@Matrix.Rotation(dreh,4,'Z')@Matrix.Rotation(kipp[0],4,'X')@Matrix.Rotation(kipp[1],4,'Y')@Matrix.Scale(s,4)@Matrix.Translation((-cx,-cy,-mi))
    for o in ob: q=bpy.data.objects.new(o.name,o.data); bpy.context.scene.collection.objects.link(q); q.matrix_world=M@o.matrix_basis; r.append(q)
    return r
def bild(p,farbe=True):
    i=bpy.data.images.load(p,check_existing=True); i.colorspace_settings.name='sRGB' if farbe else 'Non-Color'; return i
def stoff(n,breit=3.,ton=(1,1,1),hell=1.,rau=1.,nass=0.,relief=1.,objekt=True,sat=1.,m=None):
    """Fotostoff, räumlich aufgelegt (Kastenprojektion), breit = Größe einer Kachel."""
    if m is None: m=bpy.data.materials.new(n); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']
    else: N=m.node_tree.nodes; L=m.node_tree.links; b=N.new('ShaderNodeBsdfPrincipled'); b.name='zwei'
    t=N.new('ShaderNodeTexCoord'); g=N.new('ShaderNodeNewGeometry'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/breit,)*3; L.new(g.outputs['Position'] if not objekt else t.outputs['Object'],mp.inputs[0])
    def T(z,f):
        q=N.new('ShaderNodeTexImage'); q.image=bild(S+f'tex/{n}_{z}.jpg',f); q.projection='BOX'; q.projection_blend=.25; L.new(mp.outputs[0],q.inputs[0]); return q
    c=T('c',True); h=N.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=sat; h.inputs['Value'].default_value=hell; L.new(c.outputs[0],h.inputs['Color']); x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; L.new(h.outputs[0],x.inputs[6]); x.inputs[7].default_value=(*ton,1); L.new(x.outputs[2],b.inputs['Base Color'])
    r=T('r',False); ma=N.new('ShaderNodeMath'); ma.operation='MULTIPLY_ADD'; ma.inputs[1].default_value=rau; ma.inputs[2].default_value=-nass; ma.use_clamp=True; L.new(r.outputs[0],ma.inputs[0]); L.new(ma.outputs[0],b.inputs['Roughness'])
    if os.path.exists(S+f'tex/{n}_h.jpg'): bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=min(1,relief); bu.inputs['Distance'].default_value=.12*relief*breit/3; L.new(T('h',False).outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
    return m
def zwei(a,k,attr='weg'):
    """Zwei Fotostoffe auf einem Boden, das Punktattribut mischt."""
    m=stoff(*a[0],**a[1]); stoff(*k[0],**k[1],m=m); N=m.node_tree.nodes; L=m.node_tree.links; x=N.new('ShaderNodeMixShader'); t=N.new('ShaderNodeAttribute'); t.attribute_name=attr; L.new(t.outputs['Fac'],x.inputs[0]); L.new(N['Principled BSDF'].outputs[0],x.inputs[1]); L.new(N['zwei'].outputs[0],x.inputs[2]); L.new(x.outputs[0],N['Material Output'].inputs[0]); return m
def attribut(o,f,name='weg'):
    at=o.data.attributes.new(name,'FLOAT','POINT'); at.data.foreach_set('value',[max(0,min(1,f(v.co.x,v.co.y))) for v in o.data.vertices])
def wasser(z,x=20,y0=-14,y1=7,rau=.04):
    w=bpy.data.materials.new('wasser'); w.use_nodes=True; p=w.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(.006,.007,.008,1); p.inputs['Roughness'].default_value=rau; p.inputs['IOR'].default_value=2.1
    p.inputs['Emission Color'].default_value=(.35,.5,.8,1); p.inputs['Emission Strength'].default_value=0; AN.setdefault('M',[]).append((p,.010)); AN.setdefault('S',[]).append((p,.05))
    n=w.node_tree.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.2; b=w.node_tree.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.12; b.inputs['Distance'].default_value=.05; w.node_tree.links.new(n.outputs[0],b.inputs['Height']); w.node_tree.links.new(b.outputs[0],p.inputs['Normal']); return netz('w',[(-x,y0,z),(x,y0,z),(x,y1,z),(-x,y1,z)],[(0,1,2,3)],w)
def neuerstoff(n,m):
    for o in modell(n):
        for i in range(len(o.data.materials)): o.data.materials[i]=m
def stein(n):
    for o in modell(n):
        for m in o.data.materials:
            for q in m.node_tree.nodes:
                if q.type=='BSDF_PRINCIPLED':
                    k=q.inputs['Metallic']
                    for l in list(k.links): m.node_tree.links.remove(l)
                    k.default_value=0; q.inputs['Roughness'].default_value=.7
_G=None
AN={}
def gras(x,y,z,s,R):
    global _G
    if _G is None: _G=[i for i,o in enumerate(modell('grass_medium_01')) if 'LOD0' in o.name and ('tall' in o.name or 'mid' in o.name)]
    for _ in range(6): ohne(setz('grass_medium_01',x+R.gauss(0,.3),y+R.gauss(0,.25),z,s*R.uniform(1.6,3.0),R.random()*6,_G[R.randrange(len(_G))]))
def leucht(name,f,k,lage='F'):
    m=bpy.data.materials.new(name); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(.02,.02,.02,1); p.inputs['Emission Color'].default_value=(*f,1); p.inputs['Emission Strength'].default_value=0; AN.setdefault(lage,[]).append((p,k)); return m
def netz(name,V,F,m=None,glatt=False):
    e=bpy.data.meshes.new(name); e.from_pydata(V,[],F); e.update(); o=bpy.data.objects.new(name,e); bpy.context.scene.collection.objects.link(o)
    if m: e.materials.append(m)
    if glatt: e.polygons.foreach_set('use_smooth',[True]*len(e.polygons))
    return o
def boden(hoch,m,n=(420,460),x=(-20,20),y=(-16,34)):
    X=np.linspace(*x,n[0]); Y=np.linspace(*y,n[1]); V=[(a,b,hoch(a,b)) for b in Y for a in X]; k=n[0]; return netz('boden',V,[(j*k+i,j*k+i+1,(j+1)*k+i+1,(j+1)*k+i) for j in range(n[1]-1) for i in range(k-1)],m,True)
def kiste(x,y,z,a,b,c,m,dreh=0,fase=0,kipp=0):
    V=[(sx*a/2,sy*b/2,sz*c) for sz in (0,1) for sy in (-1,1) for sx in (-1,1)]; o=netz('k',V,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],m); o.location=(x,y,z); o.rotation_euler=(kipp,0,dreh)
    if fase: f=o.modifiers.new('f','BEVEL'); f.width=fase; f.segments=2
    return o
def baum(seed,x,y,s=1.,m=None,hoehe=7.5,dick=.42,wild=1.,neig=0,wurzel=True):
    """Kahler, knorriger Baum aus Kurven."""
    R=random.Random(seed); c=bpy.data.curves.new('b','CURVE'); c.dimensions='3D'; c.bevel_depth=1; c.bevel_resolution=2; c.use_fill_caps=True
    def ast(p,d,l,r,t):
        n=max(4,int(7-t*.6)); P=[p.copy()]; Q=[r]; q=p.copy(); D=d.copy()
        for i in range(n):
            D=(D+Vector((R.gauss(0,.24),R.gauss(0,.24),R.gauss(.03 if t else .10,.17)))*wild).normalized(); q=q+D*l/n; P.append(q.copy()); Q.append(r*(1-.62*(i+1)/n)*(1+.10*R.gauss(0,1)))
            if t<5 and (i>=(3 if t==0 else 1)) and R.random()<(.95 if t<2 else .8):
                for _ in range(2 if t==0 or R.random()<.35 else 1):
                    ax=Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,.5))).normalized(); nd=(D*.62+ax*.85+Vector((0,0,.12))).normalized(); ast(q,nd,l*R.uniform(.52,.76),Q[-1]*R.uniform(.55,.72),t+1)
        z=c.splines.new('POLY'); z.points.add(len(P)-1)
        for a,(v,w) in enumerate(zip(P,Q)): z.points[a].co=(*v,1); z.points[a].radius=max(.006,w)
    ast(Vector((0,0,-.2)),Vector((neig,0,1)).normalized(),hoehe,dick,0)
    if wurzel:
        for i in range(7):
            a=i*.9+R.random()*.5; z=c.splines.new('POLY'); z.points.add(4)
            for j in range(5): u=j/4; z.points[j].co=(math.cos(a+u*.5*R.gauss(0,1))*(.15+u*1.5)*dick*2.4,math.sin(a)*(.15+u*1.5)*dick*2.4,.75*(1-u)**2.2-.05,1); z.points[j].radius=dick*(.52-.42*u)
    o=bpy.data.objects.new('baum',c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); o.location=(x,y,0); o.scale=(s,)*3; return ohne(o)
def licht(art,ort,farbe,watt,groesse=.3,ziel=None,name='l'):
    l=bpy.data.lights.new(name,art); l.color=farbe; l.energy=watt
    if art=='SUN': l.angle=groesse
    elif art=='AREA': l.size=groesse
    else: l.shadow_soft_size=groesse
    o=bpy.data.objects.new(name,l); bpy.context.scene.collection.objects.link(o); o.location=ort; o.visible_camera=False
    if ziel is not None: o.rotation_euler=(Vector(ziel)-Vector(ort)).to_track_quat('-Z','Y').to_euler()
    return o
def himmel(f,k): b=bpy.context.scene.world.node_tree.nodes['Background']; b.inputs[0].default_value=(*f,1); b.inputs[1].default_value=k
PX=(-9,-5,-1,3,6.5,10) # Orte der sechs Schattenlichter, gleich in gl.ts (LICHTX)
def ohne(o):
    """Diese Objekte schwingen im Wind."""
    for q in (o if isinstance(o,list) else [o]): q.pass_index=1
    return o
def rechnen(name,L,q,spp,nur=None,hoch=1.15,py=-.3,pw=620):
    """Rechnet alle Lagen eines Orts: M Mond und Grundlicht, F eigene Lampen, S Wetterleuchten, P0 bis P5 weiße Lichter im Feld, G Stoffwerte."""
    s=bpy.context.scene; s.cycles.samples=spp; alle={o for v in L.values() for o in v[0]}; W,H=int(1920*q),int(1080*q); vl=s.view_layers[0]
    P=[licht('POINT',(x,py,hoch),(1,1,1),pw,.3,name='P') for x in PX]
    for p in P: p.data.use_shadow=True; p.visible_glossy=True; alle.add(p)
    def los(k,an,f,h,w,hh,sp):
        for o in alle: o.hide_render=o not in an
        for l_,v in AN.items():
            for p,e in v: p.inputs['Emission Strength'].default_value=e if l_==k else 0
        himmel(f,h); s.render.resolution_x=w; s.render.resolution_y=hh; s.cycles.samples=sp; s.render.filepath=S+f'aus/{name}_{k}.exr'; bpy.ops.render.render(write_still=True); print('LAGE',name,k,flush=True)
    for k,(an,f,h) in L.items():
        if not nur or k in nur: los(k,an,f,h,W,H,spp)
    for i,p in enumerate(P):
        if not nur or 'P' in nur: los(f'P{i}',[p],(0,0,0),0,W*2//3,H*2//3,max(6,spp*2//3))
    if nur and 'G' not in nur: return
    vl.use_pass_diffuse_color=True; vl.use_pass_glossy_color=True; vl.use_pass_normal=True; vl.use_pass_position=True; vl.use_pass_object_index=True; s.render.image_settings.media_type='MULTI_LAYER_IMAGE'; s.render.image_settings.file_format='OPEN_EXR_MULTILAYER'; s.cycles.use_denoising=False
    los('G',[P[2]],(.5,.5,.5),.5,W,H,max(8,spp//4)); s.render.image_settings.media_type='IMAGE'; s.render.image_settings.file_format='OPEN_EXR'
    # Rauheit: jeder Stoff leuchtet kurz mit seinem Wert
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        T=m.node_tree
        for p in [n for n in T.nodes if n.type=='BSDF_PRINCIPLED']:
            e=T.nodes.new('ShaderNodeEmission'); r=p.inputs['Roughness']
            if r.links: T.links.new(r.links[0].from_socket,e.inputs[0])
            else: e.inputs[0].default_value=(r.default_value,)*3+(1,)
            for l in list(p.outputs[0].links): T.links.new(e.outputs[0],l.to_socket)
    s.cycles.max_bounces=0; los('R',[],(1,1,1),1,W,H,8)

def glatt(m,f,r=.5,metall=0,sub=0,streu=None):
    m=bpy.data.materials.new(m); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(*f,1); p.inputs['Roughness'].default_value=r; p.inputs['Metallic'].default_value=metall
    if sub: p.inputs['Subsurface Weight'].default_value=sub; p.inputs['Subsurface Radius'].default_value=streu or f; p.inputs['Subsurface Scale'].default_value=.12
    return m
def rauh(m,skala=6,tiefe=.03,k=.6):
    """Feines Korn auf einem einfarbigen Stoff."""
    N=m.node_tree.nodes; L=m.node_tree.links; n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=skala; n.inputs['Detail'].default_value=8; b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=k; b.inputs['Distance'].default_value=tiefe; t=N.new('ShaderNodeNewGeometry'); L.new(t.outputs['Position'],n.inputs['Vector']); L.new(n.outputs[0],b.inputs['Height']); L.new(b.outputs[0],N['Principled BSDF'].inputs['Normal']); return m
def rohr(P,r,m,rund=3,zu=False):
    """Schlauch durch Punkte, r Zahl oder Liste."""
    c=bpy.data.curves.new('r','CURVE'); c.dimensions='3D'; c.bevel_depth=1; c.bevel_resolution=rund; c.use_fill_caps=True; z=c.splines.new('POLY'); z.points.add(len(P)-1); z.use_cyclic_u=zu
    for i,p in enumerate(P): z.points[i].co=(*p,1); z.points[i].radius=r[i] if isinstance(r,(list,tuple)) else r
    o=bpy.data.objects.new('r',c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); return o
def kugel(x,y,z,r,m,sz=1,seg=20):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=(x,y,z),segments=seg,ring_count=seg//2); o=bpy.context.object; o.scale=(1,1,sz); o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); return o
def walze(x,y,z,r,h,m,seg=24,r2=None):
    bpy.ops.mesh.primitive_cone_add(radius1=r,radius2=r if r2 is None else r2,depth=h,location=(x,y,z+h/2),vertices=seg); o=bpy.context.object; o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth',[abs(p.normal.z)<.9 for p in o.data.polygons]); return o
def ranke(P,r,m,md,R,dorn=.16,dicht=.22):
    """Dornenranke durch Stützpunkte, geglättet, mit Stacheln."""
    P=[Vector(p) for p in P]; Q=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
        for k in range(8): t=k/8; Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)+Vector((R.gauss(0,.02),R.gauss(0,.02),R.gauss(0,.02))))
    Q.append(P[-1]); n=len(Q); w=[r*(1-.7*i/n) for i in range(n)]; rohr(Q,w,m); V=[];F=[]
    for i in range(1,n-1):
        if R.random()>dicht*3: continue
        d=(Q[i+1]-Q[i-1]).normalized(); s=d.cross(Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1)))).normalized(); t=d.cross(s); k=len(V); b=w[i]*.8; L=dorn*(.5+.7*R.random())+w[i]
        V+=[tuple(Q[i]+d*b*1.3),tuple(Q[i]-d*b*.8+t*b),tuple(Q[i]-d*b*.8-t*b),tuple(Q[i]+s*L-d*L*.35)]; F+=[(k,k+1,k+3),(k+1,k+2,k+3),(k+2,k,k+3)]
    if V: netz('dorn',V,F,md)

def grab(x,y,z,h,b,d,k,st,R):
    """Grabstein mit rundem Kopf."""
    P=[(-b/2,-.2),(b/2,-.2)]+[(b/2*math.cos(t*math.pi/10),h*.62+h*.38*math.sin(t*math.pi/10)) for t in range(11)]; k_=len(P); V=[(u,-.11,v) for u,v in P]+[(u,.11,v) for u,v in P]; o=netz('g',V,[tuple(range(k_)),tuple(range(2*k_-1,k_-1,-1))]+[(i,i+k_,(i+1)%k_+k_,(i+1)%k_) for i in range(k_)],st); o.location=(x,y,z); o.rotation_euler=(R.gauss(-.08,.1),k,d); f=o.modifiers.new('f','BEVEL'); f.width=.035; f.segments=2
