import sys; sys.path.insert(0,sys.argv[1]); from lib import *; from licht4 import *
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(21)
n=lambda x,y,f,k=0: noise.noise(Vector((x*f,y*f,k)))
hoch=lambda x,y: .10*n(x,y,.35)+.05*n(x,y,1.2,3)+.35*max(0,n(x,y,.25,7))*max(0,min(1,(abs(y+.3)-3.8)/3))
keks=lambda name,k=1.,t=(1,1,1): rauh(stoff('brown_mud_03',3.6,(1.0*t[0]*k,.62*t[1]*k,.34*t[2]*k),1.25,1.,-.25,.5,True,.9),14,.03,.7)
K1=keks('k1',.62); K2=keks('k2',.30); K3=keks('k3',.85,(1,.95,.8)); GUSS=rauh(glatt('guss',(.50,.46,.45),.34,0,.2,(1,.8,.7)),5,.04,.25); ROT=glatt('rot',(.24,.006,.010),.10); WEISS=rauh(glatt('weiss',(.56,.51,.48),.16),4,.02,.2); PINK=glatt('pink',(.26,.03,.08),.14); GRUEN=glatt('gruen',(.03,.06,.03),.14); LILA=glatt('lila',(.09,.025,.13),.14); GELB=glatt('gelb',(.34,.13,.015),.14); SCHOKO=glatt('schoko',(.035,.014,.007),.22); BUNT=[ROT,PINK,GRUEN,LILA,GELB]
mat=zwei((('forest_leaves_03',7.0),dict(ton=(.80,.80,.95),hell=1.7,rau=.75,nass=.02,objekt=False,sat=.12)),(('brown_mud_03',5.0),dict(ton=(.95,.60,.36),hell=.85,rau=1.,nass=-.2,objekt=False,sat=.8)))
g=boden(hoch,mat); attribut(g,lambda x,y:(2.7-abs(y+.5+.8*n(x,0,.2,9))+2.0*n(x,y,.7,5))/.9+max(0,n(x,y,.45,31)*2.6+.25*n(x,y,2.2,33)))
# Keksplatten als Weg
for i in range(-8,9):
    for j in range(3):
        x=i*1.75+(j%2)*.85+R.gauss(0,.08); y=-2.1+j*1.55+R.gauss(0,.08)
        if R.random()<.12: continue
        o=kiste(x,y,hoch(x,y)-.10,1.52,1.32,.16,R.choice([K1,K2,K1]),R.gauss(0,.07),.07)
        if R.random()<.35:
            for u in range(4): a=u*math.pi/2+.4; kugel(x+.42*math.cos(a),y+.36*math.sin(a),hoch(x,y)+.06,.05,SCHOKO,.6,8)
def stange(x,y,h,r,neig=0,d=1):
    """Zuckerstange mit gedrehten Streifen."""
    P=[(x+neig*t,y,h*t) for t in [i/14 for i in range(15)]]+[(x+neig+d*h*.16*(1-math.cos(a)),y,h+h*.16*math.sin(a)) for a in [i*math.pi/12 for i in range(1,14)]]
    rohr(P,r,WEISS,4); V=[];F=[]; L=0; pr=None
    for st in range(2):
        Q=[]; L=0
        for i in range(len(P)-1):
            a,b=Vector(P[i]),Vector(P[i+1]); m=6
            for k in range(m):
                p=a.lerp(b,k/m); t=(b-a).normalized(); s1=t.cross(Vector((0,1,0))).normalized(); s2=Vector((0,1,0)); w=(L+(b-a).length*k/m)/(r*3.2)+st*math.pi; Q.append(p+(s1*math.cos(w)+s2*math.sin(w))*r*.80)
            L+=(b-a).length
        rohr(Q,r*.36,ROT,2)
