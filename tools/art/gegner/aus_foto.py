"""Vom Foto zur 3D-Figur: legt die Form aus der freien 3D-KI (TripoSG, MIT) genau auf das Foto des Auftraggebers, merkt sich für jeden Punkt seine Stelle im Foto, setzt die Gelenke und verteilt die Knochen.
python aus_foto.py <name> <roh.glb> <foto_rgba.png> <ziel.npz> [prüfbild.jpg]   (Angaben je Figur in aus_foto.json, Ablauf in LIES.md)
Heraus kommen Punkte in Metern der Figur (x zur Seite, -y vorn, z hoch), Fotostelle, Sicht (1 = im Foto zu sehen), Farbe für Verdecktes, Gelenke und Gewichte."""
import sys,json,os,numpy as np,trimesh,cv2,fast_simplification
from scipy import ndimage as nd, sparse as sp
from scipy.optimize import minimize
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import dijkstra
name,roh,foto,ziel=sys.argv[1:5]; A=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/aus_foto.json'))[name]
m=trimesh.load(roh,force='mesh',process=False); V=np.asarray(m.vertices)[:,[0,2,1]]*[1,-1,1]; F=np.asarray(m.faces)
V,F=fast_simplification.simplify(V.astype(np.float32),F.astype(np.int32),target_count=A.get('dreiecke',110000),agg=3); m=trimesh.Trimesh(V,F,process=True); V,F=np.asarray(m.vertices).astype(float),np.asarray(m.faces); N=np.asarray(m.vertex_normals); print('Punkte',len(V),'Dreiecke',len(F),V.min(0),V.max(0))
B=cv2.imread(foto,-1); a=B[...,3]>110; H,W=a.shape; ys,xs=np.nonzero(a)
# ---- Kamera des Fotos: Drehung, Neigung, Größe, Lage, Fluchtung
def kam(p,P):
    y,n,s,tx,ty,f=p; c,q=np.cos(y),np.sin(y); X=c*P[:,0]-q*P[:,1]; Y=q*P[:,0]+c*P[:,1]; c,q=np.cos(n),np.sin(n); Z=c*P[:,2]+q*Y; T=c*Y-q*P[:,2]; k=s/(1+f*T); return np.stack([tx+X*k,ty-Z*k,T],1)   # T: Tiefe, klein = nah
