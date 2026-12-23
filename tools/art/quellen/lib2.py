import bpy, math, random, json, sys
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view
random.seed(7)
STYLE='wood'; PAL=set()
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    return s
def hexc(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in c)+(1,)
_m={}
def mat(col,rough=.55,emit=0,metal=0,grain=1,coat=.15,bump=1):
    k=(col,rough,emit,metal,grain,bump)
    if k in _m:return _m[k]
    m=bpy.data.materials.new(str(k)); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links
    if STYLE=='plain':
        PAL.add(col); N.clear(); e_=N.new('ShaderNodeEmission'); e_.inputs[0].default_value=hexc(col); o_=N.new('ShaderNodeOutputMaterial'); L.new(e_.outputs[0],o_.inputs[0]); _m[k]=m; return m
    b=N.get('Principled BSDF') or N.new('ShaderNodeBsdfPrincipled')
    c=hexc(col); b.inputs['Base Color'].default_value=c; b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if emit:
        b.inputs['Emission Color'].default_value=c; b.inputs['Emission Strength'].default_value=emit
    elif STYLE=='wood':
        b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.35
        tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); L.new(tc.outputs['Object'],mp.inputs[0]); mp.inputs['Scale'].default_value=(5,5,1.1)
        no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=2.6; no.inputs['Detail'].default_value=6; no.inputs['Distortion'].default_value=1.2; L.new(mp.outputs[0],no.inputs['Vector'])
        r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[1].position=.68
        d=tuple(x*(1-.55*grain) for x in c[:3])+(1,); l=tuple(min(1,x*(1+.25*grain)+.004) for x in c[:3])+(1,)
        r.color_ramp.elements[0].color=d; r.color_ramp.elements[1].color=l
        L.new(no.outputs['Fac'] if 'Fac' in no.outputs else no.outputs[0],r.inputs[0]); L.new(r.outputs[0],b.inputs['Base Color'])
        v=N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=6; L.new(tc.outputs['Object'],v.inputs['Vector'])
        bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.45*bump; bp.inputs['Distance'].default_value=.05; L.new(v.outputs['Distance'],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    _m[k]=m; return m
def ob(mesh,name,m,parent=None,smooth=True):
    o=bpy.data.objects.new(name,mesh); bpy.context.collection.objects.link(o)
    if m:o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons:p.use_smooth=True
    if parent:o.parent=parent
    return o
import bmesh
def sph(loc,s,m,p=None,rot=(0,0,0),seg=40):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg//2,radius=1)
    me=bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free()
    o=ob(me,'s',m,p); o.location=loc; o.scale=(s,s,s) if isinstance(s,(int,float)) else s; o.rotation_euler=[math.radians(a) for a in rot]; return o
def lathe(prof,m,p=None,loc=(0,0,0),rot=(0,0,0),seg=48,scallop=0,ns=8,sc=1):
    vs=[];fs=[]
    for i,(r,z) in enumerate(prof):
        for j in range(seg):
            a=2*math.pi*j/seg; rr=r*(1-scallop*(i/(len(prof)-1))*abs(math.sin(a*ns/2))) if scallop else r
            vs.append((rr*math.cos(a),rr*math.sin(a),z))
    for i in range(len(prof)-1):
        for j in range(seg):
            k=(j+1)%seg; fs.append((i*seg+j,i*seg+k,(i+1)*seg+k,(i+1)*seg+j))
    fs.append(tuple(range(seg))[::-1]); fs.append(tuple((len(prof)-1)*seg+j for j in range(seg)))
    me=bpy.data.meshes.new('l'); me.from_pydata(vs,[],fs); me.update()
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    o=ob(me,'l',m,p); o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]; o.scale=(sc,)*3 if isinstance(sc,(int,float)) else sc
    md=o.modifiers.new('e','EDGE_SPLIT'); md.split_angle=math.radians(50)
    return o