def lolli(x,y,h,r,m,m2):
    rohr([(x,y,0),(x+.05,y,h)],.05,WEISS,2); o=walze(x,y+.09,0,r,.18,m,40); o.rotation_euler=(math.pi/2,0,0); o.location=(x,y,h+r*.8); Q=[(x+a*r/20*math.cos(a),y-.10,h+r*.8+a*r/20*math.sin(a)) for a in [i*.2 for i in range(4,94)]]; rohr(Q,r*.07,m2,2)
# Das Haus rechts hinten, Wände aus Lebkuchen, Dach aus Keksen mit Zuckerguss
hx,hy,b,h0,hg,t=8.6,8.2,5.6,3.0,3.5,4.6
kiste(hx,hy+t/2,0,b,t,h0,K1,0,.08); netz('g',[(hx-b/2,hy,h0),(hx+b/2,hy,h0),(hx,hy,h0+hg),(hx-b/2,hy+.3,h0),(hx+b/2,hy+.3,h0),(hx,hy+.3,h0+hg)],[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)],K1)
l=math.hypot(b/2,hg)
for sx in (-1,1):
    ux,uz=sx*b/2/l,-hg/l; nx,nz=sx*hg/l,b/2/l
    netz('dach',[(hx+ux*(l+.7),hy-.55,h0+hg+.1+uz*(l+.7)),(hx,hy-.55,h0+hg+.15),(hx,hy+t,h0+hg+.15),(hx+ux*(l+.7),hy+t,h0+hg+.1+uz*(l+.7))],[(0,1,2,3)],K2)
    for i in range(9):
        for j in range(8): d=.2+i*(l+.4)/8.6; o=walze(hx+ux*d+nx*.1,hy-.35+j*.66+(i%2)*.3,h0+hg+.12+uz*d+nz*.1,.36,.10,R.choice([K3,K1,K3,PINK if R.random()<.12 else K2]),18); o.rotation_euler=(0,math.atan2(nx,nz)*1.0+sx*.12,0)
    Q=[(hx+ux*d,hy-.62+.05*math.sin(d*9),h0+hg+.12+uz*d) for d in [i*(l+.75)/40 for i in range(41)]]; rohr(Q,[.13+.05*math.sin(i*1.7)+.03*R.random() for i in range(41)],GUSS,4)
    for i in range(1,24): d=i*(l+.7)/24; z=h0+hg+.05+uz*d; L=R.uniform(.12,.42); rohr([(hx+ux*d,hy-.63,z),(hx+ux*d,hy-.64,z-L)],[.07,.03],GUSS,3)
    for i in range(6): d=.6+i*.75; kugel(hx+ux*d,hy-.74,h0+hg+.14+uz*d,.13,BUNT[(i+(sx>0))%5],1,14)
kugel(hx,hy-.6,h0+hg+.35,.28,ROT,1,18)
FEN=leucht('fenster',(1,.13,.26),1.25); 
def fenster(x,z,w,h,rund=True):
    P=[(x-w/2,z),(x+w/2,z)]+([(x+w/2*math.cos(a),z+h+w/2*math.sin(a)) for a in [i*math.pi/12 for i in range(13)]] if rund else [(x+w/2,z+h),(x-w/2,z+h)]); netz('f',[(u,hy-.03,v) for u,v in P],[tuple(range(len(P)))],FEN); rohr([(u,hy-.08,v) for u,v in P],.085,GUSS,4,True); rohr([(x,hy-.06,z),(x,hy-.06,z+h+(w/2 if rund else 0))],.045,GUSS,3); rohr([(x-w/2,hy-.06,z+h*.55),(x+w/2,hy-.06,z+h*.55)],.045,GUSS,3)
