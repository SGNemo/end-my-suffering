"""Bausteine für gewachsene Orte: krumme Wege, Mauern Stein für Stein, Efeu, Streu mit Nestern, schiefe Gruppen."""
from lib import *
import numpy as np
n2=lambda x,y,f,k=0: noise.noise(Vector((x*f,y*f,k)))
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(max(0,min(1,(v-a)/(b-a))))
_K={}
def nr(n,name):
    """Nummer eines Einzelteils nach Namensstück."""
    return next(i for i,o in enumerate(modell(n)) if name in o.name)
def stell(n,x,y,z=0,s=1,dreh=0,teil=None,kipp=(0,0),anker='fuss',wind=False,sk=(1,1,1)):
    """Wie setz, aber schnell: Maße nur einmal gerechnet. teil: Nummer, Name oder nichts. anker 'null' lässt den eigenen Nullpunkt stehen."""
    if isinstance(teil,str): teil=nr(n,teil)
    k=(n,teil); ob=modell(n)
    if k not in _K:
        ob_=[ob[teil%len(ob)]] if teil is not None else ob; bpy.context.view_layer.update(); P=[o.matrix_basis@Vector(c) for o in ob_ for c in o.bound_box]; _K[k]=(ob_,(min(p.x for p in P)+max(p.x for p in P))/2,(min(p.y for p in P)+max(p.y for p in P))/2,min(p.z for p in P))
    ob_,cx,cy,mi=_K[k]
    if anker=='null': cx,cy,mi=ob_[0].location.x,ob_[0].location.y,ob_[0].location.z
    M=Matrix.Translation((x,y,z))@Matrix.Rotation(dreh,4,'Z')@Matrix.Rotation(kipp[0],4,'X')@Matrix.Rotation(kipp[1],4,'Y')@Matrix.Diagonal((s*sk[0],s*sk[1],s*sk[2],1))@Matrix.Translation((-cx,-cy,-mi)); r=[]
    for o in ob_:
        q=bpy.data.objects.new(o.name,o.data); bpy.context.scene.collection.objects.link(q); q.matrix_world=M@o.matrix_basis; r.append(q)
        for a in o.modifiers:
            if a.type=='WEIGHTED_NORMAL' : pass
        if wind: q.pass_index=1
    return r
class Weg:
    """Krummer Weg durch Stützpunkte. d(x,y) Abstand zur Mitte, u(x,y) Strecke entlang."""
    def __init__(s,P):
        P=[Vector((*p,0)) for p in P]; Q=[]
        for i in range(len(P)-1):
            a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
            for k in range(14): t=k/14; Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        Q.append(P[-1]); s.P=np.array([(p.x,p.y) for p in Q]); s.L=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(s.P,axis=0).T))])
        X=np.linspace(-22,22,221); Y=np.linspace(-18,38,281); A,B=np.meshgrid(X,Y); a=s.P[:-1]; v=s.P[1:]-a; best=np.full(A.shape,1e9); ub=np.zeros(A.shape); si=np.zeros(A.shape)
        for i in range(len(a)):
            t=np.clip(((A-a[i,0])*v[i,0]+(B-a[i,1])*v[i,1])/(v[i]@v[i]+1e-9),0,1); dx=A-a[i,0]-t*v[i,0]; dy=B-a[i,1]-t*v[i,1]; e=np.hypot(dx,dy); m=e<best; best[m]=e[m]; ub[m]=(s.L[i]+t*(s.L[i+1]-s.L[i]))[m]; si[m]=np.sign(v[i,0]*dy-v[i,1]*dx)[m]
        s.D,s.U,s.Si=best,ub,si
    def _h(s,F,x,y): i=min(219.99,max(0,(x+22)/.2)); j=min(279.99,max(0,(y+18)/.2)); a,b=int(i),int(j); f,g=i-a,j-b; return (F[b,a]*(1-f)+F[b,a+1]*f)*(1-g)+(F[b+1,a]*(1-f)+F[b+1,a+1]*f)*g
    def d(s,x,y): return s._h(s.D,x,y)
    def u(s,x,y): return s._h(s.U,x,y)
    def seite(s,x,y): return s._h(s.Si,x,y)*s.d(x,y)
    def punkt(s,u,quer=0):
        u=max(0,min(s.L[-1]-1e-3,u)); i=int(np.searchsorted(s.L,u,'right')-1); t=(u-s.L[i])/(s.L[i+1]-s.L[i]); p=s.P[i]*(1-t)+s.P[i+1]*t; v=s.P[i+1]-s.P[i]; v=v/np.hypot(*v); return p[0]-v[1]*quer,p[1]+v[0]*quer,math.atan2(v[1],v[0])
    lang=property(lambda s:s.L[-1])
