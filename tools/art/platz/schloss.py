import sys; sys.path.insert(0,sys.argv[1]); from lib import *; from licht4 import *
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(4); s.cycles.max_bounces=6
# Schwarzer, polierter Steinboden mit Fugen
b=stoff('marble_01',9,(.42,.42,.50),.35,.30,-.10,.25,False,.3); p=b.node_tree.nodes['Principled BSDF']; fl=[]
for i in range(-9,10):
    for j in range(-9,4): kiste(i*2.05,j*2.05+.4,-.3+R.gauss(0,.006),2.02,2.02,.3,b,0,.02)
netz('unter',[(-60,-40,-.35),(60,-40,-.35),(60,7.4,-.35),(-60,7.4,-.35)],[(0,1,2,3)],b); Y=7.4; wand=stoff('castle_wall_slates',5.5,(.62,.66,.82),.7,sat=.5)
# Fünf Spitzbogenfenster mit durchgehendem Bild
XF=[(-11.3,4.4),(-5.75,4.8),(0,5.0),(5.75,4.8),(11.3,4.4)]; zu,zk,zo=.45,3.2,5.35
def bogen(xc,b,n=10,rand=0):
    b=b/2+rand; h=zo-zk+rand; P=[]
    for i in range(n+1): t=i/n; P.append((xc+b*(1-t**1.55),zk+h*math.sin(t*math.pi/2)))
    L=[(2*xc-x,z) for x,z in P[:-1]][::-1]; return P,L
wv=[];wf=[]
def flaeche(P,m,y,name): V=[(x,y,z) for x,z in P]; return netz(name,V,[tuple(range(len(V)))],m)
g=bpy.data.materials.new('glas'); g.use_nodes=True; N=g.node_tree.nodes; L=g.node_tree.links; N.remove(N['Principled BSDF']); po=N.new('ShaderNodeNewGeometry'); se=N.new('ShaderNodeSeparateXYZ'); L.new(po.outputs[0],se.inputs[0]); co=N.new('ShaderNodeCombineXYZ')
for k,(a,c) in enumerate(((1/28,.5),(None,None),(1/5.4,-.25/5.4))):
    if a: q_=N.new('ShaderNodeMath'); q_.operation='MULTIPLY_ADD'; q_.inputs[1].default_value=a; q_.inputs[2].default_value=c; L.new(se.outputs[k],q_.inputs[0]); L.new(q_.outputs[0],co.inputs[0 if k==0 else 1])
im=N.new('ShaderNodeTexImage'); im.image=bild(S+'tex/glas.png'); im.extension='EXTEND'; L.new(co.outputs[0],im.inputs[0]); tr=N.new('ShaderNodeBsdfTransparent'); L.new(im.outputs[0],tr.inputs[0]); gl=N.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.12; gl.inputs[0].default_value=(.5,.5,.55,1); mx=N.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.10; L.new(tr.outputs[0],mx.inputs[1]); L.new(gl.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],N['Material Output'].inputs[0])
nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=5; bu=N.new('ShaderNodeBump'); bu.inputs['Distance'].default_value=.05; L.new(nz.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],gl.inputs['Normal'])
for xc,b in XF:
    P,L_=bogen(xc,b); flaeche([(xc-b/2,zu),(xc+b/2,zu)]+P+L_[:0]+[(2*xc-x,z) for x,z in P[:-1]][::-1],g,Y,'f')
    # Laibung und Rippen
    U=[(xc+b/2,zu)]+P+[(2*xc-x,z) for x,z in P[:-1]][::-1]+[(xc-b/2,zu)]
    for k,(dk,y,w) in enumerate(((.13,Y-.35,wand),(.10,Y-.12,wand))):
        c=bpy.data.curves.new('r','CURVE'); c.dimensions='3D'; c.bevel_depth=dk; z=c.splines.new('POLY'); z.points.add(len(U)-1)
        for i,(x,zz) in enumerate(U): z.points[i].co=(x,y,zz,1)
        o=bpy.data.objects.new('r',c); c.materials.append(w); s.collection.objects.link(o)
    blei=bpy.data.materials.get('blei') or bpy.data.materials.new('blei'); blei.use_nodes=True; blei.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.01,.01,.012,1); blei.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.4
    for dx in (-b/6,b/6): kiste(xc+dx,Y-.04,zu,.07,.07,(zo-zk)*.80+zk-zu,blei)
    for zz in (1.4,2.4,3.35): kiste(xc,Y-.04,zz,b,.06,.05,blei)
    # Mauer rund ums Fenster
    n=len(P)
    for sx in (1,-1):
        Q=[(xc+sx*(x-xc),z) for x,z in P]; A=xc+sx*2.95
        for i in range(n-1): (x0,z0),(x1,z1)=Q[i],Q[i+1]; netz('m',[(x0,Y,z0),(A,Y,z0),(A,Y,z1),(x1,Y,z1)],[(0,1,2,3)],wand)
        netz('m',[(xc+sx*b/2,Y,0),(A,Y,0),(A,Y,zk),(xc+sx*b/2,Y,zk)],[(0,1,2,3)],wand)
    netz('m',[(xc-2.95,Y,zo),(xc+2.95,Y,zo),(xc+2.95,Y,40),(xc-2.95,Y,40)],[(0,1,2,3)],wand); netz('m',[(xc-b/2,Y,0),(xc+b/2,Y,0),(xc+b/2,Y,zu),(xc-b/2,Y,zu)],[(0,1,2,3)],wand)
