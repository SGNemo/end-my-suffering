"""Legt die gerechneten Bilder eines Gegners in einen Atlas: python3 packen.py <werk> <name> <assets> [auflösung]
geg_<name>_c: Farbe (Wurzel gespeichert) und Umriss. _l: Anteil des Lichts von links, von rechts und des eigenen Leuchtens, Rest kommt von hinten (halb so groß). _v: Weg jedes Punkts zum nächsten Bild, mit umgekehrtem Vorzeichen (so schreibt ihn Blender, FS_GEG dreht es, prüfen mit wegtest.py; ein Viertel), damit die Bewegung fließt."""
import sys,json,os,numpy as np,OpenEXR
from PIL import Image
from scipy import ndimage as nd
w,n,ziel=sys.argv[1:4]; A=float(sys.argv[4]) if len(sys.argv)>4 else dict(riese=1.25).get(n,1.7); # 1.7 reicht bis 1440 Zeilen, mehr kostet nur Speicher der Grafikkarte
D=f'{w}/geg/{n}/'; I=json.load(open(D+'info.json')); B,H,U=I['rahmen']; q=I['q']*2; F=[f'{z}{i}' for z,k in I['zu'] for i in range(k)]
def lies(p):
    C={}
    for t in OpenEXR.File(p).parts:
        for k,c in t.channels.items(): C[k]=np.nan_to_num(np.asarray(c.pixels,np.float32))
    f=lambda s:next(v for k,v in C.items() if k.endswith(s)); A_,L,R,Hi=(f('Combined'),f('Combined_L'),f('Combined_R'),f('Combined_H')); return A_,L,R,Hi,np.maximum(A_[...,:3]-L[...,:3]-R[...,:3]-Hi[...,:3],0),np.stack([f('Vector.Z'),f('Vector.W')],-1)
def klein(x,b,h): return np.stack([np.asarray(Image.fromarray(x[...,i]).resize((b,h),Image.BOX if False else Image.LANCZOS)) for i in range(x.shape[-1])],-1)
b,h=round(B*A),round(H*A); T=[]; lum=lambda x:x[...,:3]@np.array([.3,.55,.15],np.float32)
for f in F:
    X,L,R,Hi,G,V=lies(D+f+'.exr'); a=np.clip(klein(X[...,3:4],b,h),0,1)[...,0]; ys,xs=np.nonzero(a>.02); x0,x1,y0,y1=max(0,xs.min()-3),min(b,xs.max()+4),max(0,ys.min()-3),min(h,ys.max()+4)
    x0-=x0%4; y0-=y0%4; x1=min(b,x1+(-(x1-x0))%4); y1=min(h,y1+(-(y1-y0))%4)   # auf Viertel genau, damit alle drei Bilder deckungsgleich liegen
    c=np.maximum(klein(X[...,:3],b,h),0); w_=nd.gaussian_filter(a,1.)+.02; un=np.stack([nd.gaussian_filter(c[...,i],1.)/w_ for i in range(3)],-1)*a[...,None]; c=np.where(a[...,None]>.5,np.clip(c+.75*(c-un),.55*c,1.6*c),c); l=[np.maximum(klein(nd.median_filter(np.minimum(lum(k),3*lum(X)+.02),3)[...,None],b,h),0)[...,0] for k in (L,R,Hi,G)]; l=[nd.gaussian_filter(k,1.1) for k in l[:3]]+l[3:]   # Farbe entrauscht, die Anteile der Lichter dürfen weicher sein
    vf=np.where(X[...,3:4]>.5,V,0); va=klein((X[...,3:4]>.5).astype(np.float32),b,h); v=klein(vf,b,h)/np.maximum(va,.05)*np.array([1,-1])*A/q; v=np.where(va>.2,v,0)
    T.append((f,c[y0:y1,x0:x1],[k[y0:y1,x0:x1] for k in l],a[y0:y1,x0:x1],v[y0:y1,x0:x1],x0,y0))