_ST={}
def brocken(m,zahl=9,seed=1,kant=.55):
    """Behauene, verwitterte Steine als Vorlagen (Kante 1), gleicher Stoff."""
    k=(m.name,seed)
    if k in _ST: return _ST[k]
    R=random.Random(seed); r=[]
    for j in range(zahl):
        import bmesh; b=bmesh.new(); bmesh.ops.create_cube(b,size=1); bmesh.ops.subdivide_edges(b,edges=b.edges[:],cuts=5,use_grid_fill=True); o=Vector((R.random()*50,R.random()*50,j*9))
        for v in b.verts:
            p=v.co.copy(); q=p.normalized()*.62; p=p*kant+(p*(1-kant)).lerp(q*(1-kant),.75); v.co=p+Vector([noise.noise(p*2.3+o+Vector((i*7,0,0)))*.10+noise.noise(p*6+o+Vector((i*7,0,0)))*.035 for i in range(3)])
        e=bpy.data.meshes.new('st'); b.to_mesh(e); e.materials.append(m); e.polygons.foreach_set('use_smooth',[True]*len(e.polygons)); r.append(e)
    _ST[k]=r; return r
def block(E,x,y,z,a,b,c,R,dreh=0,kipp=(0,0)):
    o=bpy.data.objects.new('st',R.choice(E)); bpy.context.scene.collection.objects.link(o); o.matrix_world=Matrix.Translation((x,y,z+c/2))@Matrix.Rotation(dreh,4,'Z')@Matrix.Rotation(kipp[0],4,'X')@Matrix.Rotation(kipp[1],4,'Y')@Matrix.Diagonal((a*1.12*R.choice((1,-1)),b*1.12*R.choice((1,-1)),c*1.14,1)); return o
def mauer(W,h,dick,E,R,z=lambda x,y:0,hoehe=None,stein=(.42,.85),lage=.3,deck=True,loch=None):
    """Bruchsteinmauer auf einem Weg, Stein für Stein. hoehe(u 0..1) macht den Verfall, loch(u,z) Öffnungen. Heruntergefallenes liegt davor."""
    n=int(h/lage)
    for k in range(n):
        u=-R.random()*stein[1]
        while u<W.lang:
            b=R.uniform(*stein); m=u+b/2; u+=b
            if m<0 or m>W.lang: continue
            q=m/W.lang; H=h*(hoehe(q) if hoehe else 1); zz=k*lage
            if zz+lage>H+R.uniform(-.25,.2) or loch and loch(m,zz+lage/2): continue
            x,y,a=W.punkt(m,R.gauss(0,.02)); oben=zz+2*lage>H
            block(E,x,y,z(x,y)+zz-.05,b*.99,dick*R.uniform(.92,1.08)*(1.15 if oben and deck else 1),lage*(1.0+R.uniform(-.06,.1)),R,a+R.gauss(0,.03),(R.gauss(0,.03),R.gauss(0,.03)))
def schutt(x,y,z,r,zahl,E,R,gross=(.12,.5)):
    """Haufen aus Steinen, in der Mitte dicht, außen einzelne."""
    for _ in range(zahl):
        a=R.random()*6.3; d=r*abs(R.gauss(0,.5)); g=R.uniform(*gross)*(1.1-.4*min(1,d/r)); X,Y=x+d*math.cos(a),y+d*math.sin(a); block(E,X,Y,(z(X,Y) if callable(z) else z)+max(0,.45*(1-d/r))*r*.4*R.random()-g*.2,g*R.uniform(.9,1.6),g,g*.8,R,R.random()*6,(R.gauss(0,.4),R.gauss(0,.4)))
_BL={}
def blattstoff(name,f,g,rau=.45):
    """Blätter, die Licht durchlassen, Farbe je Blatt verschieden."""
    m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; o=N.new('ShaderNodeObjectInfo'); a=N.new('ShaderNodeAttribute'); a.attribute_name='zufall'; x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs[6].default_value=(*f,1); x.inputs[7].default_value=(*g,1); L.new(a.outputs['Fac'],x.inputs[0]); L.new(x.outputs[2],p.inputs['Base Color']); p.inputs['Roughness'].default_value=rau; t=N.new('ShaderNodeBsdfTranslucent'); L.new(x.outputs[2],t.inputs[0]); q=N.new('ShaderNodeMixShader'); q.inputs[0].default_value=.3; L.new(p.outputs[0],q.inputs[1]); L.new(t.outputs[0],q.inputs[2]); L.new(q.outputs[0],N['Material Output'].inputs[0]); return m
