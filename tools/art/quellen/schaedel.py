"""Die Köpfe des Mausekönigs: python3 schaedel.py <arbeitsordner> <assets> [proben]
   p_maus_schaedel.webp, 4 Felder (2 mal 2), je 512: Maul zu, halb offen, weit offen (Blick nach links), dazu seine Krone allein. Knochen als Abstandsfeld geformt, Silber gebaut, alles in Blender gerechnet. Gibt die Lage der Augen je Feld aus (Bildpunkte im Feld)."""
import bpy,math,sys,os,random,numpy as np,cv2
from mathutils import Vector,Matrix
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
from bpy_extras.object_utils import world_to_camera_view as wcv
out,ziel=sys.argv[1:3]; SPP=int(sys.argv[3]) if len(sys.argv)>3 else 48; os.makedirs(out,exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; R=random.Random(7)
N=190; lo=np.array([-1.45,-.75,-.95]); hi=np.array([1.05,.75,.85]); st=(hi-lo).max()/N; X,Y,Z=np.meshgrid(*[np.arange(lo[i],hi[i],st,'f') for i in range(3)],indexing='ij')
el=lambda c,r,x=X,y=Y,z=Z: (np.sqrt(((x-c[0])/r[0])**2+((y-c[1])/r[1])**2+((z-c[2])/r[2])**2)-1)*min(r)
def kap(a,b,ra,rb,sy=1):
    a,b=np.array(a,'f'),np.array(b,'f'); d=b-a; t=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1]+(Z-a[2])*d[2])/(d@d),0,1); return np.sqrt((X-a[0]-t*d[0])**2+((Y-a[1]-t*d[1])*sy)**2+(Z-a[2]-t*d[2])**2)-(ra+(rb-ra)*t)
def u(a,b,k=.08): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def ab(a,b,k=.03): return -u(-a,b,k)
def zug(P,r,k=.03):
    d=None
    for (a,ra),(b,rb) in zip(list(zip(P,r)),list(zip(P,r))[1:]): e=kap(a,b,ra,rb); d=e if d is None else u(d,e,k)
    return d
yy=lambda f: u(f(-1),f(1),.01)
gr=gaussian_filter(np.random.RandomState(3).randn(*X.shape).astype('f'),2.5); gr/=gr.std()
# Oberkiefer: runder Hirnschädel, schmale lange Schnauze, Jochbögen, tiefe Augenhöhlen
o=el((.36,0,.27),(.55,.43,.39)); o=u(o,el((.02,0,.26),(.36,.33,.25)),.12); o=u(o,kap((.02,0,.15),(-.98,0,.0),.28,.125,1.12),.12); o=u(o,kap((-.55,0,.03),(-1.02,0,-.03),.17,.14),.06)
o=u(o,yy(lambda s:zug([(-.42,s*.19,-.02),(-.16,s*.40,-.03),(.18,s*.49,-.03),(.50,s*.40,.04)],[.08,.062,.055,.07])),.05); o=u(o,yy(lambda s:kap((-.22,s*.20,.40),(.16,s*.40,.36),.05,.05)),.06)
o=u(o,yy(lambda s:kap((-1.0,s*.02,.04),(.95,0,.42),.03,.02)),.09) if 0 else u(o,kap((-.2,0,.47),(.85,0,.50),.03,.03),.12)
o=ab(o,yy(lambda s:el((-.10,s*.40,.185),(.215,.24,.165))),.035); o=ab(o,yy(lambda s:el((.16,s*.38,.06),(.13,.10,.085))),.03); o=ab(o,yy(lambda s:el((-1.10,s*.055,.045),(.15,.045,.095))),.02); o=ab(o,yy(lambda s:el((-.52,s*.22,.0),(.10,.06,.035))),.03)
o=ab(o,el((.0,0,-.42),(1.2,.17,.29)),.05); o=ab(o,Z+.22,.02); o=o+.0045*gr
def zahn(x,y,z,l,r,kr=.0): return zug([(x,y,z),(x-kr*.5,y,z-l*.55),(x-kr*.1+.02,y*.9,z-l)],[r,r*.75,.008],.01)
o=u(o,yy(lambda s:zahn(-1.06,s*.052,-.10,.27,.048,.05)),.012); o=u(o,yy(lambda s:zahn(-.86,s*.115,-.10,.24,.045,.03)),.012)
for i in range(6): o=u(o,yy(lambda s:el((-.60+i*.088,s*(.165+.012*i),-.165),(.043,.042,.062))),.012)
# Unterkiefer um das Gelenk
G=(.34,0,-.10); k=yy(lambda s:zug([(.36,s*.36,-.06),(.30,s*.35,-.30),(-.10,s*.25,-.37),(-.62,s*.11,-.355),(-1.0,s*.055,-.31)],[.05,.10,.075,.06,.05],.05)); k=u(k,kap((-.75,0,-.35),(-1.0,0,-.32),.06,.055),.05); k=u(k,yy(lambda s:kap((.30,s*.35,-.30),(.40,s*.33,-.42),.06,.035)),.05)
k=u(k,yy(lambda s:zug([(-1.02,s*.045,-.29),(-1.07,s*.045,-.18),(-1.04,s*.04,-.07)],[.036,.030,.008],.01)),.012)
for i in range(6): k=u(k,yy(lambda s:el((-.56+i*.088,s*(.125+.020*i),-.285),(.040,.034,.050))),.012)
k=k+.004*gr
def netz(f,n):
    V,F,Nn,_=marching_cubes(f,0); m=bpy.data.meshes.new(n); m.from_pydata((V*st+lo).tolist(),[],F[:,::-1].tolist()); m.polygons.foreach_set('use_smooth',[True]*len(m.polygons)); ob=bpy.data.objects.new(n,m); S.collection.objects.link(ob); return ob