fenster(hx-1.5,1.05,1.0,.8); fenster(hx+1.6,1.05,1.0,.8); fenster(hx,3.55,.8,.7)
P=[(hx-.55,0),(hx+.55,0),(hx+.55,1.5)]+[(hx+.55*math.cos(a),1.5+.55*math.sin(a)) for a in [i*math.pi/10 for i in range(11)]]; netz('tuer',[(u,hy-.05,v) for u,v in P],[tuple(range(len(P)))],SCHOKO); rohr([(u,hy-.1,v) for u,v in P[1:]]+[(hx-.55,hy-.1,0)],.10,GUSS,4); kugel(hx+.35,hy-.12,1.0,.08,GELB)
for i in range(26): x=hx-b/2+.15+i*(b-.3)/25; L=R.uniform(.10,.34); rohr([(x,hy-.08,h0+.02),(x,hy-.09,h0-L)],[.10,.04],GUSS,3)
rohr([(hx-b/2,hy-.06,h0+.03),(hx+b/2,hy-.06,h0+.03)],.12,GUSS,4)
for sx in (-1,1): stange(hx+sx*(b/2+.15),hy-.35,2.5,.14,0,-sx)
walze(hx+1.5,hy+1.6,h0+1.2,.42,2.4,K2,18); rohr([(hx+1.5+.42*math.cos(a),hy+1.6+.42*math.sin(a),h0+3.6) for a in [i*.4 for i in range(16)]],.12,GUSS,4,True)
# Wald: echte Tannen mit Zuckerschnee, dazwischen Stangen, Lutscher, Geleehügel
fi=[i for i,o in enumerate(modell('fir_sapling_medium')) if len(o.data.vertices)>60000]; print('TANNEN',[(i,o.name,len(o.data.vertices),[round(v,1) for v in o.dimensions]) for i,o in enumerate(modell('fir_sapling_medium'))][-8:])
def zuckertanne(x,y,h,m):
    z=0
    walze(x,y,0,.16*h/4,h*.25,K2,12)
    for k in range(5):
        r=h*.27*(1-k*.17); z=h*(.16+.155*k); W_=[]; o=walze(x,y,z,r,h*.27,m,26,r*.12); o.rotation_euler=(R.gauss(0,.02),R.gauss(0,.02),R.random())
        Q=[(x+r*1.0*math.cos(a),y+r*1.0*math.sin(a),z+.05*math.sin(a*9)) for a in [i*math.tau/40 for i in range(40)]]; rohr(Q,[.075+.035*math.sin(i*2.1) for i in range(40)],GUSS,3,True)
        for a in [i*math.tau/9+k for i in range(9)]:
            if R.random()<.6: kugel(x+r*.93*math.cos(a),y+r*.93*math.sin(a),z+.13,.075,R.choice(BUNT),1,10)
for x,y,h in ((-9.9,11.6,6.4),(-1.0,12.6,6.4),(4.2,14.2,6.6),(13.8,9.6,6.4),(-7.2,14.2,6.8),(-12.4,14.6,7),(1.0,15.6,6.8),(12.6,14.8,6.8)): zuckertanne(x,y,h,R.choice([K1,K2,K2]))
for x,y,h,d in ((-14.4,5.4,3.0,1),(-3.2,7.6,2.5,1),(13.4,5.2,2.8,-1),(-8.1,7.4,2.9,-1),(14.9,-3.2,2.2,-1)): stange(x,y,h,.15,R.gauss(0,.45),d)
for x,y,h,r,a,c in ((-12.0,6.6,2.0,.62,ROT,WEISS),(-1.4,8.9,2.2,.7,SCHOKO,WEISS),(12.2,6.8,1.7,.55,LILA,WEISS)): lolli(x,y,h,r,a,c)
for i in range(0):
    x=R.uniform(-15,15); y=R.choice([R.uniform(4.6,8),R.uniform(-8.5,-5.2)]); m=R.choice(BUNT); r=R.uniform(.10,.30)
    if abs(x-hx)<1.2 and y>5: continue
    o=walze(x,y,hoch(x,y)-.02,r,r*1.3,m,18,r*.62); kugel(x,y,hoch(x,y)+r*1.25,r*.62,m,.6,12)
