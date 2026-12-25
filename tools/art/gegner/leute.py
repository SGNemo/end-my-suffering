"""Bausteine für alle Gegner in Menschengestalt: Waffen, Stoffbahnen um Schultern und Hüfte, Dornenranken, Rüstungsteile."""
from mensch import *
def ausrichten(T,ort,ziel=(0,-1,0),dreh_=0.):
    """Teile, die entlang +Z gebaut sind, an `ort` legen und auf `ziel` richten."""
    bpy.context.view_layer.update(); Q=Matrix.Translation(ort)@V3(ziel).to_track_quat('Z','X').to_matrix().to_4x4()@Matrix.Rotation(dreh_,4,'Z')
    for t in T: t.matrix_world=Q@t.matrix_world
    return T
def in_hand(M,q,T,dreh_=0.):
    for t in ausrichten(T,M.griff(q),dreh_=dreh_): M.sk.haenge(t,'hand.'+q)
def blatt(name,U,dick,m,mitte=None):
    """Flache Klinge aus einem Umriss (y, z), zur Schneide hin dünn. mitte: Punkte (y, z), an denen sie dick bleibt."""
    n=len(U); c=np.mean(U,0) if mitte is None else np.array(mitte); V=[(0,y,z) for y,z in U]; I=[(s*dick/2,c[0]+(y-c[0])*.72,c[1]+(z-c[1])*.72) for s in (1,-1) for y,z in U]; V+=I+[(dick/2,*c),(-dick/2,*c)]; F=[]
    for k in range(n): j=(k+1)%n; F+=[(k,j,n+j,n+k),(j,k,2*n+k,2*n+j),(n+k,n+j,3*n),(2*n+j,2*n+k,3*n+1)]
    o=netz(name,V,F,m,False); mod(o,'BEVEL',width=.006,segments=1); return o
def stahl(rost=.35,hell=.9): return foto('metal_plate_02',2.4,ton=(1-.2*rost,1-.38*rost,1-.55*rost),hell=hell*.85,rau=.75,metall=.92,relief=.12,sat=.25)
def hellebarde(unten,oben,rost=.4):
    ho=foto('dark_wood',.6,ton=(.9,.75,.6),hell=.8,relief=1.4); st=stahl(rost); T=[dreh('schaft',[(.001,-unten),(.03,-unten),(.034,-unten*.5),(.036,0),(.034,oben*.7),(.03,oben),(.001,oben)],ho,16,.05)]
    T.append(blatt('axt',[(-.03,oben-.40),(-.20,oben-.52),(-.36,oben-.62),(-.40,oben-.40),(-.37,oben-.16),(-.30,oben-.02),(-.16,oben-.16),(-.03,oben-.20)],.05,st,(-.10,oben-.31)))
    T.append(blatt('haken',[(.03,oben-.24),(.16,oben-.25),(.30,oben-.40),(.20,oben-.36),(.03,oben-.36)],.045,st)); T.append(blatt('spitze',[(-.055,oben-.05),(-.062,oben+.12),(0,oben+.52),(.062,oben+.12),(.055,oben-.05)],.05,st)); T.append(dreh('tuelle',[(.045,oben-.62),(.05,oben-.60),(.045,oben-.40),(.05,oben-.1),(.03,oben+.02)],st,16)); return T
