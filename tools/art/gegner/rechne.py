import sys,os; sys.path.insert(0,sys.argv[1])
import importlib,json,time,math,numpy as np,OpenEXR,basis,bpy
from basis import *
import haut
name=sys.argv[2]; q=float(sys.argv[3]) if len(sys.argv)>3 else 1.; spp=int(sys.argv[4]) if len(sys.argv)>4 else 32; nur=sys.argv[5].split(',') if len(sys.argv)>5 and sys.argv[5]!='alle' else None
teil,von=(int(x) for x in sys.argv[6].split('/')) if len(sys.argv)>6 else (0,1)
F=importlib.import_module(name); B,H,U=F.RAHMEN; s=szene(B,H,U,q*2,spp); sk=F.baue(); basis._Q.clear(); f=1; jobs=[]
ZU_=getattr(F,'ZU',ZU)
for z,n in ZU_:
    for i in range(n+(1 if z=='r' else 0)):
        F.haltung(z,i/n if z=='r' else i/(n-1),f); 
        if i<n: jobs.append((f'{z}{i}',f,1 if (z=='r' or i<n-1) else 0))
        f+=1
s.frame_start=1; s.frame_end=f
for c in (c for a in bpy.data.actions for l in getattr(a,'layers',[]) for t in l.strips for b in t.channelbags for c in b.fcurves):
    for k in c.keyframe_points: k.interpolation='LINEAR'
s.cycles.use_denoising=True   # nur das Gesamtbild, die Lichtlagen glättet packen.py daran
im=s.render.image_settings
try: im.media_type='MULTI_LAYER_IMAGE'
except Exception: pass
im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='16'
out=S+f'geg/{name}/'; os.makedirs(out,exist_ok=True); json.dump({'rahmen':[B,H,U],'q':q,'zu':ZU_},open(out+'info.json','w'))
s.frame_set(1)
if nur==['vor']: haut.lege(s,name) if os.environ.get('NOCHMAL') else None; haut.vor(s,name); sys.exit()
if os.environ.get('HAUT','1')!='0': haut.lege(s,name)
jobs=[j for j in jobs if not nur or j[0] in nur][teil::von]
for n,f,fl in jobs:
    t=time.time(); s.frame_set(f); s.render.filepath=out+n+'.exr'; bpy.ops.render.render(write_still=True); print('BILD',n,round(time.time()-t,1),flush=True)