def stoff(n): m=bpy.data.materials.new(n); m.use_nodes=True; return m,m.node_tree.nodes,m.node_tree.links,m.node_tree.nodes['Principled BSDF']
def knochen():
    m,Nd,L,p=stoff('knochen'); T=Nd.new('ShaderNodeTexCoord').outputs['Object']
    def ns(s,d,r=.6): t=Nd.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=s; t.inputs['Detail'].default_value=d; t.inputs['Roughness'].default_value=r; L.new(T,t.inputs['Vector']); return t.outputs[0]
    def ramp(a,P):
        r=Nd.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
        while len(e)<len(P): e.new(.5)
        for q,(x,c) in zip(e,P): q.position=x; q.color=(*c,1)
        L.new(a,r.inputs[0]); return r.outputs[0]
    def mul(a,b,f=1): x=Nd.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=f; L.new(a,x.inputs[6]); L.new(b,x.inputs[7]); return x.outputs[2]
    c=ramp(ns(2.6,9,.68),[(.30,(.27,.20,.115)),(.48,(.52,.44,.31)),(.70,(.68,.61,.47))]); c=mul(c,ramp(ns(16,8,.75),[(.36,(.45,.36,.26)),(.52,(1,1,1))]),.75)
    v=Nd.new('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=2.1; mv=Nd.new('ShaderNodeVectorMath'); w=Nd.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=7; w.inputs['Detail'].default_value=6; L.new(T,w.inputs['Vector']); sc=Nd.new('ShaderNodeVectorMath'); sc.operation='SCALE'; sc.inputs[3].default_value=.30; L.new(w.outputs[1],sc.inputs[0]); L.new(T,mv.inputs[0]); L.new(sc.outputs[0],mv.inputs[1]); L.new(mv.outputs[0],v.inputs['Vector']); riss=ramp(v.outputs[0],[(0,(.10,.07,.04)),(.018,(1,1,1))]); c=mul(c,riss,.85)
    ao=Nd.new('ShaderNodeAmbientOcclusion'); ao.samples=8; ao.inputs['Distance'].default_value=.38; c=mul(c,ramp(ao.outputs['AO'],[(.16,(.05,.032,.018)),(.52,(.55,.44,.32)),(.86,(1,1,1))])); L.new(c,p.inputs['Base Color']); p.inputs['Roughness'].default_value=.52
    b=Nd.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.35; b.inputs['Distance'].default_value=.03; h=mul(ns(34,6,.7),riss); L.new(h,b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); return m
def silber():
    m,Nd,L,p=stoff('silber'); p.inputs['Metallic'].default_value=1; T=Nd.new('ShaderNodeTexCoord').outputs['Object']; n=Nd.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=9; n.inputs['Detail'].default_value=9; L.new(T,n.inputs['Vector']); r=Nd.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.38; r.color_ramp.elements[1].position=.62; r.color_ramp.elements[0].color=(.34,.35,.38,1); r.color_ramp.elements[1].color=(.86,.88,.92,1); L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],p.inputs['Base Color']); p.inputs['Roughness'].default_value=.30; b=Nd.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.25; b.inputs['Distance'].default_value=.02; L.new(n.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); return m
