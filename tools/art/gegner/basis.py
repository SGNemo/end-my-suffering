"""Gemeinsames für die fotorealistischen Gegner: Kamera wie im Spiel, Licht in drei weißen Lagen, Skelette und Zeitachse.
Ein Gegner ist eine Datei <name>.py mit `baue()` (stellt ihn auf, Fuß auf 0/0/0, Blick nach -Y) und `haltung(z, u, i)` (Zustand r, a, t oder d, u 0..1).
Aufruf: WERK=<arbeitsordner> python3 -I rechne.py <dieser ordner> <name> [güte 0.3..1] [proben] [bilder, z. B. r0,a4]"""
import bpy, math, os, random, numpy as np
from mathutils import Vector as V3, Matrix, Quaternion, Euler
FELL=float(os.environ.get('FELL','1'))   # Vorschau mit weniger Haaren
S=os.environ.get('WERK','.').rstrip('/')+'/'
EPP=69; HOCH=math.radians(17)   # Blick fast von vorn wie beim Helden: Von schräg oben sieht jede Figur aus wie ein Zinnsoldat
ZU=[('r',14),('a',14),('t',5),('d',12)]   # Zustände und Bilder; Ruhe ist eine Schleife
def szene(breit,hoch,unten,q,spp):
    """breit, hoch: Ausschnitt in Spielbildpunkten, unten: so viele davon liegen unter dem Fuß."""
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=spp; c.use_denoising=False; c.use_adaptive_sampling=False; c.max_bounces=5; c.diffuse_bounces=2; c.transparent_max_bounces=24; c.sample_clamp_indirect=3; c.caustics_reflective=c.caustics_refractive=False
    r=s.render; r.film_transparent=True; r.resolution_x=round(breit*q); r.resolution_y=round(hoch*q); r.use_persistent_data=True; s.view_settings.view_transform='Raw'; s.render.use_motion_blur=False
    s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True; s.world.node_tree.nodes['Background'].inputs[1].default_value=0
    k=bpy.data.cameras.new('k'); k.type='ORTHO'; k.sensor_fit='HORIZONTAL'; k.ortho_scale=breit/EPP; k.clip_end=300; o=bpy.data.objects.new('k',k); s.collection.objects.link(o)
    d=V3((0,-math.cos(HOCH),math.sin(HOCH))); auf=V3((0,math.sin(HOCH),math.cos(HOCH))); o.location=d*60+auf*((hoch/2-unten)/EPP); o.rotation_euler=(math.pi/2-HOCH,0,0); s.camera=o
    vl=s.view_layers[0]; vl.use_pass_vector=True
    # drei weiße Lichter, je eine Lage: L links vorn, R rechts vorn, H hinten oben
    for n,ri,e,w in (('L',(-1,-.55,.62),3.2,22),('R',(1,-.55,.62),3.2,22),('H',(.12,1,.85),4.2,26)):
        l=bpy.data.lights.new(n,'SUN'); l.energy=e; l.angle=math.radians(w); q_=bpy.data.objects.new(n,l); q_.rotation_euler=V3(ri).to_track_quat('Z','Y').to_euler(); s.collection.objects.link(q_); vl.lightgroups.add(name=n); q_.lightgroup=n
    vl.lightgroups.add(name='G')   # was selbst leuchtet
    return s
# ---------- Modelle und Stoffe ----------
_ML={}
def lade(n,nur=None):
    """Modell von Poly Haven aus mod/, frische Kopie."""
    with bpy.data.libraries.load(S+f'mod/{n}/{n}.blend') as (a,b): b.objects=list(a.objects)
    r=[]
    for o in b.objects:
        if o and o.type=='MESH' and '_LOD' not in o.name.replace('_LOD0','') and (nur is None or nur(o)): bpy.context.scene.collection.objects.link(o); r.append(o)
    return r
def bild(p,farbe=True):
    i=bpy.data.images.load(p,check_existing=True); i.colorspace_settings.name='sRGB' if farbe else 'Non-Color'; return i