def ranke(P,m,dorn,r=.03,saat=1,dichte=.10,blatt_=None,rose=None):
    """Dornenranke entlang der Punkte P. Gibt alle Teile zurück."""
    R=random.Random(saat); o=rohr('ranke',P,[r*(1-.45*i/len(P)) for i in range(len(P))],m,3); T=[o]; Q=[V3(p) for p in P]; V=[];F=[];BV=[];BF=[]
    for a,b in zip(Q,Q[1:]):
        d=(b-a); L=d.length; d.normalize()
        for i in range(max(1,int(L/dichte))):
            p=a+d*L*(i+R.random())/max(1,int(L/dichte)); q=d.orthogonal().normalized(); q.rotate(Quaternion(d,R.random()*6.28)); s=d.cross(q); k=len(V); h=r*R.uniform(2.2,3.6); V+=[p+q*r*.5+d*r*.7,p+q*r*.5-d*r*.7+s*r*.35,p+q*r*.5-d*r*.7-s*r*.35,p+q*h-d*r*.8]; F+=[(k,k+1,k+3),(k+1,k+2,k+3),(k+2,k,k+3)]
            if blatt_ and R.random()<.5:
                k=len(BV); g=r*R.uniform(3.5,6); w=(q*.8+d*.5+s*R.uniform(-.6,.6)).normalized(); e=w.cross(d).normalized(); BV+=[p+q*r,p+w*g*.5+e*g*.32+q*.01,p+w*g*1.1,p+w*g*.5-e*g*.32+q*.01,p+w*g*.55-q*g*.12]; BF+=[(k,k+1,k+4),(k+1,k+2,k+4),(k+2,k+3,k+4),(k+3,k,k+4)]
    if V: T.append(netz('dornen',V,F,dorn))
    if BV: T.append(netz('blaetter',BV,BF,blatt_))
    for p,g in rose or []:
        for ring,(n,w,h) in enumerate(((3,.25,.95),(4,.55,.85),(5,.95,.62),(6,1.35,.40))):
            for j in range(n):
                a=6.28*j/n+ring*.7; W=[]
                for u in range(5):
                    for v in range(5): x=(u/4-.5)*1.5; y=v/4; rr=g*(.16+.5*w*y**.8); W.append(V3((rr*math.cos(a+x*.9),rr*math.sin(a+x*.9),g*h*y*(1-.45*abs(x)**2)-g*.12*w*y**3)))
                W=[V3(p)+q for q in W]; b=netz('rose',W,[(u*5+v,u*5+v+1,(u+1)*5+v+1,(u+1)*5+v) for u in range(4) for v in range(4)],glatt('rosenblatt',(.20,.006,.010),.55,sss=.02)) if not bpy.data.materials.get('rosenblatt') else netz('rose',W,[(u*5+v,u*5+v+1,(u+1)*5+v+1,(u+1)*5+v) for u in range(4) for v in range(4)],bpy.data.materials['rosenblatt']); mod(b,'SUBSURF',levels=1,render_levels=1); T.append(b)
    return T
def pflanze(): return glatt('stiel',(.045,.055,.018),.6,beule=.5,korn=20),glatt('dorn',(.16,.09,.035),.45),glatt('laub',(.028,.05,.014),.5,sss=.01)
def baum(M,ohne=('arm','elle','hand','finger','daumen')):
    """Suchbaum über Körper und Kleidung für Strahlen von außen."""
    from mathutils.bvhtree import BVHTree
    V=[];F=[]
    for o in M.teile:
        if o.name.startswith(('teil','auge','zahn')): continue
        g_={g.index for g in o.vertex_groups if ohne and g.name.startswith(ohne)}; weg=[sum(g.weight for g in v.groups if g.group in g_)>.4 for v in o.data.vertices]; k=len(V); V+=[v.co.copy() for v in o.data.vertices]; F+=[[k+i for i in p.vertices] for p in o.data.polygons if not weg[p.vertices[0]]]
    return BVHTree.FromPolygons(V,F)
def wickel(M,z0,z1,runden,r=.03,saat=1,start=0.,T=None,cy=None,**k):
    """Ranke, die sich um den Rumpf legt."""
    T=T or baum(M); cy=V3(M.K['becken'][0]).y if cy is None else cy; P=[]; n=int(runden*14)
    for i in range(n+1):
        a=start+runden*6.283*i/n; z=z0+(z1-z0)*i/n+.05*math.sin(i*1.7+saat); d=V3((math.sin(a),-math.cos(a),0)); t=T.ray_cast(V3((0,cy,z))+d*3,-d); P.append((t[0] if t[0] else V3((0,cy,z))+d*.3)+d*r*.7)
    s,d,l=pflanze(); W=ranke(P,s,d,r,saat,blatt_=l,**k)
    for w in W:
        if w.type=='CURVE': w=zu_netz(w)
        M.sk.binde(w,{'becken':.5,'bauch':.5,'brust':.5,'schenkel':.35,'bein':.3},lambda x:x in ('becken','bauch','brust','schenkel.L','schenkel.R','bein.L','bein.R'),2,3)
