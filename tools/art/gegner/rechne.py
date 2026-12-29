import sys,os; sys.path.insert(0,sys.argv[1])
import importlib,json,time,math,numpy as np,OpenEXR,basis,bpy
from basis import *
import haut
name=sys.argv[2]; q=float(sys.argv[3]) if len(sys.argv)>3 else 1.; spp=int(sys.argv[4]) if len(sys.argv)>4 else 32; nur=sys.argv[5].split(',') if len(sys.argv)>5 and sys.argv[5]!='alle' else None
teil,von=(int(x) for x in sys.argv[6].split('/')) if len(sys.argv)>6 else (0,1)
# Größe (Breite, Höhe) und Maß einzelner Knochen: große Köpfe und kurze Beine wirken wie Spielzeug
MASS=dict(ritter=(1.12,1.22,{'kopf':.80}),waechter=(1.12,1.18,{'kopf':.93}),koch=(1.12,1.18,{'kopf':.90}),kerze=(1.4,1.55,{'kopf':.88}),scheuche=(1.45,1.6,{'kopf':.80}),kuechenjunge=(1.85,2.0,{'kopf':.88}),nussknacker=(1.08,1.14,{'kopf':.98}),riese=(1.04,1.10,{'kopf':.92}),ratte=(.86,.86,{}),pfeifratte=(.92,.92,{}),wachhund=(1.3,1.32,{}),lebmann=(1.55,1.75,{'kopf':.94}),gummi=(1.6,1.6,{}),musikanten=(1.4,1.4,{}),roggenmuhme=(1,1,{}),spindelspinne=(1,1,{}),butzemann=(1,1,{}),koehler=(1,1,{}))
# Wer auf zwei Beinen geht, bekommt einen Gang (g0 bis g9, Schleife): Er liegt über der Ruhe, `schritt` in basis.py
GANG=dict(pfaender=dict(S=.44,hoch=.09,wiege=1.8,arm=4,vor=5),schreiber=dict(S=.38,hoch=.10,wiege=1.6,arm=10,vor=10),leierkastenmann=dict(S=.38,hoch=.08,wiege=1.8,arm=0,vor=6),waeger=dict(S=.42,hoch=.09,wiege=1.4,arm=6,vor=5),wachsmann=dict(S=.44,hoch=.09,wiege=2.2,arm=12,vor=6),herold=dict(S=.42,hoch=.09,wiege=1.2,arm=0,vor=6),zofe=dict(S=.38,hoch=.07,wiege=1.0,arm=14,vor=8),henker=dict(S=.46,hoch=.10,wiege=1.8,arm=6,vor=5),leermantel=dict(S=.46,hoch=.14,wiege=1.8,arm=26,vor=4),mundschenk=dict(S=.40,hoch=.09,wiege=2.2,arm=4,vor=3),torfmann=dict(S=.40,hoch=.07,wiege=1.5,arm=9,vor=7,hinkt=.2),alraune=dict(S=.34,hoch=.16,wiege=2.2,arm=16,vor=6),weidenkerl=dict(S=.46,hoch=.16,wiege=1.9,arm=14,vor=6),tintenhirsch=dict(tier=1,S=.44,hoch=.22,wippt=.05,kopf=5),waechter=dict(S=.42,hoch=.08,hinkt=.18,arm=10,vor=8),riese=dict(S=.50,hoch=.13,wiege=1.7,arm=26),koch=dict(S=.42,wiege=1.9,arm=12),kuechenjunge=dict(S=.36,wiege=1.5,arm=11,vor=10),ritter=dict(S=.52,wiege=1.2,arm=18,waffe=.2),nussknacker=dict(S=.5,wiege=1.3,arm=30,hoch=.2,vor=0),kerze=dict(S=.46,arm=8,waffe=.15),lebmann=dict(S=.34,wiege=2.2,arm=34),gummi=dict(S=.30,wiege=2.4,arm=22,hoch=.18),wachhund=dict(tier=1,S=.46,hoch=.24),musikanten=dict(tier=1,S=.34,hoch=.16,wippt=.03,kopf=9),roggenmuhme=dict(S=.34,hoch=.08,wiege=1.3,arm=12,vor=8),butzemann=dict(S=.40,hoch=.12,wiege=1.8,arm=16,vor=8,hinkt=.12),koehler=dict(S=.42,hoch=.10,wiege=1.6,arm=11,vor=6,waffe=.15))
F=importlib.import_module(name); gb,gh,KN=MASS.get(name,(1,1,{})); B,H,U=F.RAHMEN; B,H,U=round(B*max(gb,1)*1.04),round(H*max(gh,1)*1.12),U; s=szene(B,H,U,q*2,spp); sk=F.baue(); sk.o.scale=[x*y for x,y in zip(sk.o.scale,(gb,gb,gh))]
for k_,v_ in KN.items(): sk.o.pose.bones[k_].scale=(v_,)*3
basis._Q.clear(); f=1; jobs=[]
# Schnelle Bewegungen brauchen dichte Bilder, sonst springt die Waffe: Stellen der Bilder im Ablauf (0 bis 1), eng um den Hieb, `gegnerbild.ts` liest sie aus `zeit`
reihe=lambda *P:[round(a+(b-a)*i/n,4) for a,b,n in P for i in range(n)]+[1.]
ZEIT=dict(a=reihe((0,.42,12),(.42,.6,11),(.6,.66,2),(.66,1,13)),t=[0,.06,.13,.21,.30,.40,.52,.66,.82,1.],d=reihe((0,.5,11),(.5,1,4)))
ZU_=[(z,len(ZEIT.get(z,()) or range(n))) for z,n in getattr(F,'ZU',ZU)]+([('g',10)] if name in GANG or hasattr(F,'gang') else [])
def beine(u):
    """Wer Gangbilder hat, rennt schon im Ausholen los und geht aus dem Schlag heraus in den ersten Schritt nach Hause (g0): eine Bewegung, kein Schnitt."""
    G={k:v for k,v in GANG[name].items() if k!='tier'}; tr=GANG[name].get('tier'); gang=trab if tr else schritt
    if u<.5: w=weich(u,0,.09)*(1-weich(u,.36,.5)); G['S']=G['S']*(1.25 if tr else 1.5); G['hoch']=G.get('hoch',.16)*1.4; tr or G.update(arm=G.get('arm',22)*.5,vor=G.get('vor',4)+10); return mal(gang(u/.42*1.5,**G),w)
    return mal(gang((1-u)/.26*.5,**G),weich(u,.74,1)) if u>.74 else {}   # rückwärts, darum läuft der Schritt hier andersherum