# Regal-Packen, alles auf Vielfache von 4
def packe(W):
    o={}; x=y=z=4
    for t in sorted(T,key=lambda t:-t[3].shape[0]):
        hh,ww=(k+(-k)%4+8 for k in t[3].shape)
        if x+ww>W: x=4; y+=z; z=0
        o[t[0]]=(x,y); x+=ww; z=max(z,hh)
    return o,y+z
W=min((abs(packe(k)[1]-k),k) for k in range(max(t[3].shape[1] for t in T)+16,4096,64))[1]; O,Hh=packe(W); W+=-W%8; Hh+=-Hh%8
DUNKLER=dict(ratte=2.5,moorkroete=1.7,musikanten=2.9,pfeifratte=1.6,wachhund=4.4,scheuche=2.0,gummi=3.1,lebmann=1.9,nussknacker=1.9,apfel=1.7,riese=2.1,koch=2.2,kuechenjunge=2.2,waechter=1.9,roggenmuhme=2.1,butzemann=1.8,koehler=3.6,spindelspinne=2.4,torfmann=2.2,tintenhirsch=2.2,galgenrabe=2.2,alraune=2.2,weidenkerl=2.2,herold=2.2,zofe=2.4,henker=2.0,hofgans=2.6,lehnstuhl=2.2,leibjaeger=2.0,leermantel=2.0,mundschenk=2.2,schreiber=2.1,pfaender=2.1,siegelkaefer=1.8,leierkastenmann=2.0,schuldtruhe=2.0,waeger=2.1,wachsmann=2.6,aktenmotte=1.55,ritter=1.9,kerze=2.1)   # helle Kleidung, sonst steht sie als weiße Fläche im Dunkeln
C=np.zeros((Hh,W,3),np.float32); Al=np.zeros((Hh,W),np.float32); LL=np.zeros((Hh,W,4),np.float32); VV=np.zeros((Hh,W,2),np.float32); eigen=lambda t:t[2][3]/np.maximum(sum(t[2]),1e-4); P=np.concatenate([t[1][(t[3]>.9)&(eigen(t)<.3)].max(-1) for t in T]); hell=min(np.percentile(P,99.6),2.2*np.percentile(P,85))*DUNKLER.get(n,1)   # Flammen zählen nicht, sonst wird der Rest dunkel, Glanzlichter dürfen ausbrennen
J={}; LICHT=1e9 if n not in('kerze','waechter','koehler') else .5
for f,c,l,a,v,x0,y0 in T:
    x,y=O[f]; hh,ww=a.shape; s=np.s_[y:y+hh,x:x+ww]; C[s]=c/np.maximum(a,.02)[...,None]/hell; Al[s]=a; LL[s]=np.stack(l,-1); VV[s]=v; J[f]=[x,y,ww,hh,round(B/2*A-x0,2),round((H-U)*A-y0,2)]; g=np.where(a>.5,l[3],0)
    if f=='r0': print('eigenes Licht',round(float(g.sum()),2))
    if g.sum()>LICHT: yy,xx=np.mgrid[:hh,:ww]; J[f]+=[round(float((g*xx).sum()/g.sum()-J[f][4])/A,1),round(float((g*yy).sum()/g.sum()-J[f][5])/A,1)]