def blaetter(P,m,R,s=(.10,.2),wind=True):
    """Viele Blätter in einem Netz. P: Liste (Ort, Normale). Efeuform, leicht gefaltet."""
    V=[];F=[];Z=[]; form=((0,-.1,0),(.42,.08,.10),(.30,.42,.05),(.52,.62,.10),(.14,.70,.0),(0,1.05,-.06),(-.14,.70,0),(-.52,.62,.10),(-.30,.42,.05),(-.42,.08,.10))
    for p,no in P:
        no=(Vector(no)+Vector((R.gauss(0,.35),R.gauss(0,.35),R.gauss(0,.35)))).normalized(); ab=Vector((R.gauss(0,.5),R.gauss(0,.5),-1)); ab=(ab-no*ab.dot(no)); ab=ab.normalized() if ab.length>.05 else Vector((1,0,0)); q=ab.cross(no); g=R.uniform(*s); k=len(V); z=R.random()
        V+=[tuple(Vector(p)+(q*a+ab*b+no*(c+.05))*g) for a,b,c in form]; F+=[(k,k+1,k+2,k+5),(k+2,k+3,k+4,k+5),(k,k+5,k+8,k+9),(k+5,k+6,k+7,k+8)]; Z+=[z]*len(form)
    o=netz('blatt',V,F,m); o.data.attributes.new('zufall','FLOAT','POINT').data.foreach_set('value',Z); o.pass_index=1 if wind else 0; return o
def efeu(start,flaeche,R,m,holz,lang=60,zweige=7,dicht=2.4,schritt=.11,s=(.10,.2),hang=.0):
    """Efeu klettert von start aus über eine Fläche. flaeche(a,b) -> (Ort, Normale) oder None außerhalb; a quer, b hoch."""
    L=[]
    def lauf(a,b,w,n,r,t):
        P=[]
        for i in range(n):
            f=flaeche(a,b)
            if f is None: break
            p,no=f; P.append(tuple(Vector(p)+Vector(no)*.02))
            for _ in range(int(dicht)+(R.random()<dicht%1)): L.append((Vector(p)+Vector((R.gauss(0,.10),R.gauss(0,.10),R.gauss(0,.10))),no))
            if t<3 and R.random()<.12: lauf(a,b,w+R.choice((-1,1))*R.uniform(.4,1.0),int((n-i)*.7),r*.6,t+1)
            w+=R.gauss(0,.22)+(math.pi/2-w)*.05-hang*.1; a+=math.cos(w)*schritt; b+=math.sin(w)*schritt
        if len(P)>2: rohr(P,[r*(1-.7*i/len(P)) for i in range(len(P))],holz,1)
    for i in range(zweige): lauf(start[0]+R.gauss(0,.25),start[1],math.pi/2+R.gauss(0,.6),int(lang*R.uniform(.5,1.1)),.022,0)
    return blaetter(L,m,R,s) if L else None
def gruppe(fn,x=0,y=0,z=0,dreh=0,kipp=(0,0),s=1,krumm=None):
    """Baut mit fn am Nullpunkt und setzt alles zusammen an seinen Platz, krumm(Vector)->Vector verzieht die Netze vorher."""
    vor=set(bpy.data.objects); r=fn(); bpy.context.view_layer.update(); neu_=[o for o in bpy.data.objects if o not in vor]; M=Matrix.Translation((x,y,z))@Matrix.Rotation(dreh,4,'Z')@Matrix.Rotation(kipp[0],4,'X')@Matrix.Rotation(kipp[1],4,'Y')@Matrix.Scale(s,4)
    for o in neu_:
        if krumm and o.type=='MESH' and o.data.users==1:
            W=o.matrix_world.copy(); I=W.inverted()
            if len(o.data.vertices)<60 and max(o.dimensions)>1.2: # lange Bretter brauchen Punkte zum Biegen
                import bmesh; b=bmesh.new(); b.from_mesh(o.data); lg=[e for e in b.edges if (W.to_3x3()@(e.verts[0].co-e.verts[1].co)).length>.9]; 
                if lg: bmesh.ops.subdivide_edges(b,edges=lg,cuts=4,use_grid_fill=True)
                b.to_mesh(o.data); b.free()
            for v in o.data.vertices: v.co=I@krumm(W@v.co)
        o.matrix_world=M@o.matrix_world
    return r,neu_
def nest(R,zahl,feld,maske,f=.35,k=0):
    """Orte in Nestern: feld=(x0,x1,y0,y1), maske(x,y) 0..1 Wahrscheinlichkeit, dazu grobes Rauschen, damit Lücken bleiben."""
    r=[]; v=0
    while len(r)<zahl and v<zahl*30:
        v+=1; x,y=R.uniform(*feld[:2]),R.uniform(*feld[2:]); p=maske(x,y)*ss(-.22,.18,n2(x,y,f,k))
        if R.random()<p: r.append((x,y,p))
    return r