def glatt(name,f,rau=.5,metall=0.,sss=0.,durch=0.,mantel=0.,radius=(1,.3,.15),beule=0.,korn=8.):
    m=bpy.data.materials.new(name); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(*f,1); p.inputs['Roughness'].default_value=rau; p.inputs['Metallic'].default_value=metall; p.inputs['Coat Weight'].default_value=mantel; p.inputs['Transmission Weight'].default_value=durch
    if sss: p.inputs['Subsurface Weight'].default_value=1; p.inputs['Subsurface Scale'].default_value=sss; p.inputs['Subsurface Radius'].default_value=radius
    if beule: L=m.node_tree.links; n=m.node_tree.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=korn; n.inputs['Detail'].default_value=6; t=m.node_tree.nodes.new('ShaderNodeTexCoord'); L.new(t.outputs['Object'],n.inputs[0]); b=m.node_tree.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=beule; b.inputs['Distance'].default_value=.05; L.new(n.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal'])
    return m
def foto(n,breit=1.,ton=(1,1,1),hell=1.,rau=1.,relief=1.,sat=1.,metall=0.,uv=False,name=None):
    """Fotostoff aus tex/, als Kasten über das Objekt gelegt oder nach UV; breit = Größe einer Kachel."""
    m=bpy.data.materials.new(name or n); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; t=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/breit,)*3; L.new(t.outputs['UV' if uv else 'Object'],mp.inputs[0])
    def T(z,f):
        q=N.new('ShaderNodeTexImage'); q.image=bild(S+f'tex/{n}_{z}.jpg',f); L.new(mp.outputs[0],q.inputs[0])
        if not uv: q.projection='BOX'; q.projection_blend=.3
        return q
    c=T('c',True); h=N.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=sat; h.inputs['Value'].default_value=hell; L.new(c.outputs[0],h.inputs['Color']); x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; L.new(h.outputs[0],x.inputs[6]); x.inputs[7].default_value=(*ton,1); L.new(x.outputs[2],p.inputs['Base Color'])
    r=N.new('ShaderNodeMath'); r.operation='MULTIPLY'; r.inputs[1].default_value=rau; r.use_clamp=True; L.new(T('r',False).outputs[0],r.inputs[0]); L.new(r.outputs[0],p.inputs['Roughness']); p.inputs['Metallic'].default_value=metall
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=min(1,relief); b.inputs['Distance'].default_value=.03*breit*max(1,relief); L.new(T('h',False).outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); return m
def leucht(name,f,k): m=bpy.data.materials.new(name); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(.01,.01,.01,1); p.inputs['Emission Color'].default_value=(*f,1); p.inputs['Emission Strength'].default_value=k; return m
def netz(name,V,F,m=None,weich=True):
    e=bpy.data.meshes.new(name); e.from_pydata([tuple(v) for v in V],[],F); e.update(); o=bpy.data.objects.new(name,e); bpy.context.scene.collection.objects.link(o)
    if m: e.materials.append(m)
    if weich: e.polygons.foreach_set('use_smooth',[True]*len(e.polygons))
    return o
def dreh(name,P,m=None,n=48,delle=0,saat=1):
    """Drehkörper aus (Radius, Höhe); delle: unregelmäßig verbeult."""
    R=random.Random(saat); w=[(R.random()*6.28,R.uniform(.5,1)*delle) for _ in range(4)]; V=[]
    for r,z in P:
        for j in range(n): a=2*math.pi*j/n; k=1+sum(g*math.sin((i+2)*a+p+z*5) for i,(p,g) in enumerate(w)); V.append((r*k*math.cos(a),r*k*math.sin(a),z))
    return netz(name,V,[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(P)-1) for j in range(n)],m)
def rohr(name,P,r,m=None,seg=4):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=1; c.bevel_resolution=seg; c.use_fill_caps=True; s=c.splines.new('NURBS'); s.points.add(len(P)-1); s.use_endpoint_u=True; s.order_u=min(4,len(P))
    for i,p in enumerate(P): s.points[i].co=(*p,1); s.points[i].radius=r[i] if hasattr(r,'__len__') else r
    o=bpy.data.objects.new(name,c); bpy.context.scene.collection.objects.link(o); 
    if m: c.materials.append(m)
    return o
def mod(o,art,**k):
    m=o.modifiers.new(art,art)
    for a,b in k.items(): setattr(m,a,b)
    return m
