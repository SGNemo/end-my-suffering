"""Ein leckes Ruderboot, das der Sturm durch die Luft wirbelt (Frau des Fischers), echt gerendert: WERK=<arbeitsordner von platz/> python3 -I boot.py <ordner platz/> <ziel.webp> [größe] [proben]
12 Stellungen einer ganzen Drehung (4 x 3 Felder), es taumelt dabei auch um seine Längsachse. Das Licht bleibt stehen: kalter Mond von links oben, Meergrün von rechts unten. Aus denselben Planken wie die Kähne im Bootsschuppen."""
import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *; from PIL import Image
ziel=sys.argv[2]; Q=int(sys.argv[3]) if len(sys.argv)>3 else 320; s=neu(Q,Q,int(sys.argv[4]) if len(sys.argv)>4 else 32); s.render.film_transparent=True; R=random.Random(23)
aussen=fleck(stoff('wood_planks_dirt',1.6,(.50,.72,.72),.75,.55,.05,1.0,True,.55),1.1,(.45,.5,.5),(1.3,1.2,1.1)); innen=fleck(stoff('medieval_wood',1.4,(.86,.80,.70),.8,.6,.05,1.2,True,.25),1.1)
for o in [o for o in bpy.data.objects if o.type=='LIGHT']: bpy.data.objects.remove(o)
e0=set(bpy.data.objects); boot(aussen,innen,R,3.6,1.45,.72); neue=[o for o in bpy.data.objects if o not in e0]
for o in neue:  # Leck: ein paar Planken sind eingedrückt
    if o.type=='MESH' and o.name.startswith('pl') and R.random()<.35:
        a=R.uniform(-1.1,.9); w=R.uniform(.25,.5)
        for v in o.data.vertices:
            if abs(v.co.x-a)<w: v.co.z+=.10*R.random(); v.co.y*=.93
H=bpy.data.objects.new('h',None); s.collection.objects.link(H)
for o in neue:
    if not o.parent: o.parent=H; o.location.z-=.34
def licht_(ort,watt,farbe,g):
    L=bpy.data.lights.new('l','AREA'); L.size=g; L.energy=watt; L.color=farbe; o=bpy.data.objects.new('l',L); s.collection.objects.link(o); o.location=ort; o.rotation_euler=(-Vector(ort)).to_track_quat('-Z','Y').to_euler()
licht_((-4,-5,5),620,(.88,.95,1),1.6); licht_((5,2,2.5),520,(.45,.95,.85),1.6); licht_((1,-5,-4),90,(.5,.8,.8),3)
W=bpy.data.worlds.new('w'); s.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(.03,.045,.05,1)
s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.view_settings.view_transform='Standard'; s.render.resolution_x=s.render.resolution_y=Q; s.render.resolution_percentage=100
c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=4.3; k=bpy.data.objects.new('c',c); s.collection.objects.link(k); s.camera=k; k.rotation_euler=(math.pi/2,0,0); k.location=(0,-14,0)
A=Image.new('RGBA',(4*Q,3*Q)); H.rotation_mode='YXZ'
for i in range(12):
    t=i/12*2*math.pi; H.rotation_euler=(.75+.75*math.sin(t+.6),-t,.45*math.sin(t*1.0+2)); s.render.filepath=ziel+'_t.png'; bpy.ops.render.render(write_still=True); A.paste(Image.open(ziel+'_t.png'),(i%4*Q,i//4*Q)); print('BOOT',i,flush=True)
os.remove(ziel+'_t.png'); A.save(ziel,quality=86,method=6)
