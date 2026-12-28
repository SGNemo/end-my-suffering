"""Freistellen der Tintengegner: `python -I tinte_frei.py umriss <birefnet.onnx> <ordner mit fotos> <name>` (je Aufruf nur eine Figur, das Modell braucht viel Speicher),
danach `python -I tinte_frei.py sauber <name,…>`: Dünnes, das in die Luft ragt (Tintenadern, Zweige, Fäden), fällt weg, Hände, Krallen und Zehen in den Kästen bleiben. Läuft im Arbeitsordner."""
import sys,numpy as np,cv2
from scipy import ndimage as nd
A=dict(torfmann=(6,[(140,960,300,1120),(500,850,720,1090),(230,1580,760,1740)]),tintenhirsch=(5,[(140,60,640,720)]),galgenrabe=(5,[(200,850,1300,1125),(280,150,420,300)]),alraune=(6,[(80,1060,260,1380),(720,1080,950,1390),(330,110,770,490)]),weidenkerl=(7,[(40,1020,230,1230),(730,1000,960,1270)]),
    lehnstuhl=(5,[(540,420,960,680),(1000,440,1240,660),(560,860,1440,1100),(1040,40,1330,120)]),hofgans=(6,[(0,0,500,420),(600,1500,1500,1950),(1500,850,2000,1300)]),
    **{n:(6,[(40,880,260,1160),(690,880,960,1160)]) for n in ('herold','zofe','henker','leibjaeger','leermantel','mundschenk')})   # Akt 2: Vorderansicht aus <name>_rundum.jpg, die Hände sind dort leer
if sys.argv[1]=='umriss':
    import onnxruntime as o
    so=o.SessionOptions(); so.enable_cpu_mem_arena=False; so.enable_mem_pattern=False; s=o.InferenceSession(sys.argv[2],so,providers=['CPUExecutionProvider']); i=s.get_inputs()[0]
    for n in sys.argv[4:]:
        b=cv2.imread(sys.argv[3]+'/'+n+'_foto.jpg'); H,W=b.shape[:2]; k=(1000 if H>W else 2000)/W; q=cv2.resize(b,(round(W*k),round(H*k)),interpolation=cv2.INTER_AREA); cv2.imwrite(n+'.png',q)
        x=cv2.resize(b,(1024,1024),interpolation=cv2.INTER_AREA)[...,::-1]/255.; x=((np.clip(x**.8,0,1)-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype('f')
        y=s.run(None,{i.name:x})[-1].astype('f').squeeze(); y=1/(1+np.exp(-y)) if y.min()<-.01 or y.max()>1.01 else y
        a=cv2.resize(y,(q.shape[1],q.shape[0]),interpolation=cv2.INTER_CUBIC).clip(0,1); cv2.imwrite(n+'_a0.png',(a*255).astype('u1'))
        v=np.clip((q/255.)**.6*255,0,255)*a[...,None]+(1-a[...,None])*np.array([200,60,200]); v=v.astype('u1'); cv2.imwrite(n+'_v0.jpg',v); print(n,q.shape,flush=True)
else:
    for n in sys.argv[2].split(','):
        r,K=A[n]
        q=cv2.imread(n+'.png'); a=cv2.imread(n+'_a0.png',0)/255.; H,W=a.shape; b=(a>.5).astype('u1'); e=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,)*2)
        o=cv2.morphologyEx(b,cv2.MORPH_OPEN,e(r)); o=cv2.dilate(o,e(4))&b
        z=np.zeros_like(b)
        for x0,y0,x1,y1 in K: z[y0:y1,x0:x1]=1
        o|=z&cv2.dilate(cv2.morphologyEx(b,cv2.MORPH_OPEN,e(1)),e(2))&b; c,L,S,_=cv2.connectedComponentsWithStats(o); o=(L==1+S[1:,4].argmax()).astype('u1')
        lo,_=nd.label(o==0); u=np.bincount(lo.ravel()); o|=((u[lo]<260)&(lo>0)).astype('u1')
        m=np.minimum(a,cv2.GaussianBlur(o.astype('f'),(0,0),.8)*1.15).clip(0,1); m[cv2.erode(o,e(2))>0]=1; m=m[...,None]
        cv2.imwrite(n+'_rgba.png',np.dstack([q,(m*255)]).astype('u1')); f=np.clip(255*(q/255.)**.62,0,235)*m+(1-m)*255; cv2.imwrite(n+'_form.png',f.astype('u1'))
        cv2.imwrite(n+'_v.jpg',(np.clip((q/255.)**.6*255,0,255)*m+(1-m)*np.array([200,60,200])).astype('u1'))
