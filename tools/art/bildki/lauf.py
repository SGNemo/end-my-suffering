# Dauerläufer: nimmt $WERK/jobs/*.json der Reihe nach, siehe LIES.md
from modell import *
import glob,traceback
p=lade(); p.vae.enable_tiling()
while True:
    js=sorted(glob.glob(D+'/jobs/*.json'))
    if not js: time.sleep(1); continue
    f=js[0]; n=os.path.basename(f)[:-5]
    try:
        j=json.load(open(f)); w,h=j.get('w',832),j.get('h',1088); N=j.get('schritte',20); R=j.get('ref','ref_kalt')
        lg=lerne(p,R,f'{D}/{R}.png',w,h,N) if R else None
        i=kodiere(p,Image.open(D+'/'+j['init']).convert('RGB').resize((w,h),Image.LANCZOS)) if j.get('init') else None
        m=None
        if j.get('maske'):
            import numpy as np
            m=torch.from_numpy(np.asarray(Image.open(D+'/'+j['maske']).convert('L').resize((w//8,h//8),Image.BOX)).astype('float32')/255)[None,None]
        im=bild(p,j.get('stil',STIL)+j['p'],j.get('n','')+(', ' if j.get('n') else '')+NEG,w,h,j.get('saat',1),N,j.get('cfg',6.),lg,j.get('staerke',.7),j.get('ada',1.),j.get('von',0),j.get('bis',1.),i,j.get('noise',1.),m)
        im.save(f'{D}/aus/{n}.png')
    except Exception: traceback.print_exc()
    if os.path.exists(f): os.rename(f,f'{D}/getan/{n}.json'); print('OK',n,flush=True)