S,_=trimesh.sample.sample_surface(m,160000,seed=1); K=5; ziel_=cv2.resize(a.astype('f'),(W//K,H//K),interpolation=cv2.INTER_AREA)>.5
def deckt(p):
    q=kam(p,S); i=np.clip((q[:,1]/K).astype(int),0,H//K-1); j=np.clip((q[:,0]/K).astype(int),0,W//K-1); b=np.zeros((H//K,W//K),bool); b[i,j]=True; return nd.binary_closing(b,iterations=1)
def fehler(p): b=deckt(p); return 1-(b&ziel_).sum()/(b|ziel_).sum()+3*max(0,abs(p[5])-.6)
fern_=nd.distance_transform_edt(~ziel_)/20
def genau(p): b=deckt(p); return fehler(p)+(np.minimum(nd.distance_transform_edt(~b)[ziel_],40).mean()/20+np.minimum(fern_[b],2).mean() if b.any() else 9)   # Abstände helfen dünnen Beinen, sich zu finden
best=None; fl=A.get('flucht',.12)
for nei in A.get('neigung',[0]):
  for dre in A.get('drehung',[0]):
    q=kam([dre,nei,1,0,0,fl],V); s=(ys.max()-ys.min())/(np.ptp(q[:,1])); q=kam([dre,nei,s,0,0,fl],V); p0=[dre,nei,s,(xs.min()+xs.max())/2-(q[:,0].min()+q[:,0].max())/2,(ys.min()+ys.max())/2-(q[:,1].min()+q[:,1].max())/2,fl]
    r=minimize(genau if 'drehung' in A else fehler,p0,method='Nelder-Mead',options=dict(maxiter=420,initial_simplex=np.array([p0]+[np.add(p0,d) for d in np.diag([.08,.06,s*.03,12,12,.08])]))); print('Neigung',nei,'Drehung',dre,'Fehler',round(r.fun,3),'Deckung',round(1-fehler(r.x),3),np.round(r.x,3),flush=True)
    if best is None or r.fun<best.fun: best=r
p=best.x; Q=kam(p,V)
for x0,y0,r0,x1,y1,r1 in A.get('rohr',[]):   # Unterarm, den die 3D-KI weggelassen hat (weiß auf hellem Grund): ein Rohr zwischen zwei Bildpunkten, Halbmesser in Bildpunkten, Tiefe aus der Umgebung
    def welt_(X,Y,T): k=p[2]/(1+p[5]*T); X=(X-p[3])/k; Z=(p[4]-Y)/k; c,z=np.cos(p[1]),np.sin(p[1]); Y=c*T+z*Z; Z2=c*Z-z*T; c,z=np.cos(p[0]),np.sin(p[0]); return np.stack([c*X+z*Y,-z*X+c*Y,Z2],-1)
    t0,t1=(np.median(Q[np.argsort(np.hypot(Q[:,0]-x,Q[:,1]-y))[:60],2]) for x,y in ((x0,y0),(x1,y1))); h_,k=28,20; u,v=np.meshgrid(np.linspace(0,1,h_+1),np.arange(k)/k*2*np.pi,indexing='ij'); r_=r0+(r1-r0)*u+5*np.sin(np.pi*np.minimum(1,u*1.6)); mi=welt_(x0+(x1-x0)*u+r_*np.cos(v),y0+(y1-y0)*u,t0+(t1-t0)*u+r_*np.sin(v)/p[2]).reshape(-1,3); ac=welt_(x0+(x1-x0)*u,y0+(y1-y0)*u,t0+(t1-t0)*u).reshape(-1,3); n0=len(V); i,j=(z.ravel() for z in np.meshgrid(np.arange(h_),np.arange(k),indexing='ij')); a_=n0+i*k+j; b_=n0+i*k+(j+1)%k
    f_=np.vstack([np.stack([a_,a_+k,b_],1),np.stack([b_,a_+k,b_+k],1)]); n_=mi-ac; n_/=np.linalg.norm(n_,axis=1,keepdims=True); V=np.vstack([V,mi]); e_=np.cross(V[f_[:,1]]-V[f_[:,0]],V[f_[:,2]]-V[f_[:,0]]); f_=f_ if (e_*n_[f_[:,0]-n0]).sum()>0 else f_[:,::-1]
    N=np.vstack([N,n_]); F=np.vstack([F,f_]).astype(F.dtype); Q=kam(p,V); print('Rohr',np.round([t0,t1],3))
for x0,y0,x1,y1 in A.get('deckel',[]):   # Loch, das die 3D-KI in ein glattes Tuch gerissen hat (Schürze): ein Stück Fläche darüber, gewölbt wie seine Umgebung. Kasten im Foto
    x_,y_=(x1-x0)*.6,(y1-y0)*.6; q=np.nonzero((Q[:,0]>x0-x_)&(Q[:,0]<x1+x_)&(Q[:,1]>y0-y_)&(Q[:,1]<y1+y_)&(Q[:,2]<np.percentile(Q[:,2],60)))[0]; z_=lambda X: np.stack([np.ones(len(X)),X[:,0],X[:,1],X[:,0]**2,X[:,0]*X[:,1],X[:,1]**2],1); X=(Q[q,:2]-[(x0+x1)/2,(y0+y1)/2])/100
    zl=np.round(X*6).astype(int); mi={}; [mi.__setitem__(tuple(c_),min(mi.get(tuple(c_),9),y_)) for c_,y_ in zip(zl,V[q,1])]; g_=np.array([V[i,1]<mi[tuple(c_)]+.02 for i,c_ in zip(q,zl)])
    g_&=V[q,1]<np.median(list(mi.values()))+.05   # was im Loch dahinter zu sehen ist, zählt nicht
    for _ in range(8): b_=np.linalg.lstsq(z_(X[g_]),V[q[g_],1],rcond=None)[0]; r_=V[q,1]-z_(X)@b_; g_=np.abs(r_)<.015
    lin=np.linalg.lstsq(z_(X[g_]),V[q[g_]][:,[0,2]],rcond=None)[0]; k=16; gx,gy=np.meshgrid(np.linspace(x0,x1,k+1),np.linspace(y0,y1,k+1)); Y=np.stack([gx.ravel()-(x0+x1)/2,gy.ravel()-(y0+y1)/2],1)/100; xz=z_(Y)@lin; neu=np.stack([xz[:,0],z_(Y)@b_-.002,xz[:,1]],1); n0=len(V); j=np.arange(k*(k+1)); j=j[j%(k+1)<k]+n0
    V=np.vstack([V,neu]); N=np.vstack([N,np.tile([0,-1.,0],(len(neu),1))]); F=np.vstack([F,np.stack([j,j+k+1,j+1],1),np.stack([j+1,j+k+1,j+k+2],1)]).astype(F.dtype); Q=kam(p,V); print('Deckel',g_.sum(),len(neu))
# ---- Was vorn liegt
def tiefe(Q):
    t=np.full((H,W),9e9); P=Q[F]; n=cv2.setNumThreads(1); ord_=np.argsort(-P[:,:,2].mean(1)); im=np.full((H,W),9.,np.float32)
    for i in ord_: cv2.fillConvexPoly(im,np.round(P[i,:,:2]).astype(np.int32),float(P[i,:,2].mean()))
    return im
D=tiefe(Q); da=D<8
# ---- Umrisse und Zeichnung angleichen: sanftes Verschieben der Fotostellen, die Form bleibt
g=lambda x:cv2.GaussianBlur((x*255).astype(np.uint8),(0,0),4); f=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); f.setFinestScale(2); f.setPatchSize(16); w=f.calc(g(da),g(a),None); w=cv2.GaussianBlur(w,(0,0),14); w*=np.minimum(1,A.get('weg',30)/np.maximum(np.linalg.norm(w,axis=-1,keepdims=True),1e-3))
at=lambda b,q,o=1: np.stack([nd.map_coordinates(b[...,i].astype('f'),[q[:,1],q[:,0]],order=o,mode='nearest') for i in range(b.shape[2])],1)
U=Q[:,:2]+at(w,Q); innen=nd.binary_erosion(a,iterations=2); ix=nd.distance_transform_edt(~innen,return_distances=False,return_indices=True)
C=B[ix[0],ix[1],:3].astype(np.float32)   # Farbe über den Rand hinaus weitergezogen
l_=(C/255)**2.2@np.array([.1,.6,.3],np.float32); wm=innen.astype('f'); gr=cv2.GaussianBlur(l_*wm,(0,0),A.get('licht',45))/(cv2.GaussianBlur(wm,(0,0),A.get('licht',45))+1e-3); gr=gr[ix[0],ix[1]]; C=(np.clip((C/255)**2.2*((np.median(gr[innen])+.004)/(gr+.004))[...,None]**A.get('entlicht',.4)*A.get('hell',2.),0,1)**(1/2.2)*255)   # das Licht des Fotos zum Teil herausrechnen, das Spiel beleuchtet selbst
for x_,y_,r_ in A.get('loch',[]):   # leere Augenlöcher bleiben schwarz
    yy,xx=np.mgrid[:H,:W]; q=np.clip(1.25-np.hypot(xx-x_,yy-y_)/r_,0,.3)/.3*np.clip((60-B[...,:3].max(-1).astype('f'))/25,0,1); C*=(1-.97*cv2.GaussianBlur(q.astype('f'),(0,0),1))[...,None]
TI=None
if 'tinte' in A:   # von der Tinte befallen: Dieser Teil ist flache Zeichnung (Vielecke im Foto, darin alles Farblose samt dem Schwarz dazwischen). Reines Schwarzweiß, Papier gedämpft, damit es nie heller ist als der Held
    f_=B[...,:3].astype('f'); mx_=f_.max(-1); q_=((mx_-f_.min(-1))/(mx_+8)<A.get('farblos',.16))&(mx_>120); P_=np.zeros((H,W),'u1'); [cv2.fillPoly(P_,[np.array(z,np.int32)],1) for z in A['tinte']]; q_=(q_&(P_>0)).astype('u1'); k_=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,)*2)
    q_=cv2.morphologyEx(cv2.morphologyEx(q_,cv2.MORPH_CLOSE,k_(14)),cv2.MORPH_OPEN,k_(7)); q_=cv2.dilate(q_,k_(4)); TI=cv2.GaussianBlur(q_.astype('f'),(0,0),1.5)*(P_>0); g_=np.clip((f_[ix[0],ix[1]]@np.array([.15,.6,.25],'f')-70)/120,0,1); g_=g_*g_*(3-2*g_); C=C*(1-TI[...,None])+(6+(A.get('papier',182)-6)*g_)[...,None]*np.array([1.03,1.,.98],'f')*TI[...,None]
