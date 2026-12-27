"""Stellt die Fotos des Auftraggebers frei: python -I aus_foto_frei.py, im Arbeitsordner, je Figur liegt dort eine grobe Maske <name>_m.png (2000 breit, von Hand oder per Schwelle). Heraus kommen <name>_rgba.png (Foto mit Umriss) und <name>_form.png (aufgehellt auf Weiß, Eingang für modell3d/formen.py). Zahlen gelten je Foto, für ein neues anpassen und ansehen."""
import cv2,numpy as np
from scipy import ndimage as nd
D='/mnt/project-files/gemini-paket/ideen-wip/'
for n,warm in [('roggenmuhme',0),('spindelspinne',1),('butzemann',1)]:
    b=cv2.imread(D+n+'_foto.jpg'); k=2000/b.shape[1]; q=cv2.resize(b,None,fx=k,fy=k,interpolation=cv2.INTER_AREA).astype('f'); m0=cv2.imread(n+'_m.png',0)>0; h,w=m0.shape
    g=np.sqrt(q/255); y,x=np.mgrid[:h,:w]/1000.; T=np.stack([x**i*y**j for i in range(6) for j in range(6-i)],-1)
    t=nd.uniform_filter(np.abs(g-cv2.GaussianBlur(g,(0,0),3)).mean(-1),7)
    f=~nd.binary_dilation(m0,iterations=12)
    for _ in range(4):
        i=np.argwhere(f)[::37]; c=np.linalg.lstsq(T[i[:,0],i[:,1]],g[i[:,0],i[:,1]],rcond=None)[0]; bg=T@c; d=np.abs(g-bg).max(-1); f=(nd.uniform_filter(d,5)<.04)&(t<.009)
    rb=nd.gaussian_filter(q[...,2]-q[...,0],1.2)/(nd.gaussian_filter(q.sum(-1),1.2)+6)
    s=d>.075
    if warm: s=(rb>-.005)&(d>.02)|(d>.16)
    else: s=(d>.07)|(rb>.075)
    m=np.full((h,w),cv2.GC_PR_BGD,'u1'); m[s]=cv2.GC_PR_FGD; m[nd.binary_erosion(s,iterations=4)]=1; m[~nd.binary_dilation(m0,iterations=6)]=0; m[(~s)&(t<.007)&(d<.05)]=0
    if n!='spindelspinne':
        z=nd.binary_closing(s,iterations=9); m[(m==2)&z]=3
    e=(np.dstack([g,])*255).astype('u1'); cv2.grabCut(e,m,None,np.zeros((1,65)),np.zeros((1,65)),3,cv2.GC_INIT_WITH_MASK); a=((m==1)|(m==3)).astype('u1'); a=cv2.medianBlur(a*255,3)//255
    c,L,S,_=cv2.connectedComponentsWithStats(a); a=(L==1+S[1:,4].argmax()); lo,_=nd.label(~a); u=np.bincount(lo.ravel()); a|=(u[lo]<(150 if n[0]=='s' else 900))&(lo>0)
    np.save(n+'_a.npy',a); cv2.imwrite(n+'_v.jpg',np.where(a[...,None],np.clip(q*1.8,0,255),(200,60,200)).astype('u1')[:,150:1850])
cv2.imwrite('v.jpg',np.hstack([cv2.imread('roggenmuhme_v.jpg')[:,500:1200],cv2.imread('butzemann_v.jpg')[:,500:1250]])); 
# ---- Füße: Der Boden im Foto klebt daran, deshalb von Hand umrissen
Q=dict(roggenmuhme=(650,975,[[(262,970),(318,970),(319,1048),(270,1060),(235,1076),(196,1071),(198,1055),(235,1035),(262,1010)],[(425,970),(487,970),(487,1030),(492,1060),(488,1092),(460,1099),(428,1094),(425,1060),(432,1020)],[(374,970),(396,970),(392,1012),(380,1012)],[(214,970),(222,970),(222,998)]]),butzemann=(-50,935,[[(905,930),(976,930),(984,1000),(975,1040),(900,1053),(850,1067),(828,1057),(850,1030),(890,1010)],[(1172,930),(1232,930),(1240,1010),(1255,1045),(1258,1080),(1235,1095),(1180,1093),(1177,1040)]]),spindelspinne=(0,2000,[]))
for n,(dx,y0,P) in Q.items():
    a=np.load(n+'_a.npy').astype('u1'); z=np.zeros_like(a)
    for p in P: cv2.fillPoly(z,[np.array(p)+[dx,0]],1)
    a[y0:]&=z[y0:]
    if n[0]=='b': cv2.fillPoly(a,[np.array([(1146,900),(1172,915),(1174,985),(1146,985)])+[dx,0]],0)
    b=cv2.imread(D+n+'_foto.jpg'); q=cv2.resize(b,(a.shape[1],a.shape[0]),interpolation=cv2.INTER_AREA).astype('f'); A=cv2.GaussianBlur(a.astype('f'),(0,0),.7)[...,None]
    cv2.imwrite(n+'_rgba.png',np.dstack([q,A*255]).astype('u1')); cv2.imwrite(n+'_form.png',(np.clip(255*(q/255)**.62,0,235)*A+(1-A)*np.array([255,255,255])).astype('u1'))