def um_glied(M,kn,r,runden=2.5,dick=.022,saat=1,**k):
    """Ranke um einen Arm oder ein Bein, fest am Knochen."""
    a,b,_=M.K[kn]; a,b=V3(a),V3(b); d=(b-a).normalized(); q=d.orthogonal().normalized(); s=d.cross(q); n=int(runden*10); P=[a.lerp(b,.05+.9*i/n)+(q*math.cos(runden*6.283*i/n+saat)+s*math.sin(runden*6.283*i/n+saat))*r for i in range(n+1)]; st,do,l=pflanze()
    for w in ranke(P,st,do,dick,saat,blatt_=l,**k): M.sk.haenge(w,kn)
def zu_netz(o):
    bpy.context.view_layer.update(); g=bpy.context.evaluated_depsgraph_get(); e=bpy.data.meshes.new_from_object(o.evaluated_get(g)); n=bpy.data.objects.new(o.name,e); n.matrix_world=o.matrix_world; bpy.context.scene.collection.objects.link(n); bpy.data.objects.remove(o); e.polygons.foreach_set('use_smooth',[True]*len(e.polygons)); return n
def huelse(M,name,kn,P,m,n=28,rund=.5,mitte=None,T=None,dick=.018,fest=True,falz=()):
    """Blechteil, das einem Knochen folgt: P = [(Ort entlang des Knochens 0..1, Weite gegen den Körper)], der Querschnitt kommt vom Körper darunter."""
    a,b,_=M.K[kn]; a,b=V3(a),V3(b); d=b-a; T=T or baum(M,None); x=V3((1,0,0)); q=(x-d.normalized()*x.dot(d.normalized())).normalized(); s=d.normalized().cross(q); V=[]
    for t,w in P:
        c=a+d*t; R=[]
        for j in range(n): e=q*math.cos(6.2832*j/n)+s*math.sin(6.2832*j/n); h=T.ray_cast(c,e,1.2); R.append(h[3] if h[0] else 0)
        md=sorted(R)[n//2] or .1; R=[min(max(r,md*.6),md*1.5) for r in R]; R=[(R[j-2]+R[j-1]+R[j]+R[(j+1)%n]+R[(j+2)%n])/5*(1-rund)+md*rund for j in range(n)]
        V+=[c+(q*math.cos(6.2832*j/n)+s*math.sin(6.2832*j/n))*R[j]*w for j in range(n)]
    o=netz(name,V,[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(P)-1) for j in range(n)],m); mod(o,'SUBSURF',levels=1,render_levels=2); mod(o,'SOLIDIFY',thickness=dick,offset=1)
    if fest: M.sk.haenge(o,kn)
    return o
def H_(*h): return plus(*h)
ZU_=('expression/units/caucasian/eye-left-closure','expression/units/caucasian/eye-right-closure')
FREI={'ik:bein.L':0,'ik:bein.R':0}
def fuesse(l=(0,0,0,0,0,0),r=(0,0,0,0,0,0)): return {'z_fuss.L':l,'z_fuss.R':r}
def summe(H,*k): return sum(H.get(x,(0,))[0] for x in k)
def haengt(H,kn,q,schwung=0.,seit=0.):
    """Was an einer Hand baumelt, hängt immer nach unten."""
    H[kn]=(schwung-summe(H,'becken','bauch','brust','schulter.'+q,'arm.'+q,'elle.'+q,'hand.'+q),seit,0); return H
def rechts(Z,H):
    """Rechtshänder: Beim Ausholen geht die rechte Schulter zurück, beim Schlag nach vorn."""
    for k in ('becken','bauch','brust','hals','kopf'):
        if k in H: h=list(H[k])+[0]*3; z=(Z.get(k,(0,0,0))+(0,0,0))[2]; d=h[2]-z; h[2]=z-d if d>0 else z-.25*d; H[k]=tuple(h[:len(H[k])])
    return H