for x_,y_,r_,t_ in A.get('druck',[]):   # was die 3D-KI zu weit vorstehen lässt (Nase unter der Kapuze), zurückdrücken: Bildpunkt, Umkreis, Tiefe
    d=np.hypot(Q[:,0]-x_,Q[:,1]-y_)/r_; k=np.clip(1-d,0,1); k=k*k*(3-2*k)*(Q[:,2]<Q[d<.3,2].min()+.22); V=V+np.outer(k*t_*(N@-np.array([np.sin(p[0])*np.cos(p[1]),np.cos(p[0])*np.cos(p[1]),-np.sin(p[1])])>-.2),np.array([np.sin(p[0])*np.cos(p[1]),np.cos(p[0])*np.cos(p[1]),-np.sin(p[1])]))
hd=nd.map_coordinates(nd.minimum_filter(D,3),[Q[:,1],Q[:,0]],order=0,mode='nearest'); R=np.array([np.sin(p[0])*np.cos(p[1]),np.cos(p[0])*np.cos(p[1]),-np.sin(p[1])]); blick=-(N@R); sicht=np.clip((blick-.10)/.25,0,1)*np.clip(1-(Q[:,2]-hd-.03)/.04,0,1)
G=sp.coo_matrix((np.ones(len(F)*6),(F[:,[0,1,1,2,2,0]].ravel(),F[:,[1,0,2,1,0,2]].ravel())),(len(V),)*2).tocsr(); G.data[:]=1; gl=sp.diags(1/np.maximum(np.asarray(G.sum(1)).ravel(),1))@G
def streue(X,n):
    for _ in range(n): X=.5*X+.5*(gl@X)
    return X
