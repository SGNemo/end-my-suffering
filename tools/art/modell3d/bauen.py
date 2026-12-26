"""Macht aus einem rohen 3D-Modell (GLB aus einer 3D-KI) eine Spielfigur:
   python bauen.py <figur.json> <roh.glb> <ordner mit drehblatt> <ziel.glb> [dreiecke] [bildgroesse]
Legt es auf das Drehblatt, malt die Farbe aus den vier gezeichneten Ansichten auf, setzt es an die Knochen des Grundmodells und den Umhang an ein Stoffgitter.
Kein Blender noetig: numpy scipy scikit-image pillow trimesh opencv-python-headless numba xatlas fast-simplification"""
import sys, json, struct, io, numpy as np, trimesh, cv2, xatlas, fast_simplification, numba as nb
from PIL import Image
from scipy import ndimage as nd, sparse as sp
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree

NB = ['hips','spine','chest','upperChest','neck','head'] + [s+b for s in ('left','right') for b in ('Shoulder','UpperArm','LowerArm','Hand','UpperLeg','LowerLeg','Foot')]
ENDE = {'hips':'spine','spine':'chest','chest':'upperChest','upperChest':'neck','neck':'head','Shoulder':'UpperArm','UpperArm':'LowerArm','LowerArm':'Hand','UpperLeg':'LowerLeg','LowerLeg':'Foot','Foot':'Toes'}

@nb.njit(cache=True)
def raster(P, F, w, h, tief, wer, bary):
    for t in range(len(F)):
        a, b, c = P[F[t,0]], P[F[t,1]], P[F[t,2]]
        x0=max(0,int(np.floor(min(a[0],b[0],c[0])))); x1=min(w-1,int(np.ceil(max(a[0],b[0],c[0]))))
        y0=max(0,int(np.floor(min(a[1],b[1],c[1])))); y1=min(h-1,int(np.ceil(max(a[1],b[1],c[1]))))
        D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(D)<1e-12: continue
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                u=((b[0]-x)*(c[1]-y)-(c[0]-x)*(b[1]-y))/D; v=((c[0]-x)*(a[1]-y)-(a[0]-x)*(c[1]-y))/D; k=1-u-v
                if u<-1e-4 or v<-1e-4 or k<-1e-4: continue
                z=u*a[2]+v*b[2]+k*c[2]
                if z>tief[y,x]: tief[y,x]=z; wer[y,x]=t; bary[y,x,0]=u; bary[y,x,1]=v; bary[y,x,2]=k

def zeichne(P, F, w, h):
    t=np.full((h,w),-1e9); i=np.full((h,w),-1,np.int64); b=np.zeros((h,w,3)); raster(P.astype(float),F.astype(np.int64),w,h,t,i,b); return t,i,b

class Blatt:
    """Die vier Ansichten: Ort im Raum -> Bildpunkt, dazu Maske und Farbe."""
    def __init__(s, A, ordner):
        s.A=A; s.rgb=np.asarray(Image.open(f"{ordner}/{A['blatt']}").convert('RGB')).astype(np.float32); g=np.median(s.rgb[:40].reshape(-1,3),0)
        m=nd.binary_opening(np.abs(s.rgb-g).max(2)>13,iterations=2); L,n=nd.label(m); gr=nd.sum(m,L,range(1,n+1)); m=nd.binary_fill_holes(np.isin(L,np.flatnonzero(gr>4000)+1)); s.maske=m
        # Farbe ueber den Rand hinaus weiterziehen, sonst faerbt der graue Grund die Kanten
        innen=nd.binary_erosion(m,iterations=3); idx=nd.distance_transform_edt(~innen,return_distances=False,return_indices=True); s.farbe=s.rgb[idx[0],idx[1]]
        idx=nd.distance_transform_edt(~nd.binary_erosion(m,iterations=10),return_distances=False,return_indices=True); s.innen=s.rgb[idx[0],idx[1]]   # ohne Umrisslinie, fuer Flaechen, die man nur streifend sieht
        L,n=nd.label(nd.binary_dilation(m,iterations=4)); s.kasten={}
        for k,c in A['ansichten'].items(): i=np.bincount(L[:, int(c)-20:int(c)+20].ravel(),minlength=n+1); i[0]=0; b=nd.find_objects(L)[i.argmax()-1]; s.kasten[k]=(b[1].start+4,b[1].stop-4,b[0].start+4,b[0].stop-4)
    # Achse quer im Bild, Vorzeichen, Achse zum Betrachter, Vorzeichen
    R={'vorn':(0,1,2,1),'links':(2,-1,0,1),'hinten':(0,-1,2,-1),'rechts':(2,1,0,-1)}
    def punkte(s,k,P): q,v,t,w=s.R[k]; return np.stack([s.A['ansichten'][k]+v*P[:,q]/s.A['px'], s.A['fuss']-P[:,1]/s.A['px'], w*P[:,t]/s.A['px']],1)