def haengt(a,b,durch,r,m,n=16):
    """Seil zwischen zwei Punkten, hängt durch."""
    a,b=Vector(a),Vector(b); return rohr([tuple(a.lerp(b,i/n)-Vector((0,0,durch*4*(i/n)*(1-i/n)))) for i in range(n+1)],r,m,1)
def tuch(ecken,m,R,nx=26,ny=26,falten=.12,durch=.2,f=2.2,unten=None):
    """Stoffbahn zwischen vier Ecken (oben links, oben rechts, unten rechts, unten links), mit Falten und Rissen unten."""
    A,B,C,D=[Vector(e) for e in ecken]; N=(B-A).cross(D-A).normalized(); V=[];F=[]; k=R.random()*40
    for j in range(ny+1):
        for i in range(nx+1):
            u,v=i/nx,j/ny; w=v*(1-(unten(u) if unten else 0)); p=A.lerp(B,u).lerp(D.lerp(C,u),w); p+=N*(falten*math.sin(u*f*6.28+k+.8*math.sin(v*3+k))*(.35+.65*v)+falten*.6*noise.noise(Vector((u*5+k,v*2,k)))); p.z-=durch*4*u*(1-u)*(1-.5*v); V.append(tuple(p))
    for j in range(ny):
        for i in range(nx): a=j*(nx+1)+i; F.append((a,a+1,a+nx+2,a+nx+1))
    return netz('tuch',V,F,m,True)
def kerze(x,y,z,h,r,R,wachs,flamme,docht=None):
    """Heruntergebrannte Kerze: Wulst oben, Wachstropfen an den Seiten, kleiner Fuß."""
    n=18; V=[]; ph=R.random()*9; P=((0,1.35),(.03,1.15),(.10,1.0),(.6,.96),(.93,1.0),(1.0,1.06),(1.03,.9),(.98,.55))
    for t,w in P:
        for i in range(n): a=i*6.2832/n; ne=1+.10*noise.noise(Vector((math.cos(a)*1.6+ph,math.sin(a)*1.6,t*1.5)))+(.10*max(0,math.sin(a*3+ph))**6 if t<1 else 0); V.append((x+r*w*ne*math.cos(a),y+r*w*ne*math.sin(a),z+h*t+(0 if t<.95 else .25*r*math.sin(a*2+ph))))
    F=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(P)-1) for i in range(n)]+[tuple((len(P)-1)*n+i for i in range(n))]; netz('ke',V,F,wachs,True)
    if flamme: kugel(x,y,z+h+r*.9+.06,.045+r*.12,flamme,2.4,10)
def fleck(m,k=.35,a=(.55,.60,.55),b=(1.25,1.12,1.0),fein=2.5):
    """Große unruhige Flecken über dem Fotostoff, damit keine Kachel zu sehen ist."""
    T=m.node_tree; N=T.nodes; L=T.links; g=N.new('ShaderNodeNewGeometry')
    def ns(f,d): t=N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=f; t.inputs['Detail'].default_value=d; L.new(g.outputs['Position'],t.inputs['Vector']); return t
    r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.36; r.color_ramp.elements[1].position=.66; r.color_ramp.elements[0].color=(*a,1); r.color_ramp.elements[1].color=(*b,1); L.new(ns(k,6).outputs[0],r.inputs[0])
    for p in [n for n in N if n.type=='BSDF_PRINCIPLED']:
        i=p.inputs['Base Color']
        if not i.links: q=N.new('ShaderNodeRGB'); q.outputs[0].default_value=tuple(i.default_value); L.new(q.outputs[0],i)
        x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; L.new(i.links[0].from_socket,x.inputs[6]); L.new(r.outputs[0],x.inputs[7]); L.new(x.outputs[2],i)
    return m
def setz(n,x,y,z=0,s=1,dreh=0,teil=None,kipp=(0,0)): return stell(n,x,y,z,s,dreh,teil,kipp)
_GR=None
def gras(x,y,z,s,R):
    global _GR
    if _GR is None: _GR=[i for i,o in enumerate(modell('grass_medium_01')) if 'LOD0' in o.name and ('tall' in o.name or 'mid' in o.name)]
    for _ in range(6): stell('grass_medium_01',x+R.gauss(0,.3),y+R.gauss(0,.25),z,s*R.uniform(1.6,3.0),R.random()*6,_GR[R.randrange(len(_GR))],wind=True)
def sitz(*P):
    """Nennt die Höhe an diesen Stellen, dort sitzen im Spiel die Krähen."""
    bpy.context.view_layer.update(); d=bpy.context.evaluated_depsgraph_get()
    for x,y in P: r=bpy.context.scene.ray_cast(d,Vector((x,y,9)),Vector((0,0,-1))); print('KRAEHE',x,y,round(r[1].z,2) if r[0] else None,flush=True)
