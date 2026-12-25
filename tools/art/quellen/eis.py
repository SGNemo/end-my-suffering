"""Echtes Eis für Väterchen Frost: python3 eis.py <ordner> <assets> [proben]
   p_frost_eis.webp, 10 Bilder nebeneinander, je 320×290: vier Eiszapfen (Spitze unten), zwei Bruchstücke, eine Platte, in der eine Karte steckt (hochkant, in der Mitte klar), drei Kristallnester, die aus dem Boden wachsen (Fuß unten). NUR=7,8,9 rechnet nur diese neu."""
import bpy,math,random,sys,os
from mathutils import Vector,noise
out,ziel=sys.argv[1:3]; SPP=int(sys.argv[3]) if len(sys.argv)>3 else 90; os.makedirs(out,exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
def eis(name,klar):
    m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; p.inputs['Base Color'].default_value=(.74,.90,1,1); p.inputs['Transmission Weight'].default_value=klar; p.inputs['IOR'].default_value=1.31; p.inputs['Subsurface Weight'].default_value=.2; p.inputs['Subsurface Radius'].default_value=(.2,.5,.9)
    g=N.new('ShaderNodeTexCoord'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.2; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.65; L.new(g.outputs['Object'],n.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.42; r.color_ramp.elements[0].color=(.03,)*3+(1,); r.color_ramp.elements[1].position=.72; r.color_ramp.elements[1].color=(.42,)*3+(1,); L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],p.inputs['Roughness'])
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.45; b.inputs['Distance'].default_value=.06; f=N.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value=5; f.inputs['Detail'].default_value=5; L.new(g.outputs['Object'],f.inputs['Vector']); L.new(f.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal'])
    return m
E1=eis('eis',.86)
def netz(V,F,glatt=True):
    e=bpy.data.meshes.new('n'); e.from_pydata(V,[],F); e.update(); o=bpy.data.objects.new('n',e); S.collection.objects.link(o); e.materials.append(E1); e.polygons.foreach_set('use_smooth',[glatt]*len(F)); return o
def zapfen(i):
    R=random.Random(40+i); n=70; k=26; L=2.62-.14*i; V=[]; F=[]; kr=R.uniform(-.10,.10); d0=(.34,.29,.38,.31)[i]
    for a in range(n+1):
        t=a/n; z=1.30-L*t; r=d0*((1-t)**.82)*(1+.10*math.sin(t*31+i)+.05*math.sin(t*67))+.004; r*=min(1,.12+(t/.24)**1.1) # oben spitz zulaufend: Er hängt frei in der Luft, nicht an einer Traufe
        x=kr*math.sin(t*2.6)*t
        for b in range(k):
            w=b/k*6.283; q=r*(1+.16*noise.noise((math.cos(w)*1.6+i*7,math.sin(w)*1.6,z*2.4))+.07*math.cos(w*5+t*4+i)); V.append((x+q*math.cos(w),q*math.sin(w),z))
    for a in range(n):
        for b in range(k): F.append((a*k+b,a*k+(b+1)%k,(a+1)*k+(b+1)%k,(a+1)*k+b))
    F+=[tuple(range(k))[::-1],tuple(n*k+b for b in range(k))]; O=[netz(V,F)]
    return O
def bruch(i):
    import bmesh; R=random.Random(7+i); bm=bmesh.new()
    for _ in range(26): v=Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1))).normalized(); bm.verts.new((v.x*(1.05,.72)[i],v.y*.6,v.z*(.70,1.1)[i]))
    bmesh.ops.convex_hull(bm,input=bm.verts); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.03,segments=2,affect='EDGES'); e=bpy.data.meshes.new('b'); bm.to_mesh(e); o=bpy.data.objects.new('b',e); S.collection.objects.link(o); e.materials.append(E1); return [o]
def platte():
    """Hochkant wie eine Karte. In der Mitte ein Loch, dort steht im Spiel die Karte, davor legt es nur einen Schleier."""
    n=120; V=[]; F=[]; ring=[(.70,.94,.0),(.72,.97,-.20),(.80,1.05,-.27),(.95,1.20,-.20),(1.03,1.28,0),(.95,1.20,.20),(.80,1.05,.26)]
    for a,(x,z,y) in enumerate(ring):
        for b in range(n):
            w=b/n*6.283; c,s=math.cos(w),math.sin(w); f=(abs(c)**7+abs(s)**7)**(-1/7); g=.10*noise.noise((c*2.2,s*2.2,a*.4))+.07*noise.noise((c*7,s*7,a*.7)) if a>1 else .025*noise.noise((c*5,s*5,1)); V.append(((x+g)*c*f,y,(z+g)*s*f))
    k=len(ring)
    for a in range(k):
        for b in range(n): F.append((a*n+b,a*n+(b+1)%n,((a+1)%k)*n+(b+1)%n,((a+1)%k)*n+b))
    O=[netz(V,F)]; R=random.Random(3)
    for j in range(9): # hängende Zapfen an der Unterkante
        x=-.8+j*.2+R.gauss(0,.03); l=R.uniform(.08,.30); O.append(netz([(x+(.065-.062*q/6)*math.cos(c),-.05+(.065-.062*q/6)*math.sin(c),-1.12-l*q/6) for q in range(7) for c in [p*6.283/8 for p in range(8)]],[(q*8+p,q*8+(p+1)%8,(q+1)*8+(p+1)%8,(q+1)*8+p) for q in range(6) for p in range(8)]+[tuple(range(8))[::-1]]))
    for o in O: o.scale=(.92,)*3
    return O