def ausrichten(V, B):
    """Kasten des Modells auf die Umrisse des Blatts legen, je Achse einzeln."""
    A=B.A; px=A['px']; k=B.kasten; q=lambda n,v:[(x-A['ansichten'][n])*px*v for x in k[n][:2]]
    x=sorted(q('vorn',1)); x2=sorted(q('hinten',-1)); z=sorted(q('links',-1)); z2=sorted(q('rechts',1)); soll=np.array([[(x[0]+x2[0])/2,0,(z[0]+z2[0])/2],[(x[1]+x2[1])/2,(A['fuss']-A['oben'])*px,(z[1]+z2[1])/2]])
    a,b=V.min(0),V.max(0); print('Kasten Modell',a,b,'Blatt',soll.tolist()); V=(V-a)/(b-a)*(soll[1]-soll[0])+soll[0]
    # Danach Hoehe fuer Hoehe: Breite und Tiefe der Umrisse angleichen (die KI kennt nur die Vorderansicht)
    Y=np.arange(.02,soll[1][1]-.02,.02)
    for ax,sicht in ((0,('vorn','hinten')),(2,('links','rechts'))):
        P=[]; k_=B.kasten
        for y in Y:
            v=V[np.abs(V[:,1]-y)<.015][:,ax]; e=[]
            for n in sicht:
                vz=1 if B.R[n][1]>0 else -1; c=int(A['ansichten'][n]); x0,x1=k_[n][:2]; r=np.flatnonzero(B.maske[int(A['fuss']-y/px),x0-3:x1+3])+x0-3-c; q=np.sort(r[[0,-1]]*px*vz); e.append(q)
            e=np.mean(e,0); 
            if ax==2 and y<A.get('fuss_z',[0])[0]: e=np.array(A['fuss_z'][1:])
            P.append([v.min(),v.max(),*e])
        P=np.array(P); k=np.clip((P[:,3]-P[:,2])/(P[:,1]-P[:,0]),.6,1.35); m=(P[:,2]+P[:,3])/2-k*(P[:,0]+P[:,1])/2; k,m=[nd.gaussian_filter1d(nd.median_filter(q,5,mode='nearest'),3,mode='nearest') for q in (k,m)]
        if ax==0: w=np.clip((1.0-Y)/.12,0,1); k=1+(k-1)*w; m=m*w
        V[:,ax]=V[:,ax]*np.interp(V[:,1],Y,k)+np.interp(V[:,1],Y,m); print('Achse',ax,'Dehnung',k.min().round(2),k.max().round(2),'Versatz',m.min().round(3),m.max().round(3))
    return V

def decke(V, F, blick):
    """Welche Punkte sieht man aus dieser Richtung? blick: +1 von hinten (-z)."""
    P=np.stack([V[:,0]/.004+200, V[:,1]/.004+20, -V[:,2]],1); t,_,_=zeichne(P,F,400,500); return t

def nachbarn(V,F): e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); n=len(V); G=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr(); G.data[:]=1; return G
def streue(W,G,n):
    M=sp.diags(1/np.maximum(np.asarray(G.sum(1)).ravel(),1))@G
    for _ in range(n): W=.5*W+.5*(M@W)
    return W