# Die Rückseite nimmt die Farbe der Vorderseite an derselben Stelle, solange dort dasselbe Teil vorn liegt; sonst die Farbe der nächsten sichtbaren Punkte
farbe=at(C,U)[:,::-1]/255.; gut=sicht>.6
for x_,y_,r_ in A.get('nur_vorn',[]): gut&=np.hypot(U[:,0]-x_,U[:,1]-y_)>r_+8
k=cKDTree(V[gut]*[1,.55,1]); d,i=k.query(V*[1,.55,1],k=24); r=np.random.default_rng(3); fern=farbe[gut][i]; w_=1/(d+.02)[...,None]; fern=(fern*w_).sum(1)/w_.sum(1); fern=streue(fern,6)
for x_,y_,r_,f_ in A.get('haar',[]):   # Hinterkopf, den das Foto nicht zeigt: Strähnen vom Wirbel aus statt einer glatten Kappe. Bildpunkt der Kopfmitte, Umkreis, Farbe
    k=np.clip((1-np.hypot(Q[:,0]-x_,Q[:,1]-y_)/r_)/.12,0,1); M_=V[k>.5]; m_=M_.mean(0); az=np.arctan2(V[:,1]-m_[1],V[:,0]-m_[0]); z_=np.random.default_rng(5); s_=sum(np.sin(az*n_+z_.uniform(0,6.3)+(V[:,2]-m_[2])*z_.uniform(-9,9)) for n_ in (17,23,31,43,59,71))/3.5; k=k[:,None]; fern=fern*(1-k)+k*np.array(f_)*np.clip(.8+.5*s_,.25,1.7)[:,None]
durch=np.clip(1-(Q[:,2]-hd-A.get('dick',.35))/.15,0,1)*(1-0*blick)   # so tief unter der Vorderseite gilt das Foto noch
ohne=np.clip((blick+.45)/.35,0,1)   # nur bei Rückseiten, streifend gesehene Flächen würden Schlieren ziehen
hinten=np.clip((-blick-.25)/.25,0,1)*durch; 
for x_,y_,r_ in A.get('nur_vorn',[]): hinten*=np.clip((np.hypot(U[:,0]-x_,U[:,1]-y_)-r_)/15,0,1)   # Gesicht: darf nicht auf der Rückseite erscheinen
sicht=streue(np.maximum(sicht,hinten*.9),1)
# ---- Gelenke: im Foto gezeigt, die Tiefe ist die Mitte des Körpers dort
rm=trimesh.ray.ray_triangle.RayMeshIntersector(m)
def raum(q,tief=None):
    """Bildpunkt -> Raum: Strahl durch die Form, Mitte zwischen Ein- und Austritt."""
    q=np.array(q,float); q=q-w[int(np.clip(q[1],0,H-1)),int(np.clip(q[0],0,W-1))]; y,n,s,tx,ty,f_=p
    def welt(T): k=s/(1+f_*T); X=(q[0]-tx)/k; Z=(ty-q[1])/k; c,z=np.cos(n),np.sin(n); Y=c*T+z*Z; Z2=c*Z-z*T; c,z=np.cos(y),np.sin(y); return np.array([c*X+z*Y,-z*X+c*Y,Z2])
    if tief is not None: return welt(tief)
    o=welt(-1.8); e=welt(1.8); r_=(e-o)/np.linalg.norm(e-o); h,_,_=rm.intersects_location([o],[r_])
    if len(h)<2: j=np.argmin(np.linalg.norm(Q[:,:2]-q,axis=1)); print('neben der Figur',q,flush=True); return V[j]
    t=np.sort((h-o)@r_); t=t[np.r_[True,np.diff(t)>.004]]; return o+r_*(t[0]+t[1])/2 if len(t)>1 else o+r_*t[0]
