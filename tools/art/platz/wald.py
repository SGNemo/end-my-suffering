import sys; sys.path.insert(0,sys.argv[1]); from lib import *; from licht4 import *
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(4)
n=lambda x,y,f,k=0: noise.noise(Vector((x*f,y*f,k)))
# Weg quer durchs Feld, Laub am Rand, Pfützen in den Senken
def hoch(x,y): r=max(0,min(1,(abs(y+.3)-3.6)/4)); return .10*n(x,y,.35)+.05*n(x,y,1.1,3)+r*(.45*max(0,n(x,y,.22,7)+.2))+max(0,y-9)*.05-.06
mat=zwei((('forest_leaves_03',7.5),dict(ton=(1,.95,.9),hell=1.0,rau=1.,nass=.05,objekt=False,sat=.8)),(('brown_mud_rocks_01',7.0),dict(ton=(.95,.95,1),hell=.62,rau=.75,nass=.22,objekt=False,sat=.6)))
g=boden(hoch,mat); attribut(g,lambda x,y:(2.2-abs(y+.6+.8*n(x,0,.2,9))+2.2*n(x,y,.7,5))/.8)
H=lambda x,y:hoch(x,y)-.08
rinde=stoff('pine_bark',2.4,(.8,.82,.9),.8,sat=.6)
# Ruine hinten rechts: Mauer mit Tor
F=[o.name for o in modell('modular_fort_01')]; T=lambda k:next(i for i,o in enumerate(F) if k in o)
setz('modular_fort_01',5.2,12.2,-1.0,.72,0,T('thin_gate')); setz('modular_fort_01',11.0,12.6,-1.4,.72,0,T('thin_straight_04')); setz('modular_fort_01',0.4,13.4,-3.4,.72,0,T('thin_straight_03'))
grau=stoff('castle_wall_slates',4,(.72,.80,.92),1.0,sat=.25); neuerstoff('gothic_statue',grau)
# Engel und Grabsteine
setz('gothic_statue',8.9,7.6,.75,2.0,.25); kiste(8.9,7.6,-.1,2.1,1.9,.9,stoff('castle_wall_slates',2,(.8,.85,1),.8),.25,.08)
st=stoff('dark_rock',3.2,(.85,.95,1.05),1.5,sat=.4)
def grab(x,y,h,b,d,k):
    P=[(-b/2,0),(b/2,0)]+[(b/2*math.cos(t*math.pi/10),h*.62+h*.38*math.sin(t*math.pi/10)) for t in range(11)]; k_=len(P); V=[(u,-.11,v) for u,v in P]+[(u,.11,v) for u,v in P]; o=netz('g',V,[tuple(range(k_)),tuple(range(2*k_-1,k_-1,-1))]+[(i,i+k_,(i+1)%k_+k_,(i+1)%k_) for i in range(k_)],st); o.location=(x,y,H(x,y)); o.rotation_euler=(R.gauss(-.08,.1),k,d); f=o.modifiers.new('f','BEVEL'); f.width=.035; f.segments=2
for x,y,h,b in ((4.6,6.4,1.3,.95),(6.3,6.9,1.6,1.0),(11.4,5.9,1.4,1.0),(12.9,6.6,1.15,.9),(2.2,7.6,1.2,.9),(7.4,9.4,1.3,.9),(12.4,4.0,1.1,.85),(-2.4,8.4,1.2,.9)): grab(x,y,h,b,R.gauss(0,.18),R.gauss(0,.11))
# Bäume
isl=[o.name for o in modell('island_tree_01')].index('island_tree_01_LOD0')
[ohne(setz('island_tree_01',*a)) for a in ((13.4,8.8,-.2,2.1,.4,isl),(-13.4,8.2,-.2,2.2,2.4,isl),(-1.8,12.2,-.2,1.6,4.0,isl))]
for i,(x,y,k) in enumerate(((-9.6,11.5,1.15),(-5.4,13.6,1.2),(-12.8,14.2,1.3),(-1.2,16.5,1.3),(3.2,18,1.4),(8.6,17.6,1.3),(14.2,15,1.25),(-8,18,1.4),(11.8,20,1.5))): baum(20+i,x,y,k,rinde,7.5,.36,.75)
fs=[o for o in modell('fir_sapling_medium')]
# Steine, Wurzeln, Farn
for i,(x,y,k) in enumerate(((-14.4,4.6,1.1),(-3.9,7.5,.8),(14.6,3.0,1.0),(1.0,9.6,1.0),(-7.4,8.6,1.0),(15,-3.4,.9),(-15,-4.6,.9))): setz('rock_moss_set_01' if i%2 else 'rock_moss_set_02',x,y,H(x,y)-.25,k,i*1.7,i)
setz('dead_tree_trunk_02',-9.6,6.6,.0,1.35,.25); setz('dead_tree_trunk',2.0,6.0,0,1.2,.5); setz('tree_stump_01',-7.9,5.6,0,1.1,.3); setz('stone_fire_pit',-10.2,2.6,-.1,1.05)
kiste(-6.55,5.3,0,.17,.17,2.75,stoff('dark_wood',1.2,(1,1,1),.6),.2,.02); kiste(-6.2,5.27,2.45,.95,.11,.11,stoff('dark_wood',1.2,(1,1,1),.6),0,.01); setz('wooden_lantern_01',-5.92,5.25,1.86,1.15,.4)
for i in range(560):
    x=R.uniform(-15,15); y=R.uniform(-7.5,12)
    if abs(y+.3)<4.3 and R.random()<.96: continue
    a=R.random(); n_='fern_02' if a<.3 else 'shrub_03' if a<.42 else 'dry_branches_medium_01' if a<.5 else 'grass_medium_01'
    if n_[:5]=='grass':
        gras(x,y,H(x,y)+.05,1,R)
    else: ohne(setz(n_,x,y,H(x,y)+.03,R.uniform(1.0,1.7),R.random()*6,R.randrange(4)))
fir=[o for o in modell('fir_sapling_medium')]
X=vier(M=.5); rechnen('wald',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