for z,n in ZU_:
    for i in range(n+(z in 'rghs')):
        if z=='g' and hasattr(F,'gang'): F.gang(i/n,f)
        elif z=='g': basis.ZUSATZ=(trab if GANG[name].get('tier') else schritt)(i/n,**{k:v for k,v in GANG[name].items() if k!='tier'}); F.haltung('r',0,f); basis.ZUSATZ={}
        else:
            u=i/n if z in 'rhs' else ZEIT[z][i]
            if z=='a' and name in GANG: basis.ZUSATZ=beine(u)
            F.haltung(z,u,f); basis.ZUSATZ={}
        if i<n: jobs.append((f'{z}{i}',f,1 if (z in 'rghs' or i<n-1) else 0))
        f+=1
s.frame_start=1; s.frame_end=f
for c in (c for a in bpy.data.actions for l in getattr(a,'layers',[]) for t in l.strips for b in t.channelbags for c in b.fcurves):
    for k in c.keyframe_points: k.interpolation='LINEAR'
s.cycles.use_denoising=True   # nur das Gesamtbild, die Lichtlagen glättet packen.py daran
im=s.render.image_settings
try: im.media_type='MULTI_LAYER_IMAGE'
except Exception: pass
im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='16'
out=S+f'geg/{name}/'; os.makedirs(out,exist_ok=True); json.dump({'rahmen':[B,H,U],'q':q,'zu':ZU_,'zeit':ZEIT},open(out+'info.json','w'))
s.frame_set(1)
if nur==['vor']: haut.lege(s,name) if os.environ.get('NOCHMAL') else None; haut.vor(s,name); sys.exit()
if os.environ.get('HAUT','1')!='0' and name!='nussknacker': haut.lege(s,name)   # Nussknacker: Seine Stoffe sind schon Fotos, das Bildmodell machte ihn nur glatter
def rand():
    """Nur der Ausschnitt um die Figur: Das Entrauschen kostet sonst mehr als das Rechnen."""
    from bpy_extras.object_utils import world_to_camera_view as wcv
    dg=bpy.context.evaluated_depsgraph_get(); P=[]
    for o in bpy.data.objects:
        if o.type!='MESH' or o.hide_render: continue
        e=o.evaluated_get(dg); m=e.matrix_world; me=e.data; n=len(me.vertices)
        if not n: continue
        a=np.empty(n*3,np.float32); me.vertices.foreach_get('co',a); a=a.reshape(-1,3); Mw=np.array(m); a=a@Mw[:3,:3].T+Mw[:3,3]; P+=[wcv(s,s.camera,V3(k)) for d in np.array([[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0],[0,1,1],[0,-1,-1],[0,-1,1],[0,1,-1]]) for k in [a[(a@d).argmax()]]]
    r=s.render; r.use_border=True; r.use_crop_to_border=False; r.border_min_x=max(0,min(p.x for p in P)-.03); r.border_max_x=min(1,max(p.x for p in P)+.03); r.border_min_y=max(0,min(p.y for p in P)-.04); r.border_max_y=min(1,max(p.y for p in P)+.04)
s.cycles.denoising_quality='BALANCED'; s.cycles.denoising_prefilter='FAST'
jobs=[j for j in jobs if not nur or j[0] in nur][teil::von]
for n,f,fl in jobs:
    t=time.time(); s.frame_set(f); rand(); s.render.filepath=out+n+'.exr'; bpy.ops.render.render(write_still=True); print('BILD',n,round(time.time()-t,1),flush=True)