# ---------- Skelett ----------
class Skelett:
    """Knochen: {name: (kopf, spitze, eltern)}. Drehungen gibt man in Achsen der Figur an (Grad um X nicken: plus = Nase runter, Y rollen, Z drehen), der Knochen nimmt die Drehung seiner Eltern mit.
    ik: {ende: (kettenlänge, ziel, pol oder None)}: Ziele sind eigene Knochen `z_<name>`, die am Boden stehen bleiben."""
    def __init__(s,name,K,ik=(),faktor=1.):
        a=bpy.data.armatures.new(name); s.o=o=bpy.data.objects.new(name,a); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode='EDIT'); s.K=list(K); s.ziel=[]
        for n,(h,t,e) in K.items(): b=a.edit_bones.new(n); b.head=V3(h)*faktor; b.tail=V3(t)*faktor; b.parent=a.edit_bones[e] if e else None; b.use_connect=False
        for n,(l,fuss) in dict(ik).items():   # n: letzter Knochen der Kette, fuss: Knochen, der am Ziel steht
            b=a.edit_bones.new('z_'+fuss); q=a.edit_bones[fuss]; b.head=q.head; b.tail=q.tail; b.roll=q.roll; b.use_deform=False; s.ziel.append('z_'+fuss)
        bpy.ops.object.mode_set(mode='OBJECT')
        for n,(l,fuss) in dict(ik).items():
            c=o.pose.bones[n].constraints.new('IK'); c.name='ik'; c.target=o; c.subtarget='z_'+fuss; c.chain_count=l; c.use_stretch=False; d=o.pose.bones[fuss].constraints.new('COPY_ROTATION'); d.name='ik'; d.target=o; d.subtarget='z_'+fuss
        s.ik=dict(ik); s.B={b.name:b.matrix_local.to_3x3() for b in a.bones}; s.grad=faktor
        for b in o.pose.bones: b.rotation_mode='QUATERNION'
    def binde(s,o,R={},nur=None,glaette=6,schaerfe=4.):
        """Haut an die Knochen: Gewicht nach Abstand zum Knochen, geteilt durch seine Dicke R (in Einheiten der Figur, sonst 1), danach über die Kanten geglättet. Knochen mit .L greifen nur links, .R nur rechts."""
        bpy.context.view_layer.update(); M=s.o.matrix_world.inverted()@o.matrix_world; n=len(o.data.vertices); P=np.empty(n*3); o.data.vertices.foreach_get('co',P); P=P.reshape(-1,3)@np.array(M.to_3x3()).T+np.array(M.translation); g=s.grad
        N=[b.name for b in s.o.data.bones if b.use_deform and (nur is None or nur(b.name))]; W=np.zeros((n,len(N)))
        for j,k in enumerate(N):
            b=s.o.data.bones[k]; A,E=np.array(b.head_local),np.array(b.tail_local); d=E-A; t=np.clip(((P-A)@d)/(d@d),0,1); w=np.linalg.norm(P-A-t[:,None]*d,axis=1)/(R.get(k,R.get(k.split('.')[0],1.))*g); W[:,j]=1/(w+.05)**schaerfe
            if k.endswith(('.L','.R')): x=P[:,0]*(1 if k[-1]=='L' else -1)/g; W[:,j]*=np.clip(x/1.5+.5,0,1) if g<.01 else np.clip(x/.03+.5,0,1)
        W/=W.sum(1,keepdims=True); e=np.empty(len(o.data.edges)*2,int); o.data.edges.foreach_get('vertices',e); e=e.reshape(-1,2); deg=np.bincount(e.ravel(),minlength=n)[:,None]+1e-9
        for _ in range(glaette): Q=np.zeros_like(W); np.add.at(Q,e[:,0],W[e[:,1]]); np.add.at(Q,e[:,1],W[e[:,0]]); W=.5*W+.5*np.where(deg>.5,Q/deg,W)
        top=np.sort(W,1)[:,-5][:,None] if len(N)>5 else 0; W=np.where(W>=top,W,0); W/=W.sum(1,keepdims=True)
        for j,k in enumerate(N):
            v=o.vertex_groups.get(k) or o.vertex_groups.new(name=k)
            for i in np.nonzero(W[:,j]>.004)[0]: v.add([int(i)],float(W[i,j]),'REPLACE')
        w=o.matrix_world.copy(); o.parent=s.o; o.matrix_world=w; m=o.modifiers.new('knochen','ARMATURE'); m.object=s.o; o.modifiers.move(len(o.modifiers)-1,0); return o
    def haenge(s,o,knochen):
        """Hängt einen festen Gegenstand (in Ruhelage der Figur gebaut) an einen Knochen."""
        bpy.context.view_layer.update(); w=o.matrix_world.copy(); o.parent=s.o; o.parent_type='BONE'; o.parent_bone=knochen; b=s.o.data.bones[knochen]; o.matrix_parent_inverse=(s.o.matrix_world@b.matrix_local@Matrix.Translation((0,b.length,0))).inverted(); o.matrix_world=w; return o
    def stelle(s,H,f):
        """H: {knochen: (rx,ry,rz[,dx,dy,dz])} in Grad und Einheiten der Figur; 'ik:<knochen>': Stärke 0..1."""
        if ZUSATZ: H=plus(H,ZUSATZ)
        for b in s.o.pose.bones:
            r=H.get(b.name,(0,0,0)); B=s.B[b.name]; R=Matrix.Rotation(math.radians(r[2]),3,s.achse[b.name]) if b.name in getattr(s,'achse',{}) else Euler([math.radians(x) for x in r[:3]],'XYZ').to_matrix(); q=(B.inverted()@R@B).to_quaternion()
            k_=(s.o.name,b.name)
            if k_ in _Q and _Q[k_].dot(q)<0: q.negate()
            _Q[k_]=q.copy(); b.rotation_quaternion=q; b.keyframe_insert('rotation_quaternion',frame=f); b.location=B.inverted()@(V3(r[3:6])*s.grad) if len(r)>3 else (0,0,0); b.keyframe_insert('location',frame=f)
            if len(r)>6: b.scale=(r[6],)*3; b.keyframe_insert('scale',frame=f)
        for n,(l,fuss) in s.ik.items():
            for k in (n,fuss): c=s.o.pose.bones[k].constraints['ik']; c.influence=H.get('ik:'+n,1.); c.keyframe_insert('influence',frame=f)