E={}
for n_,(ka,kb,eltern) in A['knochen'].items():
    def ort(k):
        if isinstance(k,str): b_,e_=k.split(':'); return np.array(E[b_][0 if e_=='a' else 1])
        if isinstance(k[0],list): return (raum(k[0])+raum(k[1]))/2
        return raum(k[:2],k[2] if len(k)>2 else None)
    E[n_]=(ort(ka).tolist(),ort(kb).tolist(),eltern)
fuss=np.percentile(V[:,2],.05); mitte=np.mean([E[k][0] for k in E if k.startswith('becken') or k=='leib'][:1],0); ver=np.array([mitte[0],mitte[1],fuss]);
for n_,(ka,kb) in A.get('fest',{}).items(): E[n_]=((np.array(ka)+ver).tolist(),(np.array(kb)+ver).tolist(),E[n_][2])   # Gelenke, die man im Foto nicht zeigen kann: Ort in der fertigen Figur
# ---- Gewichte: Weg durch den Körper zum nächsten Knochen, damit Ärmel nicht am Rock kleben
h=A.get('zelle',.014); lo=V.min(0)-3*h; dim=np.ceil((V.max(0)-lo)/h).astype(int)+3; vol=np.zeros(dim,bool); vol[tuple(((np.r_[S,V]-lo)/h).astype(int).T)]=True
for z in range(dim[2]): vol[:,:,z]=nd.binary_fill_holes(vol[:,:,z])
nr=np.full(dim,-1); J=np.argwhere(vol); nr[tuple(J.T)]=np.arange(len(J)); K_=[]
for o in np.argwhere(np.ones((3,3,3)))-1:
    if tuple(o)<=(0,0,0): continue
    n=nr[tuple(np.clip(J+o,0,dim-1).T)]; q=n>=0; K_.append((np.flatnonzero(q),n[q],np.full(q.sum(),np.linalg.norm(o)*h)))
x,y,z=[np.concatenate(q) for q in zip(*K_)]; Gv=sp.coo_matrix((z,(x,y)),(len(J),)*2).tocsr(); kd=cKDTree(J*h+lo+h/2); nam=[n for n in E if n not in A.get('ohne',[])]+[f'{t}{i}.{s_}' for s_ in 'RL' for i in range(1,A.get('beine',{}).get('je',0)+1) for t in 'hks']; vi=kd.query(V)[1]; W_=np.zeros((len(V),len(nam)))
bein=np.full(len(J),-1)   # Spinnenbeine: von jeder Fußspitze aus am Bein entlang bis zum Leib, daraus Gelenke und Zugehörigkeit
if 'beine' in A:
    z=A['beine']; PJ=J*h+lo+h/2-ver; tief=np.flatnonzero(PJ[:,2]<z['spitze']); _,l_=sp.csgraph.connected_components(Gv[tief][:,tief]); sp_=[tief[l_==i][PJ[tief[l_==i],2].argmin()] for i in range(l_.max()+1)]; sp_=[i for i in sp_ if PJ[i,2]<z['spitze']*.9]; print('Fußspitzen',len(sp_)); LI=[]; radj=np.zeros(len(J),bool)
    for y in A.get('scheibe',[]): c=np.array(E[y['knochen']][0])-ver; n_=np.array(E[y['knochen']][1])-ver-c; n_/=np.linalg.norm(n_); d=(PJ-c)@n_; radj|=(np.abs(d)<y['dick'])&(np.linalg.norm(PJ-c-d[:,None]*n_,axis=1)<y['r'])
    for i in sp_:
        d=dijkstra(Gv,directed=False,indices=i,limit=1.8); c=[PJ[i]]; t=.03; teil=[(np.flatnonzero(d<.016),.03)]
        while t<1.7:
            q=np.flatnonzero((d>=t-.015)&(d<t+.015)&~radj); q=q[np.linalg.norm(PJ[q]-c[-1],axis=1)<.085]
            if len(q)<3 or np.linalg.norm((PJ[q].mean(0)-np.array(z['leib']))[:2]*[1,z.get('schmal',.5)])<z['breit'] : break
            teil.append((q,t)); c.append(PJ[q].mean(0)); t+=.03
        LI.append((np.array(c),teil))
    for s_ in 'RL':
        for nr_,(c,teil) in enumerate(sorted([l for l in LI if (l[0][0][0]<z['leib'][0])==(s_=='R')],key=lambda l:l[0][0][1]),1):
            kn=int(c[:,2].argmax()); kn=min(kn,len(c)-2); an=int(round(kn*z.get('knoechel',.5))); print(f'Bein {nr_}.{s_}',len(c),np.round(c[[0,an,kn,-1]],2).tolist())
            if c[-1][2]>.55: c=np.r_[c[:kn+1],[[z['leib'][0]+(-.17 if s_=='R' else .17),.12,.44]]]   # hinten verdeckt das Rad die Hüfte
            for t_,(a_,b_,e_) in {'h':(-1,kn,'leib'),'k':(kn,an,f'h{nr_}.{s_}'),'s':(an,0,f'k{nr_}.{s_}')}.items(): E[f'{t_}{nr_}.{s_}']=((c[a_]+ver).tolist(),(c[b_]+ver).tolist(),e_)
            for q,t in teil: k=t/.03; bein[q]=nam.index(('s' if k<an else 'k' if k<kn else 'h')+f'{nr_}.{s_}')
    ja=np.flatnonzero(bein>=0); frei=np.flatnonzero((bein<0)&~radj&(np.linalg.norm((PJ-np.array(z['leib']))[:,:2]*[1,.6],axis=1)>z['breit'])); d,i=cKDTree(PJ[ja]).query(PJ[frei]); bein[frei[d<.09]]=bein[ja[i[d<.09]]]   # Garnreste und Lücken hängen am nächsten Bein
