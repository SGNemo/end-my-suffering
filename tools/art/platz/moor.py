import sys; sys.path.insert(0,sys.argv[1]); from lib import *; from licht4 import *
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(9)
n=lambda x,y,f,k=0: noise.noise(Vector((x*f,y*f,k)))
def hoch(x,y):
    r=max(0,1-max(0,abs(y+.6+.7*n(x,0,.18,5))-3.4)/1.5); r=r*r*(3-2*r); i=max(0,n(x,y,.23,11)-.02)*1.4
    return -.42+.46*max(r,min(1,i*1.6))+.07*n(x,y,.7,2)+.045*n(x,y,2.1,4)
mat=zwei((('mud_forest',7.0),dict(ton=(.72,.85,.70),hell=.75,rau=.9,nass=.10,objekt=False,sat=.7)),(('brown_mud_03',6.5),dict(ton=(.70,.80,.72),hell=.62,rau=.8,nass=.28,objekt=False,sat=.6)))
g=boden(hoch,mat); attribut(g,lambda x,y:(2.6-abs(y+.6+.8*n(x,0,.2,9))+2.4*n(x,y,.6,5))/1.); wasser(-.13,y1=34,rau=.05)
H=hoch; rinde=stoff('pine_bark',2.0,(.7,.8,.78),.7,sat=.4)
isl=[o.name for o in modell('island_tree_01')].index('island_tree_01_geometry_nodes')
for a in ((13.2,7.6,-.4,2.5,.4),(-13.6,8.4,-.4,2.4,2.4),(-3.0,10.6,-.5,2.0,4.0),(6.8,12.6,-.5,2.2,1.4),(14.6,-7.4,-.3,1.6,5.0),(1.9,8.4,-.5,1.3,2.2)): setz('island_tree_01',*a[:3],a[3],a[4],isl)
for i,(x,y,k) in enumerate(((-9.4,11.0,1.15),(-6.2,14.6,1.2),(10.4,11.4,1.1),(3.6,15.6,1.3),(-12.6,15,1.3),(14.2,14.4,1.2))): baum(60+i,x,y,k,rinde,7.,.38,1.1,R.uniform(-.25,.25))
F=[o.name for o in modell('modular_fort_01')]; T=lambda k:next(i for i,o in enumerate(F) if k in o)
setz('modular_fort_01',9.4,9.6,-2.7,.68,.10,T('thin_gate'),(-.05,.07)); setz('modular_fort_01',-6.4,10.2,-4.0,.68,-.2,T('thin_straight_04'),(.04,-.09))
# Steg, halb versunken
holz=stoff('dark_wood',1.5,(.8,.85,.8),.75,sat=.5)
for i in range(17):
    if i in (6,11): continue
    kiste(-1.5+i*.02+R.gauss(0,.05),4.9+i*.42,.02+R.gauss(0,.02)-.012*i,1.7+R.uniform(-.2,.2),.34,.07,holz,R.gauss(0,.05),.01,R.gauss(0,.03))
for i in range(5):
    for sx in (-1,1): walze(-1.5+sx*.8,5.2+i*1.5,-.5,.09,1.1+R.uniform(-.2,.5),holz,10)
st=stoff('dark_rock',3.2,(.80,.98,.92),1.4,sat=.4)
for x,y in ((5.0,6.7),(11.8,5.6),(7.0,7.2),(-4.4,7.6),(3.4,7.8)): grab(x,y,hoch(x,y),1.6,.95,R.gauss(0,.2),R.gauss(0,.18),st,R)
for i,(x,y,k) in enumerate(((-14.4,4.6,1.1),(4.0,8.0,.9),(14.6,3.2,1.0),(-7.4,8.2,1.0),(15,-3.4,.9),(-15,-4.6,.9),(.6,6.4,.6),(12.8,8.2,.9))): setz('rock_moss_set_01' if i%2 else 'rock_moss_set_02',x,y,H(x,y)-.3,k,i*1.7,i)
setz('dead_tree_trunk_02',-9.6,6.4,-.15,1.4,.25); setz('dead_tree_trunk',3.4,5.6,-.1,1.4,-.4); setz('root_cluster_02' if False else 'tree_stump_01',-7.9,5.5,-.05,1.2,.3); setz('stone_fire_pit',-10.2,2.6,-.05,1.05)
kiste(-6.55,5.3,-.1,.17,.17,2.85,holz,.2,.02); kiste(-6.2,5.27,2.45,.95,.11,.11,holz,0,.01); setz('wooden_lantern_01',-5.92,5.25,1.86,1.15,.4)
for i in range(330):
    x=R.uniform(-15,15); y=R.uniform(-8.5,13); h=H(x,y)
    if abs(y+.4)<3.9: continue
    if R.random()<.62: gras(x,y,max(h,-.2)-.05,1.7 if h<-.1 else 1.1,R)
    elif h>-.1: ohne(setz('fern_02',x,y,h,R.uniform(1.1,1.8),R.random()*6,R.randrange(4)))
for i in range(46): # Rohrkolben
    x=R.uniform(-15,15); y=R.choice([R.uniform(4.8,9),R.uniform(-9,-6)]); h=R.uniform(1.2,2.1); dx=R.gauss(0,.18); ohne(rohr([(x,y,-.3),(x+dx*.4,y,h*.6),(x+dx,y,h)],.016,holz,1)); ohne(rohr([(x+dx,y,h),(x+dx*1.06,y,h+.28)],.05,holz,2))
X=vier(M=.40,mond=(3.5,19,12.6)); X['M'][0][0].data.color=(.42,.80,.86); X['M']=(X['M'][0],(.22,.48,.52),.05)
rechnen('moor',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