_Q={}
ZUSATZ={}   # kommt zu jeder Haltung dazu, `rechne.py` legt so den Gang über die Ruhe
# ---------- Bewegung ----------
def trab(u,S=.42,hoch=.20,wippt=.05,steht=.48,kopf=6):
    """Vierbeiner: ein Vorder- und das gegenüberliegende Hinterbein gehen zusammen, Rücken wippt zweimal je Runde, Kopf und Schwanz kommen nach."""
    c=lambda n=1,ph=0.: math.cos(2*math.pi*(n*u-ph)); H={}
    for k,p0 in (('z_hand.L',0.),('z_zeh.R',.03),('z_hand.R',.5),('z_zeh.L',.53)):
        p=(u+p0)%1; v='hand' in k
        if p<steht: t=p/steht; y=S*(2*t-1); z=0.; r=30*max(0,(t-.6)/.4)**1.5
        else: t=(p-steht)/(1-steht); y=S*(1-2*weich(t)); z=hoch*(1.15 if v else .8)*math.sin(math.pi*t); r=30*(1-weich(t*1.6))+(34*math.sin(math.pi*t) if v else 0)
        H[k]=(r,0,0,0,y,z)
    H['becken']=(1.5*c(2,.1),2*c(1,.2),3*c(1,0),0,0,-.05-wippt*c(2,.05)); H['brust']=(-2*c(2,.12),-2*c(1,.24),-4*c(1,.04)); H['hals']=(kopf*.6*c(2,.2),0,2*c(1,.1)); H['kopf']=(-kopf*.7*c(2,.26),0,1.5*c(1,.14)); H['s1']=(6*c(2,.22),0,8*c(1,.2)); H['s2']=(8*c(2,.32),0,12*c(1,.32)); H['ohr.L']=(8*c(2,.3),0,0); H['ohr.R']=(8*c(2,.34),0,0)
    return H