def boot(m,m2,R,l=3.6,b=1.25,h=.62):
    """Ruderboot aus Planken, Bug nach +x."""
    n=18; K=5
    def P(i,k):
        t=i/n; w=b/2*math.sin(math.pi*min(1,t*.86+.14))**.62*(1 if t<.97 else .25); a=k/K; return Vector((-l/2+l*t+.12*a*t*t,w*math.sin(a*math.pi/2)**.85,h*(1-math.cos(a*math.pi/2))**.9*(1+.35*(2*t-1)**2)+.05*(2*t-1)**4))
    for sx in (-1,1):
        for k in range(K):
            V=[];F=[]
            for i in range(n+1):
                for q,(kk,aus) in enumerate(((k,0),(k+1.12 if k<K-1 else k+1,.035))): p=P(i,kk); V.append((p.x,sx*(p.y+aus),p.z))
            F=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)]; o=netz('pl',V,F,m,True); f=o.modifiers.new('d','SOLIDIFY'); f.thickness=.035
        rohr([(P(i,K).x,sx*(P(i,K).y+.02),P(i,K).z+.02) for i in range(n+1)],.038,m2,2)
    for t in (.28,.52,.76): p=P(int(n*t),4); kiste(p.x,0,p.z-.08,.26,2*p.y+.05,.04,m2,R.gauss(0,.03),.01)
    for t in (.16,.4,.64,.86): rohr([(P(int(n*t),k/2).x,s_*P(int(n*t),k/2).y*.97,P(int(n*t),k/2).z+.03) for s_,ks in ((-1,range(10,-1,-1)),(1,range(1,11))) for k in ks],.025,m2,1)
def glocke(m,r=.6,h=1.0):
    P=((0,1.0),(.03,1.0),(.10,.88),(.26,.72),(.50,.62),(.75,.56),(.92,.42),(.99,.22),(1.0,.05)); P=[(1-t,w) for t,w in P]; n=36; V=[(r*w*math.cos(i*6.2832/n),r*w*math.sin(i*6.2832/n),h*(1-z)) for z,w in P for i in range(n)]; F=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(P)-1) for i in range(n)]; return netz('glocke',V,F,m,True)
def schilf(x,y,z,R,halm,kolben,zahl=9,h=(1.3,2.4)):
    """Schilf mit langen, geknickten Blättern und Kolben."""
    V=[];F=[]
    for _ in range(zahl):
        a=R.random()*6.3; X,Y=x+R.gauss(0,.28),y+R.gauss(0,.2); H=R.uniform(*h); lx,ly=math.cos(a)*R.uniform(.1,.5),math.sin(a)*R.uniform(.05,.3); w=R.uniform(.018,.035); k=len(V); knick=R.uniform(.5,1); n=6
        for j in range(n+1): t=j/n; zz=z+H*(t if t<knick else knick-(t-knick)*.8); d=w*(1-t**2.2)+.002; bx=lx*t**1.8; by=ly*t**1.8; V+=[(X+bx-d*math.sin(a+.8),Y+by,zz),(X+bx+d*math.sin(a+.8)+.001,Y+by,zz)]
        F+=[(k+2*j,k+2*j+1,k+2*j+3,k+2*j+2) for j in range(n)]
    o=netz('schilf',V,F,halm); o.pass_index=1
    for _ in range(R.randrange(0,3)):
        X,Y=x+R.gauss(0,.3),y+R.gauss(0,.2); H=R.uniform(h[0]*1.05,h[1]*1.05); dx=R.gauss(0,.2); ohne(rohr([(X,Y,z),(X+dx*.4,Y,z+H*.6),(X+dx,Y,z+H)],.014,halm,1)); ohne(rohr([(X+dx,Y,z+H-.02),(X+dx*1.08,Y,z+H+.30)],.05,kolben,2))
def rad(r,m,e,sp=10,b=.09):
    """Holzrad mit Eisenreif, liegt in der xz-Ebene."""
    n=28; rohr([(r*math.cos(i*6.2832/n),0,r*math.sin(i*6.2832/n)) for i in range(n)],b*.62,m,2,True); rohr([((r+b*.55)*math.cos(i*6.2832/n),0,(r+b*.55)*math.sin(i*6.2832/n)) for i in range(n)],b*.35,e,2,True)
    for i in range(sp): a=i*6.2832/sp; rohr([(.1*math.cos(a),0,.1*math.sin(a)),(r*math.cos(a),0,r*math.sin(a))],[b*.42,b*.32],m,2)
    w=walze(0,0,-.13,.13,.26,m,14); w.rotation_euler=(math.pi/2,0,0); w.location=(0,0,0)