for j,n in enumerate(nam): i=np.unique(kd.query(np.linspace(E[n][0],E[n][1],30))[1]); q=dijkstra(Gv,directed=False,indices=i,min_only=True)[vi]; q[~np.isfinite(q)]=9; W_[:,j]=q/A.get('staerke',{}).get(n,A.get('staerke',{}).get(n.split('.')[0],1))
print('Netzstücke',sp.csgraph.connected_components(Gv)[0]); 
if 'beine' in A:
    fest_=bein[vi]; W_[:,[j for j,n in enumerate(nam) if n[1:2].isdigit()]]=99; W_[fest_>=0]=99; W_[fest_>=0,fest_[fest_>=0]]=0   # wer zu keinem Bein gehört, gehört zum Leib
W_=np.eye(len(nam))[W_.argmin(1)]; W_=streue(W_,A.get('weich',14))
def flicke(vor):
    """Löcher, die beim Trennen entstehen (Hand klebte am Rock), mit einem Fächer schließen, sonst schaut man in die Figur."""
    global F
    ka=lambda F: {(int(f[i]),int(f[(i+1)%3])) for f in F for i in range(3)}
    k=ka(F); alt=ka(vor); r=dict(b[::-1] for b in k if b[::-1] not in k and b[::-1] in alt); neu=[]   # nur Ränder, die gerade erst entstanden sind
    while r:
        a,b=r.popitem(); L=[a]
        while b in r and b not in L: L.append(b); b=r.pop(b)
        if b==L[0] and 3<=len(L)<900: c=min(range(len(L)),key=lambda i:np.linalg.norm(V[L]-V[L[i]],axis=1).max()); L=L[c:]+L[:c]; neu+=[(L[0],L[i],L[i+1]) for i in range(1,len(L)-1)]
    print('geflickt',len(neu)); F=np.vstack([F,np.array(neu,F.dtype)]) if neu else F
vor_=F
for n_,x0,y0,x1,y1,r_,weg_ in A.get('zu',[]):   # Kasten im Foto: Was darin weiter als r_ von den genannten Knochen entfernt ist, gehört nicht zu ihnen, sondern zu n_ (ein Rockzipfel, der hinter der Hand am Arm klebt)
    ab_=lambda k: (lambda a_,b_2: np.linalg.norm(V-a_-np.clip((V-a_)@(b_2-a_)/((b_2-a_)@(b_2-a_)),0,1)[:,None]*(b_2-a_),axis=1))(*map(np.array,E[k][:2]))
    d=np.min([ab_(k) for k in weg_],0); q=(U[:,0]>x0)&(U[:,0]<x1)&(U[:,1]>y0)&(U[:,1]<y1); print('zu',n_,q.sum(),(q&(d>r_)).sum(),np.round(np.percentile(d[q],[5,25,50,75,95]),3),{k:np.round(np.array(E[k][:2])-ver,2).tolist() for k in weg_}); q&=d>r_; W_[q]=np.eye(len(nam))[nam.index(n_)]; an_=~q&(W_[:,[nam.index(k) for k in weg_]].sum(1)>.4); F=F[~(q[F].any(1)&an_[F].any(1))]   # angewachsene Flächen dazwischen fallen weg, sonst ziehen sie sich wie ein Tuch
