"""Übersicht aus gerechneten Bildern: python3 zeig.py <werk> <name> aus.jpg [bilder] : oben alle Lichter, darunter L, R, H einzeln."""
import sys,glob,numpy as np,OpenEXR,os
from PIL import Image
w,n,aus=sys.argv[1:4]; F=sys.argv[4].split(',') if len(sys.argv)>4 else [os.path.basename(p)[:-4] for p in sorted(glob.glob(f'{w}/geg/{n}/*.exr'),key=os.path.getmtime)]
nurs=len(F)>6
def lies(p):
    C={}
    for t in OpenEXR.File(p).parts:
        for k,c in t.channels.items(): C[(t.header.get('name','')+'.'+k)]=c.pixels
    return C
R=[]
for f in F:
    C=lies(f'{w}/geg/{n}/{f}.exr'); 
    if f==F[0]: print(sorted(C)[:60])
    def g(s): 
        for k,v in C.items():
            if s in k: 
                v=np.asarray(v,np.float32)
                if v.ndim==3: return v
        return None
    X=[g('Combined')]+[g('Combined_'+l) for l in ('L','R','H')]
    a=X[0][...,3:4] if X[0].shape[-1]>3 else 1; sp=[]
    for x in X[:1 if nurs else 4]: r=np.clip(x[...,:3]*.8,0,1)**(1/2.2); h=np.array([.28,.30,.34]); y=r*1+h*(1-np.clip(a,0,1)); h2=y.shape[0]//2*2; w2=y.shape[1]//2*2; y=y[:h2,:w2].reshape(h2//2,2,w2//2,2,3).mean((1,3)); sp.append(y)
    R.append(np.concatenate(sp,0))
if nurs: m=int(np.ceil(len(R)/7)); R+= [np.zeros_like(R[0])]*(m*7-len(R)); B=np.concatenate([np.concatenate(R[i*7:i*7+7],1) for i in range(m)],0)
else: B=np.concatenate(R,1)
Image.fromarray((np.clip(B,0,1)*255).astype('uint8')).save(aus,quality=92); print(B.shape)
