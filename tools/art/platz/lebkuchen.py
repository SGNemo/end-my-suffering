import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Der verbrannte Lebkuchenwald: Mitten im Bild wartet das Haus der Hexe, der Ofen brennt, die Tür steht offen. Ein Keksweg, in dem noch Glut sitzt, führt durch ein Tor aus Zuckerstangen hin, Laternen aus rotem Zuckerglas zeigen den Weg. Links hängt der leere Käfig am toten Baum.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(21)
n=lambda x,y,f,k=0: noise.noise(Vector((x*f,y*f,k)))
W=Weg([(-17,-5.6),(-11,-4.2),(-5,-1.6),(.5,-.6),(5.2,.6),(6.6,2.4),(5.2,4.2),(4.1,6.0),(3.9,7.6)])
hoch=lambda x,y: .10*n(x,y,.35)+.05*n(x,y,1.2,3)-.10*math.exp(-(W.d(x,y)/1.3)**2)+.22*ss(4.2,7.4,y)*ss(-2,3,x)+.5*ss(7.5,10,y)*ss(4,8,x)+.55*ss(4.5,9,y)*ss(-6,-11,x)+.30*max(0,n(x,y,.25,7))*ss(3.8,5.5,abs(y+.3))
keks=lambda name,k=1.,t=(1,1,1): rauh(stoff('brown_mud_03',3.6,(1.0*t[0]*k,.62*t[1]*k,.34*t[2]*k),1.25,1.,-.25,.5,True,.9),14,.03,.7)
K1=keks('k1',.62); K2=keks('k2',.30); K3=keks('k3',.85,(1,.95,.8)); GUSS=rauh(glatt('guss',(.50,.46,.45),.34,0,.2,(1,.8,.7)),5,.04,.25); ROT=glatt('rot',(.24,.006,.010),.10); WEISS=rauh(glatt('weiss',(.56,.51,.48),.16),4,.02,.2); PINK=glatt('pink',(.26,.03,.08),.14); GRUEN=glatt('gruen',(.03,.06,.03),.14); LILA=glatt('lila',(.09,.025,.13),.14); GELB=glatt('gelb',(.34,.13,.015),.14); SCHOKO=glatt('schoko',(.035,.014,.007),.22); BUNT=[ROT,PINK,GRUEN,LILA,GELB]
for m_,k_ in ((ROT,2.2),(WEISS,1.7),(GUSS,1.2),(PINK,2),(LILA,2),(GELB,2)): fleck(m_,k_,(.16,.11,.085),(.78,.70,.62)) # Ruß und Schmutz auf allem Zucker
mat=zwei((('snow_03',5.0),dict(ton=(.66,.70,.84),hell=.42,rau=.8,nass=.02,objekt=False,sat=.3,relief=1.6)),(('burned_ground_01',4.4),dict(ton=(1.,.84,.70),hell=.95,rau=.9,nass=.04,objekt=False,sat=.6,relief=1.6)))
fleck(mat,.35,(.42,.45,.50),(1.35,1.22,1.12)); g=boden(hoch,mat,(560,620)); attribut(g,lambda x,y:ss(2.6,1.0,W.d(x,y)+.9*n(x,y,.7,5))+ss(-.10,.16,n(x,y,.33,31)+.30*n(x,y,1.1,35)+.14*n(x,y,3.2,33)+.10*ss(4,6,y)))
def glutriss(m,f,k,wo,streck=(1,1,1)):
    """In den Rissen sitzt noch Glut: dünne Linien, nur stellenweise."""
    T=m.node_tree; N=T.nodes; L=T.links; p=N['Principled BSDF']; g=N.new('ShaderNodeNewGeometry'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=streck; L.new(g.outputs['Position'],mp.inputs['Vector'])
    st=N.new('ShaderNodeTexNoise'); st.inputs['Scale'].default_value=f*1.7; st.inputs['Detail'].default_value=4; L.new(mp.outputs[0],st.inputs['Vector']); ad=N.new('ShaderNodeVectorMath'); ad.operation='MULTIPLY_ADD'; L.new(st.outputs['Color'],ad.inputs[0]); ad.inputs[1].default_value=(.5,.5,.5); L.new(mp.outputs[0],ad.inputs[2])
    v=N.new('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=f; L.new(ad.outputs[0],v.inputs['Vector']); a=N.new('ShaderNodeMapRange'); a.inputs[1].default_value=.035; a.inputs[2].default_value=0; L.new(v.outputs[0],a.inputs[0])
    n_=N.new('ShaderNodeTexNoise'); n_.inputs['Scale'].default_value=.55; n_.inputs['Detail'].default_value=3; L.new(g.outputs['Position'],n_.inputs['Vector']); b=N.new('ShaderNodeMapRange'); b.inputs[1].default_value=wo-.06; b.inputs[2].default_value=wo+.10; L.new(n_.outputs[0],b.inputs[0])
    c=N.new('ShaderNodeMath'); c.operation='MULTIPLY'; L.new(a.outputs[0],c.inputs[0]); L.new(b.outputs[0],c.inputs[1]); mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; L.new(c.outputs[0],mx.inputs[0]); mx.inputs[6].default_value=(0,0,0,1); mx.inputs[7].default_value=(1,.17,.02,1); L.new(mx.outputs[2],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=0; AN.setdefault('F',[]).append((p,k))
G1=keks('g1',.55); G2=keks('g2',.28); G3=keks('g3',.42)
for k_ in (G1,G2): glutriss(k_,2.3,1.7,.565)
# Keksweg: gebrochene Platten folgen der Biegung, am Rand liegen sie wild
Ek=[brocken(k_,6,5+i,.72) for i,k_ in enumerate((G1,G2,G3))]; u=0
while u<W.lang:
    l=R.uniform(1.0,1.45)
    for j in (-1,0,1):
        s_=j*1.02+R.gauss(0,.07); x,y,w=W.punkt(u+R.gauss(0,.08)+(.45 if j else 0),s_)
        if abs(x)>16 or R.random()<(.10 if j==0 else .26): continue
        k_=1 if y<5 else .8; block(R.choice(Ek),x,y,hoch(x,y)-.09,l*.98*k_,.98*k_,.20,R,w+R.gauss(0,.06+.10*abs(j)),(R.gauss(0,.03),R.gauss(0,.03)))
        if R.random()<.35: [kugel(x+.28*math.cos(a_+.4),y+.24*math.sin(a_+.4),hoch(x,y)+.10,.045,SCHOKO,.6,8) for a_ in (0,1.57,3.14,4.71)]
    u+=l+.04
for x,y,p in nest(R,240,(-15,15,-7.5,8),lambda x,y:math.exp(-((W.d(x,y)-1.7)/.7)**2),.8,9): g_=.04+.16*R.random()**3; block(R.choice(Ek),x,y,hoch(x,y)-g_*.2,g_*1.6,g_*1.1,g_,R,R.random()*6,(R.gauss(0,.3),R.gauss(0,.3)))
kies=glatt('kiesel',(.62,.66,.74),.35); u=1
while u<W.lang: x,y,w=W.punkt(u,R.choice((-1,1))*R.uniform(1.6,2.1)); u+=R.uniform(.35,.95); o=kugel(x,y,hoch(x,y)+.04,R.uniform(.05,.10),kies,.7,12)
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
def hexenhaus():
    hx,hy,b,h0,hg,t=0,0,5.6,3.0,3.5,4.6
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
    Ek2=[brocken(k_,5,15+i,.8) for i,k_ in enumerate((K1,K2,K3,K2))]; z=.05; k=0
    def frei(x,z): return any(abs(x-c)<w and z0-.2<z<z1 for c,w,z0,z1 in ((-1.5,.72,.8,2.6),(1.6,.72,.8,2.6),(0,.78,-1,2.25),(0,.62,3.3,5.0)))
    while z<h0+hg-.5:
        br=b/2 if z<h0 else b/2*(1-(z-h0)/hg)-.12; x=-br+(.3 if k%2 else 0)
        while x<br-.12:
            l_=min(R.uniform(.46,.62),br-x)
            if not frei(x+l_/2,z+.15) and R.random()>.05: block(R.choice(Ek2),x+l_/2,-.02,z,l_*.97,.22,.30,R,0,(R.gauss(0,.03),R.gauss(0,.025)))
            x+=l_
        z+=.31; k+=1
    FEN=leucht('fenster',(1,.10,.16),.85); 
    def fenster(x,z,w,h,rund=True):
        P=[(x-w/2,z),(x+w/2,z)]+([(x+w/2*math.cos(a),z+h+w/2*math.sin(a)) for a in [i*math.pi/12 for i in range(13)]] if rund else [(x+w/2,z+h),(x-w/2,z+h)]); netz('f',[(u,hy-.03,v) for u,v in P],[tuple(range(len(P)))],FEN); rohr([(u,hy-.08,v) for u,v in P],.085,GUSS,4,True); rohr([(x,hy-.06,z),(x,hy-.06,z+h+(w/2 if rund else 0))],.045,GUSS,3); rohr([(x-w/2,hy-.06,z+h*.55),(x+w/2,hy-.06,z+h*.55)],.045,GUSS,3)
    fenster(hx-1.5,1.05,1.0,.8); fenster(hx+1.6,1.05,1.0,.8); fenster(hx,3.55,.8,.7)
    P=[(hx-.55,0),(hx+.55,0),(hx+.55,1.5)]+[(hx+.55*math.cos(a),1.5+.55*math.sin(a)) for a in [i*math.pi/10 for i in range(11)]]; netz('tuer',[(u,hy-.05,v) for u,v in P],[tuple(range(len(P)))],leucht('ofen',(1,.26,.04),1.3)); rohr([(u,hy-.1,v) for u,v in P[1:]]+[(hx-.55,hy-.1,0)],.10,GUSS,4); kugel(hx+.35,hy-.12,1.0,.08,GELB)
    for i in range(26): x=hx-b/2+.15+i*(b-.3)/25; L=R.uniform(.10,.34); rohr([(x,hy-.08,h0+.02),(x,hy-.09,h0-L)],[.10,.04],GUSS,3)
    rohr([(hx-b/2,hy-.06,h0+.03),(hx+b/2,hy-.06,h0+.03)],.12,GUSS,4)
    for sx in (-1,1): stange(hx+sx*(b/2+.15),hy-.35,2.5,.14,0,-sx)
    walze(hx+1.5,hy+1.6,h0+1.2,.42,2.4,K2,18); rohr([(hx+1.5+.42*math.cos(a),hy+1.6+.42*math.sin(a),h0+3.6) for a in [i*.4 for i in range(16)]],.12,GUSS,4,True)
    hx1=hx-1.5; S1=glatt('schatten',(.004,.002,.003),1); kugel(hx1+.10,hy-.10,1.72,.16,S1,1.15,16); netz('nase',[(hx1-.02,hy-.13,1.78),(hx1-.02,hy-.13,1.66),(hx1-.24,hy-.13,1.64)],[(0,1,2)],S1); netz('huelle',[(hx1-.22,hy-.12,1.02),(hx1+.46,hy-.12,1.02),(hx1+.38,hy-.12,1.42),(hx1+.24,hy-.12,1.66),(hx1-.02,hy-.12,1.62),(hx1-.16,hy-.12,1.40)],[(0,1,2,3,4,5)],S1)
HX,HY,HD,HK=3.9,7.1,-.10,.68; gruppe(hexenhaus,HX,HY,hoch(HX,HY)-.10,HD,(0,.05),HK); M_=Matrix.Translation((HX,HY,hoch(HX,HY)-.10))@Matrix.Rotation(HD,4,'Z')@Matrix.Scale(HK,4); PF=[tuple(M_@Vector(p)) for p in ((-1.5,-.8,1.6),(1.6,-.8,1.6),(0,-1.0,3.8))]
# Der Wald: verkohlte Stämme, an denen Zuckerguss hängt, dazwischen wenige krumme Stangen und zerbrochene Lutscher
for x,y,h,d,nx_ in ((-14.3,5.0,2.9,1,.5),(-3.4,7.9,2.4,1,-.6),(13.6,4.9,2.3,-1,-.7),): stange(x,y,h,.14,nx_,d)
def liegend(): stange(0,0,2.6,.14,.2,1)
gruppe(liegend,8.6,5.0,hoch(8.6,5.0)+.12,.5,(-1.52,0)); 
for x,y,h,r_,a_,c,kp in ((-12.2,6.9,1.9,.60,ROT,WEISS,(.05,.24)),(-1.6,8.2,2.2,.68,SCHOKO,WEISS,(0,-.22)),(12.9,6.6,1.5,.5,LILA,WEISS,(.1,.2))): gruppe(lambda:lolli(0,0,h,r_,a_,c),x,y,hoch(x,y)-.1,R.gauss(0,.4),kp)
gruppe(lambda:lolli(0,0,1.7,.55,ROT,WEISS),-1.2,5.0,hoch(-1.2,5.0)+.1,1.1,(-1.38,0))
for i in range(90): x,y,w=W.punkt(R.random()*W.lang,R.gauss(0,2.4)); kugel(x,y,hoch(x,y)+.02,R.uniform(.03,.06),R.choice([GUSS,WEISS,SCHOKO,ROT]),.8,8)
# Zaun aus gebrochenen Zuckerstangen folgt dem Weg zum Haus
for sx in (-1,1):
    u=W.lang-7.6
    while u<W.lang-1.4:
        x,y,w=W.punkt(u,sx*1.95); u+=.62
        if y<4.5 or R.random()<.18: continue
        gruppe(lambda:stange(0,0,R.uniform(.55,1.05),.075,R.gauss(0,.12),R.choice((-1,1))),x,y,hoch(x,y)-.05,w,(R.gauss(0,.12),0))
# Verbrannter Wald: kahle schwarze Bäume, an denen der Guss wie Eis hängt
kohle=rauh(glatt('kohle',(.022,.015,.012),.55),7,.06,.9); glutriss(kohle,2.6,.8,.68,(.6,.6,.25))
for i,(x,y,k,ne) in enumerate(((-13.4,8.0,1.05,.30),(-5.0,9.6,.85,-.3),(7.8,8.9,1.0,.25),(-9.0,11.4,.9,.2),(14.6,7.2,.95,-.3),(-1.4,12.6,.95,.1),(4.9,13.6,.9,-.2),(-13.8,13.4,1,.1),(3.7,11.6,.9,.3),(12.9,10.6,.95,-.2),(-6.4,13.0,1.0,-.2),(1.2,14.8,1.0,.2),(-11.2,9.4,.7,-.4))): baum(60+i,x,y,k,kohle,7.6 if i else 6.6,.36 if i else .52,1.4,ne)

for x,y,p in nest(R,90,(-15,15,4.4,10),lambda x,y:ss(1.9,2.8,W.d(x,y)),.4,77): stell('shrub_03',x,y,hoch(x,y)-.05,R.uniform(.5,1.1),R.random()*6,0)
Ew=brocken(kohle,7,3,.6)
for i in range(130): x,y=R.uniform(-15,15),R.choice((R.uniform(4.3,8),R.uniform(-9,-4.4),R.uniform(-9,8))); g_=.05+.22*R.random()**3; W.d(x,y)>1.6 and block(Ew,x,y,hoch(x,y)-g_*.25,g_*1.5,g_,g_*.8,R,R.random()*6)
laub_=blattstoff('asche',(.055,.050,.055),(.10,.085,.08),.8); blaetter([((x,y,hoch(x,y)+.03),(R.gauss(0,.4),R.gauss(0,.4),1)) for x,y,p in nest(R,1500,(-15,15,-9,10),lambda x,y:.30+.5*ss(1.0,2.4,W.d(x,y)),.5,41)],laub_,R,(.07,.15),False)
for x,y,p in nest(R,900,(-15,15,-8.5,9.5),lambda x,y:ss(1.7,2.8,W.d(x,y))*(.25+ss(4,5.5,abs(y+.3))),.5,51): stell('dry_branches_medium_01',x,y,hoch(x,y),R.uniform(.4,1.0),R.random()*6,R.randrange(3)) if R.random()<.30 else gras(x,y,hoch(x,y)-.02,R.uniform(.4,.95),R)
for i in range(9): x,y=((-12.4,4.9),(12.0,5.2),(-7.7,6.9),(-.6,7.1),(8.8,8.2),(-14.6,2.6),(14.6,1.6),(-13.0,-6.6),(12.4,-6.9))[i]; stell('root_cluster_02' if i%3==0 else 'tree_stump_02' if i%3==1 else 'boulder_01',x,y,hoch(x,y)-.12,R.uniform(.7,1.2),R.random()*6,0)
# Der Käfig: hängt am toten Baum, die Tür steht offen
ke=glatt('kaefig',(.030,.024,.020),.55,.8)
def kaefig():
    for z,rr in ((0,.52),(.62,.60),(1.15,.50)): rohr([(rr*math.cos(i*.2618),rr*math.sin(i*.2618),z) for i in range(24)],.032,ke,2,True)
    for i in range(13):
        if i==9: continue
        a_=i*math.tau/13; c_,s_=math.cos(a_),math.sin(a_); rohr([(.52*c_,.52*s_,0),(.60*c_,.60*s_,.6),(.50*c_,.50*s_,1.15),(.25*c_,.25*s_,1.48),(0,0,1.60)],.018,ke,2)
    walze(0,0,-.03,.50,.05,ke,24); [rohr([(-.2+.12*k,-.1,.06),(.05+.12*k,.12,.05)],.022,GUSS,2) for k in range(3)]; kugel(.15,-.18,.12,.10,GUSS,.9,14)
gruppe(kaefig,-9.4,6.6,2.05,.4,(.05,-.10)); haengt((-9.38,6.6,3.62),(-9.6,7.0,5.4),.05,.03,ke); rohr([(-13.0,8.0,4.3),(-11.4,7.5,5.15),(-9.6,7.0,5.45),(-8.2,6.7,5.2),(-7.2,6.6,5.5)],[.26,.20,.13,.08,.02],kohle,4)
# Lebkuchenmänner stehen wie Grabsteine am Weg, angebissen und zerbrochen, jeder zur Biegung gedreht
def mann0(x,y,h,neig,kopf=True,arm=True):
    z0=hoch(x,y)-.12; e=[]
    def teil(dx,dz,b,hh,w): o=kiste(x+dx*h,y,z0+dz*h,b*h,.20,hh*h,K3,0,.06); o.rotation_euler=(-.10,w,0); e.append(o)
    teil(0,.26,.30,.40,neig*.3); teil(-.11,.0,.15,.32,.12); teil(.11,.0,.15,.32,-.12); teil(-.20,.46,.14,.26,-.9)
    if arm: teil(.20,.46,.14,.26,.9)
    if kopf: o=walze(x+.02*h,y+.10,0,.17*h,.20,K3,26); o.rotation_euler=(math.pi/2-.1,0,0); o.location=(x+.02*h,y-.03,z0+.80*h); [kugel(x+(.02+s*.06)*h,y-.17,z0+.83*h,.028*h,SCHOKO,1,10) for s in (-1,1)]; rohr([(x+(.02+.08*math.cos(a))*h,y-.17,z0+(.79+.05*math.sin(a))*h) for a in [math.pi+i*math.pi/8 for i in range(9)]],.016*h,GUSS,2)
    for k in range(3): kugel(x,y-.14,z0+(.34+.11*k)*h,.032*h,ROT,.6,10)
def mann(x,y,h,ne,kopf,arm,d,kp):
    global hoch; H0=hoch; z=H0(x,y); hoch=lambda x,y:0
    gruppe(lambda:mann0(0,0,h,ne,kopf,arm),x,y,z,d,(kp,0)); hoch=H0
for a_ in ((-3.5,5.3,1.5,.15,True,True,.3,-.10),(7.6,5.0,1.25,-.2,False,True,-.3,.05),(10.6,6.0,3.1,.12,True,False,-.45,-.20),(-7.6,5.0,1.1,-.1,False,False,.5,.2),(13.0,3.9,1.2,.1,True,True,-.6,-.30),(1.0,5.0,1.0,.1,True,False,.2,-.35)): mann(*a_)
stell('dead_tree_trunk_02',9.2,7.6,hoch(9.2,7.6),1.0,.35); stell('dead_tree_trunk',-10.6,4.9,hoch(-10.6,4.9)-.05,.8,2.7)
sitz((-6.2,5.3),(-1.2,8.9),(7.7,5.1),(-3.5,5.4),(-14.3,5.0),(10.6,6.1))
isl=[o.name for o in modell('island_tree_01')].index('island_tree_01_geometry_nodes')
for a in ((-13.6,8.2,0,2.4,2.4),(8.4,10.0,0,2.2,4.0),(14.4,7.6,0,2.1,1.4)): setz('island_tree_01',*a[:3],a[3],a[4],isl)
# Tor aus Zuckerstangen und Laternen aus rotem Zuckerglas, die in den Bäumen hängen
stange(2.35,5.0,2.0,.16,-.05,1); stange(6.35,4.9,2.15,.16,.12,-1)
ZG=leucht('zuckerglas',(1,.075,.05),2.4); LL=[]
for x,y,z,k in ((-11.6,7.4,3.5,1.1),(-7.9,6.7,3.75,.9),(-5.4,7.6,3.4,.8),(-2.7,7.0,3.05,.9),(-.4,6.6,2.7,.8),(2.95,4.95,1.70,.7),(5.75,4.85,1.84,.7),(8.0,6.9,2.7,.9),(9.4,6.4,3.4,1.0),(12.2,5.6,3.2,1.1)):
    kugel(x,y,z,.13*k,ZG,1.15,14); walze(x,y,z+.12*k,.07*k,.05,ke,10); rohr([(x,y,z+.15*k),(x+.03,y+.02,z+.7),(x,y,z+(2.4 if abs(y-4.9)>.2 else .55))],.012,ke,1); LL.append((x,y-.35,z-.1))
# Der Ofen brennt, die Tür steht offen
setz('stone_fire_pit',-10.2,2.6,-.05,1.05)
stange(-6.5,5.3,2.55,.13,0,1); setz('wooden_lantern_01',-5.92,5.25,1.86,1.15,.4)
X=vier(M=.34,F=1.,lampen=((-5.92,5.0,2.1),)); X['M'][0][0].data.color=(.62,.60,1)
for p,w in zip(PF,(50,50,40)): X['F'][0].append(licht('POINT',p,(1,.10,.24),w,.3,name='F'))
X['F'][0].append(licht('POINT',tuple(M_@Vector((0,-1.1,1.0))),(1,.34,.08),90,.4,name='F')); X['F'][0].append(licht('POINT',(4.6,4.6,.9),(1,.30,.07),22,.5,name='F'))
for p in LL: X['F'][0].append(licht('POINT',p,(1,.12,.06),15,.12,name='F'))
rechnen('lebkuchen',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
