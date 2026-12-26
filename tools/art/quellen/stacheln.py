"""Echte Stacheln für Hans mein Igel: python3 stacheln.py <ordner> <assets> [proben]
   p_hans_stacheln.webp, 4 Bilder nebeneinander, je 320x290, Spitze unten: zwei ganze (gerade, leicht gebogen), zwei, die stecken (die Spitze fehlt, dort wird es dunkel)."""
import bpy,math,random,sys,os
from mathutils import Vector,noise
out,ziel=sys.argv[1:3]; SPP=int(sys.argv[3]) if len(sys.argv)>3 else 64; os.makedirs(out,exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
def horn():
    """Horn mit dunklen und hellen Ringen, die ineinander ausfransen, längs fein gerieft."""
    m=bpy.data.materials.new('horn'); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; g=N.new('ShaderNodeNewGeometry'); s=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],s.inputs[0])
    mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(26,26,1.4); L.new(g.outputs['Position'],mp.inputs[0]); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1; n.inputs['Detail'].default_value=5; L.new(mp.outputs[0],n.inputs['Vector'])
    a=N.new('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; a.inputs[1].default_value=.22; L.new(n.outputs[0],a.inputs[0]); L.new(s.outputs[2],a.inputs[2]); r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=-1.2; r.inputs[2].default_value=1.4; L.new(a.outputs[0],r.inputs[0]); c=N.new('ShaderNodeValToRGB'); R=c.color_ramp
    D,H,B=(.018,.011,.008,1),(.62,.47,.30,1),(.20,.10,.05,1); P=((0,D),(.20,D),(.25,B),(.29,H),(.40,H),(.44,B),(.48,D),(.58,D),(.62,B),(.66,H),(.76,H),(.80,B),(.84,D),(.92,B),(1,H)); R.elements[0].color=D; R.elements[1].color=H
    for q,f in P[1:-1]: R.elements.new(q).color=f
    L.new(r.outputs[0],c.inputs[0]); L.new(c.outputs[0],p.inputs['Base Color']); p.inputs['Roughness'].default_value=.30; p.inputs['Coat Weight'].default_value=.5; p.inputs['Coat Roughness'].default_value=.18; p.inputs['Subsurface Weight'].default_value=.12; p.inputs['Subsurface Radius'].default_value=(.2,.1,.05)
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.5; b.inputs['Distance'].default_value=.012; L.new(n.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); return m
M=horn()
def stachel(i):
    krumm=(.02,.16,-.03,-.18)[i]; steckt=i>1; n=90; k=18; V=[]; F=[]; bis=.86 if steckt else 1
    for a in range(n+1):
        t=a/n*bis; z=1.28-2.56*t; r=.066*min(1,.35+t/.10*.65 if t<.10 else 1)*max(.012,(1-t))**.62*(1.25 if t<.55 else 1.25-.25*(t-.55)/.45)*(1+.05*math.sin(t*37+i)); x=krumm*math.sin(t*math.pi)
        for b in range(k): w=b/k*6.283; q=r*(1+.05*math.cos(w*6)); V.append((x+q*math.cos(w),q*math.sin(w),z))
    for a in range(n):
        for b in range(k): F.append((a*k+b,a*k+(b+1)%k,(a+1)*k+(b+1)%k,(a+1)*k+b))
    F+=[tuple(range(k))[::-1],tuple(n*k+b for b in range(k))]; e=bpy.data.meshes.new('s'); e.from_pydata(V,[],F); e.update(); o=bpy.data.objects.new('s',e); S.collection.objects.link(o); e.materials.append(M); e.polygons.foreach_set('use_smooth',[True]*len(F)); return o
S.render.engine='CYCLES'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.render.film_transparent=True; S.render.resolution_x,S.render.resolution_y=640,580; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.render.image_settings.color_mode='RGBA'
S.world=bpy.data.worlds.new('w'); S.world.use_nodes=True; S.world.node_tree.nodes['Background'].inputs[0].default_value=(.10,.11,.14,1)
def licht(ort,g,w,f):
    L=bpy.data.lights.new('l','AREA'); L.size=g; L.energy=w; L.color=f; o=bpy.data.objects.new('l',L); S.collection.objects.link(o); o.location=ort; o.rotation_euler=(-Vector(ort)).to_track_quat('-Z','Y').to_euler()
licht((-3.6,-1.6,2.6),1.2,420,(1,.95,.88)); licht((3.8,1.6,2.4),.8,520,(1,.62,.34)); licht((-1,-5,-1.5),2,60,(.7,.8,1))
c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=3.0; co=bpy.data.objects.new('c',c); S.collection.objects.link(co); S.camera=co; co.rotation_euler=(math.pi/2,0,0); co.location=(0,-12,0)
from PIL import Image
B=Image.new('RGBA',(4*320,290))
for i in range(4):
    o=stachel(i); S.render.filepath=f'{out}/stachel_{i}.png'; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o); q=Image.open(S.render.filepath).convert('RGBA').resize((320,290),Image.LANCZOS)
    if i>1: # wo er steckt, wird er dunkel und verschwindet
        l=q.load(); u=max(y for y in range(290) for x in range(320) if l[x,y][3]>120)
        for y in range(u-34,290):
            k=max(0,min(1,(u-y)/34))
            for x in range(320): r,g,b,a=l[x,y]; l[x,y]=(int(r*(.25+.75*k)),int(g*(.12+.88*k)),int(b*(.12+.88*k)),int(a*min(1,k*3.2)))
    B.paste(q,(i*320,0))
B.save(f'{ziel}/p_hans_stacheln.webp',quality=90,method=6)
