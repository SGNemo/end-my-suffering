"""Menschen aus den freien Daten von MakeHuman (CC0, npm-Paket ara3d-data, liegt in WERK/mensch): Körper aus Reglern, echte Haut, Kleidung und Schuhe, einfaches Skelett mit hängenden Armen."""
from basis import *
import gzip,json,struct
P=S+'mensch/'; TY=dict(Uint32Array='<u4',Uint16Array='<u2',Uint8Array='u1',Float32Array='<f4'); _P={}
def pack(p):
    if p not in _P: d=gzip.decompress(open(P+p,'rb').read()); n=struct.unpack('<I',d[4:8])[0]; h=json.loads(d[8:8+n]); _P[p]=(h['meta'],{a['name']:np.frombuffer(d,TY[a['type']],a['length'],8+n+a['offset']) for a in h['arrays']})
    return _P[p]
_K=None
def katalog(art,i):
    global _K; _K=_K or json.load(open(P+'catalog.json')); return next(x for x in _K[art] if x['id']==i)
def knochen(n,eltern):
    s=n[-2:] if n[-2:] in('.L','.R') else ''; k=n[:-2] if s else n
    if k.startswith('spine05') or k in('root','pelvis'): return 'becken'
    if k in('spine04','spine03'): return 'bauch'
    if k in('spine02','spine01','breast'): return 'brust'
    if k.startswith('neck'): return 'hals'
    if k.startswith(('clavicle','shoulder')): return 'schulter'+s
    if k.startswith('upperarm'): return 'arm'+s
    if k.startswith('lowerarm'): return 'elle'+s
    if k.startswith(('wrist','metacarpal')): return 'hand'+s
    if k.startswith('finger1'): return ('daumen' if k.endswith('-1') else 'daumen2')+s
    if k.startswith('finger'): return 'finger'+k[-1]+s
    if k.startswith('upperleg'): return 'schenkel'+s
    if k.startswith('lowerleg'): return 'bein'+s
    if k.startswith('foot'): return 'fuss'+s
    if k.startswith('toe'): return 'zehen'+s
    while n: 
        if n=='jaw': return 'kiefer'
        n=eltern.get(n)
    return 'kopf'
