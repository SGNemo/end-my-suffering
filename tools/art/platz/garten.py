"""Bausteine für den Rosengarten: Rosen Blatt für Blatt, Schmiedeeisen, Fell, Schneestoff und Schneedecke."""
from licht4 import *; from bau import *
from scipy import ndimage as nd
import time; _T=[time.time()]
def uhr(n): print("ZEIT",n,round(time.time()-_T[0],1),flush=True); _T[0]=time.time()
def schneestoff(name,hell=1.):
    """Gefrorener Schnee: Farbe nur in großen weichen Flecken, das Korn kommt vom Relief."""
    m=rauh(glatt(name,(.50*hell,.60*hell,.71*hell),.78,0,.18,(.35,.6,1)),26,.030,.75); N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']
    g=N.new('ShaderNodeNewGeometry'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=60; n.inputs['Detail'].default_value=3; L.new(g.outputs['Position'],n.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.40; r.color_ramp.elements[0].color=(.92,)*3+(1,); r.color_ramp.elements[1].position=.66; r.color_ramp.elements[1].color=(.62,)*3+(1,); L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],p.inputs['Roughness']); return m
def schneedecke(s,m,dick=.30,feld=(-17.5,17.5,3.,21.),st=.055,ohne_=()):
    """Ein Bild senkrecht von oben sagt, was frei und flach genug liegt: Das trägt Schnee. ohne_ sind die Stoffe, auf denen keiner liegen bleibt."""
    X=np.arange(feld[0],feld[1],st); Y=np.arange(feld[2],feld[3],st); w,h=len(X),len(Y); k=bpy.data.cameras.new('oben'); k.type='ORTHO'; k.ortho_scale=max(w,h)*st; k.clip_end=60; o=bpy.data.objects.new('oben',k); s.collection.objects.link(o); o.location=(feld[0]+(w-1)*st/2,feld[2]+(h-1)*st/2,30); alt=s.camera; s.camera=o; vl=s.view_layers[0]; r=s.render; i_=r.image_settings; c=s.cycles; merk=(r.resolution_x,r.resolution_y,c.samples,c.use_denoising,c.max_bounces,c.pixel_filter_type)
    for q in bpy.data.materials: q.pass_index=7 if q.name.split('.')[0] in ohne_ else 1
    r.resolution_x,r.resolution_y,c.samples,c.use_denoising,c.max_bounces,c.pixel_filter_type=w,h,1,False,0,'BOX'; vl.use_pass_position=vl.use_pass_normal=vl.use_pass_material_index=True; i_.media_type='MULTI_LAYER_IMAGE'; i_.file_format='OPEN_EXR_MULTILAYER'; r.filepath=S+'aus/_oben.exr'; bpy.ops.render.render(write_still=True)
    import OpenEXR; ch={}
    for q in OpenEXR.File(S+'aus/_oben.exr').parts: v=[np.nan_to_num(np.float32(y.pixels)) for y in q.channels.values()]; ch[q.name() or 'rgb']=v[0] if len(v)==1 else np.dstack(v)
    bild=lambda e:next(v for n,v in ch.items() if e in n)[::-1]
    P=bild('Position'); Z=np.where(np.abs(P).sum(-1)>0,P[...,2],-9.).astype(np.float32); N=np.abs(bild('Normal')[...,2]); mi=bild('Material Index'); mi=mi if mi.ndim==2 else mi[...,0]; FR=mi==1
    vl.use_pass_position=vl.use_pass_normal=vl.use_pass_material_index=False; i_.media_type='IMAGE'; i_.file_format='OPEN_EXR'; s.camera=alt; r.resolution_x,r.resolution_y,c.samples,c.use_denoising,c.max_bounces,c.pixel_filter_type=merk; bpy.data.objects.remove(o)
    Zm=nd.median_filter(Z,3); tr=FR&(N>.34); gx=np.abs(np.diff(Zm,axis=1,prepend=Zm[:,:1])); gy=np.abs(np.diff(Zm,axis=0,prepend=Zm[:1])); tr&=(np.maximum(gx,gy)<.17); tr=nd.binary_opening(tr,iterations=1); lb,n=nd.label(tr); gr=nd.sum(tr,lb,range(n+1)); tr&=gr[lb]>26
    ab=nd.distance_transform_edt(tr)*st; ru=nd.zoom(np.random.default_rng(5).random((40,70)),(len(Y)/40,len(X)/70),order=3)[:len(Y),:len(X)]; d=dick*(1-np.exp(-ab/.13))*(.55+.75*ru); O=nd.gaussian_filter(np.where(tr,Zm,0),1.1)/np.maximum(nd.gaussian_filter(tr.astype(np.float32),1.1),1e-3); oben=np.where(tr,.45*Zm+.55*O+d,Zm)
    r1=nd.binary_dilation(tr,iterations=1); ra=nd.binary_dilation(tr,iterations=2); idx=-np.ones(tr.shape,int); idx[ra]=np.arange(ra.sum()); nah=nd.distance_transform_edt(~tr,return_distances=False,return_indices=True); unten=oben[nah[0],nah[1]]-np.where(r1,.03,.30)
    V=[(float(X[i]),float(Y[j]),float(oben[j,i] if tr[j,i] else unten[j,i])) for j,i in zip(*np.nonzero(ra))]; F=[]
    for j,i in zip(*np.nonzero(ra[:-1,:-1]&ra[1:,:-1]&ra[:-1,1:]&ra[1:,1:])):
        e=[(j,i),(j,i+1),(j+1,i+1),(j+1,i)]; z=[V[idx[a]][2] for a in e]
        if max(z)-min(z)<.75: F.append(tuple(int(idx[a]) for a in e))
    print('SCHNEE',len(V),flush=True); return netz('decke',V,F,m,True)