K,Si=knochen(),silber(); ober=netz(o,'ober'); unter=netz(k,'unter')
for ob in (ober,unter): ob.data.materials.append(K)
dunkel,_N,_L,_p=stoff('dunkel'); _p.inputs['Base Color'].default_value=(.004,.003,.002,1); _p.inputs['Roughness'].default_value=1
for s_ in (-1,1): bpy.ops.mesh.primitive_uv_sphere_add(radius=1,location=(-.05,s_*.215,.185)); h_=bpy.context.object; h_.scale=(.155,.125,.125); h_.data.materials.append(dunkel); h_.name='hoehle'; bpy.context.view_layer.update(); mw=h_.matrix_world.copy(); h_.parent=ober; h_.matrix_world=mw
def krone(r=.335,zacken=8):
    """Reif mit doppeltem Rand, hohe spitze Zacken im Wechsel mit kurzen, Rauten darin."""
    n=zacken*16; V=[];F=[]
    for i in range(n+1):
        a=i*math.tau/n; q=(i/16)%1; t=1-abs(q-.5)*2; lang=1. if (i//16)%2==0 else .55; z=.13+(.30*lang)*max(0,(t-.18)/.82)**1.9; w=1+.20*(z-.0)
        V+=[(r*math.cos(a),r*math.sin(a),0),(r*1.02*math.cos(a),r*1.02*math.sin(a),.11),(r*w*1.04*math.cos(a),r*w*1.04*math.sin(a),z)]
    for i in range(n): a,b=i*3,i*3+3; F+=[(a,b,b+1,a+1),(a+1,b+1,b+2,a+2)]
    m=bpy.data.meshes.new('kr'); m.from_pydata(V,[],F); m.materials.append(Si); e=bpy.data.objects.new('krone',m); S.collection.objects.link(e); f=e.modifiers.new('s','SOLIDIFY'); f.thickness=.026; f=e.modifiers.new('b','BEVEL'); f.width=.006; f.segments=2; T=[e]
    for z in (.012,.112): bpy.ops.mesh.primitive_torus_add(major_radius=r*1.02,minor_radius=.017,major_segments=80,minor_segments=10,location=(0,0,z)); T.append(bpy.context.object)
    for i in range(zacken): a=(i+.5)*math.tau/zacken; bpy.ops.mesh.primitive_cone_add(vertices=4,radius1=.036,radius2=0,depth=.03,location=((r*1.055)*math.cos(a),(r*1.055)*math.sin(a),.062),rotation=(0,math.pi/2,a)); q=bpy.context.object; q.scale=(1.5,1,1); T.append(q)
    for q in T[1:]: q.data.materials.append(Si); q.parent=e
    return e
kr=krone(); kr.matrix_world=Matrix.Translation((.34,0,.555))@Matrix.Rotation(.16,4,'Y')
# Kamera: Blick nach links, ein Stück von vorn und oben
c=bpy.data.cameras.new('c'); c.type='ORTHO'; co=bpy.data.objects.new('c',c); S.collection.objects.link(co); S.camera=co
def blick(az,ho,mitte,weit): d=Vector((-math.sin(az)*math.cos(ho),-math.cos(az)*math.cos(ho),math.sin(ho))); co.location=Vector(mitte)+d*8; co.rotation_euler=d.to_track_quat('Z','Y').to_euler(); c.ortho_scale=weit; bpy.context.view_layer.update()
def flaeche(ort,f,w,g,z=(0,0,.1)): l=bpy.data.lights.new('l','AREA'); l.energy=w; l.size=g; l.color=f; q=bpy.data.objects.new('l',l); q.location=ort; q.rotation_euler=(Vector(ort)-Vector(z)).to_track_quat('Z','Y').to_euler(); S.collection.objects.link(q)
flaeche((-3.2,-3.0,4.2),(.94,.97,1),310,1.6); flaeche((3.4,2.4,2.8),(.62,.78,1),260,1.5); flaeche((-1.5,-4.5,-2.0),(.7,.62,.45),26,3)
S.world=bpy.data.worlds.new('w'); S.world.use_nodes=True; S.world.node_tree.nodes['Background'].inputs[0].default_value=(.20,.24,.30,1); S.world.node_tree.nodes['Background'].inputs[1].default_value=.35
S.render.engine='CYCLES'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.cycles.max_bounces=4; S.render.film_transparent=True; S.render.resolution_x=S.render.resolution_y=512; S.view_settings.view_transform='Standard'; S.render.image_settings.color_mode='RGBA'
B=np.zeros((1024,1024,4),'u1')
for i,w in enumerate((.02,.34,.74,None)):
    if w is None: [setattr(q_,'hide_render',True) for q_ in (ober,unter,*ober.children)]; kr.matrix_world=Matrix.Rotation(.10,4,'X')@Matrix.Rotation(-.16,4,'Y'); blick(.3,.42,(0,0,.17),.98)
    else:
        unter.matrix_world=Matrix.Translation(G)@Matrix.Rotation(-w,4,'Y')@Matrix.Translation(-Vector(G)); ober.matrix_world=Matrix.Translation(G)@Matrix.Rotation(w*.35,4,'Y')@Matrix.Translation(-Vector(G)); kr.matrix_world=ober.matrix_world@Matrix.Translation((.34,0,.555))@Matrix.Rotation(.16,4,'Y'); blick(.72,.20,(-.10,0,.06),2.75)
        print('AUGEN',i,[[round(p.x*512),round((1-p.y)*512)] for p in (wcv(S,co,ober.matrix_world@Vector((-.10,s*.26,.19))) for s in (-1,1))],flush=True)
    S.render.filepath=f'{out}/schaedel{i}.png'; bpy.ops.render.render(write_still=True); b=cv2.imread(S.render.filepath,-1); B[i//2*512:i//2*512+512,i%2*512:i%2*512+512]=b
ort=None; cv2.imwrite(f'{ziel}/p_maus_schaedel.webp',B,[cv2.IMWRITE_WEBP_QUALITY,88])
