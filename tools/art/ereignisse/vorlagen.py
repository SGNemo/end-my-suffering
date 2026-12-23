"""Grab, Gitter, Uhrwerk und Speisekarte: WERK=<arbeitsordner> python3 vorlagen.py [güte] grab|gitter|uhrwerk|karte. NAME=<held> setzt beim Grab einen anderen Namen und rechnet nur dessen Ausschnitt."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'karten'))
from r import *
n=sys.argv[-1]; Q=float(sys.argv[-2]) if len(sys.argv)>2 else 1; s=leer(); s.cycles.samples=int(os.environ.get("PROBEN",60)); s.render.threads=2; s.render.film_transparent=False
def bildmat(d,sc,dunkel=1,tint=(1,1,1),nk=1,rauh=None,proj=True):
    m=bpy.data.materials.new('h'); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; c=t.nodes.new('ShaderNodeTexCoord'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(sc,)*3; t.links.new(c.outputs['Object'],mp.inputs[0])
    for f,i in (('c','Base Color'),('r','Roughness'),('n','Normal')):
        x=t.nodes.new('ShaderNodeTexImage'); x.image=bpy.data.images.load(Z+f'ph/{d}/{f}.jpg'); x.projection='BOX'; x.projection_blend=.1; t.links.new(mp.outputs[0],x.inputs[0])
        if f!='c': x.image.colorspace_settings.name='Non-Color'
        if f=='n': q=t.nodes.new('ShaderNodeNormalMap'); q.inputs[0].default_value=nk; t.links.new(x.outputs[0],q.inputs[1]); t.links.new(q.outputs[0],b.inputs[i])
        elif f=='c': y=t.nodes.new('ShaderNodeMix'); y.data_type='RGBA'; y.blend_type='MULTIPLY'; y.inputs[0].default_value=1; t.links.new(x.outputs[0],y.inputs[6]); y.inputs[7].default_value=(*[v*dunkel for v in tint],1); t.links.new(y.outputs[2],b.inputs[i])
        else: t.links.new(x.outputs[0],b.inputs[i])
    if rauh: 
        for l in list(t.links):
            if l.to_socket==b.inputs['Roughness']: t.links.remove(l)
        b.inputs['Roughness'].default_value=rauh
    return m
def punkt(pos,w,f,gr=.05):
    l=bpy.data.lights.new('p','POINT'); l.energy=w; l.color=f; l.shadow_soft_size=gr; o=bpy.data.objects.new('p',l); s.collection.objects.link(o); o.location=pos
if n=='grab':
    P=[(-1.42,-2.2),(-1.42,.32)]+[(-1.42*math.cos(a),.32+.50*math.sin(a)) for a in [math.pi*i/40 for i in range(1,40)]]+[(1.42,.32),(1.42,-2.2)]
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=.2; c.bevel_depth=.05; c.bevel_resolution=3; sp=c.splines.new('POLY'); sp.points.add(len(P)-1); sp.use_cyclic_u=True
    for p,q in zip(sp.points,P): p.co=(*q,0,1)
    o=bpy.data.objects.new('stein',c); s.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.convert(target='MESH'); st=bpy.context.object; st.data.materials.clear(); st.data.materials.append(bildmat('worn_mossy_plasterwall',.42,.42,(.85,.95,1.1),1.6))
    F=bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/gg.ttf'))
    for tx,y,g in((os.environ.get('NAME','Kerzenprinz'),.22,.50),):
        t=bpy.data.curves.new('t','FONT'); t.body=tx; t.font=F; t.size=g; t.align_x='CENTER'; t.extrude=.06; q=bpy.data.objects.new('t',t); s.collection.objects.link(q); q.location=(0,y,.25); bpy.ops.object.select_all(action='DESELECT'); q.select_set(True); bpy.context.view_layer.objects.active=q; bpy.ops.object.convert(target='MESH'); q=bpy.context.object
        b=st.modifiers.new('b','BOOLEAN'); b.object=q; b.operation='DIFFERENCE'; b.solver='EXACT'; b.use_self=True; q.hide_render=True
    # Erde davor
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=500,y_subdivisions=160,size=1,location=(0,-1.62,.55)); e=bpy.context.object; e.scale=(6.5,1.7,1); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); e.rotation_euler=(math.radians(-74),0,0)
    tx=bpy.data.textures.new('w','CLOUDS'); tx.noise_scale=.32; tx.noise_depth=5; d=e.modifiers.new('d','DISPLACE'); d.texture=tx; d.strength=.22; bpy.ops.object.shade_smooth(); ma=bpy.data.materials.new('e'); ma.use_nodes=True; bb=ma.node_tree.nodes['Principled BSDF']; bb.inputs['Base Color'].default_value=(.018,.014,.012,1); bb.inputs['Roughness'].default_value=.55; nn=ma.node_tree.nodes.new('ShaderNodeTexNoise'); nn.inputs['Scale'].default_value=38; nn.inputs['Detail'].default_value=9; bu=ma.node_tree.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=1; bu.inputs['Distance'].default_value=.06; ma.node_tree.links.new(nn.outputs[0],bu.inputs['Height']); ma.node_tree.links.new(bu.outputs[0],bb.inputs['Normal']); e.data.materials.append(ma)
    l=lade('wooden_lantern_01'); passe(l,.85,(0,0,30)); r0=bpy.data.objects.new('dreh',None); s.collection.objects.link(r0); l.parent=r0; r0.rotation_euler=(math.radians(-82),0,0); r0.location=(-1.55,-1.30,.95)
    punkt((-1.55,-.95,1.0),16,(1,.62,.25),.05); punkt((-1.12,-.85,1.35),9,(1,.6,.24),.15); flaeche((2.6,2.4,2.2),(.2,0,0),1.1,260,(.50,.70,1)); flaeche((-2.4,2.8,.5),(0,0,0),1.5,40,(.45,.62,1)); cam((0,-.25,6.2),(0,-.22,0),None,54)
elif n=='gitter':
    m=bildmat('wood_table_worn',.6,.42,(1,.75,.62),1.4); px=5.4/1920; W,H=700*px,560*px; w=math.atan2(H,W); L=8; ab=W*math.sin(w)
    for k,ri in((0,1),(1,-1)):
        for i in range(-5,6):
            bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=(L,.17,.08); bpy.ops.object.transform_apply(scale=True); v=o.modifiers.new('b','BEVEL'); v.width=.022; v.segments=3; o.rotation_euler=(0,0,ri*w); 
            o.location=(0,(i+.5)*H,.05*ri); o.data.materials.append(m)
    flaeche((-3.4,1.4,1.5),(0,0,0),.9,420,(1,.36,.20)); flaeche((3.6,-1.2,1.6),(1,0,0),.8,260,(1,.66,.28)); flaeche((0,3.5,.8),(0,0,0),1.2,120,(1,.16,.10)); cam((0,0,6),(0,0,0),5.4)
elif n=='uhrwerk':
    e=lade('uhr4'); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if 'hand' in o.name]; passe(e,2.0,(0,0,0),False); flaeche((-2.4,-2.2,2.4),(0,0,0),1.1,110,(1,.80,.52)); flaeche((2.6,-1,-1.4),(0,0,0),1.4,45,(1,.55,.22)); flaeche((1.5,1.6,1.8),(0,0,0),1,110,(1,.7,.35)); flaeche((0,-3.6,.2),(0,0,0),.6,14,(1,.85,.6)); cam((0,-5,0),(0,0,-.235),1.78)
elif n=='karte':
    import random; from mathutils import noise; N=160; me=bpy.data.meshes.new('k'); V=[];UV=[]
    for j in range(N+1):
        for i in range(N+1):
            u,v=i/N,j/N; x=(u-.5)*3.0; y=(v-.5)*3.9; rd=lambda q:.035*noise.fractal(Vector((q*3.1,u+v,1)),1,2,6)+.02; x*=1-max(0,abs(u-.5)*2-.94)/.06*abs(rd(v*3+u))*1.3; y*=1-max(0,abs(v-.5)*2-.95)/.05*abs(rd(u*3+9+v))*1.3; V.append((x,y,.10*math.sin(u*2.6+.3)+.16*(1-v)**5*(u**3)+.012*math.sin(u*23+v*17)))
    me.from_pydata(V,[],[(j*(N+1)+i,j*(N+1)+i+1,(j+1)*(N+1)+i+1,(j+1)*(N+1)+i) for j in range(N) for i in range(N)]); o=bpy.data.objects.new('k',me); s.collection.objects.link(o)
    for p in me.polygons: p.use_smooth=True
    m=bpy.data.materials.new('p'); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.85; co=t.nodes.new('ShaderNodeTexCoord')
    n1=t.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=1.6; n1.inputs['Detail'].default_value=12; n1.inputs['Roughness'].default_value=.62; t.links.new(co.outputs['Object'],n1.inputs[0]); cr=t.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.3; cr.color_ramp.elements[1].position=.68; cr.color_ramp.elements[0].color=(.13,.085,.055,1); cr.color_ramp.elements[1].color=(.42,.35,.25,1); t.links.new(n1.outputs[0],cr.inputs[0])
    # Weinfleck: Ring und Lache
    def ring(x,y,r,dick):
        vm=t.nodes.new('ShaderNodeVectorMath'); vm.operation='DISTANCE'; 
        nz=t.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=4; t.links.new(co.outputs['Object'],nz.inputs[0]); mv=t.nodes.new('ShaderNodeVectorMath'); mv.operation='MULTIPLY_ADD'; t.links.new(nz.outputs[1],mv.inputs[0]); mv.inputs[1].default_value=(.16,.16,0); t.links.new(co.outputs['Object'],mv.inputs[2]); t.links.new(mv.outputs[0],vm.inputs[0]); vm.inputs[1].default_value=(x+.08,y+.08,0)
        q=t.nodes.new('ShaderNodeValToRGB'); E=q.color_ramp.elements; E[0].position=0; E[0].color=(.35 if dick else .0,)*3+(1,); e=E.new(r*.88); e.color=(.32 if dick else .05,)*3+(1,); e=E.new(r*.97); e.color=(.85,)*3+(1,); e=E.new(r*1.02); e.color=(0,0,0,1); E[-1].color=(0,0,0,1); t.links.new(vm.outputs['Value'],q.inputs[0]); return q.outputs[0]
    aus=cr.outputs[0]
    for a in(ring(.98,-1.35,.36,True),ring(-1.05,1.42,.24,False),ring(.62,-1.62,.1,True)):
        mi=t.nodes.new('ShaderNodeMix'); mi.data_type='RGBA'; mi.blend_type='MULTIPLY'; t.links.new(a,mi.inputs[0]); t.links.new(aus,mi.inputs[6]); mi.inputs[7].default_value=(.42,.02,.05,1); aus=mi.outputs[2]
    t.links.new(aus,b.inputs['Base Color']); n2=t.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=70; bu=t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.25; bu.inputs['Distance'].default_value=.01; t.links.new(n2.outputs[0],bu.inputs['Height']); t.links.new(bu.outputs[0],b.inputs['Normal']); me.materials.append(m); d=o.modifiers.new('s','SOLIDIFY'); d.thickness=.02
    flaeche((-2.6,1.9,2.3),(-.1,.1,0),.7,130,(1,.74,.52)); flaeche((2.6,-1.4,1.2),(0,0,0),.9,20,(1,.10,.12)); cam((0,0,7),(0,0,0),3.72*1920/1080)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'dichte.py')).read()); sichern()
s.render.resolution_x=int(1920*Q); s.render.resolution_y=int(1080*Q); s.render.filepath=Z+f'r/ort_{n}'+('_'+os.environ['NAME'] if 'NAME' in os.environ else '')+'.png'
if 'NAME' in os.environ: s.render.use_border=True; s.render.border_min_x=.24; s.render.border_max_x=.76; s.render.border_min_y=.65; s.render.border_max_y=.90
bpy.ops.render.render(write_still=True)