def karren(m,e,R,l=2.5,b=1.25,plane=None):
    """Marktkarren mit zwei Rädern, vorn auf die Deichsel gekippt."""
    for sx in (-1,1): vor=set(bpy.data.objects); rad(.62,m,e); bpy.context.view_layer.update(); [setattr(o,'matrix_world',Matrix.Translation((.15,sx*(b/2+.14),.62))@Matrix.Rotation(R.random(),4,'Y')@o.matrix_world) for o in bpy.data.objects if o not in vor]
    for i in range(7): kiste(0,-b/2+b*(i+.5)/7,.80,l,b/7-.015,.05,m,0,.01)
    for sx in (-1,1):
        for k in range(2): kiste(0,sx*b/2,.90+.21*k,l,.045,.18,m,R.gauss(0,.008),.01)
        for t in (-.45,0,.45): kiste(t*l,sx*(b/2+.04),.70,.08,.06,.66,m,0,.01)
        rohr([(l/2,sx*b*.42,.78),(l/2+1.5,sx*b*.38,.74)],.05,m,2)
    kiste(-l/2,0,.9,.045,b,.42,m,0,.01); rohr([(.15,-b/2-.2,.62),(.15,b/2+.2,.62)],.045,e)
def stufen(n,b,m,R,t=.36,h=.19):
    for i in range(n): kiste(R.gauss(0,.015),-t*(n-1-i)/1-.0,0,b-.02*i+R.gauss(0,.02),t*(1+.0)+.06,h*(i+1),m,R.gauss(0,.012),.035)
def spiegel(b,h,gold,glas,R,dick=.09):
    """Gesprungener Standspiegel, oval, steht auf z=0, Glas aus einzeln verkippten Scherben, ein paar fehlen."""
    n=44; ell=lambda k,a: (k*b/2*math.cos(a),0,h/2+k*h/2*math.sin(a)); rohr([ell(1,i*6.2832/n) for i in range(n)],dick,gold,3,True); rohr([ell(1.10,i*6.2832/n) for i in range(n)],dick*.5,gold,2,True)
    for i in range(26): a=i*6.2832/26; x,y,z=ell(1.09,a); kugel(x,y-.03,z,dick*(.55+.3*(i%2)),gold,1,10)
    for i in range(7): a=math.pi/2+(i-3)*.17; x,y,z=ell(1.14+.10*(3-abs(i-3)),a); kugel(x,y,z,dick*.9,gold,1,10)
    c=(R.uniform(-.2,.2)*b,h*R.uniform(.45,.7)); W=sorted(R.random()*6.2832 for _ in range(17)); ring=(0,.38,.72,1)
    def p(r,a): x,_,z=ell(.97,a); return (c[0]+(x-c[0])*r,c[1]+(z-c[1])*r)
    for i,a in enumerate(W):
        a2=W[(i+1)%len(W)]+(6.2832 if i==len(W)-1 else 0)
        for k in range(3):
            if R.random()<.16: continue
            P=[p(ring[k],a),p(ring[k+1],a),p(ring[k+1],(a+a2)/2),p(ring[k+1],a2),p(ring[k],a2)]; tx,tz=R.gauss(0,.05),R.gauss(0,.05); netz('sp',[(x,.03+(x-P[0][0])*tx+(z-P[0][1])*tz,z) for x,z in (P if k else P[1:4]+[P[0]])],[tuple(range(5 if k else 4))],glas)
    kiste(0,.07,h*.08,b*.8,.03,h*.84,gold)
def scherben(P,glas,R,gr=(.05,.22)):
    for x,y,z in P:
        g=R.uniform(*gr)*(.4+.6*R.random()); a=R.random()*6.28; k=R.randrange(3,5); V=[(x+g*math.cos(a+i*6.28/k+R.gauss(0,.3)),y+g*math.sin(a+i*6.28/k+R.gauss(0,.3)),z+.012+R.random()*.05) for i in range(k)]; netz('scherbe',V,[tuple(range(k))],glas)
