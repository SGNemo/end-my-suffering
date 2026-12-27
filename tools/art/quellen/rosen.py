"""Rosen, Ranke und Blütenblätter der Schwestern, fotorealistisch: python3 -I rosen.py <repo>/tools/art/platz <ziel.webp> [proben]
   Sechs Felder zu 320 x 290 nebeneinander: weiße Rose, rote Rose, Ranke, Ranke mit Blättern, weißes Blütenblatt, rotes Blütenblatt. Licht warm von links, kaltes Mondlicht rechts oben."""
import sys; sys.path.insert(0,sys.argv[1]); from garten import *
import cv2, tempfile
s=neu(640,580,int(sys.argv[3]) if len(sys.argv)>3 else 48); s.render.film_transparent=True; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.image_settings.color_depth='8'; s.view_settings.view_transform='Standard'; s.cycles.max_bounces=4; s.cycles.use_denoising=True
k=s.camera; k.data.ortho_scale=3.2; k.location=(0,-20,0); k.rotation_euler=(math.pi/2,0,0)
licht('AREA',(-5,-6,3),(1,.90,.84),520,3,(0,0,0)); licht('AREA',(5,1,5),(.62,.74,1),620,3,(0,0,0)); licht('AREA',(0,-8,-4),(.8,.8,1),40,5,(0,0,0)); himmel((.5,.55,.7),.10)
R=random.Random(8); weiss=rosenstoff('weiss',(.92,.92,.95),(.66,.62,.60)); rot=rosenstoff('rot',(.40,.008,.020),(.10,.001,.006)); laub=blattstoff('laub',(.045,.085,.045),(.022,.05,.03),.38); holz=rauh(glatt('holz',(.085,.050,.040),.5),9,.03,.7); dorn=glatt('dorn',(.22,.05,.05),.35)
def f0(): rose(Vector((0,0,0)),(.93),weiss,R,(-.25,-1,.45),1.0); blaetter([(Vector((-.75,.35,-.55)),(-.3,-1,.2)),(Vector((.8,.35,-.45)),(.3,-1,.2))],laub,R,(.7,.8))
def f1(): rose(Vector((0,0,0)),(.93),rot,R,(.2,-1,.42),1.1); blaetter([(Vector((-.8,.35,-.45)),(-.3,-1,.2)),(Vector((.7,.35,-.6)),(.3,-1,.2))],laub,R,(.7,.8))
def st(sd,bl):
    q=random.Random(sd); n=40; P=[(-1.62+3.24*i/n,.05*math.sin(i*.5+sd),.10*math.sin(i/n*6.283+sd)*math.sin(i/n*3.1416)) for i in range(n+1)]; r=[.125*(1+.10*math.sin(i*.9+sd)+.25*(i%13==6)) for i in range(n+1)]; rohr(P,r,holz,6)
    for i in range(3,n-2,4):
        a=q.uniform(-1,1)+(0 if i%8<4 else math.pi); p=Vector(P[i]); d=Vector((0,-.25,1 if i%8<4 else -1)).normalized(); rohr([tuple(p+d*.06),tuple(p+d*.20+Vector((.05,0,0))),tuple(p+d*.40+Vector((.16,0,0)))],[.085,.050,.004],dorn,3)
    if bl: blaetter([(Vector((x,-.15,z)),(q.gauss(0,.4),-1,q.gauss(0,.4))) for x,z in ((-.9,.22),(-.2,-.2),(.5,.24),(1.1,-.2))],laub,q,(.42,.62))
def bl(m,sd):
    q=random.Random(sd); n=14; V=[]
    for j in range(n):
        v=j/(n-1)
        for i in range(n): u=i/(n-1)*2-1; w=.95*math.sin(min(1,v*1.18)*1.65)**.7*(1-.12*v*abs(u)**3); V.append((u*w,-.55*(u*u)*w-.35*math.sin(v*3.1)+.28*max(0,v-.75)*4*(v-.75),-1.05+2.1*v-.16*u*u*v))
    o=netz('rose',V,[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(n-1) for i in range(n-1)],m,True); o.modifiers.new('s','SUBSURF').render_levels=2; o.rotation_euler=(.25,.5,.2)
r=[]; T=tempfile.mkdtemp(); fest=set(bpy.data.objects)
for i,f in enumerate((f0,f1,lambda:st(1,0),lambda:st(5,1),lambda:bl(weiss,1),lambda:bl(rot,2))):
    for o in [o for o in bpy.data.objects if o not in fest]: bpy.data.objects.remove(o)
    f(); [o.modifiers.new('s','SUBSURF') for o in bpy.data.objects if o.name.startswith('rose') and i<2]; s.render.filepath=f'{T}/{i}.png'; bpy.ops.render.render(write_still=True); b=cv2.imread(f'{T}/{i}.png',-1).astype(np.float32); a=b[...,3:]/255; b[...,:3]*=a; b=cv2.resize(b,(320,290),interpolation=cv2.INTER_AREA); b[...,:3]/=np.maximum(b[...,3:]/255,1e-3); r.append(np.clip(b,0,255))
cv2.imwrite(sys.argv[2],np.uint8(np.concatenate(r,1)),[cv2.IMWRITE_WEBP_QUALITY,84])