def main(fig, roh, ordner, ziel, zahl=26000, bild=2048):
    A=json.load(open(fig)); B=Blatt(A,ordner); J={k:np.array(v,float) for k,v in A['gelenke'].items()}
    for k in list(J):
        if k.startswith('left'): J['right'+k[4:]]=J[k]*[-1,1,1]
    m=trimesh.load(roh,force='mesh',process=False); m=trimesh.Trimesh(m.vertices,m.faces,process=True); V=ausrichten(np.asarray(m.vertices),B); F=np.asarray(m.faces)
    if len(F)>zahl:   # Kopf vorher vergroessern: Er behaelt mehr Dreiecke
        y=np.linspace(-.1,2,2101); s=1+2.2*np.clip((y-A['kopf'][0])/.1,0,1); Yk=np.r_[0,np.cumsum((s[1:]+s[:-1])/2*np.diff(y))]; k=np.interp(V[:,1],y,s)[:,None]; U=V*k; U[:,1]=np.interp(V[:,1],y,Yk)
        U,F=fast_simplification.simplify(U.astype(np.float32),F.astype(np.int32),target_count=zahl,agg=3); V=U.astype(float); V[:,1]=np.interp(U[:,1],Yk,y); V[:,[0,2]]/=np.interp(V[:,1],y,s)[:,None]
    m=trimesh.Trimesh(V,F,process=True); V,F=np.asarray(m.vertices),np.asarray(m.faces); N=np.asarray(m.vertex_normals); print('Punkte',len(V),'Dreiecke',len(F))
    # ---- Umhang: was von hinten zuoberst liegt, samt Innenseite
    T=A['tuch']; t=decke(V,F,1); hinten=nd.map_coordinates(t,[V[:,1]/.004+20,V[:,0]/.004+200],order=0,mode='nearest'); d=hinten+V[:,2]   # Abstand hinter der hintersten Flaeche
    arm=np.zeros(len(V),bool)
    for s in (1,-1):
        for a,b,r in (('leftUpperArm','leftLowerArm',.06),('leftLowerArm','leftHand',.062)):
            p,q=J[a]*[s,1,1],J[b]*[s,1,1]; u=np.clip(((V-p)@(q-p))/((q-p)@(q-p)),0,1.6 if b=='leftHand' else 1); arm|=np.linalg.norm(V-p-u[:,None]*(q-p),axis=1)<r
    winkel=np.degrees(np.arctan2(V[:,0],-(V[:,2]-T['achse']))); tuch=(d<T['dick'])&(V[:,1]<T['oben'])&(V[:,1]>T['unten']-.03)&(np.abs(winkel)<T['winkel'])&~arm
    # Unterhalb der Huefte entscheidet der Abstand zum Bein: aussen und hinten ist Umhang, vorn dazwischen Schurz
    kj=[J['leftUpperLeg'],J['leftLowerLeg'],J['leftFoot']]; hy=[p[1] for p in kj][::-1]; bx,bz=[np.interp(V[:,1],hy,[p[i] for p in kj][::-1]) for i in (0,2)]; ax_=np.abs(V[:,0]); ell=np.hypot((ax_-bx)/T['bein'][0],(V[:,2]-bz)/T['bein'][1]); unten=V[:,1]<.86; bein=(ell<1)|(V[:,1]<T['unten']-.03)
    tuch=np.where(unten,~bein&~arm&((ax_>bx+.09)|(V[:,2]<bz-.05))&(V[:,2]<T['vorn'])&((V[:,1]<.66)|(ax_>.27)|(d<T['dick'])),tuch); G=nachbarn(V,F); c=streue(tuch.astype(float),G,3)>.5; c&=~(unten&(ell<.9))
    F0=F; schnitt=c[F].any(1)&~c[F].all(1)&((V[F][:,:,1].max(1)<1.0)|arm[F].any(1)); F=F[~schnitt]; G=nachbarn(V,F); schurz=unten&~bein&~c&(V[:,1]>.3)
    # ---- Knochen: naechster Knochen auf dem Weg durch den Koerper, dann weich verlaufen
    H=.012; lo=V.min(0)-3*H; dim=np.ceil((V.max(0)-lo)/H).astype(int)+3; vol=np.zeros(dim,bool); pts,_=trimesh.sample.sample_surface(m,400000,seed=1); ok=np.ones(len(pts),bool); ti=cKDTree(V).query(pts)[1]; ok=~c[ti]; I=((pts[ok]-lo)/H).astype(int); vol[tuple(I.T)]=True; vol=nd.binary_closing(vol,iterations=1)
    for z in range(dim[1]): vol[:,z]=nd.binary_fill_holes(vol[:,z])
    nr=np.full(dim,-1); W_=np.argwhere(vol); nr[tuple(W_.T)]=np.arange(len(W_)); E=[]
    for o in np.argwhere(np.ones((3,3,3)))-1:
        if tuple(o)<=(0,0,0): continue
        n=nr[tuple(np.clip(W_+o,0,dim-1).T)]; k=n>=0; E.append((np.flatnonzero(k),n[k],np.full(k.sum(),np.linalg.norm(o)*H)))
    a,b,w=[np.concatenate(x) for x in zip(*E)]; Gv=sp.coo_matrix((w,(a,b)),(len(W_),)*2).tocsr(); kd=cKDTree(W_*H+lo+H/2); D=[]
    for n in NB:
        s='left' if n.startswith('left') else 'right' if n.startswith('right') else ''; e=ENDE.get(n[len(s):]); p=J[n]; q=np.array([0,1.72,0.0]) if n=='head' else J['rightHand'[:0]+s+'Hand']+(np.array(A['handspitze'])*[1 if s=='left' else -1,1,1]-J[s+'Hand']) if n.endswith('Hand') else J[s+e]
        S=np.linspace(p,q,24); 
        if n=='hips': S=np.vstack([S,np.linspace(J['leftUpperLeg'],J['rightUpperLeg'],12)])
        if n in('chest','upperChest'): S=np.vstack([S]+[S+[x,0,0] for x in(-.07,.07)])
        i=np.unique(kd.query(S)[1]); D.append(dijkstra(Gv,directed=False,indices=i,min_only=True))
    D=np.array(D).T; vi=kd.query(V,k=1)[1]; Dv=D[vi]; Dv[~np.isfinite(Dv)]=9
    for i,n in enumerate(NB):  # Beine nicht oberhalb der Huefte, Schultern nur wenig
        if n.endswith('Shoulder'): Dv[:,i]+=.05
    W=np.eye(len(NB))[Dv.argmin(1)]; W=streue(W,G,26)
    # Schurz: haengt an der Huefte und folgt beiden Beinen, links und rechts weich verteilt
    L_=np.clip(V[:,0]/.26+.5,0,1); L_=L_*L_*(3-2*L_); h_=np.clip((V[:,1]-.35)/.6,.25,1); Z=np.zeros_like(W); Z[:,NB.index('hips')]=h_; Z[:,NB.index('leftUpperLeg')]=(1-h_)*L_; Z[:,NB.index('rightUpperLeg')]=(1-h_)*(1-L_); q=streue(schurz.astype(float),G,8)[:,None]; W=W*(1-q)+Z*q
    # ---- Stoffgitter: Spalten rund um den Ruecken, Reihen nach unten, Orte auf dem Umhang selbst
    SP,ZE=T['spalten'],T['reihen']; Y=np.linspace(T['oben'],T['unten'],ZE); K=np.zeros((ZE,SP,3)); C=V[c]; Cw=winkel[c]; rand=[]
    for z,y in enumerate(Y):
        n=np.abs(C[:,1]-y)<.06; lim=np.percentile(np.abs(Cw[n]),97) if n.sum()>20 else rand[-1]; rand.append(lim)
    rand=nd.gaussian_filter1d(np.array(rand),1.2)
    for z,y in enumerate(Y):
        for s in range(SP):
            a=np.radians((2*s/(SP-1)-1)*rand[z]); r=np.hypot(C[:,0],C[:,2]-T['achse']); g=np.exp(-((C[:,1]-y)/.05)**2-(np.degrees(np.angle(np.exp(1j*(np.radians(Cw)-a))))/9)**2)+1e-9*np.exp(-((C[:,1]-y)/.2)**2); R=(r*g).sum()/g.sum(); K[z,s]=[np.sin(a)*R,y,T['achse']-np.cos(a)*R]
    # Gewichte am Gitter, oben weicher Uebergang in den Koerper
    fz=np.clip((T['oben']-V[:,1])/(T['oben']-T['unten'])*(ZE-1),0,ZE-1.001); fs=np.clip((winkel/np.interp(fz,np.arange(ZE),rand)+1)/2*(SP-1),0,SP-1.001); zi,si=fz.astype(int),fs.astype(int); zz,ss=fz-zi,fs-si
    anteil=np.where(c,np.clip((fz-.2)/1.6,0,1),0.); anteil=np.where(c,anteil,0)
    J4=np.zeros((len(V),4),np.uint16); W4=np.zeros((len(V),4))
    for i in range(len(V)):
        L=[(j,W[i,j]*(1-anteil[i])) for j in np.argsort(-W[i])[:4]]
        if anteil[i]>0: L+=[(len(NB)+(zi[i]+a)*SP+si[i]+b,anteil[i]*(zz[i] if a else 1-zz[i])*(ss[i] if b else 1-ss[i])) for a in(0,1) for b in(0,1)]
        L=sorted(L,key=lambda q:-q[1])[:4]; w=np.array([q[1] for q in L]); J4[i]=[q[0] for q in L]; W4[i]=w/w.sum()
    # Haende weg: der Griff kommt vom Grundmodell. Dreiecke zwischen Arm und Umhang reissen auf.
    weg=np.zeros(len(V),bool)
    for s in (1,-1):
        p,q=J['leftLowerArm']*[s,1,1],J['leftHand']*[s,1,1]; u=(q-p)/np.linalg.norm(q-p); weg|=((V-q)@u>.012)&(np.linalg.norm(V-q,axis=1)<.24)&(np.abs(V[:,0])>.33)&~c
    armw=W[:,[i for i,n in enumerate(NB) if n.endswith(('LowerArm','Hand'))]].sum(1)>.5; quer=(c[F].any(1)&armw[F].any(1)); F=F[~(weg[F].any(1)|quer)]
    # ---- Farbe: xatlas, dann je Bildpunkt die Ansicht, die ihn am geradesten sieht
    vm,F2,uv=xatlas.parametrize(V.astype(np.float32),F.astype(np.uint32),N.astype(np.float32)); V2,N2=V[vm],N[vm]; print('nach dem Abwickeln',len(V2),len(F2))
    P=np.c_[uv*bild-.5,np.zeros(len(uv))]; _,wer,ba=zeichne(P,F2,bild,bild); ja=wer>=0; f=F2[wer[ja]]; b=ba[ja][...,None]; pos=(V2[f]*b).sum(1); nor=(N2[f]*b).sum(1); nor/=np.linalg.norm(nor,axis=1,keepdims=True)+1e-9; far=np.zeros((len(pos),3)); ge=np.zeros(len(pos)); best=np.zeros((len(pos),3)); bg=np.full(len(pos),-9.)
    nah=nd.binary_dilation(B.maske,iterations=25)
    for k,(q,v,ax,w) in Blatt.R.items():
        X=B.punkte(k,V); h,wd=B.maske.shape; tief,_,_=zeichne(X,F0,wd,h); S=B.punkte(k,pos); x,y=np.clip(np.rint(S[:,0]).astype(int),0,wd-1),np.clip(np.rint(S[:,1]).astype(int),0,h-1)
        frei=S[:,2]>tief[y,x]-9; hd,_,_=zeichne(X,F0[weg[F0].all(1)],wd,h); frei&=S[:,2]>nd.maximum_filter(hd,27)[y,x]-9; g=np.clip(nor[:,ax]*w,0,1); col=np.stack([nd.map_coordinates(B.farbe[...,i],[S[:,1],S[:,0]],order=1,mode='nearest') for i in range(3)],1); flach=g<.4; col[flach]=B.innen[y,x][flach]
        if k in('links','rechts'):   # Kapuze und Gesicht liegen von der Seite nie genau: Helles (Haut, Haar) gehoert nur auf das Gesicht, Stoff nur auf die Kapuze
            x0,x1,y0,_=B.kasten[k]; y1=int(A['fuss']-A['kopf'][0]/A['px']); L,_=nd.label(nd.binary_closing((B.rgb[y0:y1,x0:x1].max(2)>A['kopf'][2])&nd.binary_erosion(B.maske[y0:y1,x0:x1],iterations=3),iterations=4)); gr=np.bincount(L.ravel()); gr[0]=0; m=np.zeros((h,wd),bool); m[y0:y1,x0:x1]=L==gr.argmax(); hell=nd.binary_dilation(m,iterations=7)[y,x]
            weit=nd.binary_dilation(m,iterations=30)[y0-9:y1+30,x0-9:x1+9]; weit=np.logical_or.accumulate(weit[:,::(-1 if k=='links' else 1)],1)[:,::(-1 if k=='links' else 1)]; st=cv2.inpaint(B.farbe[y0-9:y1+30,x0-9:x1+9].astype(np.uint8),weit.astype(np.uint8),9,cv2.INPAINT_TELEA); tuchbild=B.farbe.copy(); tuchbild[y0-9:y1+30,x0-9:x1+9]=st
            kopf=pos[:,1]>A['kopf'][0]; aussen=kopf&(np.abs(pos[:,0])>A['kopf'][1]); col[aussen]=tuchbild[y,x][aussen]; frei&=~kopf|aussen|hell
        gew=np.where(frei&nah[y,x],np.clip(g-.12,0,1)**6+1e-7*(g>.05),0)*(1.6 if k in('vorn','hinten') else 1); far+=col*gew[:,None]; ge+=gew
    haut=(pos[:,1]<A.get('haut_ab',0))&(far[:,0]>ge*120)&(far[:,0]-far[:,2]>ge*48)&(far[:,0]>far[:,1]*1.22); ge[haut]=0   # Reste der gemalten Haende auf Rock und Umhang
    gut=ge>1e-9; far[gut]/=ge[gut,None]
    if (~gut).any(): far[~gut]=far[gut][cKDTree(np.c_[pos[gut],nor[gut]*.03]).query(np.c_[pos[~gut],nor[~gut]*.03])[1]]*.62   # nie zu sehen: Farbe vom naechsten Nachbarn, dunkler
    print('ohne Ansicht %.1f %%'%(100*(~gut).mean())); tex=np.zeros((bild,bild,3),np.uint8); tex[ja]=np.clip(far,0,255); i=nd.distance_transform_edt(~ja,return_distances=False,return_indices=True); tex=tex[i[0],i[1]]
    buf=io.BytesIO(); Image.fromarray(tex).save(buf,'WEBP',quality=88,method=6); print('Bild',len(buf.getvalue())//1024,'KB')
    schreibe(ziel,V2,N2,uv,J4[vm],W4[vm],F2,buf.getvalue(),{'knochen':NB,'gelenke':{k:v.round(4).tolist() for k,v in J.items()},'tuch':{'spalten':SP,'reihen':ZE,'orte':K.reshape(-1,3).round(4).tolist()}})

def schreibe(ziel,V,N,uv,J,W,F,bild,extra):
    lo,hi=V.min(0),V.max(0); sk=float((hi-lo).max()); teile=[]; views=[]; acc=[]; off=0
    def add(a,typ,ct,norm=False,ziel_=34962,stride=None,mm=None):
        nonlocal off; b=a.tobytes(); b+=b'\0'*(-len(b)%4); views.append({'buffer':0,'byteOffset':off,'byteLength':len(b),**({'target':ziel_} if ziel_ else {}),**({'byteStride':stride} if stride else {})}); off+=len(b); teile.append(b); acc.append({'bufferView':len(views)-1,'componentType':ct,'count':len(a),'type':typ,**({'normalized':True} if norm else {}),**(mm or {})}); return len(acc)-1
    p=np.zeros((len(V),4),np.uint16); p[:,:3]=np.rint((V-lo)/sk*65535); n=np.zeros((len(V),4),np.int8); n[:,:3]=np.rint(N*127); w=np.rint(W*255).astype(int); w[:,0]+=255-w.sum(1)
    at={'POSITION':add(p,'VEC3',5123,True,stride=8,mm={'min':[0,0,0],'max':[int(x) for x in p[:,:3].max(0)]}),'NORMAL':add(n,'VEC3',5120,True,stride=4),'TEXCOORD_0':add(np.rint(np.clip(uv,0,1)*65535).astype(np.uint16),'VEC2',5123,True),'JOINTS_0':add(J.astype(np.uint16),'VEC4',5123),'WEIGHTS_0':add(w.astype(np.uint8),'VEC4',5121,True)}
    ix=add(F.astype(np.uint16 if len(V)<65536 else np.uint32).reshape(-1),'SCALAR',5123 if len(V)<65536 else 5125,ziel_=34963); teile.append(bild+b'\0'*(-len(bild)%4)); views.append({'buffer':0,'byteOffset':off,'byteLength':len(bild)}); off+=len(teile[-1])
    j={'asset':{'version':'2.0','generator':'modell3d/bauen.py'},'extensionsUsed':['KHR_mesh_quantization','EXT_texture_webp'],'extensionsRequired':['KHR_mesh_quantization','EXT_texture_webp'],'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':'figur','extras':{**extra,'lage':[*lo.round(5).tolist(),round(sk,5)]}}],'meshes':[{'primitives':[{'attributes':at,'indices':ix,'material':0}]}],'materials':[{'pbrMetallicRoughness':{'baseColorTexture':{'index':0}},'doubleSided':True}],'textures':[{'extensions':{'EXT_texture_webp':{'source':0}}}],'images':[{'bufferView':len(views)-1,'mimeType':'image/webp'}],'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':off}]}
    s=json.dumps(j,separators=(',',':')).encode(); s+=b' '*(-len(s)%4); b=b''.join(teile); open(ziel,'wb').write(struct.pack('<III',0x46546C67,2,28+len(s)+len(b))+struct.pack('<II',len(s),0x4E4F534A)+s+struct.pack('<II',len(b),0x004E4942)+b); print('fertig',ziel,(28+len(s)+len(b))//1024,'KB')
if __name__=='__main__': a=sys.argv; main(a[1],a[2],a[3],a[4],*[int(x) for x in a[5:]])