_R={}
def rosennetz(m,seed,auf=1.):
    """Eine Blüte, Halbmesser 1: innen eng gedreht, außen weit offen mit umgeschlagenem Rand."""
    k=(m.name,seed,auf)
    if k in _R: return _R[k]
    R=random.Random(seed); V=[];F=[];n=7
    ringe=((.16,3,1.42,.02),(.27,3,1.38,.06),(.40,4,1.25,.12),(.56,5,1.05,.26*auf),(.74,5,.80,.50*auf),(.92,6,.50,.82*auf))
    for ri,(r,z,h,o) in enumerate(ringe):
        for b in range(z):
            a0=b*6.2832/z+ri*.7+R.gauss(0,.10); w=6.2832/z*.74; hh=h*(1+R.gauss(0,.05)); k0=len(V); oo=o*(1+R.gauss(0,.15))
            for j in range(n):
                v=j/(n-1)
                for i in range(n):
                    u=i/(n-1)*2-1; rand=1-.24*abs(u)**2.6; a=a0+u*w*(.45+.55*math.sin(min(1,v*1.25)*1.57)); rr=r*(.35+.65*math.sin(v*1.75))+oo*v**2.6*.62+.05*u*(1 if ri<4 else .3); zz=hh*v*rand-(oo*.44)*max(0,v-.72)**1.4*2.2; V.append((rr*math.cos(a),rr*math.sin(a),zz-.35))
            F+=[(k0+j*n+i,k0+j*n+i+1,k0+(j+1)*n+i+1,k0+(j+1)*n+i) for j in range(n-1) for i in range(n-1)]
    e=bpy.data.meshes.new('rose'); e.from_pydata(V,[],F); e.materials.append(m); e.polygons.foreach_set('use_smooth',[True]*len(F)); _R[k]=e; return e
def rose(p,r,m,R,zur=None,auf=None):
    """Blüte an p, schaut zur Kamera und etwas nach oben."""
    e=rosennetz(m,R.randrange(6),R.choice((.55,.9,1.15)) if auf is None else auf); o=bpy.data.objects.new('rose',e); bpy.context.scene.collection.objects.link(o); d=Vector(zur or (R.gauss(0,.45),-.8+R.gauss(0,.25),.75+R.gauss(0,.25))).normalized()
    o.matrix_world=Matrix.Translation(p)@d.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Rotation(R.random()*6.28,4,'Z')@Matrix.Scale(r,4); return o