if A.get('flicken') and len(vor_)>len(F): flicke(vor_)
def trenne():
    global F,W_
    vor=F
    for a_,b_ in A.get('los',[]):   # zwei Teile, die nur aneinanderliegen (Klauenarm auf der Armlehne): jeder Punkt gehört ganz zu einem, was sie verbindet, fällt weg
        ja,jb=([nam.index(k) for k in q_] for q_ in (a_,b_)); wa,wb=W_[:,ja].sum(1),W_[:,jb].sum(1); q=wa>=wb; W_[np.ix_(q&(wb>0),jb)]=0; W_[np.ix_(~q&(wa>0),ja)]=0; W_/=np.maximum(W_.sum(1,keepdims=True),1e-6); q=wa>np.maximum(wb,.35); r_=wb>np.maximum(wa,.35); F=F[~(q[F].any(1)&r_[F].any(1))]
    if A.get('flicken') and len(vor)>len(F): flicke(vor)
trenne()
for z in A.get('rock',[]):   # Rock und Schöße: hängen an der Hüfte und folgen beiden Beinen
    ob,un=(raum(z[k_])[2] for k_ in ('oben','unten')); b_=z.get('breit',.2); q=(V[:,2]<ob+.03)&(V[:,2]>un); arm=sum(W_[:,j] for j,n in enumerate(nam) if n.startswith(('arm','elle','hand','finger','klaue','stange'))); q=q&(arm<.4)
    if 'innen' in z:   # unter dem Saum schauen Beine heraus: nur die äußere Hülle gehört zum Rock
        q&=~((np.min([np.linalg.norm(V-a_-np.clip((V-a_)@(b_2-a_)/((b_2-a_)@(b_2-a_)),0,1.2)[:,None]*(b_2-a_),axis=1) for a_,b_2 in [map(np.array,E['bein.'+s_][:2]) for s_ in 'LR']],0)<z.get('bein',.075))&(V[:,2]<raum(z['innen'])[2]))
    q=streue(q.astype(float),8)[:,None]; mx=V[:,0]-(E['schenkel.L'][0][0]+E['schenkel.R'][0][0])/2; L=np.clip(mx/b_+.5,0,1); L=L*L*(3-2*L); t=np.clip((V[:,2]-un)/(ob-un),0,1); hf=.30+.70*t**.8; Z=np.zeros_like(W_); Z[:,nam.index('becken')]=hf
    for s_,g_ in (('L',L),('R',1-L)): Z[:,nam.index('schenkel.'+s_)]=(1-hf)*g_*.75; Z[:,nam.index('bein.'+s_)]=(1-hf)*g_*.25
    W_=W_*(1-q)+Z*q
if A.get('rock'): trenne()   # der Rock hat an seinem Rand wieder etwas in die Arme gemischt
for z in A.get('scheibe',[]):   # starre Scheibe (Rad): alles darin gehört nur zu diesem Knochen
    c=np.array(E[z['knochen']][0]); n_=np.array(E[z['knochen']][1])-c; n_/=np.linalg.norm(n_); d=(V-c)@n_; r_=np.linalg.norm(V-c-d[:,None]*n_,axis=1); q=(np.abs(d)<z['dick'])&(r_<z['r'])|(r_<z.get('nabe',0))&(d>0)&(d<.2); W_[q]=np.eye(len(nam))[nam.index(z['knochen'])]; k=~q&(W_[:,nam.index(z['knochen'])]>0); W_[k,nam.index(z['knochen'])]=0; W_[k&(W_.sum(1)<.02),nam.index('leib')]=1; W_/=W_.sum(1,keepdims=True); F=F[q[F].all(1)|~q[F].any(1)]   # was sich dreht, darf nirgends angewachsen sein
V=V-ver; E={k:((np.array(a_)-ver).tolist(),(np.array(b_)-ver).tolist(),e) for k,(a_,b_,e) in E.items()}
if A.get('vorne'):   # von der Seite fotografiert (Tiere): so weit drehen, dass die Nase nach -y zeigt wie bei allen anderen, damit Gang und Haltungen gelten
    c_,s_=np.cos(np.radians(A['vorne'])),np.sin(np.radians(A['vorne'])); R_=np.array([[c_,-s_,0],[s_,c_,0],[0,0,1.]]); V=V@R_.T; Eb=E; E={k:((R_@a_).tolist(),(R_@b_).tolist(),e) for k,(a_,b_,e) in E.items()}
