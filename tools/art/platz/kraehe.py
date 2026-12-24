"""Krähe für die fotorealistischen Orte: jede Feder ein eigenes Blatt, sechs Haltungen (sitzt, pickt, vier Flügelstellungen).
kraehe.py <ordner dieser Datei> <kantenlänge> <proben> [nur]; schreibt $WERK/aus/kraehe.png (3 mal 2 Felder zu 325x260, nach assets/ mit Pillow als webp) und legt R = Licht von links, G = von rechts, B = von oben hinten ab."""
import sys; sys.path.insert(0,sys.argv[1]); from lib import *; import cv2
Q=int(sys.argv[2]); spp=int(sys.argv[3]); nur=[int(i) for i in sys.argv[4].split(',')] if len(sys.argv)>4 else range(6)
def feder():
    m=glatt('feder',(.012,.013,.018),.36); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Sheen Weight'].default_value=.25; b.inputs['Coat Weight'].default_value=.5; b.inputs['Coat Roughness'].default_value=.22; b.inputs['Coat Tint'].default_value=(.75,.8,1,1); return m
V3=Vector
def blatt(V,F,p,d,n,l,b,wo=.10):
    """Eine Feder: p Ansatz, d Richtung, n Oberseite."""
    d=d.normalized(); q=d.cross(n); q=q.normalized() if q.length>1e-4 else V3((1,0,0)); n=q.cross(d).normalized(); e=len(V); S=6
    for i in range(S+1):
        u=i/S; w=b*(math.sin(min(1,u*1.25+.12)*math.pi*.5)*(1-u**5)**.6); c=p+d*l*u-n*wo*l*u*u
        V+=[tuple(c-q*w),tuple(c+n*b*.22*(1-u)),tuple(c+q*w)]
    for i in range(S): a=e+3*i; F+=[(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
def koerper(P,R_,R,V,F,l=.085,dicht=1.):
    """Rumpf entlang der Punkte P mit Halbmessern R_, dicht mit kleinen Federn belegt."""
    N=60; T=[]; Vb=[];Fb=[]; seg=20
    def lage(u):
        x=u*(len(P)-1); i=min(int(x),len(P)-2); f=x-i; f2=f*f*(3-2*f); return P[i].lerp(P[i+1],f),R_[i]*(1-f2)+R_[i+1]*f2
    for i in range(N+1):
        c,r=lage(i/N); a=(lage(min(1,i/N+.02))[0]-lage(max(0,i/N-.02))[0]).normalized(); s=V3((0,1,0)); o=s.cross(a).normalized(); s=a.cross(o); T.append((c,r,a,s,o))
        for j in range(seg): w=2*math.pi*j/seg; Vb.append(tuple(c+(s*math.cos(w)*.86+o*math.sin(w))*r*.96))
    Fb=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(N) for j in range(seg)]; netz('rumpf',Vb,Fb,FE,True)
    for i in range(N,1,-1):
        c,r,a,s,o=T[i]; k=max(5,int(2*math.pi*r/.034*dicht)); lf=l*(.45+.55*min(1,r/.12))
        for j in range(k):
            w=2*math.pi*(j+.5*(i%2)+R.uniform(-.2,.2))/k; n=(s*math.cos(w)*.86+o*math.sin(w)).normalized(); blatt(V,F,c+n*r*.97,-a+n*.10+V3((R.gauss(0,.05),R.gauss(0,.05),R.gauss(0,.05))),n,lf*R.uniform(.8,1.2),lf*.24,.18)
def kopf(p,d,R,V,F):
    """Kopf mit Schnabel und Auge, d zeigt nach vorn."""
    d=d.normalized(); s=V3((0,1,0)); o=s.cross(d).normalized()*-1; o=-o if o.z<0 else o
    for k,ab in ((1,0),(.8,-.010)):
        SP=[(0,.040*k,.036*k),(.035,.035*k,.030*k),(.070,.024*k,.020*k),(.100,.010*k,.009*k),(.114,.001,.001)]; Vb=[]; 
        for x,h,b in SP:
            for j in range(10): w=2*math.pi*j/10; Vb.append(tuple(p+d*(.045+x*(1 if k==1 else .93))+o*(ab-.008-1.5*x*x+math.sin(w)*h*(1 if math.sin(w)>0 else .45))+s*math.cos(w)*b*.7))
        netz('schnabel',Vb,[(i*10+j,i*10+(j+1)%10,(i+1)*10+(j+1)%10,(i+1)*10+j) for i in range(4) for j in range(10)],HO,True)
    for z in (-1,1): c=p+d*.045+o*.018+s*z*.066; kugel(*c,.0125,AU)
def fuss(x,y,z,R):
    rohr([(x,y,z+.20),(x+.012,y,z+.10),(x,y,z+.012)],.011,HO,3)
    for a in (-.5,0,.5,math.pi): rohr([(x,y,z+.012),(x+.045*math.cos(a),y+.045*math.sin(a),z+.018),(x+.085*math.cos(a),y+.085*math.sin(a),z)],.0085,HO,3)
def sitzt(R,pickt):
    V=[];F=[]; g=.92 if pickt else 0
    P=[V3((-.30,0,.235)),V3((-.20,0,.27)),V3((-.06,0,.315)),V3((.07,0,.37)),V3((.155,0,.435)),V3((.20,0,.50)),V3((.235,0,.535))]; RR=[.035,.078,.112,.112,.084,.070,.052]
    if pickt: P[4:]=[V3((.175,0,.385)),V3((.255,0,.365)),V3((.305,0,.325))]
    koerper(P,RR,R,V,F); d=V3((.55,0,-1.0)) if pickt else V3((1,.0,-.06)); K=P[-1]+(V3((-.02,0,.0)) if pickt else V3((-.012,0,.012)))
    kugelk=kugel(*K,.068,FE)
    for i in range(170):
        a,b=R.uniform(0,2*math.pi),R.uniform(-1,1); n=V3((math.sqrt(1-b*b)*math.cos(a),math.sqrt(1-b*b)*math.sin(a),b)); 
        if n.dot(d.normalized())<.72: blatt(V,F,K+n*.067,-d.normalized()+n*.12,n,.042,.011,.2)
    kopf(K,d,R,V,F)
    for sx in (-1,1): # angelegte Flügel in vier Lagen, Spitzen kreuzen über dem Schwanz
        for lage_,(n_,l,b,x0,x1,z0,z1) in enumerate(((9,.36,.020,-.10,.02,.30,.37),(10,.27,.020,-.05,.07,.30,.39),(11,.17,.018,.0,.11,.315,.41),(12,.10,.016,.04,.14,.33,.43))):
            for i in range(n_):
                u=i/(n_-1); p=V3((x0+(x1-x0)*u,sx*(.108+.012*lage_-.018*u),z0+(z1-z0)*u)); blatt(V,F,p,V3((-1,-sx*(.13+.05*u),-.30-.10*u+.02*R.gauss(0,1))),V3((0,sx,.45)),l*R.uniform(.94,1.05),b*1.35,.02)
    for i in range(9): blatt(V,F,V3((-.24,(i-4)*.010,.25-.002*abs(i-4))),V3((-1,(i-4)*.035,-.24)),V3((0,0,1)),.27-.006*abs(i-4),.024,.03)
    netz('federn',V,F,FE,True); 
    for y in (-.05,.05): fuss(.03+y*.5,y,0,R); 
    for y in (-.05,.05): kugel(.02+y*.5,y,.235,.036,FE,1.3)
def fliegt(R,heb,falt):
    """heb: Flügelwinkel (1 oben, -1 unten), falt: wie weit die Hand angezogen ist."""
    V=[];F=[]; z=.35; P=[V3((-.30,0,z-.02)),V3((-.18,0,z)),V3((-.02,0,z+.01)),V3((.12,0,z+.02)),V3((.21,0,z+.035)),V3((.27,0,z+.04))]; koerper(P,[.03,.075,.112,.108,.075,.055],R,V,F); K=V3((.285,0,z+.045)); kugel(*K,.063,FE)
    for i in range(150):
        a,b=R.uniform(0,2*math.pi),R.uniform(-1,1); n=V3((math.sqrt(1-b*b)*math.cos(a),math.sqrt(1-b*b)*math.sin(a),b)); 
        if n.x<.7: blatt(V,F,K+n*.062,V3((-1,0,0))+n*.12,n,.042,.011,.2)
    kopf(K,V3((1,0,-.10)),R,V,F)
    for i in range(11): blatt(V,F,V3((-.24,(i-5)*.012,z)),V3((-1,(i-5)*.085,-.04)),V3((0,0,1)),.27-.007*abs(i-5),.026,.03)
    for s in (-1,1):
        w1=heb*1.0; w2=heb*.62-falt*.55*(1 if heb>=0 else -1); A=V3((.13,s*.09,z+.06)); E=A+V3((.05-.02*falt,s*math.cos(w1)*.24,math.sin(w1)*.24)); H=E+V3((.02-.10*falt,s*math.cos(w2)*.20,math.sin(w2)*.20)); no=lambda a,b: ((b-a).cross(V3((-1,0,0)))*s).normalized()
        n1,n2=no(A,E),no(E,H); n1=n1 if n1.z>-.2 else -n1; n2=n2 if n2.z>-.2 else -n2; rohr([A,E,H],.022,FE,3)
        for la,(m,l1,b,hub) in enumerate(((13,.27,.027,0),(13,.17,.024,.010),(14,.10,.020,.018))):
            for i in range(m): u=i/(m-1)*2; p=A.lerp(E,u) if u<1 else E.lerp(H,u-1); n=n1.lerp(n2,min(1,u/2+.1)); blatt(V,F,p+n*hub,V3((-1,s*.10*u,0))+(H-E)*.35*u/2,n,l1*(1+.05*R.gauss(0,1)),b,.10)
        aus=(H-E).normalized()
        for i in range(10): u=i/9; blatt(V,F,E.lerp(H,.62+.38*u),V3((-1,0,0)).lerp(aus,(.18+.82*u)*(1-.35*falt)),n2,(.33+.10*math.sin(u*2.4))*(1-.12*falt),.021,.06-.10*heb)
        for i in range(8): u=i/7; blatt(V,F,E.lerp(H,.6+.4*u)+n2*.012,V3((-1,0,0)).lerp(aus,.2+.8*u),n2,.17,.018,.05)
    netz('federn',V,F,FE,True)
B=[]
for f in range(6):
    s=neu(int(Q*1.25),Q,spp); s.render.film_transparent=True; s.render.image_settings.color_mode='RGBA'; s.view_settings.view_transform='Raw'; k=s.camera; k.data.ortho_scale=1.15 if f<2 else 1.75; e=math.radians(20); z=.30 if f<2 else .36; k.location=V3((-.03,0,z))+V3((0,-math.cos(e),math.sin(e)))*20; k.rotation_euler=(math.pi/2-e,0,0)
    R=random.Random(5); FE=feder(); HO=glatt('horn',(.02,.02,.022),.32); AU=glatt('auge',(.01,.006,.004),.04)
    if f not in nur: B.append(np.zeros((Q,int(Q*1.25),4),np.float32)); continue
    if f<2: sitzt(R,f==1)
    else: fliegt(R,*((.95,.25),(.25,.0),(-.75,.1),(.10,.9))[f-2])
    for name,ort,watt in (('L',(-3,-2.2,1.4),260),('R',(3,-2.2,1.4),260),('O',(-.6,2.6,3.0),150)): licht('AREA',ort,(1,1,1),watt,1.4,(0,0,.33),name)
    aus=[]; al=None
    for w in 'LRO':
        for o in s.objects:
            if o.type=='LIGHT': o.hide_render=o.name[0]!=w
        s.render.filepath=S+'aus/_k.exr'; bpy.ops.render.render(write_still=True); i=bpy.data.images.load(s.render.filepath); a=np.empty(len(i.pixels),np.float32); i.pixels.foreach_get(a); a=a.reshape(i.size[1],i.size[0],4)[::-1]; bpy.data.images.remove(i); aus.append(a[...,:3].mean(2)); al=a[...,3]
    B.append(np.dstack([x/np.maximum(al,.02) for x in aus]+[al])); print('KRAEHE',f,flush=True)
A=np.vstack([np.hstack(B[:3]),np.hstack(B[3:])]); print('hell',[float(np.percentile(A[...,i][A[...,3]>.5],97)) for i in range(3)])
rgb=np.clip(A[...,:3]/np.array([.24,.24,.6],np.float32),0,1)**.4545; bild_=np.dstack([rgb,np.clip(A[...,3],0,1)]); bild_=(bild_*255+.5).astype(np.uint8); a=bild_[...,:3].astype(np.float32); m=bild_[...,3:]>40
for _ in range(6): k=cv2.blur(m.astype(np.float32),(5,5))[...,None]; a=np.where(m,a,cv2.blur(a*m,(5,5))/np.maximum(k,1e-3)); m=m|(k>.01)
bild_[...,:3]=np.clip(a,0,255); cv2.imwrite(S+'aus/kraehe.png',cv2.resize(bild_[...,[2,1,0,3]],None,fx=.8125,fy=.8125,interpolation=3)) # Farbe über den Rand hinaus, sonst säumt es hell