def platten(R,m,dreh,H,feld=(-17,17,-10,9),reihe=(.9,1.5),lang=(.9,2.2),wild=lambda x,y:0,weg=lambda x,y:0,dicke=.3,fuge=.02):
    """Einzelne Bodenplatten in schräg liegenden Reihen. H(x,y) Höhe, wild 0..1 wie stark sie verkantet und gesprungen sind, weg 0..1 Wahrscheinlichkeit, dass eine fehlt."""
    c,s=math.cos(dreh),math.sin(dreh); v=-24
    while v<24:
        b=R.uniform(*reihe); u=-26+R.random()*2
        while u<26:
            l=R.uniform(*lang); x,y=(u+l/2)*c-(v+b/2)*s,(u+l/2)*s+(v+b/2)*c
            if feld[0]<x<feld[1] and feld[2]<y<feld[3]:
                w=wild(x,y); K=[(-l/2+fuge,-b/2+fuge),(l/2-fuge,-b/2+fuge),(l/2-fuge,b/2-fuge),(-l/2+fuge,b/2-fuge)]; T=[K]
                if R.random()<.05+.6*w: t,t2=R.uniform(.25,.75),R.uniform(.25,.75); A=(K[0][0]+(K[1][0]-K[0][0])*t,K[0][1]); B=(K[3][0]+(K[2][0]-K[3][0])*t2,K[2][1]); M_=((A[0]+B[0])/2+R.gauss(0,.12),R.gauss(0,.15)); T=[[K[0],A,M_,B,K[3]],[A,K[1],K[2],B,M_]]
                for P in T:
                    if R.random()<weg(x,y): continue
                    n=len(P); cx,cy=sum(p[0] for p in P)/n,sum(p[1] for p in P)/n; g=.02 if len(T)>1 else 0; tx,ty=R.gauss(0,.004+.10*w),R.gauss(0,.004+.10*w); h=H(x,y)+R.gauss(0,.006+.06*w); Q=[(p+(cx-p)*g,r+(cy-r)*g) for p,r in P]
                    o=netz('platte',[(x+p*c-r*s,y+p*s+r*c,h+(p-cx)*tx+(r-cy)*ty) for p,r in Q]+[(x+p*c-r*s,y+p*s+r*c,h-dicke) for p,r in Q],[tuple(range(n))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],m); md=o.modifiers.new('f','BEVEL'); md.width=.02; md.segments=2; md.limit_method='ANGLE'
            u+=l
        v+=b
# Schnelle Fassungen: ein Netz je Form, geteilt. bpy.ops wird mit jedem Objekt langsamer.
_F={}
def _teilen(k,bau_,m,ort,sk=(1,1,1)):
    k=(*k,m.name)
    if k not in _F: V,F,g=bau_(); me=bpy.data.meshes.new('form'); me.from_pydata(V,[],F); me.materials.append(m); me.polygons.foreach_set('use_smooth',g); me.update(); _F[k]=me
    o=bpy.data.objects.new('form',_F[k]); bpy.context.scene.collection.objects.link(o); o.location=ort; o.scale=sk; return o
def kugel(x,y,z,r,m,sz=1,seg=20):
    def b():
        n=seg//2; V=[(0,0,1)]+[(math.sin(math.pi*j/n)*math.cos(math.tau*i/seg),math.sin(math.pi*j/n)*math.sin(math.tau*i/seg),math.cos(math.pi*j/n)) for j in range(1,n) for i in range(seg)]+[(0,0,-1)]; e=len(V)-1; q=lambda j,i:1+(j-1)*seg+i%seg
        F=[(0,q(1,i),q(1,i+1)) for i in range(seg)]+[(q(j,i),q(j+1,i),q(j+1,i+1),q(j,i+1)) for j in range(1,n-1) for i in range(seg)]+[(e,q(n-1,i+1),q(n-1,i)) for i in range(seg)]; return V,F,[True]*len(F)
    return _teilen(('k',seg),b,m,(x,y,z),(r,r,r*sz))
def walze(x,y,z,r,h,m,seg=24,r2=None):
    t=round((r if r2 is None else r2)/max(r,1e-6),3)
    def b():
        c=[(math.cos(math.tau*i/seg),math.sin(math.tau*i/seg)) for i in range(seg)]; V=[(a,d,-.5) for a,d in c]+[(a*t,d*t,.5) for a,d in c]; F=[(i,(i+1)%seg,seg+(i+1)%seg,seg+i) for i in range(seg)]+[tuple(range(seg))[::-1],tuple(range(seg,2*seg))]; return V,F,[True]*seg+[False]*2
    return _teilen(('w',seg,t),b,m,(x,y,z+h/2),(r,r,h))
def eigen(m,a=.6,b=1.45,warm=.12):
    """Jeder Stein bekommt seine eigene Helligkeit und einen Hauch eigener Farbe."""
    N=m.node_tree.nodes; L=m.node_tree.links; o=N.new('ShaderNodeObjectInfo'); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(a*(1+warm),a,a*(1-warm),1); r.color_ramp.elements[1].color=(b*(1-warm),b,b*(1+warm),1); L.new(o.outputs['Random'],r.inputs[0])
    for p in [n for n in N if n.type=='BSDF_PRINCIPLED']:
        i=p.inputs['Base Color']; x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; L.new(i.links[0].from_socket,x.inputs[6]); L.new(r.outputs[0],x.inputs[7]); L.new(x.outputs[2],i)
    return m