def schritt(u,S=.5,hoch=.16,arm=22,waffe=.3,wiege=1.,vor=4,hinkt=0.,steht=.56):
    """Zwei Schritte im Kreis, u 0 bis 1: Fuß setzt mit der Ferse auf, rollt ab, schwingt mit gebeugtem Knie vor. Becken sinkt beim Aufsetzen und legt sich auf das Standbein, Brust und Arme gehen gegenläufig und etwas später."""
    c=lambda n=1,ph=0.: math.cos(2*math.pi*(n*u-ph)); H={}
    for q,p,g in (('L',u%1,1.),('R',(u+.5)%1,1.-hinkt)):
        if p<steht: t=p/steht; y=S*g*(2*t-1); z=0.; r=-14*max(0,1-t*5)+34*max(0,(t-.62)/.38)**1.6
        else: t=(p-steht)/(1-steht); y=S*g*(1-2*weich(t)); z=hoch*g*math.sin(math.pi*min(1,t*1.12))**1.0*(1-.35*t); r=34*(1-weich(t*1.7))-14*weich((t-.55)/.45)
        H['z_fuss.'+q]=(r,0,0,0,y,z+.004*max(r,0)*S)
    H['becken']=(vor*.5,2.6*wiege*c(1,.22),-6*wiege*c(1,0),.045*wiege*c(1,.27),0,-.05-.035*c(2,.06)); H['bauch']=(vor*.4,-1.4*wiege*c(1,.24),4*wiege*c(1,.03)); H['brust']=(vor*.6-1.5*c(2,.15),-1.8*wiege*c(1,.28),7*wiege*c(1,.05)); H['hals']=(-vor*.5+1.5*c(2,.2),0,-2*wiege*c(1,.08)); H['kopf']=(-vor*.5+2*c(2,.26),1.5*wiege*c(1,.34),-3*wiege*c(1,.1))
    H['arm.L']=(arm*c(1,.05),0,0); H['elle.L']=(-arm*.45*(1-c(1,.13)),0,0); H['hand.L']=(-arm*.25*c(1,.2),0,0); H['arm.R']=(-arm*waffe*c(1,.05),0,0); H['elle.R']=(arm*waffe*.35*c(2,.12),0,0); H['hand.R']=(2.5*c(2,.2),0,0); H['schulter.L']=(0,-2*c(2,.1),0); H['schulter.R']=(0,2*c(2,.1),0)
    return H
def weich(x,a=0.,b=1.): x=max(0,min(1,(x-a)/(b-a))) if b!=a else float(x>=a); return x*x*(3-2*x)
def lage(u,P):
    """Weicher Verlauf durch Stützstellen [(u, haltung)], Catmull-Rom über alle Zahlen: Jede Bewegung hat Schwung und schwingt durch."""
    n=len(P); K=sorted({k for _,h in P for k in h})
    def w(i,k,j): v=P[max(0,min(n-1,i))][1].get(k); return (v[j] if j<len(v) else (1. if j==6 else 0.)) if hasattr(v,'__len__') else (0. if v is None else v)
    i=0
    while i<n-2 and u>P[i+1][0]: i+=1
    a,b=P[i][0],P[i+1][0]; t=max(0,min(1,(u-a)/(b-a))); o={}
    def tang(q,k,j):
        if q<=0 or q>=n-1: return 0.
        return (w(q+1,k,j)-w(q-1,k,j))/(P[q+1][0]-P[q-1][0])
    for k in K:
        L=max(len(h.get(k,())) if hasattr(h.get(k),'__len__') else 1 for _,h in P); r=[]
        for j in range(L): p0,p1=w(i,k,j),w(i+1,k,j); m0,m1=tang(i,k,j)*(b-a)*.8,tang(i+1,k,j)*(b-a)*.8; r.append((2*t**3-3*t*t+1)*p0+(t**3-2*t*t+t)*m0+(-2*t**3+3*t*t)*p1+(t**3-t*t)*m1)
        o[k]=r[0] if L==1 and not any(hasattr(h.get(k),'__len__') for _,h in P) else tuple(r)
    return o
def plus(*H):
    o={}
    for h in H:
        for k,v in h.items(): o[k]=tuple((o[k][j] if j<len(o[k]) else 0)+(v[j] if j<len(v) else 0) for j in range(max(len(v),len(o[k])))) if k in o and hasattr(v,'__len__') else v
    return o