# Ränder nach außen ziehen, sonst entstehen helle Säume
SAUM=dict(apfel=.9).get(n,.25)   # hoch: Halbdurchsichtiges am Umriss bekommt die Farbe von innen, sonst sieht fester Teig am Rand wie Plüsch aus
ix=nd.distance_transform_edt(Al<SAUM,return_distances=False,return_indices=True); nah=nd.binary_dilation(Al>0,iterations=6); C=np.where((nah&(Al<SAUM))[...,None],C[ix[0],ix[1]],C*(Al>=SAUM)[...,None])
K=LL[...,:3].reshape(Hh//2,2,W//2,2,3).mean((1,3)); g=LL[...,3].reshape(Hh//2,2,W//2,2).mean((1,3)); s=K.sum(-1)+g; m=s>1e-4; Z=np.where(m[...,None],np.stack([K[...,0],K[...,1],g],-1)/np.maximum(s,1e-4)[...,None],0); jx=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); Z=Z[jx[0],jx[1]]
gw=(Al>.2).astype(np.float32); zahl=gw.reshape(Hh//4,4,W//4,4).sum((1,3)); v=(VV*gw[...,None]).reshape(Hh//4,4,W//4,4,2).sum((1,3))/np.maximum(zahl,1)[...,None]
for k in J.values():   # Weg der nächsten Stelle bis an den Rand des Kastens, sonst findet der Zeichner Dünnes nicht wieder und zeigt es doppelt
    x,y,ww,hh=[z//4 for z in k[:4]]; s=np.s_[y:y+hh,x:x+ww]; jx=nd.distance_transform_edt(zahl[s]<1,return_distances=False,return_indices=True); v[s]=v[s][jx[0],jx[1]]
gr=float(np.percentile(np.abs(v),99.95)*1.05+.01)
u8=lambda x:(np.clip(x,0,1)*255+.5).astype('uint8')
Image.fromarray(np.dstack([u8(np.sqrt(np.clip(C,0,1))),u8(Al)])).save(f'{ziel}/geg_{n}_c.webp',quality=86,alpha_quality=90,method=6,exact=True)
Image.fromarray(u8(Z)).save(f'{ziel}/geg_{n}_l.webp',quality=84,method=6)
# Wurzel: In der Ruhe sind Wege kleiner als ein Bildpunkt, im Angriff Hunderte. Gerade gespeichert fransten ruhige Ränder aus. FS_GEG quadriert wieder
Image.fromarray(np.dstack([u8(np.sign(v)*np.sqrt(np.minimum(np.abs(v)/gr,1))*.5+.5),np.zeros((Hh//4,W//4),'uint8')])).save(f'{ziel}/geg_{n}_v.webp',lossless=True,method=6)
eilig=[]   # Bilder, nach denen eine Waffe zu weit springt, um dazwischen zu schieben
for f,k in J.items():
    x,y,ww,hh=[z//4 for z in k[:4]]; d=np.hypot(*np.moveaxis(v[y:y+hh,x:x+ww],-1,0)); d=d[d>3]
    if f[0]!='r' and len(d) and np.percentile(d,98)>110*A: eilig.append(f)
GROSS=dict(schreiber=1.2,pfaender=1.18,leierkastenmann=1.18,waeger=1.18,wachsmann=1.16,siegelkaefer=1.25,schuldtruhe=1.1,aktenmotte=1.3,apfel=1.42,lebmann=1.2,gummi=1.18,koch=1.2,nussknacker=1.12,ritter=1.2,riese=1.3,butzemann=1.1,koehler=1.16,herold=1.22,zofe=1.22,henker=1.2,leibjaeger=1.18,lehnstuhl=1.06,leermantel=1.18,mundschenk=1.18,hofgans=1.35,scheuche=1.2,kerze=1.2,waechter=1.2,kuechenjunge=1.2)   # im Spiel größer zeigen, ohne neu zu rechnen: Neben Held (265 hoch) und Ratte muss ein Mensch wie ein Mensch dastehen
g_=GROSS.get(n,1); J={f:k[:6]+[round(z*g_,1) for z in k[6:]] for f,k in J.items()}
import fcntl; sperre=open(D+'../sperre','w'); fcntl.flock(sperre,fcntl.LOCK_EX); p=f'{ziel}/gegner.json'; G=json.load(open(p)) if os.path.exists(p) else {}; G[n]={'w':W,'h':Hh,'a':round(A/g_,4),'v':round(gr,3),'zu':dict(I['zu']),**({'zeit':I['zeit']} if 'zeit' in I else {}),'eilig':eilig,'f':J}; json.dump(dict(sorted(G.items())),open(p,'w'),separators=(',',':')); print(n,W,Hh,'hell',round(float(hell),3),'weg',round(gr,1),[os.path.getsize(f'{ziel}/geg_{n}_{k}.webp')//1024 for k in 'clv'],'KB')