def rosenstoff(name,f,g):
    """Blütenblatt: samtig, das Licht scheint etwas hindurch, tief innen dunkler."""
    m=glatt(name,f,.62,0,.25,(1,.3,.25)); N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; t=N.new('ShaderNodeTexCoord'); s=N.new('ShaderNodeSeparateXYZ'); L.new(t.outputs['Object'],s.inputs[0]); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.0; r.color_ramp.elements[0].color=(*g,1); r.color_ramp.elements[1].position=.95; r.color_ramp.elements[1].color=(*f,1); L.new(s.outputs['Z'],r.inputs[0]); L.new(r.outputs[0],p.inputs['Base Color']); return m
def busch(x,y,z,r,h,zahl,bl,laub,schnee,holz,R,gr=(.13,.20)):
    """Rosenbusch: gebogene Triebe mit Dornen, dichtes dunkles Laub mit Schneehäubchen, Blüten an den Enden."""
    P=[];S=[]
    for i in range(int(zahl*2.2)):
        a=R.random()*6.2832; w=R.uniform(.2,1)**.6; e=Vector((x+r*w*math.cos(a),y+r*.75*w*math.sin(a),z+h*(1.08-.62*w*w)*R.uniform(.72,1.08))); b=Vector((x+.12*r*math.cos(a),y+.12*r*math.sin(a),z)); m=b.lerp(e,.5)+Vector((0,0,h*.22)); Q=[b*(1-t)**2+m*2*t*(1-t)+e*t*t for t in [k/9 for k in range(10)]]
        rohr([tuple(q) for q in Q],[.030*(1-.75*k/9) for k in range(10)],holz,1)
        for k in range(3,10):
            for _ in range(5): q=Q[k]+Vector((R.gauss(0,.15),R.gauss(0,.13),R.gauss(0,.11))); no=(R.gauss(0,.4),-.45+R.gauss(0,.35),.9); P.append((q,no)); 
            if R.random()<.55: S.append((Q[k]+Vector((R.gauss(0,.14),R.gauss(0,.12),.10)),(R.gauss(0,.2),-.2,1)))
        if i<zahl and e.y<y+.35*r: rose(e+Vector((0,-.10,.06)),R.uniform(*gr),bl,R)
    blaetter(P,laub,R,(.13,.24)); blaetter(S,schnee,R,(.10,.20))
def spitze(x,y,z,m,k=1.):
    walze(x,y,z,.055*k,.05*k,m,8); walze(x,y,z+.05*k,.052*k,.20*k,m,4,.002)
def gitter(l,h,m,R,bogen=.18,fein=.20,hang=0.):
    """Schmiedeeisernes Gitter am Nullpunkt entlang x: Stäbe mit Spitzen, Ringband unter dem oberen Holm. bogen wölbt es, hang lässt es durchhängen."""
    n=max(3,int(l/fein)); ob=lambda x:h+bogen*math.sin(x/l*3.14159)-hang*math.sin(x/l*3.14159)
    for i in range(n+1): x=l*i/n; k=R.gauss(0,.008); rohr([(x,k,0),(x+k,0,ob(x)*.5),(x,0,ob(x)+.10)],.019,m,1); spitze(x,0,ob(x)+.10,m)
    for dz in (0,-.24): rohr([(l*i/16,0,ob(l*i/16)+dz) for i in range(17)],.027,m,2)
    rohr([(0,0,.14),(l,0,.14)],.027,m,2)
    for i in range(n): x=l*(i+.5)/n; z=ob(x)-.12; rohr([(x+.085*math.cos(a*.6283),0,z+.085*math.sin(a*.6283)) for a in range(10)],.012,m,1,True)
