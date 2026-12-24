import sys; sys.path.insert(0,sys.argv[1]); from lib import *; from licht4 import *; import haus
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(11); haus.stoffe()
n=lambda x,y,f,k=0: noise.noise(Vector((x*f,y*f,k)))
hoch=lambda x,y: .09*n(x,y,.28)+.05*n(x,y,.8,3)-.03+max(0,4.6-abs(x-1.2)*1.6)*0
mat=zwei((('cobblestone_floor_08',5.2),dict(ton=(.80,.90,1.0),hell=.62,rau=.70,nass=.12,objekt=False,sat=.45)),(('cobblestone_floor_08',5.2),dict(ton=(.60,.72,.85),hell=.48,rau=.07,nass=-.04,relief=.05,objekt=False,sat=.45))); mat.node_tree.nodes['zwei'].inputs['IOR'].default_value=2.3; neuerstoff('wooden_crate_01',stoff('dark_wood',1.6,(1,.85,.7),.8,sat=.6))
g=boden(hoch,mat); attribut(g,lambda x,y:(n(x,y*1.6,.27,2)+.35*n(x,y*1.5,.9,6)+.12*n(x,y,2.6,8)-.05)/.12)
G=[leucht('gruen%d'%i,(.16,1,.44),k) for i,k in enumerate((1.5,.7,2.4))]; dunkel=bpy.data.materials.new('scheibe'); dunkel.use_nodes=True; dunkel.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.01,.015,.02,1); dunkel.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.12
f=lambda name: R.choice(G) if R.random()<.42 else dunkel
for x,y,b,h,hg,t,p in ((-13.7,6.7,4.3,3.5,2.3,5,1),(-9.2,8.8,4.3,3.8,2.3,5,0),(-4.7,7.3,3.8,3.4,2.1,5,2),(6.4,7.5,3.8,3.5,2.2,5,0),(10.9,9.1,4.4,3.9,2.4,5,1),(15.0,6.8,4.0,3.4,2.3,5,2),(-1.7,13.4,4.4,3.0,2.4,4,1),(3.6,13.8,4.2,3.2,2.4,4,0),(-13.2,15.4,4.6,3.6,2.8,4,0),(-7.0,15.9,4.4,3.3,2.6,4,2),(8.4,15.6,4.4,3.6,2.7,4,1),(13.2,15.2,4.6,3.4,2.8,4,0),(.6,19.4,4.8,3.2,2.8,4,2)): haus.giebel(x,y,b,h,hg,t,R,f,p)
# Schornsteine, Wirtshausschilder, Balken quer über die Gasse
for x,y,z in ((-12.6,9.3,4.2),(-5.6,9.6,3.7),(7.5,9.8,3.9),(11.8,11.4,4.6)): kiste(x,y,z,.6,.6,1.5,haus.SOCKEL,0,.04); kiste(x,y,z+1.5,.75,.75,.12,haus.SOCKEL)
for x,y,sx in ((-2.85,6.9,1),(4.5,7.1,-1),(-11.4,6.3,1)): rohr([(x,y,2.35),(x+sx*.8,y,2.35)],.03,haus.RAHMEN); kiste(x+sx*.5,y,1.72,.5,.05,.52,haus.BALKEN,.06*sx,.02)
# Brunnen in der Mitte hinten, Laternen, Fässer, Kisten, Marktstand
M=haus.SOCKEL
for i in range(14): a=i*2*math.pi/14; kiste(1.1+1.25*math.cos(a),7.2+1.25*math.sin(a),0,.62,.42,.95+R.uniform(-.03,.05),M,a+math.pi/2,.05)
bpy.ops.mesh.primitive_cylinder_add(radius=1.1,depth=.1,location=(1.1,7.2,.45)); bpy.context.object.data.materials.append(dunkel)
for sx in (-1,1): kiste(1.1+sx*1.2,7.2,.8,.16,.16,2.0,haus.BALKEN)
kiste(1.1,7.2,2.7,2.9,.18,.18,haus.BALKEN); 
for sx in (-1,1): o=kiste(1.1,7.2+sx*.55,2.75,3.0,1.3,.08,haus.ZIEGEL); o.rotation_euler=(-sx*.65,0,0)
for x,y in ((-6.55,6.3),(8.75,6.3)): setz('street_lamp_01',x,y,hoch(x,y)-.02,.82,0 if x<0 else math.pi)
for n_,x,y,k,d in (('wine_barrel_01',-12.4,6.6,1.25,0),('wine_barrel_01',-11.5,6.2,1.2,1),('wooden_crate_01',-13.4,5.6,1.5,.3),('wine_barrel_01',12.9,6.0,1.3,2),('wooden_crate_01',11.7,5.8,1.5,-.4),('wooden_crate_01',13.7,4.7,1.4,.9),('wine_barrel_01',4.6,7.0,1.2,0),('wine_barrel_01',14.4,3.2,1.25,1),('wooden_crate_01',-14.4,3.6,1.5,1.1),('wooden_crate_01',-1.9,6.5,1.3,.2),('wine_barrel_01',-2.5,6.9,1.15,.2)): setz(n_,x,y,hoch(x,y)-.03,k,d)
setz('stone_fire_pit',-10.2,2.6,-.05,1.05)
for i in range(60):
    x,y=R.uniform(-14.5,14.5),R.uniform(5,7.2)
    if R.random()<.6: gras(x,y,hoch(x,y),.45,R)
lampen=((-6.55,5.95,2.95),(8.75,5.95,2.95))
X=vier(M=.15,lampen=lampen,lf=(.55,1,.72),F=1); X['M'][0][0].data.color=(.45,.80,.78)
# Grün aus der offenen Gasse und unter den Fenstern
for o in (licht('POINT',(1.2,11.4,.9),(.12,1,.42),300,.5,name='F'),licht('POINT',(-10.8,6.4,2.6),(.14,1,.45),45,.5,name='F'),licht('POINT',(10.5,6.3,2.6),(.14,1,.45),45,.5,name='F'),licht('POINT',(-1.2,12.0,3),(.14,1,.45),160,.5,name='F')): X['F'][0].append(o)
for x,y,k in ((-12.9,6.1,1),(-3.9,6.7,.9),(7.3,6.9,1),(14.2,6.2,.8)): X['F'][0].append(licht('AREA',(x,y,1.5),(.16,1,.46),46*k,.8,(x,y-3.0,0),name='F'))
for o in X['F'][0][1:]: o.visible_glossy=False
X['M']=(X['M'][0],(.22,.50,.5),.014)
rechnen('stadt',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