class Mensch:
    """regler: {ziel: stärke}, macro z. B. 'male-old-averagemuscle-maxweight'. hoehe in Spieleinheiten."""
    def __init__(s,regler,macro={'male-young-averagemuscle-averageweight':1},rasse='caucasian',hoehe=3.,haut='middleage_caucasian_male',ton=(1,1,1),hell=1.,sat=1.,rau=.5,beule=.25,augen='brown',spreiz=4,schmutz=.5,extra=None,form=None):
        m,A=pack('base.pack'); X=A['positions'].reshape(-1,3).astype(float).copy(); t,D=pack('targets.pack'); Z=dict(regler)
        for k,v in macro.items(): a='-'.join(k.split('-')[:2]); Z['macrodetails/universal-'+k]=v; Z[f'macrodetails/{rasse}-{a}']=Z.get(f'macrodetails/{rasse}-{a}',0)+v
        for k,v in Z.items():
            if k not in t['targets']:
                if k+'-L' in Z: pass
                raise KeyError(k)
            o,c,q=t['targets'][k]; i=np.cumsum(D['idx'][o:o+c].astype(np.int64)); 
            for j,x in enumerate('xyz'): X[i,j]+=v*q*(np.cumsum(D[x+'lo'][o:o+c].astype(np.int64)|(D[x+'hi'][o:o+c].astype(np.int64)<<8))&65535).astype(np.uint16).astype(np.int16)
        V=np.stack([X[:,0],-X[:,2],X[:,1]],1); n=len(V); eltern={b['name']:b['parent'] for b in m['bones']}; J={k:V[v].mean(0) for k,v in m['joints'].items()}
        N=[b['name'] for b in m['bones']]; g=[knochen(k,eltern) for k in N]; s.N=sorted(set(g),key=g.index); W=np.zeros((n,len(s.N))); r=np.repeat(np.arange(n),np.diff(A['wOff'])); np.add.at(W,(r,np.array([s.N.index(k) for k in g])[A['wBone']]),A['wVal']); W/=np.maximum(W.sum(1,keepdims=True),1e-6)
        if form: V=form(V,{k:W[:,s.N.index(k)] for k in s.N},J)   # eigene Körperform: Punkte in Dezimetern (x zur Seite, -y vorn, z hoch), Gewichte je Knochen, Gelenke
        h=lambda k:J[k+'____head']; e=lambda k:J[k+'____tail']; fuss=np.array([0,0,V[:13380,2].min()]); s.k=k=hoehe/(V[:13380,2].max()-fuss[2])
        K={'becken':(h('spine05')*.5+(h('upperleg01.L')+h('upperleg01.R'))*.25,h('spine04'),None),'bauch':(h('spine04'),h('spine02'),'becken'),'brust':(h('spine02'),h('neck01'),'bauch'),'hals':(h('neck01'),h('head'),'brust'),'kopf':(h('head'),e('head'),'hals'),'kiefer':(h('jaw'),e('jaw'),'kopf')}
        for q in '.L','.R':
            K.update({'schulter'+q:(h('clavicle'+q),h('upperarm01'+q),'brust'),'arm'+q:(h('upperarm01'+q),h('lowerarm01'+q),'schulter'+q),'elle'+q:(h('lowerarm01'+q),h('wrist'+q),'arm'+q),'hand'+q:(h('wrist'+q),h('finger3-1'+q),'elle'+q),'finger1'+q:(h('finger3-1'+q),h('finger3-2'+q),'hand'+q),'finger2'+q:(h('finger3-2'+q),h('finger3-3'+q),'finger1'+q),'finger3'+q:(h('finger3-3'+q),e('finger3-3'+q),'finger2'+q),'daumen'+q:(h('finger1-1'+q),h('finger1-2'+q),'hand'+q),'daumen2'+q:(h('finger1-2'+q),e('finger1-3'+q),'daumen'+q),
             'schenkel'+q:(h('upperleg01'+q),h('lowerleg01'+q),'becken'),'bein'+q:(h('lowerleg01'+q),h('foot'+q),'schenkel'+q),'fuss'+q:(h('foot'+q),h('toe2-1'+q),'bein'+q),'zehen'+q:(h('toe2-1'+q),e('toe2-2'+q) if 'toe2-2'+q+'____tail' in J else h('toe2-1'+q)+[0,-.2,0],'fuss'+q)})
        # Arme gerade nach unten hängen: neue Ruhelage, Netz und Kleidung gehen mit
        T={n_:np.eye(4) for n_ in s.N}
        def kipp(kn,ab,p,a,b):
            a,b=V3(a).normalized(),V3(b).normalized(); R=np.array(a.rotation_difference(b).to_matrix()); M=np.eye(4); M[:3,:3]=R; M[:3,3]=p-R@p
            for x in ab: T[x]=M@T[x]
        s.kinder=lambda x:[x]+[z for y,(_,_,p) in K.items() if p==x for z in s.kinder(y)]
        for q,x in (('.L',1),('.R',-1)):
            ab=s.kinder('arm'+q); a=K['arm'+q]; kipp('arm'+q,ab,a[0],a[1]-a[0],(x*math.sin(math.radians(spreiz)),0,-1)); E=(T['elle'+q]@[*K['elle'+q][0],1])[:3]; H=(T['elle'+q]@[*K['elle'+q][1],1])[:3]; kipp('elle'+q,s.kinder('elle'+q),E,H-E,(x*.02,-.06,-1)); H=(T['hand'+q]@[*K['hand'+q][0],1])[:3]; F=(T['hand'+q]@[*K['hand'+q][1],1])[:3]; kipp('hand'+q,s.kinder('hand'+q),H,F-H,(0,-.04,-1))
        s.TT=np.stack([T[x] for x in s.N]); s.W=W; s.V=V; s.fuss=fuss; s.A=A; s.weg=np.zeros(n,bool)
        for x,(a,b,p) in K.items(): K[x]=(tuple(((T[x]@[*a,1])[:3]-fuss)*k),tuple(((T[x]@[*b,1])[:3]-fuss)*k),p)
        if extra: K.update(extra(K))
        s.sk=Skelett('mensch',K,{'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R')}); s.K=K; s.teile=[]
        c=katalog('skins',haut)['material']['diffuse']; m=s.haut=s.stoff('haut','textures/'+c,None,rau,ton,hell,sat); p_=m.node_tree.nodes['Principled BSDF']; p_.inputs['Subsurface Weight'].default_value=.6; p_.inputs['Subsurface Scale'].default_value=.03*hoehe/3; p_.inputs['Subsurface Radius'].default_value=(1,.35,.2)
        N_=m.node_tree.nodes; L=m.node_tree.links; no=N_.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=9; no.inputs['Detail'].default_value=9; no.inputs['Roughness'].default_value=.65; tc=N_.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'],no.inputs[0]); b=N_.new('ShaderNodeBump'); b.inputs['Strength'].default_value=beule; b.inputs['Distance'].default_value=.06; L.new(no.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p_.inputs['Normal'])
        d=N_.new('ShaderNodeTexNoise'); d.inputs['Scale'].default_value=2.2; d.inputs['Detail'].default_value=8; d.inputs['Roughness'].default_value=.7; L.new(tc.outputs['Object'],d.inputs[0]); r=N_.new('ShaderNodeMapRange'); r.inputs[1].default_value=.42; r.inputs[2].default_value=.72; r.inputs[3].default_value=1; r.inputs[4].default_value=1-schmutz; L.new(d.outputs[0],r.inputs[0]); von=p_.inputs['Base Color'].links[0].from_socket; y=N_.new('ShaderNodeMix'); y.data_type='RGBA'; y.blend_type='MULTIPLY'; y.inputs[0].default_value=1; L.new(von,y.inputs[6]); L.new(r.outputs[0],y.inputs[7]); L.new(y.outputs[2],p_.inputs['Base Color'])   # Dreck in Flecken
        mb=katalog('eyes',augen)['material']; eb=s.stoff('auge','textures/'+mb['diffuse'],None,.06); s.proxy(pack(_K['eyeMesh'] if _K else 'proxies/eyes_high-poly.pack'),eb,False)
        za=katalog('teeth','teeth_base'); s.proxy(pack(za['file']),s.stoff('zahn','textures/'+za['material']['diffuse'],None,.35,(.85,.72,.45)),False)
    def stoff(s,name,farbe,normal=None,rau=.7,ton=(1,1,1),hell=1.,sat=1.,alpha=False):
        m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; t=N.new('ShaderNodeTexImage'); t.image=bild(P+farbe); h=N.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=sat; h.inputs['Value'].default_value=hell; L.new(t.outputs[0],h.inputs['Color']); x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[7].default_value=(*ton,1); L.new(h.outputs[0],x.inputs[6]); L.new(x.outputs[2],p.inputs['Base Color']); p.inputs['Roughness'].default_value=rau
        if alpha: L.new(t.outputs[1],p.inputs['Alpha'])
        if normal: q=N.new('ShaderNodeTexImage'); q.image=bild(P+normal,False); w=N.new('ShaderNodeNormalMap'); L.new(q.outputs[0],w.inputs['Color']); L.new(w.outputs[0],p.inputs['Normal'])
        return m
    def mach(s,name,V,W,sizes,faces,fuv,uv,m,sub=1):
        H=np.concatenate([V,np.ones((len(V),1))],1); V=np.einsum('ij,jkl,il->ik',W,s.TT,H)[:,:3]; V=(V-s.fuss)*s.k; me=bpy.data.meshes.new(name); sizes=np.asarray(sizes).astype(int); st=np.concatenate([[0],np.cumsum(sizes)[:-1]]).astype(int); me.from_pydata(V.tolist(),[],[faces[a:a+c].tolist() for a,c in zip(st,sizes)]); u=me.uv_layers.new(name='UV'); u.data.foreach_set('uv',uv.reshape(-1,2)[fuv].ravel().astype(np.float32)); me.materials.append(m); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
        for j,k in enumerate(s.N):
            i=np.nonzero(W[:,j]>.003)[0]
            if len(i):
                g=o.vertex_groups.new(name=k)
                for a in i: g.add([int(a)],float(W[a,j]),'REPLACE')
        o.parent=s.sk.o; q=o.modifiers.new('knochen','ARMATURE'); q.object=s.sk.o; q.use_deform_preserve_volume=True
        if sub: w=o.modifiers.new('sub','SUBSURF'); w.levels=w.render_levels=sub
        s.teile.append(o); return o
    def proxy(s,p,m,weg=True,sub=1,dick=0.):
        q,A=p; R=A['refs'].reshape(-1,3); w=A['weights'].reshape(-1,3); sc=np.ones(3)
        if q.get('scale'):
            for j,a in enumerate(q['scale']): sc[j]=abs((s.V[a[0]]-s.V[a[1]])[[0,2,1][j]])/a[2]
        of=A['offsets'].reshape(-1,3)*sc; of=np.stack([of[:,0],-of[:,2],of[:,1]],1); V=(s.V[R]*w[...,None]).sum(1)+of; W=(s.W[R]*np.abs(w)[...,None]).sum(1); W/=W.sum(1,keepdims=True)
        if weg and 'deleteVerts' in A and len(A['deleteVerts']): s.weg[A['deleteVerts']]=True
        o=s.mach(q.get('id',q['kind']) if 'kind' in q else 'teil',V,W,A['faceSizes'],A['faceVerts'],A['faceUVs'],A['uvs'],m,sub)
        if dick: f=o.modifiers.new('dick','SOLIDIFY'); f.thickness=dick; f.offset=1
        return o
    def zieh(s,art,i,ton=(1,1,1),hell=1.,sat=1.,rau=.85,dick=0.,m=None,weg=True):
        k=katalog(art,i); t=k['material']; 
        if m is None: m=s.stoff(i,'textures/'+t['diffuse'],'textures/'+t['normal'] if t.get('normal') else None,rau,ton,hell,sat,t.get('alpha')!='opaque')
        return s.proxy(pack(k['file']),m,weg,1,dick)
    def koerper(s,sub=1):
        """Zuletzt aufrufen: Haut ohne die Stellen, die unter Kleidung liegen."""
        F=s.A['faceVerts'].reshape(-1,4); U=s.A['faceUVs'].reshape(-1,4); b=~s.weg[F].all(1); F,U=F[b],U[b]; n=13380; V=s.V[:n]; m=(F<n).all(1); F,U=F[m],U[m]; return s.mach('koerper',V,s.W[:n],np.full(len(F),4),F.ravel(),U.ravel(),s.A['uvs'],s.haut,sub)
    def faust(s,q,k=1.,daumen=1.):
        """Hand schließen, 0 offen bis 1 Faust."""
        x=-1 if q=='R' else 1; return {f'finger1.{q}':(0,x*62*k,0),f'finger2.{q}':(0,x*88*k,0),f'finger3.{q}':(0,x*60*k,0),f'daumen.{q}':(-10*daumen*k,x*30*daumen*k,x*20*daumen*k),f'daumen2.{q}':(0,x*42*daumen*k,0)}
    def griff(s,q):
        """Mitte der geschlossenen Hand in der Ruhelage; ein Stab dort zeigt nach vorn (-Y)."""
        a,b=(V3(x) for x in s.K['finger1.'+q][:2]); h=V3(s.K['hand.'+q][0]); x=1 if q=='R' else -1; return a.lerp(h,.18)+V3((x*(a-h).length*.30,0,0))
    def rock(s,name,m,oben,unten,rand=.12,weit=1.10,n=96,reihen=26,saat=2,falten=.05,schlitz=None,fetzen=6,knochen=('becken','bauch','schenkel.L','schenkel.R','bein.L','bein.R'),dick=.02,flare=.0,tief=0.,zahl=11,folgt=1.,breite=None,auf=None,luft=.03,eng=False):
        """Stoff um die Hüfte, der dem Körper folgt: von Höhe oben bis unten (Einheiten), unten ausgefranst. Er wird auf die Haut gelegt und bekommt Falten.
        tief: hängende Falten mit scharfen Tälern, nach unten tiefer (zahl rundum), sonst sieht Stoff wie ein Topf aus. folgt < 1: Er fällt unter einem Bauch wieder nach innen.
        breite(u): halber Winkel nach vorn (u von oben 0 bis unten 1). Damit ist es eine Schürze und kein Rock rundum. auf: Körper oder Kleidung darunter, durch die nie etwas stechen darf (Abstand luft); eng: liegt an und bewegt sich genau mit ihr."""
        from mathutils.bvhtree import BVHTree
        from leute import baum
        T=baum(s); R=random.Random(saat); w=[(R.randint(5,13),R.random()*6.28,R.uniform(.4,1)) for _ in range(5)]; V=[]; cy=V3(s.K['becken'][0]).y; r_=np.zeros((reihen,n))
        for i in range(reihen):
            z=oben+(unten-oben)*i/(reihen-1)
            for j in range(n):
                a=2*math.pi*j/n; d=V3((math.sin(a),-math.cos(a),0)); t=T.ray_cast(V3((0,cy,z))+d*3,-d); r_[i,j]=(3-t[3]) if t[0] else 0
        for i in range(1,reihen): r_[i]=np.maximum(r_[i],r_[i-1]*(1+flare/reihen)*(1-(1-folgt)/reihen))   # fällt von der weitesten Stelle gerade herab
        g=np.array([math.exp(-(x/3.)**2) for x in range(-8,9)]); g/=g.sum(); r_=np.stack([np.convolve(np.r_[z[-8:],z,z[:8]],g,'valid') for z in r_])
        zack=[R.random() for _ in range(n)]; W_=[breite(i/(reihen-1)) if breite else math.pi for i in range(reihen)]; ww=lambda i,j: (2*j/(n-1)-1)*W_[i] if breite else 2*math.pi*j/n
        if breite: x_=2*math.pi*np.arange(n)/n; r_=np.stack([np.interp([ww(i,j) for j in range(n)],x_,r_[i],period=2*math.pi) for i in range(reihen)])
        for i in range(reihen):
            u=i/(reihen-1); z=oben+(unten-oben)*u
            for j in range(n):
                a=ww(i,j); f=sum(q*math.sin(m_*a+p+u*.8) for m_,p,q in w)/3*falten*(.25+u); r=r_[i,j]*(1.01+(weit-1.01)*min(1,u/.15))+f*min(1,u/.10+.15)+(tief*(abs(math.sin(zahl*.5*a+2.2*noise.noise(V3((math.cos(a)*1.3,math.sin(a)*1.3,u*.7+saat)))))**.75-.42)*(.10+u**.8)*(.75+.8*noise.noise(V3((math.cos(a)*2,math.sin(a)*2,saat+5)))) if tief else 0); zz=z-(u>.93)*rand*(noise.noise(V3((math.cos(a)*fetzen,math.sin(a)*fetzen,saat)))+.35*zack[j]); V.append((math.sin(a)*r,cy-math.cos(a)*r,zz))
        F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(reihen-1) for j in range(n-1 if breite else n) if not(schlitz and abs((j/n+.5)%1-.5)<schlitz*(i/reihen))]
        o=netz(name,V,F,m); f=mod(o,'SOLIDIFY',thickness=dick,offset=1); mod(o,'SUBSURF',levels=1,render_levels=1); s.sk.binde(o,{'becken':.5,'bauch':.6,'schenkel':.33,'bein':.25},lambda x:x in knochen,14,3)
        if auf and eng:
            from mathutils.kdtree import KDTree
            Q=[v for v in auf.data.vertices if sum(g.weight for g in v.groups if auf.vertex_groups[g.group].name.startswith(('arm','elle','hand','finger','daumen')))<.3]; b=KDTree(len(Q)); [b.insert(v.co,i) for i,v in enumerate(Q)]; b.balance(); o.vertex_groups.clear()
            for v in o.data.vertices:
                w={}
                for _,i,d in b.find_n(v.co,4):
                    for g in Q[i].groups: k=auf.vertex_groups[g.group].name; w[k]=w.get(k,0)+g.weight/(d+.01)
                for k,x in w.items(): (o.vertex_groups.get(k) or o.vertex_groups.new(name=k)).add([v.index],x/sum(w.values()),'REPLACE')
        if auf: mod(o,'SHRINKWRAP',target=auf,wrap_method='NEAREST_SURFACEPOINT',wrap_mode='OUTSIDE',offset=luft)
        return o
from mathutils import noise