def mal(h,f): return {k:tuple(x*f for x in v) if hasattr(v,'__len__') else v for k,v in h.items()}
def welle(u,n=1,ph=0.): return math.sin(2*math.pi*(n*u+ph))
def tier(n,teil,fakt=1.,mat=True):
    """Tier von Quaternius (CC0) aus WERK/tier als glattes Netz ohne sein Skelett, Fuß auf 0, Blick nach -Y."""
    import bmesh
    vor=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=S+f'tier/{n}.glb'); neu=[o for o in bpy.data.objects if o not in vor]; q=next(o for o in neu if o.type=='MESH' and o.name.startswith(teil)); bpy.context.view_layer.update(); g=bpy.context.evaluated_depsgraph_get(); q.data=bpy.data.meshes.new_from_object(q.evaluated_get(g),depsgraph=g)   # so, wie das alte Skelett es hinstellt
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    for m in list(q.modifiers): q.modifiers.remove(m)
    M=q.matrix_world.copy(); q.parent=None; q.matrix_world=Matrix(); q.data.transform(Matrix.Scale(fakt,4)@M); q.vertex_groups.clear(); b=bmesh.new(); b.from_mesh(q.data); bmesh.ops.remove_doubles(b,verts=b.verts,dist=.0015*fakt); b.to_mesh(q.data); b.free(); q.data.polygons.foreach_set('use_smooth',[True]*len(q.data.polygons))
    if q.data.has_custom_normals if hasattr(q.data,'has_custom_normals') else False: bpy.context.view_layer.objects.active=q; q.select_set(True); bpy.ops.mesh.customdata_custom_splitnormals_clear()
    for o in neu:
        if o is not q: bpy.data.objects.remove(o)
    return q
def fell(o,n,lang,m,kinder=20,dick=.004,gruppe=None,rau=.02,klump=.4,zug=(0,0,0),laenge=None,saat=1,normal=.6,kringel=0):
    """Haar auf einem Netz. Vorher `binde`, damit es mitgeht. gruppe: wo es wächst, laenge: wie lang (Punktgruppen)."""
    if m.name not in [x.name for x in o.data.materials if x]: o.data.materials.append(m)
    q=o.modifiers.new('fell','PARTICLE_SYSTEM'); p=o.particle_systems[-1]; p.seed=saat; t=p.settings; t.type='HAIR'; t.count=max(1,int(n)); t.hair_length=lang; t.use_advanced_hair=True; t.normal_factor=normal*.01*lang*4 if False else 0; t.material=[x.name for x in o.data.materials].index(m.name)+1; t.child_type='INTERPOLATED'; t.rendered_child_count=max(1,int(kinder*FELL)); t.root_radius=1; t.tip_radius=.25; t.radius_scale=dick/FELL**.5; t.clump_factor=klump; t.roughness_2=rau; t.roughness_endpoint=rau; t.hair_step=4; t.render_step=3; t.emit_from='FACE'; t.use_even_distribution=True
    t.normal_factor=normal*lang; t.object_align_factor=tuple(x*lang for x in zug); t.factor_random=.12*lang; t.effector_weights.gravity=0
    if kringel: t.kink='CURL'; t.kink_amplitude=kringel; t.kink_frequency=3
    if gruppe: p.vertex_group_density=gruppe
    if laenge: p.vertex_group_length=laenge
    return p
def haar(name,f,rau=.45,misch=.35):
    """Haarfarbe mit Streuung von Strähne zu Strähne."""
    m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; i=N.new('ShaderNodeHairInfo'); r=N.new('ShaderNodeMapRange'); r.inputs[3].default_value=1-misch; r.inputs[4].default_value=1+misch; L.new(i.outputs['Random'],r.inputs[0]); x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[6].default_value=(*f,1); L.new(r.outputs[0],x.inputs[7]); L.new(x.outputs[2],p.inputs['Base Color']); p.inputs['Roughness'].default_value=rau; p.inputs['Specular IOR Level'].default_value=.35; return m
def gruppe(o,name,f):
    """Punktgruppe aus einer Funktion (Ort, Normale) -> 0..1."""
    g=o.vertex_groups.new(name=name)
    for v in o.data.vertices:
        w=f(v.co,v.normal)
        if w>.01: g.add([v.index],min(1,w),'REPLACE')
    return name
