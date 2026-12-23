import sys; sys.argv=[sys.argv[0]]+sys.argv[1:]
from r import *
def metall(f,rau=.35,muster=1):
    m=bpy.data.materials.new('m'); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; b.inputs['Metallic'].default_value=1; 
    t=n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=9; t.inputs['Detail'].default_value=9; r=n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.38; r.color_ramp.elements[1].position=.62
    r.color_ramp.elements[0].color=(*[c*.12 for c in f],1); r.color_ramp.elements[1].color=(*f,1); n.links.new(t.outputs[0],r.inputs[0]); n.links.new(r.outputs[0],b.inputs['Base Color'])
    q=n.nodes.new('ShaderNodeMapRange'); q.inputs[3].default_value=rau+.3; q.inputs[4].default_value=rau-.1; n.links.new(t.outputs[0],q.inputs[0]); n.links.new(q.outputs[0],b.inputs['Roughness'])
    u=n.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=.25; u.inputs['Distance'].default_value=.02; t2=n.nodes.new('ShaderNodeTexNoise'); t2.inputs['Scale'].default_value=60; n.links.new(t2.outputs[0],u.inputs['Height']); n.links.new(u.outputs[0],b.inputs['Normal']); return m
def linie(P,d,m,zu=True):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=d; c.bevel_resolution=1; s=c.splines.new('POLY'); s.points.add(len(P)-1)
    for p,q in zip(s.points,P): p.co=(*q,1)
    s.use_cyclic_u=zu; o=bpy.data.objects.new('c',c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); return o
def pfad(x,y,r,z=0,n=10):
    P=[]
    for sx,sy,a in ((1,1,180),(-1,1,270),(-1,-1,0),(1,-1,90)): # konkave Ecken
        A=[(math.radians(a+90*i/n)) for i in range(n+1)]
        P+=[(sx*x+r*math.cos(t),sy*y+r*math.sin(t),z) for t in (A if sx*sy>0 else A)][::-1]
    return P
F={'common':((.42,.43,.47),(.25,.25,.28)),'rare':((.40,.52,.72),(.05,.25,1)),'epic':((.50,.38,.72),(.45,.05,1)),'legendary':((.95,.58,.16),(1,.32,.02)),'mythic':((.55,.10,.12),(1,.01,.05))}
n=sys.argv[-1]; f,g=F[n]; s=leer(); s.cycles.samples=48; m=metall(f); X,Y=.72,1.0; X,Y=.695,.975
linie(pfad(X,Y,.10),.021,m); linie(pfad(X-.04,Y-.04,.10),.007,m)
rang=list(F).index(n)
# Eckstücke
for sx in (1,-1):
    for sy in (1,-1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.026,location=(sx*(X-.075),sy*(Y-.075),.01),segments=24); bpy.context.object.data.materials.append(m); bpy.ops.object.shade_smooth()
        if rang>=2:
            for k in range(rang-1):
                w=.13+.055*k
                linie([(sx*(X-.02-t*w*2.2),sy*(Y-.055-.05*math.sin(t*3.1)*(1+k)),.01) for t in [i/12 for i in range(13)]],.006,m,False)
                linie([(sx*(X-.055-.05*math.sin(t*3.1)*(1+k)),sy*(Y-.02-t*w*2.2),.01) for t in [i/12 for i in range(13)]],.006,m,False)
# Fassung und Stein oben
def raute(x,y,a,b,z,d,ma):
    me=bpy.data.meshes.new('r'); V=[(x+a,y,z),(x,y+b,z),(x-a,y,z),(x,y-b,z)]+[(x+a*.5,y,z+d),(x,y+b*.5,z+d),(x-a*.5,y,z+d),(x,y-b*.5,z+d)]
    me.from_pydata(V,[],[(4,5,6,7)]+[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)]); o=bpy.data.objects.new('r',me); s.collection.objects.link(o); me.materials.append(ma)
ge=bpy.data.materials.new('g'); ge.use_nodes=True; b=ge.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*g,1); b.inputs['Roughness'].default_value=.08; b.inputs['Emission Color'].default_value=(*g,1); b.inputs['Emission Strength'].default_value=.25 if n=='common' else 1.1; b.inputs['Coat Weight'].default_value=1
raute(0,Y,.085,.062,.0,.035,m); raute(0,Y,.055,.040,.03,.03,ge)
raute(0,-Y,.05,.035,.0,.03,m)
if rang>=3:
    for q in (1,-1): raute(q*.13,Y,.04,.028,.0,.03,m); raute(q*X,0,.028,.05,.0,.03,m)
flaeche((-1.6,1.8,1.6),(0,0,0),.7,26,(1,.93,.85)); flaeche((1.8,-.5,.8),(0,0,0),1,5); flaeche((0,2.2,.5),(0,0,0),1.5,9); flaeche((-.2,-.2,3.2),(0,0,0),1.2,7)
cam((0,0,5),(0,0,0),2.12); s.render.resolution_x=880; s.render.resolution_y=1220; s.render.filepath=Z+f'r/rahmen_{n}.png'; bpy.ops.render.render(write_still=True)