E2=eis('kristall',.62)
def nest(i):
    """Sechskantige Kristalle, die aus einem Punkt schräg nach oben wachsen, in der Mitte die großen."""
    R=random.Random((11,23,38)[i]); O=[]
    for j in range((11,9,6)[i]):
        u=(j%2*2-1)*((j+1)//2)/((11,9,6)[i]/2); l=((1.25,2.2,2.55)[i])*(1-.62*abs(u))*R.uniform(.82,1.08); r=(.17,.23,.33)[i]*(1-.45*abs(u))*R.uniform(.85,1.15); w=u*(1.05,.62,.42)[i]+R.gauss(0,.06); y=R.uniform(-.25,.25); V=[]; F=[]; d=R.random()
        for z,q in ((-.3,.72),(l*.62,1.),(l*.80,.78),(l,.04)):
            for b in range(6): a=d+b*1.0472; V.append((r*q*math.cos(a)*(1+.12*((b*7+j)%3-1)),r*q*math.sin(a),z+(.10*l*math.cos(a+j) if 0<z<l*.9 else 0)))
        for a in range(3):
            for b in range(6): F.append((a*6+b,a*6+(b+1)%6,(a+1)*6+(b+1)%6,(a+1)*6+b))
        F+=[tuple(range(6))[::-1],tuple(18+b for b in range(6))]; o=netz(V,F,False); o.data.materials[0]=E2; o.rotation_euler=(R.gauss(0,.12),w,0); o.location=(u*(.55,.40,.30)[i],y,-1.30); m=o.modifiers.new('b','BEVEL'); m.width=.012; m.segments=2; O.append(o)
    return O
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.cycles.max_bounces=12; S.cycles.transmission_bounces=12; S.render.film_transparent=True; S.cycles.film_transparent_glass=True; S.cycles.film_transparent_roughness=.25; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - High Contrast'; S.view_settings.exposure=.5; S.render.resolution_x,S.render.resolution_y=320,290
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; n,l=W.node_tree.nodes,W.node_tree.links; t=n.new('ShaderNodeTexCoord'); x=n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=2.4; l.new(t.outputs['Generated'],x.inputs['Vector']); r=n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.45; e[0].color=(.004,.010,.022,1); e[1].position=.66; e[1].color=(.50,.74,1,1); l.new(x.outputs[0],r.inputs[0]); l.new(r.outputs[0],n['Background'].inputs[0]); n['Background'].inputs[1].default_value=1.0
def licht(ort,g,w,f): L=bpy.data.lights.new('l','AREA'); L.size=g; L.energy=w; L.color=f; o=bpy.data.objects.new('l',L); S.collection.objects.link(o); o.location=ort; o.rotation_euler=(-Vector(ort)).to_track_quat('-Z','Y').to_euler()
licht((-3.6,2.2,2.6),1.0,420,(.62,.84,1)); licht((3.6,1.4,3.0),1.0,460,(.75,.90,1)); licht((-1.5,-5,2.5),1.6,110,(.8,.92,1)); licht((0,2.5,-3.5),1.6,120,(.35,.65,1))
c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=3.0; co=bpy.data.objects.new('c',c); S.collection.objects.link(co); S.camera=co; co.rotation_euler=(math.pi/2,0,0); co.location=(0,-12,0)
NUR=[int(x) for x in os.environ['NUR'].split(',')] if 'NUR' in os.environ else range(10)
for i,f in enumerate([lambda q=q:zapfen(q) for q in range(4)]+[lambda:bruch(0),lambda:bruch(1),platte]+[lambda q=q:nest(q) for q in range(3)]):
    if i not in NUR: continue
    O=f(); S.render.filepath=f'{out}/eis_{i}.png'; bpy.ops.render.render(write_still=True)
    for o in O: bpy.data.objects.remove(o)
from PIL import Image

alt=Image.open(f'{ziel}/p_frost_eis.webp').convert('RGBA') if 'NUR' in os.environ else None; B=Image.new('RGBA',(10*320,290))
for i in range(10): B.paste(Image.open(f'{out}/eis_{i}.png').convert('RGBA') if i in NUR else alt.crop((i*320,0,i*320+320,290)),(i*320,0))
for i in (7,8,9): # Der Fuß verliert sich im Schnee
    if i in NUR:
        k=B.crop((i*320,0,i*320+320,290)); m=k.getchannel('A'); q=m.load()
        for y in range(236,290):
            for x in range(320): q[x,y]=int(q[x,y]*max(0,1-(y-236+7*math.sin(x*.21)+5*math.sin(x*.53))/50)) if y>240 else q[x,y]
        k.putalpha(m); B.paste(k,(i*320,0))
B.save(f'{ziel}/p_frost_eis.webp',quality=90,method=6)