def baer(m,mn,schnee,R):
    """Bärenhaut über einem Zaun am Nullpunkt: Rücken liegt auf dem Holm (z=0), Läufe und Kopf hängen."""
    T=[([(-1.25,-.05,-.42),(-1.05,-.02,-.14),(-.55,0,.06),(.0,0,.03),(.55,0,.10),(.95,-.04,.02),(1.15,-.10,-.10)],[.16,.27,.27,.25,.29,.25,.20]),([(1.10,-.08,-.06),(1.34,-.20,-.24),(1.44,-.27,-.42)],[.21,.215,.19]),([(1.44,-.27,-.42),(1.50,-.32,-.62),(1.53,-.34,-.76)],[.17,.115,.085])]
    for sy in (-1,1): # Flanken: die leere Haut hängt schlaff über beide Seiten
        for k in range(9): x=-1.0+k*.24; T.append(([(x,.14*sy,.02),(x-.02,.27*sy,-.26),(x-.03+.03*math.sin(k*2.1),.27*sy,-.50-.10*math.sin(k*1.7)-.14*abs(k-4)/4)],[.19,.12,.055]))
    for sx,dx in ((-.98,-.16),(.74,.10)):
        for sy in (-1,1): T.append(([(sx,.20*sy,-.2),(sx+dx*.4,.31*sy,-.62),(sx+dx,.31*sy,-1.02),(sx+dx*1.35,.33*sy,-1.36)],[.20,.16,.12,.135]))
    vor=set(bpy.data.objects)
    for P,r in T:
        for i in range(len(P)-1):
            for k in range(7): t=k/6; p=Vector(P[i]).lerp(Vector(P[i+1]),t); kugel(p.x,p.y,p.z,r[i]*(1-t)+r[i+1]*t,m,1,12)
    for sx,sy in ((1.24,-.33),(1.46,-.08)): kugel(sx,sy,-.10,.085,m,1,10)
    for o in bpy.context.selected_objects: o.select_set(False)
    neu_=[o for o in bpy.data.objects if o not in vor]
    for o in neu_: o.data=o.data.copy(); o.select_set(True)
    bpy.context.view_layer.objects.active=neu_[0]; bpy.ops.object.join(); o=bpy.context.object; o.name='fell'; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.045; g=o.modifiers.new('g','SMOOTH'); g.iterations=5; bpy.ops.object.modifier_apply(modifier='r'); bpy.ops.object.modifier_apply(modifier='g'); e=o.data; e.materials.clear(); e.materials.append(m)
    V=[];F=[]; Q=list(e.polygons)
    for _ in range(46000):
        q=R.choice(Q); no=q.normal; p=q.center+Vector((R.gauss(0,.022),R.gauss(0,.022),R.gauss(0,.022))); d=(no*.55+Vector((-.35*max(0,p.x*0+.6),0,-.75))+Vector((R.gauss(0,.2),R.gauss(0,.2),R.gauss(0,.2)))).normalized(); w=no.cross(d); w=w.normalized()*.010 if w.length>.01 else Vector((.01,0,0)); L=R.uniform(.07,.17)*(.45 if p.x>1.3 else 1); k=len(V); V+=[tuple(p-w),tuple(p+w),tuple(p+d*L*.6+no*.02+w*.5),tuple(p+d*L)]; F+=[(k,k+1,k+2),(k,k+2,k+3)]
    blaetter([(q.center+Vector((0,0,.09)),(0,-.2,1)) for q in R.sample([q for q in Q if q.normal.z>.55],420)],schnee,R,(.05,.13),False)
    a=netz('fell',V,F,m); a.data.attributes.new('zufall','FLOAT','POINT').data.foreach_set('value',[z for _ in range(len(V)//4) for z in (R.random(),)*4])
    kugel(1.535,-.40,-.80,.050,mn,1,10); kugel(1.37,-.44,-.44,.022,mn,1,8); kugel(1.60,-.40,-.44,.022,mn,1,8)
    for sx,dx in ((-.98,-.16),(.74,.10)):
        for sy in (-1,1):
            for c in range(4): x=sx+dx*1.35+(c-1.5)*.07; rohr([(x,.33*sy-.08,-1.44),(x+.01,.33*sy-.13,-1.52),(x+.02,.33*sy-.11,-1.61)],[.020,.015,.003],mn,1)
