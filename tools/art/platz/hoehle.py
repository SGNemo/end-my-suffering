import sys,json; sys.path.insert(0,sys.argv[1]); from lib import *; from licht4 import *
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(33)
n=lambda x,y,f,k=0: noise.noise(Vector((x*f,y*f,k)))
def hoch(x,y): r=max(0,min(1,(abs(y+.4)-3.9)/2.4)); return .06*n(x,y,.5)+.04*n(x,y,1.6,3)+r*(.35*max(0,n(x,y,.4,7)+.25))
fels=stoff('rock_face_03',7.5,(.62,.64,.74),.62,.95,.05,1,True,.35); bod=stoff('dark_rock',7.0,(.85,.86,1.0),1.0,.85,.18,1,False,.3); boden(hoch,bod); 
# Felswand: gewölbt, mit Nischen und Simsen
nx,nz=260,150; V=[]; L_=[]
def wandy(x,z): return 7.7+2.4*n(x,z*1.3,.16,2)+1.1*n(x,z*1.6,.42,8)+.40*n(x,z*2.2,1.1,4)+.12*n(x,z,3.1,5)-.95*max(0,math.sin(z*1.75+n(x,0,.25,1)*3))**6+(.9 if False else 0)
V=[(x,wandy(x,z),z) for z in np.linspace(-.6,9,nz) for x in np.linspace(-19,19,nx)]; netz('wand',V,[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(nz-1) for i in range(nx-1)],fels,True)
for i,(x,y,k) in enumerate(((-14.6,5.4,1.7),(14.4,5.2,1.8),(-4.2,7.2,1.1),(4.0,7.4,1.2),(9.4,7.0,1.2),(-9.0,7.2,1.3),(15.2,-4.4,1.4),(-15.4,-5.0,1.5),(.2,7.4,.9))): 
    for o in setz('rock_moss_set_01',x,y,-.4,k,i*1.9,i): o.data.materials[0]=fels
# Stalaktiten hängen von oben ins Bild
for i in range(26): x=R.uniform(-15,15); L=R.uniform(.8,2.6); y=R.uniform(4.6,7); zt=(7.826-y*.5446)/.8387+1.3+.6; rohr([(x,y,zt),(x+R.gauss(0,.05),y,zt-L*.6),(x+R.gauss(0,.06),y,zt-L)],[R.uniform(.22,.42),.13,.02],fels,3)
WACHS=[glatt('w0',(.62,.52,.36),.42,0,.5,(1,.45,.15)),glatt('w1',(.46,.36,.24),.42,0,.5,(1,.4,.12)),glatt('w2',(.70,.62,.50),.42,0,.5,(1,.5,.2))]
FL=leucht('flamme',(1,.50,.13),16.); KERN=leucht('kern',(1,.82,.48),40.); GLUT=[leucht('g%d'%i,(1,.34,.06),k) for i,k in enumerate((.30,.55))]
flammen=[]; 
def kerze(x,y,z,r,h,an=True):
    m=R.choice(WACHS); walze(x,y,z,r*1.04,h,m,14,r*.94)
    for _ in range(R.randrange(2,5)): a=R.random()*6.28; L=R.uniform(.2,.9)*h; rohr([(x+r*math.cos(a),y+r*math.sin(a),z+h),(x+r*1.10*math.cos(a),y+r*1.10*math.sin(a),z+h-L*.6),(x+r*1.12*math.cos(a),y+r*1.12*math.sin(a),z+h-L)],[r*.16,r*.20,r*.30],m,2)
    kugel(x,y,z,r*1.5,m,.22,12)
    if an:
        g=.05+.055*min(1,r/.14); kugel(x,y,z+h+g*2.0,g*.62,FL,2.3,10); kugel(x,y,z+h+g*1.5,g*.36,KERN,2.0,8); walze(x,y,z+h-min(h*.35,.22),r*1.05,min(h*.35,.22),GLUT[0],14,r*.95); flammen.append((x,y,z+h+g*2,g))
def gruppe(x,y,z,k,br,hm):
    for _ in range(k): dx,dy=R.gauss(0,br),R.gauss(0,br*.45); kerze(x+dx,y+dy,z-.02,R.uniform(.06,.17),R.uniform(.25,1)*hm*(1-.35*min(1,abs(dx)/(br*2))),R.random()<.86)
for x,y,k,b,h in ((-13.4,6.0,11,.9,1.5),(-7.3,6.4,12,.9,1.3),(-2.2,6.3,10,.8,1.1),(2.1,6.4,12,.9,1.4),(6.6,6.2,11,.8,1.2),(11.6,5.9,13,1.0,1.6),(14.6,2.2,8,.5,1.1),(-14.6,.6,7,.45,1.0),(-12.6,-6.6,9,.9,1.0),(12.8,-6.4,9,1.0,1.1),(-4.5,-7.6,6,.8,.6),(5.5,-7.8,6,.8,.6)): gruppe(x,y,hoch(x,y),k,b,h)
for i in range(120): # Lichter auf den Simsen der Wand
    x=R.uniform(-14.5,14.5); z=R.choice([.9+3.59*0,4.49])+R.gauss(0,.05)-n(x,0,.25,1)*1.7; 
    if z<.5 or z>5.6: continue
    kerze(x,wandy(x,z+.1)-.20,z+.02,R.uniform(.05,.10),R.uniform(.12,.42))
setz('stone_fire_pit',-10.2,2.6,-.05,1.05)
json.dump([[round(v,3) for v in f] for f in flammen],open(S+'aus/hoehle_flammen.json','w'))
X=vier(M=.25,F=.7,lampen=()); X['M'][0][0].data.color=(.60,.66,1); X['M'][0][0].data.energy=.02; X['S'][0][0].data.energy=.02; X['M']=(X['M'][0],(.35,.42,.65),.06); X['S']=(X['S'][0],(.5,.62,.9),.35)
for x,y,k,b,h in ((-13.0,5.4,0,0,1.8),(-7.3,5.6,0,0,1.7),(-2.2,5.5,0,0,1.5),(2.1,5.6,0,0,1.8),(6.6,5.4,0,0,1.6),(11.6,5.1,0,0,2.0),(14.3,1.6,0,0,1.5),(-14.2,.2,0,0,1.4),(-9,6.5,0,0,4.3),(0,6.5,0,0,4.3),(9,6.5,0,0,4.3)): X['F'][0].append(licht('POINT',(x,y,h),(1,.50,.17),62,.35,name='F'))
rechnen('hoehle',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
