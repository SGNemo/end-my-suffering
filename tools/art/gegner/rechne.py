import sys,os; sys.path.insert(0,sys.argv[1])
import importlib,json,time,math,numpy as np,OpenEXR,basis,bpy
from basis import *
import haut
name=sys.argv[2]; q=float(sys.argv[3]) if len(sys.argv)>3 else 1.; spp=int(sys.argv[4]) if len(sys.argv)>4 else 32; nur=sys.argv[5].split(',') if len(sys.argv)>5 and sys.argv[5]!='alle' else None
teil,von=(int(x) for x in sys.argv[6].split('/')) if len(sys.argv)>6 else (0,1)
# Größe (Breite, Höhe) und Maß einzelner Knochen: große Köpfe und kurze Beine wirken wie Spielzeug
MASS=dict(ritter=(1.12,1.22,{'kopf':.80}),waechter=(1.12,1.18,{'kopf':.93}),koch=(1.12,1.18,{'kopf':.90}),kerze=(1.4,1.55,{'kopf':.88}),scheuche=(1.45,1.6,{'kopf':.80}),kuechenjunge=(1.85,2.0,{'kopf':.88}),nussknacker=(.90,1.22,{'kopf':.70}),riese=(1.04,1.10,{'kopf':.92}),ratte=(.86,.86,{}),pfeifratte=(.92,.92,{}),wachhund=(1.3,1.32,{}),lebmann=(1.65,1.85,{'kopf':.84}),gummi=(1.6,1.6,{}),musikanten=(1.4,1.4,{}))
# Wer auf zwei Beinen geht, bekommt einen Gang (g0 bis g9, Schleife): Er liegt über der Ruhe, `schritt` in basis.py
GANG=dict(waechter=dict(S=.42,hoch=.08,hinkt=.18,arm=10,vor=8),riese=dict(S=.50,hoch=.13,wiege=1.7,arm=26),koch=dict(S=.42,wiege=1.9,arm=12),kuechenjunge=dict(S=.36,wiege=1.5,arm=11,vor=10),ritter=dict(S=.52,wiege=1.2,arm=18,waffe=.2),nussknacker=dict(S=.5,wiege=1.3,arm=30,hoch=.2,vor=0),kerze=dict(S=.46,arm=8,waffe=.15),lebmann=dict(S=.34,wiege=2.2,arm=34),gummi=dict(S=.30,wiege=2.4,arm=22,hoch=.18),wachhund=dict(tier=1,S=.46,hoch=.24),musikanten=dict(tier=1,S=.34,hoch=.16,wippt=.03,kopf=9))
F=importlib.import_module(name); gb,gh,KN=MASS.get(name,(1,1,{})); B,H,U=F.RAHMEN; B,H,U=round(B*max(gb,1)*1.04),round(H*max(gh,1)*1.12),U; s=szene(B,H,U,q*2,spp); sk=F.baue(); sk.o.scale=[x*y for x,y in zip(sk.o.scale,(gb,gb,gh))]
for k_,v_ in KN.items(): sk.o.pose.bones[k_].scale=(v_,)*3
basis._Q.clear(); f=1; jobs=[]
ZU_=list(getattr(F,'ZU',ZU))+([('g',10)] if name in GANG else [])
for z,n in ZU_:
    for i in range(n+(z in 'rgh')):
        if z=='g': basis.ZUSATZ=(trab if GANG[name].get('tier') else schritt)(i/n,**{k:v for k,v in GANG[name].items() if k!='tier'}); F.haltung('r',0,f); basis.ZUSATZ={}
        else: F.haltung(z,i/n if z in 'rh' else i/(n-1),f)
        if i<n: jobs.append((f'{z}{i}',f,1 if (z in 'rgh' or i<n-1) else 0))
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