def tube(pts,rs,m,p=None,res=12,cyclic=False):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=6; cu.use_fill_caps=True; cu.resolution_u=res
    s=cu.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    if isinstance(rs,(int,float)): rs=[rs]*len(pts)
    for b,pt,r in zip(s.bezier_points,pts,rs):
        b.co=pt; b.radius=r; b.handle_left_type=b.handle_right_type='AUTO'
    s.use_cyclic_u=cyclic
    o=bpy.data.objects.new('t',cu); bpy.context.collection.objects.link(o); cu.materials.append(m)
    if p:o.parent=p
    return o
def limb(a,b,r1,r2,m,p):
    tube([a,b],[r1,r2],m,p); sph(a,r1,m,p,seg=24); sph(b,r2,m,p,seg=24)
def plate(pts,th,m,p=None,loc=(0,0,0),rot=(0,0,0),bev=.02):
    """polygon in XZ plane, thickness in y"""
    cu=bpy.data.curves.new('p','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=th/2; cu.bevel_depth=bev; cu.bevel_resolution=2
    s=cu.splines.new('POLY'); s.points.add(len(pts)-1)
    for q,(x,y) in zip(s.points,pts): q.co=(x,y,0,1)
    s.use_cyclic_u=True
    o=bpy.data.objects.new('p',cu); bpy.context.collection.objects.link(o); cu.materials.append(m)
    o.matrix_basis=Matrix.Translation(loc)@Matrix.Rotation(math.radians(rot[2]),4,'Z')@Matrix.Rotation(math.radians(rot[1]),4,'Y')@Matrix.Rotation(math.radians(rot[0]),4,'X')@Matrix.Rotation(math.pi/2,4,'X')
    if p:o.parent=p
    return o
def fig(loc,rot=0,sc=1):
    e=bpy.data.objects.new('fig',None); bpy.context.collection.objects.link(e); e.location=loc; e.rotation_euler=(0,0,math.radians(rot)); e.scale=(sc,)*3; return e
def light(kind,loc,e,col,size=.3,target=None,parent=None):
    l=bpy.data.lights.new('L',kind); l.energy=e; l.color=hexc(col)[:3]
    if kind=='AREA': l.size=size
    elif kind=='SUN': l.angle=size
    else: l.shadow_soft_size=size
    o=bpy.data.objects.new('L',l); bpy.context.collection.objects.link(o); o.location=loc
    if target is not None: o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if parent:o.parent=parent
    return o
# ------- figures face +X (towards enemies) unless rotated ; built with slight turn to camera (-Y)
def eye(p,loc,r,glow=None):
    if glow: sph(loc,r*(1.35 if STYLE=='plain' else 1),mat(glow,emit=(1.0 if STYLE=='plain' else 14)),p,seg=20)
    else:
        sph(loc,r,mat('#0c0a0a',.15,grain=0,bump=0),p,seg=20); sph((loc[0]+r*.45,loc[1]-r*.75,loc[2]+r*.45),r*.33,mat('#fff6df',emit=1.5),p,seg=12)
def lantern(p,loc,s=1,e=60):
    q=fig(loc,0,s); q.parent=p; br=mat('#3b2a1c',.4,metal=.6)
    lathe([(.17,0),(.19,.03),(.17,.06)],br,q); lathe([(.19,.4),(.13,.48),(.04,.54)],br,q)
    lathe([(.12,.07),(.145,.2),(.12,.4)],mat('#ffb347',emit=9),q)
    for a in range(4):
        t=a*math.pi/2+.4; tube([(.165*math.cos(t),.165*math.sin(t),.03),(.165*math.cos(t),.165*math.sin(t),.42)],.016,br,q)
    tube([(-.1,0,.5),(0,0,.66),(.1,0,.5)],.014,br,q)
    light('POINT',(0,-.25,.25),e,'#ffa040',.15,parent=q); return q
def axe(p,a,b,s=1.0):
    """handle from a to b, blade at b"""
    a=Vector(a);b=Vector(b); q=fig(a); q.parent=p; d=b-a; L=d.length
    ang=math.degrees(math.atan2(d.z,d.x)); q.rotation_euler=(0,-math.radians(ang),0)
    tube([(-.35,0,0),(L*.4,0,.03),(L+.12,0,0)],[.055,.05,.06],mat('#a8743f',.5),q)
    st=mat('#c9ced4',.28,metal=.75,grain=.25,bump=.5)
    bl=[(-.17,.1),(.17,.1),(.2,-.18),(.34,-.5),(.44,-.66),(.2,-.78),(0,-.81),(-.2,-.78),(-.44,-.66),(-.34,-.5),(-.2,-.18)]
    plate([(L+x*s,y*s) for x,y in bl],.09,st,q)
    plate([(L-.17,.1),(L+.17,.1),(L+.13,.26),(L-.13,.26)],.14,mat('#5b4634',.4,metal=.6),q)
    return q
def main(loc,rot=-28,sc=1,pose='strike'):
    p=fig(loc,rot,sc); red='#c3261c'; coat='#4a3323'
    for y in(-.26,.26):
        lathe([(.2,0),(.25,.05),(.24,.18),(.17,.42)],mat('#2b1b12',.45),p,(.05,y,0)); sph((.2,y,.12),(.24,.18,.14),mat('#2b1b12',.45),p)
    lathe([(.42,.34),(.62,.42),(.68,.7),(.62,1.05),(.44,1.38),(.25,1.5)],mat(coat),p)
    lathe([(.69,.62),(.71,.67),(.7,.76),(.66,.8)],mat('#1d120b',.4),p)
    # cape + hood
    lathe([(.3,1.62),(.56,1.4),(.76,1.12),(.8,1.02)],mat(red),p,(-.06,0,.02),scallop=.06,ns=10)
    sph((.02,0,1.78),(.5,.52,.5),mat(red),p)
    sph((.17,-.02,1.76),(.4,.43,.41),mat('#e0a37c',.5,grain=.3),p)
    tube([(-.02,0,2.0),(-.12,0,2.42),(-.38,0,2.68),(-.72,0,2.6)],[.4,.24,.13,.05],mat(red),p); plate([(-.13,-.12),(.12,-.13),(.13,.11),(-.12,.13)],.03,mat('#8a2b4a',.8),p,(.0,-.4,2.2),(-20,10,-20))
    tube([(.33,-.46,1.62),(.36,-.44,1.98),(.32,0,2.17),(.36,.44,1.98),(.33,.46,1.62)],.06,mat('#7e1512',.7),p)
    # beard
    be=mat('#d9772b',.6,grain=1.1)
    for x,y,z,r in[(.44,0,1.5,.3),(.4,-.24,1.56,.22),(.4,.24,1.56,.22),(.5,-.1,1.28,.22),(.5,.12,1.26,.2),(.52,0,1.08,.13)]: sph((x,y,z),(r*.8,r,r*1.1),be,p)
    tube([(.62,-.02,1.68),(.6,-.17,1.7),(.54,-.32,1.63)],[.09,.08,.02],be,p);tube([(.62,.02,1.68),(.6,.17,1.7),(.54,.32,1.63)],[.09,.08,.02],be,p)
    sph((.66,0,1.78),(.13,.12,.12),mat('#d97a5a',.45,grain=.2),p)
    for y in(-.17,.17): eye(p,(.53,y,1.89),.062); 
    tube([(.55,-.28,1.99),(.6,-.09,1.96)],.035,be,p);tube([(.55,.28,1.99),(.6,.09,1.96)],.035,be,p)
    if isinstance(pose,tuple):
        h1,h2,a_,b_=pose
        for sh,h in(((.1,-.55,1.3),h1),((.1,.5,1.3),h2)):
            el=tuple((p_+q_)/2+d_ for p_,q_,d_ in zip(sh,h,(-.05,0,-.12))); limb(sh,el,.2,.17,mat(coat),p); limb(el,h,.17,.14,mat(coat),p); sph(h,.19,mat('#d9925f'),p)
        axe(p,a_,b_,1.2)
    elif pose=='strike':
        h1=(.98,-.42,1.12);h2=(.86,.1,1.02)
        limb((.1,-.55,1.3),(.62,-.66,1.08),.19,.16,mat(coat),p);limb((.62,-.66,1.08),h1,.16,.13,mat(coat),p)
        limb((.1,.5,1.3),h2,.18,.13,mat(coat),p)
        for h in(h1,h2): sph(h,.175,mat('#7a4a25',.5),p)
        a=axe(p,(.8,-.2,1.02),(2.0,-.34,1.55),1.12)
    else:
        limb((.1,-.55,1.3),(.35,-.72,.95),.19,.15,mat(coat),p); sph((.42,-.74,.86),.17,mat('#7a4a25',.5),p); axe(p,(.45,-.8,.4),(.62,-.8,2.1),1.05)
        limb((.1,.5,1.3),(.4,.6,.95),.18,.15,mat(coat),p); sph((.45,.6,.88),.17,mat('#7a4a25'),p)
    return p
def priestess(loc,rot=-28,sc=1):
    p=fig(loc,rot,sc); rb='#3f5a78'
    lathe([(.62,0),(.6,.06),(.5,.5),(.36,1.05),(.27,1.45),(.16,1.62)],mat(rb),p,scallop=0); lathe([(.63,.02),(.645,.08),(.6,.2),(.58,.2)],mat('#d8b45a',.5),p)
    lathe([(.16,1.62),(.4,1.4),(.46,1.22)],mat('#8fa9b8',.7),p,scallop=.08,ns=12)
    sph((.05,0,1.83),(.27,.27,.29),mat('#d9a98a',.5,grain=.3),p); sph((-.04,0,1.92),(.29,.3,.27),mat('#dcdfe2',.8),p); sph((-.18,0,2.2),.16,mat('#dcdfe2',.8),p)
    tube([(.28,0,1.84),(.42,0,1.79),(.46,0,1.71)],[.075,.06,.03],mat('#cf8a6b',.5,grain=.3),p)
    for y in(-.12,.12):
        eye(p,(.285,y,1.9),.04); tube([(.32+.0*math.cos(t),y+.085*math.cos(t),1.9+.085*math.sin(t)) for t in [i*math.pi/4 for i in range(8)]],.013,mat('#d8b45a',.3,metal=.8),p,cyclic=True)
    limb((.05,-.28,1.4),(.38,-.42,1.5),.12,.09,mat(rb),p);limb((.38,-.42,1.5),(.5,-.36,1.75),.09,.075,mat(rb),p);sph((.52,-.35,1.82),.09,mat('#d9a98a'),p)
    # umbrella
    u=fig((.52,-.35,1.72));u.parent=p;u.rotation_euler=(0,math.radians(-24 if STYLE=='plain' else 6),0)
    tube([(.0,0,0),(0,0,1.8)],.03,mat('#7a5230'),u);tube([(0,0,0),(0,0,-.12),(.1,0,-.18),(.18,0,-.1)],.035,mat('#7a5230'),u)
    lathe([(.03,1.72),(.3,1.66),(.62,1.48),(.86,1.2),(.9,1.12)],mat('#2f4a86',.6),u,scallop=.13,ns=8)
    tube([(0,0,1.7),(0,0,1.95)],[.03,.015],mat('#ffe9a0',emit=18),u)
    return p,u
def leech(loc,rot=-28,sc=1):
    p=fig(loc,rot,sc); pl=mat('#7b2f4e',.22,coat=.8,bump=.5); dk=mat('#4d1a33',.25,coat=.8)
    P=[(-1.2,.1,.12),(-.8,.1,.24),(-.35,0,.34),(.02,0,.5),(.12,0,.85),(.2,0,1.18)];R=[.08,.24,.36,.4,.36,.3]
    tube(P,R,pl,p); 
    for t,(x,z,r,a) in enumerate([(-.62,.29,.315,80),(-.3,.36,.37,65),(.03,.56,.4,25),(.13,.85,.365,5)]):
        o=lathe([(r-.02,-.03),(r+.03,0),(r-.02,.03)],dk,p,(x,0 if x>-.5 else .06,z),(0,-a if x<0.02 else -a*.5,0))
    sph((.24,0,1.22),(.36,.36,.33),pl,p)
    o=lathe([(.2,0),(.27,.05),(.25,.1),(.2,.1)],mat('#c45a70',.3),p,(.46,-.02,1.2),(0,82,0)); sph((.5,-.02,1.2),(.06,.2,.2),mat('#1c0710',.6,grain=0),p)
    for i in range(8):
        a=i*math.pi/4; lathe([(.035,0),(.0,.11)],mat('#fff3d6',.3,grain=0),p,(.6,-.02+.17*math.cos(a),1.2+.17*math.sin(a)),(math.degrees(0),0,0),seg=10).rotation_euler=Vector((0,-math.cos(a),-math.sin(a))).to_track_quat('Z','X').to_euler()
    for y in(-.2,.2): sph((.3,y,1.5),.12,mat('#fff3d6',.3,grain=0,bump=0),p,seg=20); eye(p,(.38,y-.03,1.52),.065)
    # bib
    plate([(-.27,.0),(.27,.0),(.3,-.3),(.0,-.5),(-.3,-.3)],.03,mat('#f1e6cf',.8,grain=.2),p,(.5,-.1,.98),(0,0,62)); tube([(.5,-.32,.95),(.1,-.4,1.0),(-.15,0,1.04),(.1,.4,1.0),(.5,.2,.95)],.03,mat('#f1e6cf',.8),p)
    return p
def wolf(loc,rot=-22,sc=1):
    p=fig(loc,rot,sc); g=mat('#7d7468',.7);lg=mat('#c9bda6',.7);dk=mat('#4c453e',.7)
    tube([(-.75,0,.72),(-.3,0,.8),(.2,0,.85),(.5,0,.95)],[.25,.3,.37,.3],g,p); sph((-.75,0,.72),.25,g,p)
    for a in range(9):
        t=a*.7; tube([(.42,.32*math.cos(t),.95+.3*math.sin(t)),(.62,.42*math.cos(t),.98+.4*math.sin(t))][::-1],[.02,.13],lg if a%2 else g,p)
    tube([(-.85,0,.8),(-1.2,0,1.05),(-1.5,0,1.35),(-1.42,0,1.6)],[.1,.2,.18,.03],g,p); 
    sph((.82,0,1.14),(.31,.29,.28),g,p); tube([(.95,0,1.1),(1.2,0,1.05),(1.42,0,1.03)],[.2,.15,.1],lg,p); sph((1.5,0,1.09),.08,mat('#120d0c',.2,grain=0),p)
    tube([(1.0,-.02,.98),(1.32,-.02,.88)],[.12,.07],lg,p)
    for x in(1.12,1.22,1.32,1.4): 
        for y in(-.09,.09): lathe([(.025,0),(0,-.085)],mat('#fff3d6',.3,grain=0),p,(x,y,.98),seg=8)
    for y in(-.18,.18):
        plate([(-.13,0),(.13,0),(0,.36)],.06,dk,p,(.72,y,1.34),(0,-12,70 if y<0 else 110)); eye(p,(1.03,y*.85,1.24),.05)
    for x,y in((-.7,-.18),(-.6,.18),(.42,.2)):
        limb((x,y,.6),(x+.02,y,.15),.13,.09,g,p); sph((x+.08,y,.07),(.15,.1,.08),dk,p)
    # wooden peg leg
    limb((.42,-.22,.75),(.44,-.23,.5),.14,.12,g,p); lathe([(.14,.44),(.14,.5),(.1,.4)][::-1],mat('#caa24a',.3,metal=.8),p,(.44,-.23,0)); lathe([(.05,0),(.06,.1),(.1,.45)],mat('#b07a40'),p,(.44,-.23,0))
    # scarf red-less warm yellow bandage
    tube([(.55,-.33,.95),(.6,0,1.28),(.55,.33,.95),(.6,0,.62)],.075,mat('#d99a2b',.8),p,cyclic=True); plate([(-.08,0),(.1,0),(.14,-.45),(-.06,-.4)],.05,mat('#d99a2b',.8),p,(.55,-.42,.9))
    return p
EY='#b8ff5a'
def rat(loc,rot=205,sc=1,lid=True,v=0):
    p=fig(loc,rot,sc); g=mat('#2f3a45',.75);b=mat('#4b5a66',.8);pk=mat('#8a5a63',.5)
    lathe([(.2,.08),(.38,.2),(.42,.45),(.32,.75),(.2,.95)],g,p); sph((.17,0,.45),(.28,.3,.33),b,p)
    sph((.14,0,1.05),(.3,.27,.26),g,p); tube([(.2,0,1.05),(.5,0,.98),(.7,0,.93)],[.22,.12,.05],b,p); sph((.74,0,.94),.055,pk,p,seg=16)
    for y in(-.24,.24): lathe([(.2,0),(.21,.03),(.15,.05)],g,p,(.0,y,1.26),(0,70,y*60)); lathe([(.14,0),(.14,.06)],pk,p,(.02,y,1.26),(0,70,y*60)); eye(p,(.36,y*.62,1.13),.052,EY)
    for y in(-.05,.05): plate([(-.04,0),(.04,0),(.035,-.14),(-.035,-.14)],.03,mat('#e8ddb8',.4,grain=0),p,(.62,y,.9),(0,0,90),.005)
    for y in(-.2,.2): sph((.12,y,.06),(.22,.11,.07),pk,p)
    tube([(-.3,0,.2),(-.75,.1,.1),(-1.05,-.15,.25),(-1.25,.0,.55)],[.08,.06,.04,.012],pk,p)
    limb((.15,-.32,.65),(.5,-.38,.62),.1,.07,g,p); limb((.15,.32,.65),(.48,.36,.7),.1,.07,g,p)
    mt=mat('#8d99a3',.3,metal=.85,grain=.3)
    if v==0: # fork
        tube([(.52,-.4,.1),(.52,-.4,1.45)],.03,mt,p)
        for y in(-.09,-.03,.03,.09): tube([(.52,-.4,1.4),(.52,-.4+y,1.5),(.52,-.4+y,1.78)],.018,mt,p)
    elif v==1:
        tube([(.5,-.4,.3),(.6,-.42,1.2)],.035,mt,p); sph((.63,-.42,1.4),(.06,.17,.24),mt,p)
    else: limb((.5,-.38,.62),(.62,-.42,.66),.05,.03,mt,p); plate([(-.05,0),(.06,0),(.09,.7),(.0,.85),(-.05,.7)],.03,mt,p,(.58,-.42,.6),(0,20,0))
    if lid: lathe([(.33,0),(.34,.03),(.27,.12),(.05,.17),(.04,.24),(.08,.27),(.0,.3)],mt,p,(.1,0,1.24),(0,8,0))
    else: lathe([(.24,0),(.25,.25),(.23,.27)],mt,p,(.08,0,1.24),(0,-6,0))
    return p
def scarecrow(loc,rot=200,sc=1):
    p=fig(loc,rot,sc); w=mat('#5a432c');sk=mat('#8f8054',.9);co=mat('#33424a',.9);st=mat('#b09a4e',.9)
    tube([(0,0,0),(0,0,1.2)],.07,w,p); tube([(0,-1.15,1.72),(0,1.15,1.6)],.06,w,p)
    lathe([(.5,.72),(.46,.8),(.36,1.3),(.3,1.75),(.14,1.9)],co,p,scallop=.0)
    for i in range(16):
        a=i*.393; tube([(.42*math.cos(a),.42*math.sin(a),.82),(.5*math.cos(a+.1),.5*math.sin(a+.1),.5+.1*(i%3))],[.035,.008],st,p)
    for s in(-1,1):
        limb((0,s*.25,1.7),(0,s*.9,1.68-.05*s),.17,.15,co,p)
        for i in range(8):
            a=i*.785; tube([(.07*math.cos(a),s*.95,1.67-.05*s+.07*math.sin(a)),(.16*math.cos(a),s*1.28,1.6-.05*s+.17*math.sin(a))],[.03,.006],st,p)
    sph((.03,0,2.15),(.33,.33,.36),sk,p); lathe([(.12,1.85),(.2,1.9),(.13,1.96)],st,p)
    for y in(-.13,.13): eye(p,(.31,y,2.2),.062,EY)
    tube([(.3,-.18,2.0),(.36,-.06,1.95),(.35,.06,2.0),(.3,.18,1.95)],.018,mat('#1a120c',.6),p)
    lathe([(.62,2.36),(.6,2.4),(.3,2.44),(.25,2.72),(.1,2.98),(.0,3.05)],mat('#2b2420',.9),p,(0,0,0),(5,-6,0)); 
    # crow
    c=fig((0,-1.0,1.83),0,.8);c.parent=p;k=mat('#15161c',.4); sph((0,0,.16),(.25,.14,.15),k,c,(0,-20,0));sph((.2,0,.33),.12,k,c);lathe([(.05,0),(0,.18)],mat('#c98a2b'),c,(.28,0,.33),(0,95,0),seg=12);eye(c,(.27,-.07,.38),.03,EY);tube([(-.15,0,.12),(-.45,0,.05)],[.1,.05],k,c)
    return p
def toad(loc,rot=205,sc=1):
    p=fig(loc,rot,sc); g=mat('#3f5b3c',.5,coat=.5);b=mat('#8c9660',.6);d=mat('#2a3f2c',.6)
    sph((-.1,0,.62),(.82,.85,.66),g,p,(0,-10,0)); sph((.25,0,.45),(.55,.66,.45),b,p); sph((.32,0,.98),(.56,.66,.4),g,p)
    tube([(.62,-.55,.88),(.86,-.2,.84),(.88,.2,.84),(.62,.55,.88)],.025,d,p); 
    for y in(-.36,.36): sph((.42,y,1.3),.21,g,p); eye(p,(.55,y*1.05,1.35),.12,EY); sph((.655,y*1.06,1.35),(.02,.025,.08),mat('#08110a',.4,grain=0),p,seg=12)
    for y in(-.68,.68):
        sph((-.25,y,.35),(.5,.27,.36),g,p); limb((.35,y*.9,.45),(.55,y,.1),.17,.12,g,p)
        for k in(-.12,0,.12): sph((.72,y+k,.05),(.14,.05,.05),d,p,seg=16)
    random.seed(3)
    for i in range(16):
        a=random.uniform(-1.4,1.4);e=random.uniform(.5,1.3); sph((-.15-.78*math.cos(e)*math.cos(a)*.9,.83*math.cos(e)*math.sin(a),.66+.62*math.sin(e)),random.uniform(.05,.1),d,p,seg=14)
    go=mat('#d9a93a',.25,metal=.9,grain=.2)
    c=fig((.18,0,1.36),0,1);c.parent=p;c.rotation_euler=(math.radians(-10),math.radians(-12),0)
    lathe([(.25,0),(.27,.02),(.28,.14),(.24,.14)],go,c)
    for i in range(6):
        a=i*math.pi/3; tube([(.26*math.cos(a),.26*math.sin(a),.12),(.3*math.cos(a),.3*math.sin(a),.34)],[.075,.012],go,c); sph((.3*math.cos(a),.3*math.sin(a),.36),.035,go,c,seg=12)
    return p
def fir(loc,h=3,col='#1d3330',n=4,em=0):
    p=fig(loc,random.uniform(0,90)); lathe([(.14*h/3,0),(.1*h/3,h*.3)],mat('#2f2018'),p)
    for i in range(n):
        z=h*(.18+.2*i);r=h*.27*(1-i/(n+.6)); lathe([(r*.5,z+.05),(r,z),(r*.93,z+.06*h/3),(.03,z+h*.34)],(mat(col,emit=em) if em else mat(col,.8)),p,scallop=0,seg=22)
    return p
def gnarl(loc,h=4,flip=1,col='#241a18'):
    p=fig(loc); m=mat(col,.9); f=flip
    tube([(0,0,-.1),(.15*f,0,h*.3),(-.1*f,0,h*.6),(.35*f,0,h)],[.36,.24,.17,.06],m,p)
    for z,dx,dz in((.5,1.1,.5),(.62,-1.0,.6),(.75,1.2,.35),(.85,-.7,.45)):
        x=-.02*f; tube([(x,0,h*z),(x+dx*.5*f,.1,h*z+dz*.6),(x+dx*f,0,h*z+dz*.7),(x+dx*1.35*f,0,h*z+dz*1.4)],[.12,.08,.05,.012],m,p)
    for a in range(5): t=a*1.25; tube([(0,0,.35),(.35*math.cos(t),.35*math.sin(t),.1),(.8*math.cos(t),.8*math.sin(t),-.05)],[.2,.13,.04],m,p)
    return p
def shroom(loc,s=1,glow=True,col='#c9562b'):
    p=fig(loc,0,s); tube([(0,0,0),(.05,0,.25),(0,0,.5)],[.1,.07,.08],mat('#e6d2a8',.6),p); lathe([(.1,.46),(.36,.44),(.34,.55),(.22,.7),(.0,.77)],mat(col,.4,emit=0),p)
    if glow: lathe([(.08,.42),(.3,.435)],mat('#ffb657',emit=5),p); light('POINT',(0,-.1,.3),6*s,'#ffa040',.1,parent=p)
    return p
def camera(loc,target,lens=50,ortho=None):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.lens=lens
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    bpy.context.scene.camera=o; return o
def world(col,s=.3):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    b.inputs[0].default_value=hexc(col); b.inputs[1].default_value=s
def proj(pts,fn,W=1920,H=1080):
    s=bpy.context.scene; bpy.context.view_layer.update(); d={}
    for k,v in pts.items():
        q=world_to_camera_view(s,s.camera,Vector(v)); d[k]=(round(q.x*W,1),round((1-q.y)*H,1))
    json.dump(d,open(fn,'w'))
def render(fn,w,h,spp,transp=False):
    s=bpy.context.scene; s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100
    s.cycles.samples=spp; s.cycles.use_denoising=True; s.cycles.max_bounces=5; s.cycles.caustics_reflective=False; s.cycles.caustics_refractive=False
    s.render.film_transparent=transp; s.render.filepath=fn; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if transp else 'RGB'
    bpy.ops.render.render(write_still=True)

def bolt(a,b,r=.035,col='#ffe58a',e=30,jag=.28,n=9,seed=1,forks=2):
    rn=random.Random(seed);a=Vector(a);b=Vector(b);d=b-a;pts=[a]
    for i in range(1,n):
        t=i/n; pts.append(a+d*t+Vector((rn.uniform(-jag,jag),0,rn.uniform(-jag,jag)*.5)))
    pts.append(b); m=mat(col,emit=e)
    def poly(pp,rr):
        cu=bpy.data.curves.new('b','CURVE');cu.dimensions='3D';cu.bevel_depth=1;cu.bevel_resolution=2;sp=cu.splines.new('POLY');sp.points.add(len(pp)-1)
        for q,(v,rad) in zip(sp.points,zip(pp,rr)): q.co=(*v,1);q.radius=rad
        o=bpy.data.objects.new('b',cu);bpy.context.collection.objects.link(o);cu.materials.append(m);return o
    o=[poly(pts,[r*(1.3-.6*i/n) for i in range(n+1)])]
    for f in range(forks):
        i=rn.randint(2,n-3);v=pts[i];s=rn.choice((-1,1));o.append(poly([v,v+Vector((s*.3,0,-.25)),v+Vector((s*.38,0,-.6)),v+Vector((s*.7,0,-.85))],[r*.6,r*.5,r*.35,.004]))
    return o

def drop(loc,r,p=None,rot=0,col='#c8141c'):
    pr=[(math.sin(t)*(1 if t<1.9 else 1),-math.cos(t)) for t in [i*.19 for i in range(1,12)]]
    pr=[(r*a,r*b) for a,b in pr]+[(r*.62,r*.95),(r*.3,r*1.5),(r*.08,r*2.0),(.001,r*2.15)]
    return lathe(pr,mat(col,.15,grain=.2,coat=1,bump=.3),p,loc,(0,rot,0))