def pflaster(E,R,H,W=None,feld=(-17,17,-11,7.6),gr=.29,bogen=3.1,stich=.62,weg=lambda x,y:0,dreh=lambda x,y:0):
    """Altes Pflaster in Bögen, Stein für Stein: verschieden groß, gekippt, eingesunken. W: Weg, dessen Rinne aus größeren flachen Steinen besteht. weg(x,y) 0..1 = Stein fehlt."""
    n=0; y=feld[2]-1
    while y<feld[3]+1:
        x=feld[0]-R.random()*gr
        while x<feld[1]:
            b=gr*R.uniform(.78,1.35); u=((x+b/2)/bogen+.13*n2(x,y,.2,8))%1*2-1; px=x+b/2+.10*n2(x,y,.5,2); py=y+stich*(1-u*u)+.22*n2(x,y,.28,4)+R.gauss(0,.012); a=math.atan2(-stich*4*u/bogen*1.0,1)+dreh(px,py)+R.gauss(0,.05); x+=b+.012
            if not feld[2]<py<feld[3] or R.random()<weg(px,py) or (W and W.d(px,py)<.34): continue
            t=gr*R.uniform(.82,1.02); z=H(px,py)-.10+R.gauss(0,.012)-(.03 if R.random()<.06 else 0); block(E,px,py,z,b*.90,t*.90,.16,R,a,(R.gauss(0,.028),R.gauss(0,.028))); n+=1
        y+=gr*.98
    if W:
        u=0
        while u<W.lang:
            l=R.uniform(.34,.62); 
            for q in (-.2,.2): px,py,a=W.punkt(u+l/2+(.15 if q>0 else 0),q); (feld[2]<py<14) and block(E,px,py,H(px,py)-.11+.02*abs(q)*5,l*.95,.36,.15,R,a+R.gauss(0,.03),(q*.35+R.gauss(0,.03),R.gauss(0,.03)))
            u+=l+.015
    return n
def birkenrinde(name='birke',hell=(.60,.585,.56),fuss=1.0):
    """Weiße Birkenrinde ganz aus Rechnung: quer liegende dunkle Striche, rosige Flecken, unten schwarz aufgerissen. Höhe zählt ab Boden (z)."""
    m=bpy.data.materials.new(name); m.use_nodes=True; T=m.node_tree; N,L=T.nodes,T.links; p=N['Principled BSDF']; g=N.new('ShaderNodeNewGeometry')
    def rausch(sk,det,rau=.6):
        a=N.new('ShaderNodeMapping'); a.inputs['Scale'].default_value=sk; L.new(g.outputs['Position'],a.inputs[0]); t=N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1; t.inputs['Detail'].default_value=det; t.inputs['Roughness'].default_value=rau; L.new(a.outputs[0],t.inputs['Vector']); return t.outputs[0]
    def stufe(v,a,b,x=0.,y=1.):
        r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=a; r.inputs[2].default_value=b; r.inputs[3].default_value=x; r.inputs[4].default_value=y; L.new(v,r.inputs[0]); return r.outputs[0]
    def rechne(op,a,b):
        r=N.new('ShaderNodeMath'); r.operation=op; r.use_clamp=op!='SUBTRACT'
        for i,v in enumerate((a,b)):
            if isinstance(v,(int,float)): r.inputs[i].default_value=v
            else: L.new(v,r.inputs[i])
        return r.outputs[0]
    def misch(f,a,b):
        r=N.new('ShaderNodeMix'); r.data_type='RGBA'; L.new(f,r.inputs[0])
        for i,v in ((6,a),(7,b)):
            if isinstance(v,tuple): r.inputs[i].default_value=(*v,1)
            else: L.new(v,r.inputs[i])
        return r.outputs[2]
    s=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],s.inputs[0]); unten=stufe(s.outputs[2],1.7*fuss,.1*fuss)
    fein=stufe(rausch((2.0,2.0,15),4),.565,.60); grob=stufe(rausch((1.1,1.1,4.6),6,.7),.60,.64); borke=stufe(rechne('ADD',rechne('MULTIPLY',unten,.34),stufe(rausch((4,4,3),8,.7),0,1,0,.62)),.50,.60)
    f=misch(stufe(rausch((.9,.9,2.4),4),.42,.66),hell,(hell[0]*.80,hell[1]*.66,hell[2]*.60)); f=misch(stufe(rausch((5,5,60),3),.4,.75,0,.35),f,(.30,.27,.25)); f=misch(fein,f,(.035,.030,.030)); f=misch(grob,f,(.020,.017,.018)); f=misch(borke,f,(.030,.026,.026)); L.new(f,p.inputs['Base Color'])
    dkl=rechne('ADD',rechne('ADD',fein,grob),borke); L.new(stufe(dkl,0,1,.42,.85),p.inputs['Roughness']); b=N.new('ShaderNodeBump'); b.inputs['Distance'].default_value=.05; b.inputs['Strength'].default_value=.8; L.new(rechne('SUBTRACT',1.,dkl),b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); return m