# Bündelpfeiler zwischen den Fenstern
for x in (-14.1,-8.5,-2.9,2.9,8.5,14.1):
    for dx,dy,r in ((0,-.45,.34),(-.36,-.25,.2),(.36,-.25,.2)):
        bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=16,location=(x+dx,Y+dy,8),vertices=28); o=bpy.context.object; o.data.materials.append(wand); [setattr(f,'use_smooth',True) for f in o.data.polygons]
    kiste(x,Y-.4,0,1.5,1.2,.55,wand,0,.06); kiste(x,Y-.4,.55,1.25,1.0,.2,wand,0,.06)
[kiste(sx*34,Y+.2,-1,40,.4,42,wand) for sx in (-1,1)]
neuerstoff('gothic_statue',stoff('castle_wall_slates',4,(.72,.80,.92),1.0,sat=.25))
for x in (-8.5,8.5): kiste(x,5.7,0,1.7,1.5,.9,wand,0,.06); setz('gothic_statue',x,5.7,.9,1.55,.2 if x<0 else -.2)
for x,y,k in ((-6.0,5.3,1),(12.4,4.8,1),(3.0,5.7,.9),(-2.7,5.7,.9)):
    kiste(x,y,0,.5,.5,.12,blei,.3,.03); kiste(x,y,.1,.07,.07,1.9,blei); setz('brass_candleholders',x,y,1.95,.9,0)
setz('stone_fire_pit',-10.2,2.6,0,1.05)
X=vier(M=.0,F=.8,B=.6,lampen=((-6.0,4.9,2.7),(12.4,4.4,2.7),(3.0,5.3,2.6),(-2.7,5.3,2.6)),wolke=(3.4,19,11.5)); mo=X['M'][0][0]
mo.data.energy=.55; mo.rotation_euler=(Vector((0,0,0))-Vector((3.4,19,11.5))).to_track_quat('-Z','Y').to_euler(); mo.data.angle=.02
sk=X['S'][0][0]; sk.data.energy=24; sk.data.angle=.012; sk.data.color=(.95,.97,1)
# Himmel hinter dem Glas: für das Auge hell, für den Raum nur ein Hauch
nt=s.world.node_tree; lp=nt.nodes.new('ShaderNodeLightPath'); bg=nt.nodes['Background']; mu=nt.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY_ADD'; mu.inputs[1].default_value=.93; mu.inputs[2].default_value=.07; va=nt.nodes.new('ShaderNodeMath'); va.operation='MULTIPLY'; nt.links.new(lp.outputs['Is Camera Ray'],mu.inputs[0]); nt.links.new(mu.outputs[0],va.inputs[0]); nt.links.new(va.outputs[0],bg.inputs[1])
import lib
def him(f,k): bg.inputs[0].default_value=(*f,1); va.inputs[1].default_value=k
lib.himmel=him; import licht4; licht4.himmel=him
rechnen('schloss',{'M':(X['M'][0],(.7,.8,1),.07),'F':X['F'],'S':(X['S'][0],(1,1,1),1.6)},q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
