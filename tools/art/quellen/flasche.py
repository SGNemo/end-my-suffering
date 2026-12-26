"""Die Flasche des Geists im Glas: python3 flasche.py <ordner> <assets> [proben]
   p_geist_glas.webp, 6 Felder (3 mal 2), je 1024×928: ganz, erster Sprung, voller Risse, zerbrochen (nur der Fuß steht noch), der Korken, der Hals mit Schulter (abgebrochen). Das Glas lässt in der Mitte durch: Der Geist wird dahinter gezeichnet."""
import bpy,math,random,sys,os
from mathutils import Vector,noise
out,ziel=sys.argv[1:3]; SPP=int(sys.argv[3]) if len(sys.argv)>3 else 60; os.makedirs(out,exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
PROFIL=[(.0,.30),(-.06,.52),(.0,.66),(.05,.71),(.16,.76),(.40,.80),(.75,.815),(1.05,.79),(1.28,.71),(1.44,.58),(1.55,.44),(1.64,.33),(1.76,.27),(1.95,.245),(2.20,.235),(2.42,.235),(2.44,.29),(2.50,.315),(2.57,.31),(2.62,.27)]
def glas(riss):
    """Altes grünes Waldglas: am Rand dick und dunkel, in der Mitte durchsichtig, mit Schlieren, Bläschen und Staub an der Schulter. riss: 0 bis 1."""
    m=bpy.data.materials.new('glas%s'%riss); m.use_nodes=True; m.surface_render_method='BLENDED' if hasattr(m,'surface_render_method') else m.surface_render_method; N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; T=N.new('ShaderNodeTexCoord').outputs['Object']
    def M(op,a,b=None,c=None):
        n=N.new('ShaderNodeMath'); n.operation=op
        for i,v in enumerate((a,b,c)):
            if v is None: continue
            if isinstance(v,(int,float)): n.inputs[i].default_value=v
            else: L.new(v,n.inputs[i])
        return n.outputs[0]
    def rausch(sc,det=5,ro=.6): n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=det; n.inputs['Roughness'].default_value=ro; L.new(T,n.inputs['Vector']); return n.outputs[0]
    lw=N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value=.36; rand=M('POWER',lw.outputs['Facing'],1.5); staub=M('MULTIPLY',M('SUBTRACT',rausch(3.2,8,.72),.50),2.2,None); staub=M('MAXIMUM',staub,0)
    blas=N.new('ShaderNodeTexVoronoi'); blas.inputs['Scale'].default_value=9; L.new(T,blas.inputs['Vector']); bl=M('LESS_THAN',blas.outputs['Distance'],.055)
    al=M('ADD',M('MULTIPLY',rand,.86),M('ADD',.20,M('MULTIPLY',staub,.34))); farbe=N.new('ShaderNodeMix'); farbe.data_type='RGBA'; farbe.inputs[6].default_value=(.030,.16,.085,1); farbe.inputs[7].default_value=(.30,.33,.29,1); L.new(M('MULTIPLY',staub,.7),farbe.inputs[0]); f=farbe.outputs[2]
    if riss:
        # Sprünge wie in echtem Glas: Strahlen vom Einschlag weg, dazwischen einzelne Bögen. Nur vorn, haarfein, nicht wie ein Netz aus Blitzen
        X=N.new('ShaderNodeSeparateXYZ'); L.new(T,X.inputs[0]); wx=M('MULTIPLY',M('SUBTRACT',rausch(2.1,2),.5),.30); wz=M('MULTIPLY',M('SUBTRACT',rausch(2.7,2),.5),.26); k=None
        for (ox,oz),weit,n_ in (((-.24,1.02),1.0,1.15),) if riss<.6 else (((-.24,1.02),2.2,1.35),((.34,.46),1.1,1.2),((.10,1.72),.8,.9)):
            u=M('ADD',M('SUBTRACT',X.outputs[0],ox),wx); v=M('ADD',M('SUBTRACT',X.outputs[2],oz),wz); r=M('SQRT',M('ADD',M('MULTIPLY',u,u),M('MULTIPLY',v,v))); c=N.new('ShaderNodeCombineXYZ'); L.new(M('MULTIPLY',M('ARCTAN2',u,v),n_),c.inputs[0]); L.new(M('MULTIPLY',M('LOGARITHM',M('ADD',r,.05),2.718),.55),c.inputs[1])
            vo=N.new('ShaderNodeTexVoronoi'); vo.voronoi_dimensions='2D'; vo.feature='DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value=1.5; L.new(c.outputs[0],vo.inputs['Vector']); br=M('ADD',.0035,M('DIVIDE',.0035,M('ADD',r,.12))); e=M('MAXIMUM',M('SUBTRACT',1,M('DIVIDE',vo.outputs['Distance'],br)),0); e=M('MAXIMUM',e,M('MULTIPLY',M('LESS_THAN',r,.045),.8)); aus=M('MINIMUM',M('MAXIMUM',M('MULTIPLY',M('SUBTRACT',1,M('DIVIDE',M('ADD',r,M('MULTIPLY',rausch(2.2,2),.6)),weit)),2.2),0),1); e=M('MULTIPLY',e,aus); k=e if k is None else M('MAXIMUM',k,e)
        k=M('MULTIPLY',k,M('LESS_THAN',X.outputs[1],0))
        x=N.new('ShaderNodeMix'); x.data_type='RGBA'; L.new(k,x.inputs[0]); L.new(f,x.inputs[6]); x.inputs[7].default_value=(.80,.98,.90,1); f=x.outputs[2]; al=M('ADD',al,M('MULTIPLY',k,.85)); L.new(M('MULTIPLY',k,.35),p.inputs['Emission Strength']); p.inputs['Emission Color'].default_value=(.75,1,.88,1)
    L.new(f,p.inputs['Base Color']); L.new(M('MINIMUM',M('ADD',al,M('MULTIPLY',bl,.25)),1),p.inputs['Alpha']); L.new(M('ADD',.07,M('MULTIPLY',staub,.5)),p.inputs['Roughness']); p.inputs['IOR'].default_value=1.52; p.inputs['Specular IOR Level'].default_value=.8
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.26; b.inputs['Distance'].default_value=.05; L.new(rausch(1.9,3,.5),b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); return m
def flasche(riss,ab=None,unter=True):
    """ab(w): Höhe der Bruchkante beim Winkel w, unter: der Teil darunter bleibt."""
    P=[Vector((r,0,z)) for z,r in PROFIL]; Q=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
        for k in range(8): t=k/8; Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    Q.append(P[-1]); n=192 if ab is None else 480; V=[]; F=[]; N_=len(Q)
    def teil(j,i):
        # Bruchkante: Jede Spalte wird genau bis zur Kante gestreckt, so bleibt sie scharf statt stufig
        if ab is None: return Q[i]
        h=ab(j/n*math.tau); k=next(a for a in range(12,N_-1) if Q[a].z<=h<=Q[a+1].z); c=k+(h-Q[k].z)/max(1e-6,Q[k+1].z-Q[k].z); u=c*i/(N_-1) if unter else c+(N_-1-c)*i/(N_-1); a=min(N_-2,int(u)); return Q[a].lerp(Q[a+1],u-a)
    for i in range(N_):
        for j in range(n): q=teil(j,i); w=j/n*math.tau; e=1+.022*noise.noise((math.cos(w)*.9,math.sin(w)*.9,q.z*.8)); V.append((q.x*e*math.cos(w)+.03*math.sin(q.z*1.1),q.x*e*math.sin(w),q.z))
    for i in range(len(Q)-1):
        for j in range(n):
            F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    e=bpy.data.meshes.new('f'); e.from_pydata(V,[],F); e.materials.append(glas(riss)); e.polygons.foreach_set('use_smooth',[True]*len(F)); o=bpy.data.objects.new('f',e); S.collection.objects.link(o); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.034; s.offset=-1; return [o]
def zacken(saat,mitte,hub):
    R=random.Random(saat); W=[]; w=0
    while w<math.tau-.15: W.append((w,mitte+R.uniform(-hub,hub)*(1 if len(W)%2 else -.8))); w+=R.uniform(.16,.55)
    W.append((math.tau,W[0][1]))
    def h(w):
        for (a,x),(b,y) in zip(W,W[1:]):
            if a<=w<=b: return x+(y-x)*(w-a)/(b-a)
        return mitte
    return h
def korken():
    m=bpy.data.materials.new('kork'); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; p.inputs['Roughness'].default_value=.95; t=N.new('ShaderNodeTexCoord'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=11; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.75; L.new(t.outputs['Object'],n.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.36; r.color_ramp.elements[0].color=(.035,.018,.008,1); r.color_ramp.elements[1].position=.62; r.color_ramp.elements[1].color=(.36,.21,.10,1); L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],p.inputs['Base Color']); b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.8; b.inputs['Distance'].default_value=.05; L.new(n.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal'])
    w=bpy.data.materials.new('siegel'); w.use_nodes=True; q=w.node_tree.nodes['Principled BSDF']; q.inputs['Base Color'].default_value=(.10,.012,.05,1); q.inputs['Roughness'].default_value=.38; q.inputs['Coat Weight'].default_value=.4
    n_=64; V=[]; F=[]; PR=[(-.42,.0),(-.42,.20),(-.40,.215),(.10,.235),(.12,.29),(.20,.305),(.29,.27),(.32,.0)]; M=[]
    for i,(z,r_) in enumerate(PR):
        for j in range(n_): a=j/n_*math.tau; tropf=(.16*max(0,noise.noise((math.cos(a)*2.3,math.sin(a)*2.3,4)))**.8 if i==4 else 0); V.append((r_*math.cos(a)*(1+.03*noise.noise((math.cos(a)*3,math.sin(a)*3,z*5))),r_*math.sin(a),z-tropf))
    for i in range(len(PR)-1): F+=[(i*n_+j,i*n_+(j+1)%n_,(i+1)*n_+(j+1)%n_,(i+1)*n_+j) for j in range(n_)]; M+=[1 if i>=3 else 0]*n_
    e=bpy.data.meshes.new('k'); e.from_pydata(V,[],F); e.materials.append(m); e.materials.append(w); e.polygons.foreach_set('material_index',M); e.polygons.foreach_set('use_smooth',[True]*len(F)); o=bpy.data.objects.new('k',e); S.collection.objects.link(o); o.location=(0,0,1.32); o.scale=(1.9,)*3; return [o]
def licht(ort,farbe,watt,gr,auf=(0,0,1.3)):
    l=bpy.data.lights.new('l','AREA'); l.color=farbe; l.energy=watt; l.size=gr[0]; l.shape='RECTANGLE'; l.size_y=gr[1]; o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=ort; o.rotation_euler=(Vector(auf)-Vector(ort)).to_track_quat('-Z','Y').to_euler()
licht((-3.2,-2.2,3.4),(.86,.90,1),170,(.7,3.2)); licht((3.4,-.6,2.0),(.62,.46,1),120,(.35,3.4)); licht((0,3.6,2.6),(.60,.95,.78),210,(3.5,3)); licht((-1,-5,.2),(.8,.8,1),16,(3,1))
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.13,.16,1); w.node_tree.nodes['Background'].inputs[1].default_value=.5
c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=3.24; k=bpy.data.objects.new('c',c); S.collection.objects.link(k); k.location=(0,-9,2.55); k.rotation_euler=(Vector((0,0,1.30))-Vector(k.location)).to_track_quat('-Z','Y').to_euler(); S.camera=k
S.render.engine='CYCLES'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.cycles.transparent_max_bounces=16; S.render.film_transparent=True; S.render.resolution_x=1024; S.render.resolution_y=928; S.render.image_settings.color_mode='RGBA'; S.view_settings.view_transform='Standard'
nur=os.environ.get('NUR'); BAU=[lambda:flasche(0),lambda:flasche(.4),lambda:flasche(1),lambda:flasche(1,zacken(5,.62,.30)),korken,lambda:flasche(1,zacken(9,1.34,.16),False)]
for i,f in enumerate(BAU):
    if nur and str(i) not in nur.split(','): continue
    O=f(); S.render.filepath=f'{out}/g{i}.png'; bpy.ops.render.render(write_still=True); [bpy.data.objects.remove(o) for o in O]
from PIL import Image
if all(os.path.exists(f'{out}/g{i}.png') for i in range(6)):
    B=Image.new('RGBA',(3072,1856))
    for i in range(6): B.paste(Image.open(f'{out}/g{i}.png'),(i%3*1024,i//3*928))
    B.save(f'{ziel}/p_geist_glas.webp',quality=86,method=6,alpha_quality=90)