for i in range(60): x=R.uniform(-15,15); y=R.uniform(-8,8); kugel(x,y,hoch(x,y)+.02,R.uniform(.03,.07),R.choice([GUSS,WEISS,SCHOKO,ROT]),.8,8)
# Verbrannter Wald: kahle schwarze Bäume, an denen der Guss wie Eis hängt
kohle=rauh(glatt('kohle',(.022,.015,.012),.55),7,.06,.9)
for i,(x,y,k) in enumerate(((-5.4,8.8,.85),(2.7,9.0,.80),(-14.9,7.8,.8),(5.0,12.6,.9),(-10.9,12.4,.9),(14.9,8.2,.8),(-3.2,14.0,1.0))): baum(60+i,x,y,k,kohle,7,.36,1.25,R.uniform(-.35,.35))
# Lebkuchenmänner stehen wie Grabsteine im Zucker, angebissen und zerbrochen
def mann(x,y,h,neig,kopf=True,arm=True):
    z0=hoch(x,y)-.12; e=[]
    def teil(dx,dz,b,hh,w): o=kiste(x+dx*h,y,z0+dz*h,b*h,.20,hh*h,K3,0,.06); o.rotation_euler=(-.10,w,0); e.append(o)
    teil(0,.26,.30,.40,neig*.3); teil(-.11,.0,.15,.32,.12); teil(.11,.0,.15,.32,-.12); teil(-.20,.46,.14,.26,-.9)
    if arm: teil(.20,.46,.14,.26,.9)
    if kopf: o=walze(x+.02*h,y+.10,0,.17*h,.20,K3,26); o.rotation_euler=(math.pi/2-.1,0,0); o.location=(x+.02*h,y-.03,z0+.80*h); [kugel(x+(.02+s*.06)*h,y-.17,z0+.83*h,.028*h,SCHOKO,1,10) for s in (-1,1)]; rohr([(x+(.02+.08*math.cos(a))*h,y-.17,z0+(.79+.05*math.sin(a))*h) for a in [math.pi+i*math.pi/8 for i in range(9)]],.016*h,GUSS,2)
    for k in range(3): kugel(x,y-.14,z0+(.34+.11*k)*h,.032*h,ROT,.6,10)
for a in ((-3.3,5.4,1.55,.15,True,True),(1.2,6.3,1.35,-.2,False,True),(4.0,5.5,1.5,.1,True,False),(-9.0,6.0,1.4,-.1,False,False),(12.9,4.7,1.5,.1,True,True),(-13.6,4.6,1.3,.1,True,False)): mann(*a)
isl=[o.name for o in modell('island_tree_01')].index('island_tree_01_geometry_nodes')
for a in ((-13.6,8.2,0,2.4,2.4),(3.4,10.6,0,2.0,4.0),(14.4,7.6,0,2.1,1.4)): setz('island_tree_01',*a[:3],a[3],a[4],isl)
# Sie steht am Fenster und sieht zu
hx1=hx-1.5; S1=glatt('schatten',(.004,.002,.003),1); kugel(hx1+.10,hy-.10,1.72,.16,S1,1.15,16); netz('nase',[(hx1-.02,hy-.13,1.78),(hx1-.02,hy-.13,1.66),(hx1-.24,hy-.13,1.64)],[(0,1,2)],S1); netz('huelle',[(hx1-.22,hy-.12,1.02),(hx1+.46,hy-.12,1.02),(hx1+.38,hy-.12,1.42),(hx1+.24,hy-.12,1.66),(hx1-.02,hy-.12,1.62),(hx1-.16,hy-.12,1.40)],[(0,1,2,3,4,5)],S1)
setz('stone_fire_pit',-10.2,2.6,-.05,1.05)
stange(-6.5,5.3,2.55,.13,0,1); setz('wooden_lantern_01',-5.92,5.25,1.86,1.15,.4)
X=vier(M=.34,F=1.,lampen=((-5.92,5.0,2.1),)); X['M'][0][0].data.color=(.62,.60,1)
for p,w in (((hx-1.5,hy-.8,1.6),150),((hx+1.6,hy-.8,1.6),150),((hx,hy-1.0,3.8),110)): X['F'][0].append(licht('POINT',p,(1,.10,.24),w*.5,.4,name='F'))
rechnen('lebkuchen',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
