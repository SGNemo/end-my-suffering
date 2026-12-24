"""Schauplätze der Ereignisse: WERK=<arbeitsordner> python3 szenen.py <güte> wasser|porzellan|suppe|leder|nadel|schild|klinge|wand|jute|zettel|kerze|markt. Stoffe und Modelle vorher mit ../karten/holen.py. Danach packen.py."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'karten'))
import numpy as np
from r import *
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'vorlagen.py')).read(); a=src.index('def bildmat'); exec(src[a:src.index("if n=='grab'")].replace('s.collection','bpy.context.scene.collection'))
n=sys.argv[-1]; Q=float(sys.argv[-2]) if len(sys.argv)>2 else 1; s=leer(); s.cycles.samples=int(os.environ.get("PROBEN",60)); s.render.threads=2; s.render.film_transparent=False; W,H=19.2,10.8; R=np.random.default_rng(4); BR,HO=1920,1080
from mathutils import noise
def mat(f,**k):
    m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*f,1)
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def bump(m,sc,st,di=.05,det=6,typ='ShaderNodeTexNoise',coord='Object',dehn=(1,1,1)):
    t=m.node_tree; b=t.nodes['Principled BSDF']; c=t.nodes.new('ShaderNodeTexCoord'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=dehn; t.links.new(c.outputs[coord],mp.inputs[0]); q=t.nodes.new(typ); q.inputs['Scale'].default_value=sc
    if 'Detail' in q.inputs: q.inputs['Detail'].default_value=det
    t.links.new(mp.outputs[0],q.inputs[0]); u=t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=st; u.inputs['Distance'].default_value=di; t.links.new(q.outputs[0],u.inputs['Height']); o=b.inputs['Normal']
    if o.links: t.links.new(o.links[0].from_socket,u.inputs['Normal'])
    t.links.new(u.outputs[0],o); return m
def gitter(b,h,nx,ny,f,m,z=0):
    me=bpy.data.meshes.new('g'); V=[]
    for j in range(ny+1):
        for i in range(nx+1): x=(i/nx-.5)*b; y=(j/ny-.5)*h; V.append((x,y,z+f(x,y)))
    me.from_pydata(V,[],[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]); o=bpy.data.objects.new('g',me); s.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth=True
    return o
def kurve(P,d,m,kreis=False):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=d; c.bevel_resolution=4; sp=c.splines.new('NURBS'); sp.points.add(len(P)-1); sp.use_endpoint_u=True; sp.order_u=4; sp.use_cyclic_u=kreis
    for q,p in zip(sp.points,P): q.co=(*p,1)
    o=bpy.data.objects.new('c',c); s.collection.objects.link(o); c.materials.append(m); return o
def seil(P,d,m,dreh=5.):
    """Drei Litzen um eine Linie"""
    P=[Vector(p) for p in P]
    for k in range(3):
        O=[]; L=0
        for i,p in enumerate(P):
            t=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); L+=0 if i==0 else (p-P[i-1]).length; a=L*dreh/d*.11+k*2.0944; u=t.cross(Vector((0,0,1))); u=u.normalized() if u.length>.01 else Vector((1,0,0)); v=t.cross(u); O.append(p+(u*math.cos(a)+v*math.sin(a))*d*.56)
        kurve(O,d*.58,m)
def linie(A,B,n=60,f=lambda t:(0,0,0)): return [tuple(Vector(A).lerp(Vector(B),i/n)+Vector(f(i/n))) for i in range(n+1)]
def fr(x,y,z=0,o=4): return noise.fractal(Vector((x,y,z)),1,2,o)
def dreh(P,m,pos=(0,0,0),seg=96):
    me=bpy.data.meshes.new('d'); V=[(r*math.cos(2*math.pi*i/seg),r*math.sin(2*math.pi*i/seg),z) for r,z in P for i in range(seg)]; me.from_pydata(V,[],[(j*seg+i,j*seg+(i+1)%seg,(j+1)*seg+(i+1)%seg,(j+1)*seg+i) for j in range(len(P)-1) for i in range(seg)]); o=bpy.data.objects.new('d',me); s.collection.objects.link(o); me.materials.append(m); o.location=pos
    for p in me.polygons: p.use_smooth=True
    v=o.modifiers.new('s','SUBSURF'); v.levels=v.render_levels=2; return o
def kasten(b,h,t,m,pos=(0,0,0),rot=0,be=.05):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=(b,h,t); bpy.ops.object.transform_apply(scale=True); v=o.modifiers.new('b','BEVEL'); v.width=be; v.segments=3; o.location=pos; o.rotation_euler=(0,0,rot); o.data.materials.append(m); return o
def stumm(*L):
    for o in list(s.objects):
        if o.type=='LIGHT': o.visible_glossy=False
oben=lambda w=W: cam((0,0,30),(0,0,0),w)
if n=='leder':
    m=bildmat('brown_leather',.10,.34,(1,.62,.42),1.5); gitter(W+1,H+1,300,170,lambda x,y:.42*fr(x*.13,y*.2,3)+.05*fr(x*.7,y*.7,9),m)
    me=mat((.55,.34,.12),Metallic=1,Roughness=.34)
    for i in range(20):
        for y in(-4.95,4.95): bpy.ops.mesh.primitive_uv_sphere_add(radius=.17,location=(-9.1+i*.958,y+.06*fr(i,y,2),.42*fr((-9.1+i*.958)*.13,y*.2,3)+.02)); o=bpy.context.object; o.scale.z=.6; o.data.materials.append(me); bpy.ops.object.shade_smooth()
    flaeche((-8,5.5,5),(-1,0,0),2.2,1500,(1,.62,.30)); flaeche((9,-6,3.5),(3,0,0),2.5,420,(1,.40,.24)); oben()
elif n=='nadel':
    s.render.film_transparent=True; m=mat((.75,.75,.78),Metallic=1,Roughness=.18); o=dreh([(.001,-2.6),(.05,-1.6),(.085,.6),(.10,2.1),(.09,2.45),(.001,2.6)],m); o.rotation_euler=(math.radians(90),0,0); o.rotation_euler=(math.radians(-90),0,0); kurve([(.10*math.cos(a),-2.75+.42*math.sin(a),0) for a in np.linspace(0,6.283,20)[:-1]],.045,m,True)
    seil([(0,-2.4,-.3),(0,-2.75,-.12),(.02,-2.85,.12),(.10,-3.3,.22),(.5,-3.9,.1),(.25,-4.6,0),(.8,-5.6,0)],.035,mat((.42,.03,.03),Roughness=.8),2); flaeche((-3,2,5),(0,0,0),1.2,260,(1,.8,.6)); flaeche((4,-2,3),(0,0,0),1.4,120,(1,.5,.3)); cam((0,-1,30),(0,-1,0),8.0)
elif n=='schild':
    s.render.film_transparent=True; m=bildmat('dark_wooden_planks',.24,1.0,(1.05,1,1),1.8); bs=bildmat('hessian_230',.5,.75,(1,.86,.62),2)
    for i,(y,b,x) in enumerate(((.62,5.6,.05),(-.62,5.45,-.06))): o=kasten(1.2,b,.26,m,(x,y,.03*i),math.pi/2+.012*(-1)**i,.06)
    ei=mat((.10,.09,.085),Metallic=1,Roughness=.5)
    for x in(-2.35,2.35):
        kasten(.32,2.3,.08,ei,(x,0,.17),0,.02)
        for y in(-.8,.8): bpy.ops.mesh.primitive_uv_sphere_add(radius=.1,location=(x,y,.22)); bpy.context.object.data.materials.append(ei)
        seil(linie((x,1.02,.3),(x*.86,6.2,0),90),.13,bs)
        kurve([(x+.24*math.cos(a),1.0+.24*math.sin(a),.28) for a in np.linspace(0,6.28,16)[:-1]],.05,ei,True)
    flaeche((4.5,5,5),(0,0,0),1.6,900,(.55,.68,1)); flaeche((-5,-1.5,4),(0,0,0),1.6,330,(1,.72,.34)); cam((0,2.2,30),(0,2.2,0),8.0*1920/1080)
elif n=='klinge':
    def prof(y,h):
        q=abs(y)/h; return .55*(1-q)**.8 if q>.62 else .255+.0*q
    def z(x,y):
        h=3.5*(1-.03*(x+9)/18); q=min(1,abs(y)/h); b=.62*min(1,(1-q)/.26); 
        for m_ in(-1.35,1.35): b+=.055*math.exp(-((y-m_)/.07)**2)
        return b-(.10 if q<.70 else 0)*1
    m=mat((.40,.43,.48),Metallic=1,Roughness=.30); bump(m,3,.16,.02,9,dehn=(.35,14,1)); bump(m,1.1,.22,.05,8); o=gitter(26,7.0,260,260,z,m); o.location.x=4.6
    t=m.node_tree; ns=t.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=.8; ns.inputs['Detail'].default_value=10; c=t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'],ns.inputs[0]); rr=t.nodes.new('ShaderNodeMapRange'); rr.inputs[1].default_value=.35; rr.inputs[2].default_value=.7; rr.inputs[3].default_value=.24; rr.inputs[4].default_value=.48; t.links.new(ns.outputs[0],rr.inputs[0]); t.links.new(rr.outputs[0],t.nodes['Principled BSDF'].inputs['Roughness'])
    e=mat((.16,.14,.13),Metallic=1,Roughness=.42); bump(e,2.5,.5,.08,8); kasten(1.25,11.5,1.6,e,(-8.35,0,.3),0,.3); kasten(1.4,3.1,2.0,e,(-8.4,0,.5),0,.4)
    flaeche((0,9,7),(1,0,0),3,2100,(.66,.80,1)); flaeche((8,-8,5),(4,0,0),2.5,900,(.45,.6,.95)); flaeche((-10,-5,6),(-6,0,0),2,700,(1,.5,.32)); oben()
elif n=='porzellan':
    A=[(355,640),(960,690),(1565,640),(960,215),(330,190),(1590,190),(60,420),(1860,430),(650,430),(1270,430),(640,990),(1290,1000),(90,930),(1840,960),(960,-60),(640,20),(1290,10)]
    yy,xx=np.mgrid[0:HO,0:BR].astype(float); from scipy.ndimage import gaussian_filter as G,zoom
    def nz(g,a): z=zoom(R.random((int(HO/g)+4,int(BR/g)+4)),(HO/(int(HO/g)+1),BR/(int(BR/g)+1)),order=3)[:HO,:BR]; return (z-.5)*a
    x2=xx+nz(190,120)+nz(46,34)+nz(14,10); y2=yy+nz(190,120)+nz(46,34)+nz(14,10); D=np.stack([np.hypot(x2-x,(y2-y)*1.05) for x,y in A]); so=np.sort(D,0); k=so[1]-so[0]; idx=D.argmin(0); np.save(Z+'r/porz_idx.npy',idx.astype('uint8'))
    r=np.clip(1-k/7,0,1); fein=np.abs(nz(120,1)+nz(40,.5)+nz(13,.2)); fe=np.clip(1-fein/.006,0,1)*np.clip(1-k/150,0,1); from PIL import Image
    Image.fromarray((r*255).astype('uint8')).save(Z+'r/porz_riss.png'); hoe=np.clip(k/16,0,1)*.9+.1*(1-fe)+.0; kip=np.zeros_like(hoe)
    for i in range(len(A)): kip+= (idx==i)*((xx-A[i][0])*R.normal()*.00012+(yy-A[i][1])*R.normal()*.00016)
    hh=np.clip(hoe*.5+.25+kip,0,1); Image.fromarray((hh*65535).astype('uint16')).save(Z+'r/porz_h.png'); fa=np.stack([(.62-.10*G(r,14)*3)*c for c in(1,.97,.93)],-1)*(1-.93*np.clip(r*1.6+fe*.5,0,1))[...,None]; Image.fromarray((np.clip(fa,0,1)*255).astype('uint8')).save(Z+'r/porz_c.png')
    m=mat((.6,.6,.6),Roughness=.16,Coat_Weight=.6,Coat_Roughness=.05); t=m.node_tree; b=t.nodes['Principled BSDF']; c=t.nodes.new('ShaderNodeTexCoord'); I=[]
    for f in('porz_c','porz_h'): x=t.nodes.new('ShaderNodeTexImage'); x.image=bpy.data.images.load(Z+f'r/{f}.png'); t.links.new(c.outputs['UV'],x.inputs[0]); I.append(x)
    I[1].image.colorspace_settings.name='Non-Color'; t.links.new(I[0].outputs[0],b.inputs['Base Color']); u=t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=1; u.inputs['Distance'].default_value=.35; t.links.new(I[1].outputs[0],u.inputs['Height']); t.links.new(u.outputs[0],b.inputs['Normal'])
    gesicht=lambda x,y:1.6*math.exp(-((x/7)**2+((y+.6)/3.6)**2))+.85*math.exp(-((x/(.75+.25*max(0,min(1,.5-y*.4))))**2+((y+.9)/1.5)**2)) # Nase
    o=gitter(W,H,200,112,gesicht,m); uv=o.data.uv_layers.new(name='u')
    for l in o.data.loops: v=o.data.vertices[l.vertex_index].co; uv.data[l.index].uv=(v.x/W+.5,v.y/H+.5)
    flaeche((-10,7,8),(-2,0,0),3,1250,(.75,.83,1)); flaeche((10,-7,5),(3,-1,0),2.5,260,(1,.75,.45)); stumm(); flaeche((-13,10,7),(-2,0,0),7,500,(.7,.8,1)); oben()
elif n=='suppe':
    e=mat((.035,.033,.035),Metallic=.9,Roughness=.5); bump(e,1.6,.7,.12,9); dreh([(8.35,-.8),(8.4,.2),(8.55,.75),(8.95,.95),(9.35,.8),(9.5,.2),(9.4,-1.5)],e,(0,-1.9,0)).scale=(1,.86,1)
    m=mat((.05,.13,.015),Roughness=.10,Emission_Color=(.10,.42,.03,1),Emission_Strength=.05); bump(m,.55,.5,.5,4); bump(m,2.2,.22,.12,5); o=dreh([(8.42,-.35),(5,-.35),(.01,-.35)],m,(0,-1.9,0)); o.scale=(1,.86,1)
    t=m.node_tree; ns=t.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=.42; ns.inputs['Detail'].default_value=9; ns.inputs['Distortion'].default_value=1.6; c=t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'],ns.inputs[0]); cr=t.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.35; cr.color_ramp.elements[1].position=.72; cr.color_ramp.elements[0].color=(.012,.035,.006,1); cr.color_ramp.elements[1].color=(.10,.19,.02,1); t.links.new(ns.outputs[0],cr.inputs[0]); t.links.new(cr.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color'])
    bl=mat((.10,.26,.03),Roughness=.04,Transmission_Weight=.5,Emission_Color=(.2,.6,.05,1),Emission_Strength=.05)
    for i in range(46 if os.environ.get('NUR')!='leer' else 0):
        a=R.uniform(0,6.28); d=R.uniform(6.3,8.2); r=R.uniform(.07,.34); bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=48,ring_count=24,location=(d*math.cos(a),-1.9+d*.86*math.sin(a),-.35)); q=bpy.context.object; q.scale.z=.7; q.data.materials.append(bl); bpy.ops.object.shade_smooth()
    if os.environ.get('NUR')!='leer':
            l=lade('wooden_spoon'); passe(l,9.5,(0,0,0)); a,b=box(l); print('LOEFFEL',b-a); l.rotation_euler=(0,math.radians(-8),math.radians(38)); l.location=(8.3,2.2,.9)
    flaeche((-7,6.5,6),(-1,-1,0),2.4,900,(.72,1,.45)); flaeche((8,5,4),(3,0,0),2,420,(1,.55,.2)); flaeche((0,-9,3),(0,-3,0),3,260,(.4,.9,.25)); oben()
elif n=='wasser':
    e=lade('marble_bust_01'); passe(e,17,(0,0,0)); e.rotation_euler=(math.radians(-90),0,0); bpy.context.view_layer.update(); a,b=box(e); print('BUESTE',a,b); T=float(sys.argv[-3]) if len(sys.argv)>3 else 0
    e.location=(e.location.x+1.28,e.location.y-13.2,e.location.z-b.z-.5); bl=bpy.data.materials.new('x')
    for o in e.children_recursive:
        if o.type=='MESH': o.data.materials.clear(); o.data.materials.append(bump(mat((.13,.20,.24),Roughness=.55),1.2,.4,.1,8))
    w=mat((.55,.75,.85),Transmission_Weight=1,Roughness=.02,IOR=1.33); bump(w,.35,.35,.8,3); bump(w,1.3,.12,.25,3); gitter(30,20,4,4,lambda x,y:0,w,.6)
    go=mat((.75,.5,.2),Metallic=1,Roughness=.3); bump(go,3,.6,.05,4)
    for x,q in((-1.02,.12),(1.05,-.1)): dreh([(.86,-.05),(.86,.05),(.80,.09),(.74,.05),(.4,.06),(.01,.09)],go,(x,-.22,.0)); bpy.context.scene.objects[-1]
    flaeche((-7,8,9),(0,0,-2),3,2600,(.45,.72,1)); flaeche((8,-4,6),(0,0,-2),3,700,(.25,.5,.9)); flaeche((0,3,10),(0,1,-1),1.4,500,(1,.85,.55)); stumm(); flaeche((-13,12,5),(0,0,0),3,350,(.5,.75,1)); oben()
elif n=='wand':
    m=bildmat('worn_plaster_wall',.09,.8,(.9,.95,1.08),1.4); gitter(W+2,H+2,10,10,lambda x,y:0,m); bl=mat((0,0,0)); D=6.; k=math.tan(math.radians(24)); ky=-math.tan(math.radians(16))
    def loch(P): # Blende mit drei Fenstern
        return P
    X=[-9.6-20,-7.1,-3.0,-2.05,2.05,3.0,7.1,9.6+20]
    for i in range(0,8,2): kasten(X[i+1]-X[i],40,.05,bl,((X[i]+X[i+1])/2-k*D,-ky*D,D),0,.001)
    for y,h in((3.95+10,20),(-4.0-10,20)): kasten(60,h,.05,bl,(-k*D,y-ky*D,D),0,.001)
    kasten(60,.12,.05,bl,(-k*D,2.55-ky*D,D),0,.001)
    for o in s.objects:
        if o.name.startswith('Cube'): o.visible_camera=False
    l=bpy.data.lights.new('s','SUN'); l.energy=5.2; l.angle=math.radians(1.6); l.color=(.62,.76,1); o=bpy.data.objects.new('s',l); s.collection.objects.link(o); o.rotation_euler=Vector((k,ky,-1)).to_track_quat('-Z','Y').to_euler(); flaeche((9,-6,6),(4,-2,0),4,60,(1,.6,.55)); flaeche((-8,6,8),(0,0,0),5,45,(.5,.65,1)); oben()
elif n=='jute':
    m=bildmat('hessian_230',.16,.36,(1,.92,.72),2.0); gitter(W+2,H+2,420,240,lambda x,y:.95*fr(x*.10+y*.05,y*.34,5)+.35*abs(fr(x*.25,y*.5,8))+.06*fr(x,y*1.5,1),m); flaeche((-9,7,4.5),(-1,0,0),2,1500,(.86,.95,.62)); flaeche((9,-5,4),(3,-1,0),2,360,(1,.62,.30)); oben()
elif n=='zettel':
    s.render.film_transparent=True; m=mat((.36,.31,.21),Roughness=.85); bump(m,5,.25,.03,8); t=m.node_tree; ns=t.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=.7; ns.inputs['Detail'].default_value=11; c=t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'],ns.inputs[0]); cr=t.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.32; cr.color_ramp.elements[1].position=.66; cr.color_ramp.elements[0].color=(.16,.115,.06,1); cr.color_ramp.elements[1].color=(.46,.41,.29,1); t.links.new(ns.outputs[0],cr.inputs[0]); t.links.new(cr.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color'])
    P=[(-2.5,-3.2),(2.5,-3.2),(2.5,2.1),(1.5,3.2),(-1.5,3.2),(-2.5,2.1)]; c=bpy.data.curves.new('c','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=.02; sp=c.splines.new('POLY'); sp.points.add(5); sp.use_cyclic_u=True
    for q,p in zip(sp.points,P): q.co=(*p,0,1)
    sp=c.splines.new('POLY'); sp.points.add(23); sp.use_cyclic_u=True
    for i,q in enumerate(sp.points): a=i/24*6.283; q.co=(.24*math.cos(a),2.45+.24*math.sin(a),0,1)
    o=bpy.data.objects.new('z',c); s.collection.objects.link(o); c.materials.append(m); kurve([(.36*math.cos(a),2.45+.36*math.sin(a),.04) for a in np.linspace(0,6.283,24)[:-1]],.075,mat((.30,.05,.03),Roughness=.6),True)
    seil([(-.1,2.45,-.3),(0,2.45,.15),(.02,2.8,.3),(.05,3.4,.25),(-.05,4.4,.1),(.08,5.6,0),(0,7,0)],.06,mat((.34,.27,.17),Roughness=.9)); flaeche((-5,5,6),(0,0,0),1.6,700,(.95,1,.80)); flaeche((5,-3,4),(0,0,0),1.6,200,(1,.65,.35)); cam((0,1.2,30),(0,1.2,0),9.4*1920/1080)
elif n=='kerze':
    me=mat((.62,.52,.40),Roughness=.38,Subsurface_Weight=.6,Subsurface_Scale=.5); me.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value=(1,.45,.2); N=180;M=160; V=[]
    for j in range(M+1):
        z=j/M*7.4
        for i in range(N):
            a=i/N*6.283; d=max(0,noise.noise(Vector((math.cos(a)*3.2,math.sin(a)*3.2,3))))*max(0,1-max(0,(4.3+3*noise.noise(Vector((math.cos(a)*2,math.sin(a)*2,9))))-z)*.9) if z>1.0 else 0
            r=1.02+.42*d+.04*noise.noise(Vector((a,z*.8,1)))+.55*math.exp(-z*2.2)*(1+.5*noise.noise(Vector((math.cos(a)*2,math.sin(a)*2,5)))); r*=1 if j<M-3 else (1-.05*(j-M+3)); V.append((r*math.cos(a),r*math.sin(a),z+(.18*noise.noise(Vector((math.cos(a)*1.5,math.sin(a)*1.5,7))) if j>M-4 else 0)))
    V.append((0,0,7.05)); F=[(j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i) for j in range(M) for i in range(N)]+[(M*N+i,M*N+(i+1)%N,len(V)-1) for i in range(N)]; q=bpy.data.meshes.new('k'); q.from_pydata(V,[],F); o=bpy.data.objects.new('k',q); s.collection.objects.link(o); q.materials.append(me)
    for p in q.polygons: p.use_smooth=True
    kurve([(0,0,6.9),(0,0,7.3),(.03,0,7.55),(.12,0,7.75)],.05,mat((.01,.008,.006),Roughness=.9)); b=mat((.012,.011,.013),Roughness=.34); bump(b,.8,.4,.1,9); gitter(60,60,2,2,lambda x,y:0,b)
    punkt((0,-.35,8.6),900,(1,.55,.20),.22); punkt((0,0,7.5),60,(1,.5,.18),.1); flaeche((9,6,7),(0,0,3),3,120,(.4,.5,.9)); cam((0,-34,4.6),(0,0,4.25),W)
elif n=='markt':
    def haube(teile,gr,z0,N,m,bis=48,st=.8):
        H_=[]
        for (r,pos,sk) in teile: bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=pos,segments=24,ring_count=16); k=bpy.context.object; k.scale=sk; H_.append(k)
        bpy.ops.mesh.primitive_plane_add(size=30); H_.append(bpy.context.object)
        for q in H_: q.modifiers.new('c','COLLISION'); q.hide_render=True
        t=gitter(gr,gr,N,N,lambda x,y:.02*math.sin(x*3+y*2),m,z0); c=t.modifiers.new('t','CLOTH'); c.settings.quality=5; c.settings.mass=.4; c.settings.bending_stiffness=st; c.collision_settings.distance_min=.02; s.frame_end=60; c.point_cache.frame_end=60
        for f in range(1,bis): s.frame_set(f)
        me=bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        for q in H_+[t]: bpy.data.objects.remove(q)
        me.materials.clear(); me.materials.append(m)
        for p in me.polygons: p.use_smooth=True
        return me
    def setz(me,pos,sk=1,rot=0): o=bpy.data.objects.new('t',me); s.collection.objects.link(o); o.location=pos; o.scale=(sk,)*3; o.rotation_euler=(0,0,rot); v=o.modifiers.new('s','SUBSURF'); v.levels=v.render_levels=1; return o
    sw=mat((.006,.005,.008),Roughness=.8,Sheen_Weight=.6); F=haube([(.62,(0,-.12,4.5),(1,1.05,1.2)),(1.0,(0,0,2.9),(1.35,.75,1.15)),(1.0,(0,0,1.4),(1.25,.8,1.5))],9.5,5.3,90,sw)
    for i,(x,y,k,r) in enumerate(((-7.1,2.6,1,.15),(-2.5,2.9,1.1,-.1),(2.4,2.7,1.02,.2),(7.0,2.6,1.08,-.2))): setz(F,(x,y,0),k,r+(i%2)*math.pi)
    v=mat((.35,.02,.10),Roughness=.6,Transmission_Weight=.0,Sheen_Weight=.7); tt=v.node_tree; tr=tt.nodes.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value=(1,.16,.10,1); mx=tt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.55; tt.links.new(tt.nodes['Principled BSDF'].outputs[0],mx.inputs[1]); tt.links.new(tr.outputs[0],mx.inputs[2]); tt.links.new(mx.outputs[0],tt.nodes['Material Output'].inputs[0])
    T=haube([(.55,(0,0,.62),(1,.9,1.3)),(.2,(.25,0,1.35),(1,1,1.6))],3.6,1.8,80,v); ti=bildmat('wood_table_worn',.13,.35,(1,.9,.85),1.6)
    for i,x in enumerate((-7.1,-2.4,2.4,7.1)): kasten(3.5,2.2,.22,ti,(x,-1.2,2.0),0,.05); kasten(3.3,.12,2.0,mat((.02,.018,.02),Roughness=.8),(x,-2.0,.95),0,.02)
    setz(T,(-7.1,-1.25,2.11),1.0); punkt((-7.1,-1.25,2.75),150,(1,.35,.22),.12)
    # Glas fuer den Schatten, Dolch, Zaehne unterm Tisch
    gl=mat((.8,.9,1),Transmission_Weight=1,Roughness=.02,IOR=1.45); dreh([(.02,.0),(.62,.0),(.66,.1),(.66,1.25),(.5,1.5),(.3,1.6),(.3,1.85),(.36,1.9),(.30,1.92),(.24,1.85),(.24,1.62),(.44,1.45),(.60,1.2),(.60,.12),(.02,.06)],gl,(-2.4,-1.25,2.11))
    ra=bpy.data.materials.new('r'); ra.use_nodes=True; q=ra.node_tree; q.nodes.remove(q.nodes['Principled BSDF']); vo=q.nodes.new('ShaderNodeVolumePrincipled'); vo.inputs['Density'].default_value=2; vo.inputs['Emission Color'].default_value=(.35,.55,1,1); no=q.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=3.2; no.inputs['Detail'].default_value=6; no.inputs['Distortion'].default_value=2; mr=q.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.48; mr.inputs[2].default_value=.75; mr.inputs[4].default_value=9; q.links.new(no.outputs[0],mr.inputs[0]); q.links.new(mr.outputs[0],vo.inputs['Emission Strength']); q.links.new(vo.outputs[0],q.nodes['Material Output'].inputs['Volume']); bpy.ops.mesh.primitive_uv_sphere_add(radius=.56,location=(-2.4,-1.25,2.8)); bpy.context.object.data.materials.append(ra); punkt((-2.4,-1.25,2.9),60,(.45,.65,1),.2)
    d=lade('ornate_medieval_dagger'); passe(d,2.6,(0,0,0)); d.rotation_euler=(math.radians(90),math.radians(0),0); bpy.context.view_layer.update(); A,Bb=box(d); g=Bb-A; print('DOLCH',g); d.rotation_euler=(math.radians(90),math.radians(28),0); bpy.context.view_layer.update(); A,Bb=box(d); d.location+=Vector((2.4,-1.35,2.9))-(A+Bb)/2; flaeche((2.4,-1.6,5.2),(2.4,-1.2,2.5),.5,130,(1,.78,.4)); punkt((2.4,-1.9,2.5),14,(1,.75,.35),.1)
    zm=mat((.8,.74,.6),Roughness=.25,Subsurface_Weight=.2)
    for i in range(34): bpy.ops.mesh.primitive_uv_sphere_add(radius=.13,location=(7.1+R.normal()*.42,-1.5+R.normal()*.25,2.2+.12*R.random()+.22*max(0,1-abs(i-17)/17))); o=bpy.context.object; o.scale=(1,.8,1.4); o.rotation_euler=R.random(3)*6; o.data.materials.append(zm); bpy.ops.object.shade_smooth()
    flaeche((7.1,-1.8,4.6),(7.1,-1.4,2.2),.4,70,(.5,1,.8)); punkt((7.1,-2.0,2.9),10,(.5,1,.8),.1)
    bo=mat((.012,.011,.013),Roughness=.18); bump(bo,.7,.5,.1,8); gitter(60,40,2,2,lambda x,y:0,bo)
    for x,f in((-7,(1,.4,.3)),(-2.5,(.5,.65,1)),(2.4,(1,.75,.4)),(7,(.5,1,.8))): flaeche((x+.6,6.5,6.5),(x,2.6,3.6),1.2,330,f)
    cam((0,-24,5.4),(0,0,2.75),None,44); bpy.context.scene.camera.data.sensor_width=36; bpy.context.scene.camera.data.lens=47
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'dichte.py')).read()); exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'wucht.py')).read()); sichern()
s.render.resolution_x=int(1920*Q); s.render.resolution_y=int(1080*Q); s.render.filepath=Z+f'r/sz_{n}'+''.join(f'_{os.environ[q]}' for q in ('NUR','PHASE') if q in os.environ)+'.png'; bpy.ops.render.render(write_still=True)
