"""Schreibt platz_<ort>_w neu: oben die Entfernung jedes Bildpunkts, unten links der Wind. python3 tiefe.py <arbeitsordner> <ort> <assets>  (braucht nur aus/<ort>_G.exr, nichts wird neu gerechnet)"""
import cv2,numpy as np,sys,OpenEXR
def schreibe(P,ob,ziel):
    """P: Position in der Szene je Bildpunkt, ob: 1 = geht im Wind. Entfernung y als 1-exp(-(y+14)/22), Himmel ganz weit weg; die Höhe folgt im Shader aus y, weil die Kamera ohne Fluchtpunkt schaut."""
    g=lambda b,w,h:cv2.resize(b,(w,h),interpolation=cv2.INTER_AREA); y=np.where(np.abs(P).sum(2)<1e-6,60,P[...,1]).astype(np.float32); t=1-np.exp(-(np.clip(y,-14,60)+14)/22)
    B=np.zeros((990,1280),np.float32); B[:720]=g(t,1280,720); B[720:,:480]=g(cv2.GaussianBlur((ob>.5).astype(np.float32),(0,0),3),480,270); cv2.imwrite(ziel,np.uint8(np.dstack([B]*3)*255+.5),[cv2.IMWRITE_WEBP_QUALITY,93])
if __name__=='__main__':
    D,n,Z=sys.argv[1:4]; G={}
    for q in OpenEXR.File(f'{D}/aus/{n}_G.exr').parts:
        v=[np.nan_to_num(np.float32(c.pixels)) for c in q.channels.values()]; G[q.name() or 'rgb']=v[0] if len(v)==1 else np.dstack(v)
    f=lambda s:next(v for k,v in G.items() if s in k); ob=f('Object Index'); schreibe(f('Position')[...,:3],ob if ob.ndim==2 else ob[...,0],f'{Z}/platz_{n}_w.webp')