else: Eb=E
if A.get('flicken'):   # Krümel, die beim Trennen übrig bleiben
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    k_=np.vstack([F[:,[0,1]],F[:,[1,2]]]); c_=connected_components(coo_matrix((np.ones(len(k_)),(k_[:,0],k_[:,1])),(len(V),len(V))),False)[1]; n_=np.bincount(c_[F[:,0]],minlength=c_.max()+1); print('Krümel',(n_[c_[F[:,0]]]<260).sum()); F=F[n_[c_[F[:,0]]]>=260]
for k_,g_,o_ in A.get('blass',[]):   # gezeichnetes Teil, dessen Oberseite und Rückseite das Foto nicht zeigt (Kerze): dort Papier statt der weitergezogenen Kontur. Knochen, Helligkeit 0 bis 1, ab welcher Neigung nach oben auch das Foto weicht (2: nie)
    n_=np.zeros_like(V); f_=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); [np.add.at(n_,F[:,i],f_) for i in range(3)]; n_/=np.linalg.norm(n_,axis=1,keepdims=True)+1e-9; q=W_[:,nam.index(k_)]>.5; fern=np.array(fern); fern[q]=g_; sicht=np.where(q&(n_[:,2]>o_),0,sicht)
np.savez_compressed(ziel,V=V.astype('f'),F=F,uv=np.stack([U[:,0]/W,1-U[:,1]/H],1).astype('f'),sicht=sicht.astype('f'),farbe=fern.astype('f'),W=W_.astype('f'),namen=nam,knochen=json.dumps(E)); cv2.imwrite(ziel[:-4]+'_farbe.jpg',C.astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,96])
if TI is not None: cv2.imwrite(ziel[:-4]+'_tinte.png',(np.clip(TI,0,1)[ix[0],ix[1]]*255).astype(np.uint8))
if 'glut' in A:   # glühende Risse leuchten selbst: was im Foto klar orange ist, etwas breiter, damit man es in Spielgröße noch sieht (Kreise: Lippen und Augen gehören nicht dazu)
    f_=B[...,:3].astype('f'); q_=np.clip((f_[...,2]-1.4*np.maximum(f_[...,1],f_[...,0])-12)/34,0,1)*innen; h_=f_@np.array([.2,.6,.2],'f'); r_=np.clip((cv2.morphologyEx(h_,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(11,11)))-h_-13)/22,0,1)*innen
    for x_,y_,k_ in A['glut']: yy,xx=np.mgrid[:H,:W]; q_=q_*(np.hypot(xx-x_,(yy-y_)*1.6)>k_)
    g_=np.clip(np.maximum(cv2.GaussianBlur(q_,(0,0),1.1)*2.2,cv2.GaussianBlur(r_*np.clip(cv2.GaussianBlur(q_,(0,0),13)*16,0,1),(0,0),.7)*.75),0,1); cv2.imwrite(ziel[:-4]+'_glut.png',(g_*255).astype(np.uint8))
if len(sys.argv)>5:
    b=np.clip(B[...,:3]*1.7,0,255).astype(np.uint8).copy(); co,_=cv2.findContours(da.astype('u1'),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE); cv2.drawContours(b,co,-1,(255,200,0),1)
    for n_,(x_,y_,_) in Eb.items():
        q=kam(p,np.array([x_,y_])+ver)[:,:2]; q=q+at(w,q); cv2.line(b,*[tuple(int(v) for v in z) for z in q],(80,255,80),2); cv2.circle(b,tuple(int(v) for v in q[0]),5,(80,80,255),-1); cv2.putText(b,n_,tuple(int(v) for v in q.mean(0)),0,.45,(255,255,255),1)
    r=np.random.default_rng(5).random((len(nam),3)); f3=W_@r; o=np.zeros_like(b); P=Q[F]
    for i in np.argsort(-P[:,:,2].mean(1)): cv2.fillConvexPoly(o,np.round(P[i,:,:2]).astype(np.int32),tuple((f3[F[i]].mean(0)*255*(.35+.65*max(0,blick[F[i]].mean()))).tolist()))
    j=[max(0,xs.min()-60),min(W,xs.max()+60)]; cv2.imwrite(sys.argv[5],np.hstack([b[:,j[0]:j[1]],o[:,j[0]:j[1]]]))
