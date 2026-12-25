import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Das verlassene Theater: Mitten im letzten Akt ist das Dach eingebrochen. Der Prospekt hängt noch schief am letzten Seil, die Puppen baumeln an ihren Fäden, vorn brennen die Rampenlichter weiter, und Mondlicht fällt durch das offene Dachgebälk schräg über die Bühne.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(23)
bo=[fleck(stoff('dark_wood',2.6,t_,h_,.62,.06,.9,True,.42),.5,(.50,.54,.55),(1.25,1.14,1.0)) for t_,h_ in (((.90,.78,.66),.62),((.80,.74,.70),.40),((1.0,.82,.62),.88),((.70,.78,.76),.55))]
holz=stoff('dark_wood',1.6,(.78,.70,.60),.42,.75,0,.8,True,.5); alt=fleck(stoff('medieval_wood',2.2,(.80,.76,.70),.50,.85,0,.9,True,.5),.6); seil=rauh(glatt('seil',(.20,.165,.11),.9),60,.006,.6); duen=glatt('faden',(.42,.43,.42),.6); eisen=rauh(glatt('eisen',(.035,.035,.04),.45,.8),20,.006,.4); gold=fleck(rauh(glatt('gold',(.30,.20,.07),.42,.85),9,.02,.5),1.4,(.35,.36,.30),(1.15,1.05,.95))
# Bühnenbretter laufen in die Tiefe, ausgetreten, einige fehlen oder stehen hoch; vorn endet die Bühne in einem Bogen
rand=lambda x:-7.35-.55*math.cos(x/17*math.pi/2); loch=lambda x,y:(x-9.6)**2/1.5+(y-4.7)**2/.55<1
for i in range(-46,47):
    x=i*.38; y=10
    while y>-8:
        L=R.uniform(2.2,5.4); y0=max(y-L,rand(x)); lo=loch(x,(y+y0)/2)
        if y-y0>.25 and not lo: h=(R.uniform(.02,.05) if R.random()<.05 else 0)+R.gauss(0,.005); kiste(x+R.gauss(0,.003),(y+y0)/2,-.16+h,.368,y-y0-.012,.16,R.choice(bo),R.gauss(0,.0012),.012,R.gauss(0,.0015))
        y-=L
kiste(0,1.6,-1.9,36,17.6,.1,alt); kiste(0,1.8,-.40,40,17.4,.1,alt); boden(lambda x,y:-3.2,leucht('graben',(0,0,0),0),(30,30),(-20,20),(-20,-7))
P=[(x,rand(x)-.10,-.02) for x in [i*.6-17.4 for i in range(59)]]; rohr(P,.10,gold,3); rohr([(x,y-.03,z-.62) for x,y,z in P],.07,gold,2)
for a,b in zip(P,P[1:]): netz('front',[a,b,(b[0],b[1],-1.9),(a[0],a[1],-1.9)],[(0,1,2,3)],holz)
# Rampenlichter: Muscheln aus Blech, in den meisten brennt noch eine Kerze
wa=glatt('wachs',(.50,.44,.32),.45,0,.3); fl=leucht('fl',(1,.56,.17),22); RL=[]
def muschel():
    n=22; V=[];F=[]
    for j in range(9):
        for i in range(n+1): a=math.pi*i/n; r=.34*math.sin((j+.6)/9*math.pi/2)*(1+.05*math.cos(i*2.0)); V.append((r*math.cos(a)*1.05,-.30*math.cos((j+.6)/9*math.pi/2)*.9+.02,.02+r*math.sin(a)*1.05))
    for j in range(8):
        for i in range(n): k=j*(n+1)+i; F.append((k,k+1,k+n+2,k+n+1))
    o=netz('muschel',V,F,gold,True); f=o.modifiers.new('d','SOLIDIFY'); f.thickness=.02
for i,x in enumerate((-12.6,-9.9,-7.4,-4.6,-2.1,.7,3.3,6.1,8.6,11.2,13.4)):
    x+=R.gauss(0,.12); y=rand(x)+.42; an=i not in (2,6,9); gruppe(muschel,x,y,0,R.gauss(0,.12),(R.gauss(0,.05) if an else .9,0)); kerze(x,y+.12,0,R.uniform(.10,.24),.055,R,wa,fl if an else None); an and RL.append((x,y+.12,.36))
# Rückwand aus Ziegeln, darüber ist alles offen
wand=fleck(stoff('broken_brick_wall',4.6,(.50,.56,.60),.42,.9,0,.9,True,.35),.4,(.45,.5,.5),(1.2,1.1,1.0)); netz('rw',[(-19,9.9,-.2),(19,9.9,-.2),(19,9.9,6.2),(-19,9.9,6.2)],[(0,1,2,3)],wand); E=brocken(wand,8,4,.7)
for i in range(60): x=-18+36*i/59; block(E,x+R.gauss(0,.1),9.85,6.15+.5*abs(n2(x,1,.5))+R.gauss(0,.05),R.uniform(.45,.8),.5,R.uniform(.3,.6),R,R.gauss(0,.15),(R.gauss(0,.1),R.gauss(0,.1)))
# Dachgebälk und löchrige Schalung: für die Kamera unsichtbar, wirft aber Mond und Blitz als zerrissene Schräge auf die Bühne
dach=glatt('dach',(0,0,0),1); D_=[]; DZ=9.4
for i in range(12): D_.append(kiste(-26+i*4.3+R.gauss(0,.5),6,DZ+R.gauss(0,.2),.30,44,.4,dach,.10+R.gauss(0,.05)))
for y in (-8,-1.5,5,12): D_.append(kiste(-8,y,DZ+.3,60,.26,.3,dach,R.gauss(0,.03)))
for j in range(-26,60):
    x=-34.
    while x<20:
        L=R.uniform(1.2,4.2); y=j*.42-9; X_,Y_=x+L/2+8.2,y-5.6 # Schatten dieses Bretts auf dem Boden
        offen=1.25*math.exp(-(((X_-.5-.9*(Y_+.3))/6.8)**2+((Y_+.3)/4.2)**2)*.9)+.42*n2(x,y,.33,4)
        if offen<.52+R.gauss(0,.09): D_.append(kiste(x+L/2,y,DZ+.62,L,.42,.04,dach,R.gauss(0,.02)))
        x+=L
for o in D_: o.visible_camera=False; o.visible_glossy=False; o.visible_diffuse=False
for a,b,r in (((4.2,9.4,6.6),(8.9,5.3,.05),.17),((6.4,9.7,6.3),(10.3,4.9,-.6),.13)): rohr([a,b],r,alt,1)
# Der Prospekt: gemalter Wald, rechts oben von der Stange gerutscht, unten eingerissen
le=glatt('lein',(1,1,1),.95); N_=le.node_tree.nodes; K_=le.node_tree.links; im=N_.new('ShaderNodeTexImage'); im.image=bild(S+'tex/kulisse.png',True); im.extension='EXTEND'; hs=N_.new('ShaderNodeHueSaturation'); hs.inputs['Value'].default_value=1.25; K_.new(im.outputs[0],hs.inputs['Color']); K_.new(hs.outputs[0],N_['Principled BSDF'].inputs['Base Color']); le=rauh(le,34,.012,.5)
nx,ny=150,70; V=[];U=[]
for j in range(ny):
    for i in range(nx):
        u=i/(nx-1); v=j/(ny-1); r_=ss(.70,1,u); x=-6.9+13.0*u-.5*r_*v; z=.12+5.75*v-1.55*r_*v**1.5+.10*math.sin(u*9)*v*(1-v); y=8.35+.07*math.sin(u*34+3*n2(u*3,v,2))*(.4+r_)+.35*r_*(1-v)+.10*n2(u*5,v*2,1); V.append((x,y,z)); U.append((u,v))
F=[]
for j in range(ny-1):
    for i in range(nx-1):
        u=i/(nx-1); v=j/(ny-1)
        if v<.10*max(0,math.sin(u*21))**6+.16*max(0,1-abs(u-.23)/.035)+.32*max(0,1-abs(u-.86)/.05): continue
        F.append((j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i))
o=netz('prospekt',V,F,le,True); uv=o.data.uv_layers.new(name='uv'); K=np.zeros(len(o.data.loops),int); o.data.loops.foreach_get('vertex_index',K); uv.data.foreach_set('uv',np.float32(U)[K].ravel()); ohne(o)
rohr([(-7.2,8.3,5.95),(2.4,8.3,5.98),(6.4,8.35,4.3)],.06,holz,2)
for x,z in ((-6.6,5.95),(-2.2,5.97),(2.2,5.98)): rohr([(x,8.3,z),(x+R.gauss(0,.05),8.5,10)],.022,seil,1)
# Vorhänge aus grünem Samt: links gerafft, rechts halb abgerissen, dahinter schmale Seitenbahnen
sa=fleck(stoff('velour_velvet',1.5,(.12,.42,.37),1.0,.9,0,.7,True,.55),.9,(.40,.42,.42),(1.25,1.15,1.0)); sd=fleck(stoff('velour_velvet',1.5,(.08,.28,.26),.8,.95,0,.7,True,.5),.9,(.40,.42,.42),(1.2,1.1,1.0))
riss=lambda k,w:(lambda u:w*max(0,n2(u*5,k,1.6))+.10*abs(math.sin(u*23+k)))
def rafft(x0,x1,y,oben,mitte,kn,m,k,sx):
    """Gerafft wie ein Theatervorhang: oben breit, in der Mitte von der Kordel zusammengezogen, unten wieder weiter."""
    nx,ny=110,80; V=[]
    for j in range(ny+1):
        for i in range(nx+1):
            u=i/nx; v=j/ny; z=oben*(1-v); t=ss(0,1,1-abs(z-mitte)/(oben-mitte if z>mitte else mitte*1.3)); b=(x1-x0)*(1-.74*t); a=x0 if sx>0 else x1; x=a+sx*b*(u if sx>0 else 1-u)*1.0+sx*.25*t; fa=.17*math.sin(u*62+1.6*math.sin(u*9+k)+v*1.2)*(1-.45*t)+.10*n2(u*6,v*2,k); V.append((x,y+fa-.35*t*math.sin(u*3.1),max(.03+.05*abs(math.sin(u*30)),z)))
    F=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx) if not (j>ny*(1-.09-.12*max(0,n2(i*.11,k,1))) and R.random()<.0) and not ((i/nx-.62)**2/.0016+(j/ny-.27)**2/.012<1 and sx<0)]
    o=ohne(netz('vorhang',V,F,m,True)); xm=(x0+sx*(x1-x0)*.13+.2*sx) if sx>0 else x1-(x1-x0)*.13-.2
    rohr([(xm+.62*math.cos(a)*(x1-x0)*.2,y-.12+.42*math.sin(a),mitte+.10*math.cos(a)) for a in [i*6.2832/20 for i in range(20)]],.055,gold,2,True); rohr([(xm+sx*.35,y-.55,mitte-.05),(xm+sx*.40,y-.6,mitte-.75)],[.05,.10],gold,2)
rafft(-15.4,-8.3,6.9,6.6,1.95,0,sa,3,1); rafft(9.4,15.6,6.5,6.6,1.85,0,sa,8,-1)
ohne(tuch(((-13.9,5.0,6.4),(-12.0,4.8,6.4),(-12.3,4.7,.1),(-14.2,4.9,.2)),sd,R,46,50,.17,.05,4.4,riss(2,.22))); ohne(tuch(((12.7,4.4,6.4),(14.4,4.5,6.4),(14.5,4.4,1.2),(12.9,4.3,.4)),sd,R,46,50,.17,.05,4.4,riss(5,.45)))
# Bogen aus gerafftem Stoff über der ganzen Bühne
for a,b,d in ((-9.2,-3.4,1.0),(-3.4,2.6,1.2),(2.6,7.2,.9)): ohne(tuch(((a,7.2,6.7),(b,7.2,6.7),(b-.2,7.0,5.5),(a+.2,7.0,5.5)),sa,R,60,24,.13,d*.75,3.4,riss(a,.35)))
# Papptheater: drei Reihen gesägter Wellen mit einem Boot, der Mond aus Holz hängt schief an zwei Seilen
def welle(L,h,m,k):
    n=90; V=[];F=[]
    for y in (0,.05):
        for i in range(n+1): t=i/n*L; ph=(t*1.15+k)%1; V+= [(t-L/2,y,0),(t-L/2+.18*math.sin(ph*6.28),y,h*(.62+.38*(ph**1.7 if ph<.8 else (1-ph)*3.4)))]
    for y in (0,1):
        o_=y*(2*n+2); F+=[(o_+2*i,o_+2*i+2,o_+2*i+3,o_+2*i+1) for i in range(n)]
    F+=[(2*i+1,2*i+3,2*n+2+2*i+3,2*n+2+2*i+1) for i in range(n)]; netz('w',V,F,m)
wm=[fleck(stoff('wood_planks_dirt',1.6,t_,h_,.9,0,.7,True,.5),1.1,(.45,.5,.5),(1.35,1.25,1.1)) for t_,h_ in (((.16,.42,.45),.75),((.12,.34,.40),.62),((.24,.50,.50),.85))]
for i,(x,y,L,h,d,kp) in enumerate(((2.2,7.6,7.6,.85,.02,-.06),(3.0,7.0,6.6,.78,-.05,.03),(1.6,6.4,5.2,.62,.07,-.10))): gruppe(lambda:welle(L,h,wm[i],i*.4),x,y,.02,d,(kp,0))
gruppe(lambda:boot(alt,holz,R,2.5,.85,.5),3.4,7.3,.55,.12,(0,-.20))
mh=fleck(rauh(glatt('mondholz',(.52,.44,.24),.6),7,.03,.6),1.6,(.40,.38,.34),(1.15,1.05,.9)); V=[]; n=48
for i in range(n+1): a=.55+(6.2832-1.1)*i/n; V.append((1.05*math.cos(a),0,1.05*math.sin(a)))
for i in range(n+1): a=.95+(6.2832-1.9)*(1-i/n); V.append((.42+.86*math.cos(a),0,.86*math.sin(a)))
def mond_(): o=netz('pm',V,[(i,i+1,2*n-i,2*n+1-i) for i in range(n)],mh); f=o.modifiers.new('d','SOLIDIFY'); f.thickness=.09
gruppe(mond_,-4.9,7.0,3.55,.10,(0,.35)); [rohr([(x,7.0,z),(x+.03,7.05,10)],.016,seil,1) for x,z in ((-5.35,4.45),(-4.4,4.35))]
# Vergessene Puppen: hängen in verschiedener Höhe an ihren Fäden, Köpfe gesenkt, einer fehlt ein Arm
bl=fleck(rauh(glatt('porz',(.46,.44,.40),.38),18,.004,.4),4,(.55,.55,.52),(1.1,1.05,1.0)); kl=[fleck(stoff('velour_velvet',.9,t_,h_,1,0,.6,True,.5),2,(.5,.5,.5),(1.2,1.1,1.0)) for t_,h_ in (((.34,.10,.09),.6),((.12,.14,.24),.6),((.30,.24,.10),.6),((.10,.18,.13),.6))]; haar=glatt('haar',(.02,.017,.015),.6)
def puppe(k,hoch,arm=True,kopf=1):
    A=random.Random(k); m=kl[k%4]; ho=kl[(k+2)%4]; w=A.uniform(-.25,.25)
    def glied(a,b,r,mm): rohr([a,tuple((Vector(a)+Vector(b))/2+Vector((A.gauss(0,.01),0,0))),b],[r*.8,r,r*.72],mm,2); kugel(*b,r*.86,bl,1,12)
    o_=tuch(((-.17,.10,1.42),(.17,.10,1.42),(.25,.12,.82),(-.25,.12,.82)),m,A,12,12,.02,0,1.5); rohr([(0,0,1.46),(0,0,1.20),(0,0,.95),(0,0,.84)],[.10,.185,.155,.21],m,4)
    for i in range(14): a=i*.449; kugel(.15*math.cos(a),.13*math.sin(a),1.47,.055,bl,.6,8)
    if kopf: kugel(.05*w,-.10,1.62,.15,bl,1.18,18); kugel(.05*w,-.05,1.68,.16,haar,1.05,16)
    for sx in (-1,1):
        if sx>0 or arm: e=(sx*(.36+A.random()*.14),-.05,1.12+A.uniform(-.05,.22)); h=(e[0]+sx*A.uniform(-.12,.16),-.12,e[2]+A.uniform(-.34,.30)); glied((sx*.20,0,1.40),e,.062,m); glied(e,h,.052,m); kugel(h[0],h[1],h[2]-.06,.062,bl,1.3,10); rohr([h,(h[0]*.8,.05,hoch)],.0085,duen,0)
        kn=(sx*(.11+A.random()*.05),-.10-A.random()*.14,.46); glied((sx*.10,0,.86),kn,.082,ho); glied(kn,(kn[0]+A.uniform(-.05,.05),.02,.08),.066,ho); kugel(kn[0],-.03,.03,.075,haar,.7,10); rohr([kn,(kn[0]*.7,.02,hoch)],.0085,duen,0)
    rohr([(0,0,1.75),(0,.03,hoch)],.0085,duen,0); kiste(0,.03,hoch-.03,.85,.05,.05,holz); kiste(0,.03,hoch-.03,.05,.5,.05,holz); rohr([(0,.03,hoch),(0,.03,hoch+7)],.018,seil,1)
for x,y,z,d,k,ks in ((-8.5,5.7,.35,.5,1,1.0),(-6.3,7.0,1.5,-.2,2,.95),(6.5,6.3,.5,.2,3,1.0),(8.2,7.2,1.9,-.5,4,1.0),(11.5,5.2,.25,-.35,5,1.05),(-1.7,7.6,2.4,.1,6,.85)): ohne([o for o in gruppe(lambda:puppe(k,2.75,k!=4),x,y,z,d,(R.gauss(0,.05),R.gauss(0,.12)),ks*1.28)[1] if o.type in('MESH','CURVE')])
gruppe(lambda:puppe(9,1.8,True),12.9,2.9,-.62,-.8,(-1.25,.2),1.0)
# Versenkung in der Bühnenmitte, halb offener Rahmen aus Messing, und Kreide vom letzten Stück
for sx in (-1,1): kiste(1.2+sx*1.5,1.2,.0,.07,1.9,.016,gold); kiste(1.2,1.2+sx*.95,.0,3.07,.07,.016,gold)
kreide=glatt('kreide',(.30,.31,.29),1)
for x,y,a_ in ((-5.2,-2.6,.6),(6.8,-3.2,.9),(-1.0,-4.6,.75)):
    for d_ in (0,math.pi/2): kiste(x,y,.003,.55,.05,.004,kreide,a_+d_)
# Regen ist durchs Dach gekommen: flache Pfützen zwischen den Brettern
nass=stoff('dark_wood',2.6,(.52,.56,.60),.34,0,-.045,.03,True,.4)
def pfuetze(x,y,r,k):
    n=60; V=[(x,y,.012)]+[(x+r*1.35*math.cos(i*6.2832/n)*(1+.5*n2(math.cos(i*6.2832/n)*2.6,math.sin(i*6.2832/n)*2.6,1,k)+.10*R.random()),y+r*1.0*math.sin(i*6.2832/n)*(1+.5*n2(math.cos(i*6.2832/n)*2.6,math.sin(i*6.2832/n)*2.6,1,k)+.10*R.random()),.012) for i in range(n)]; netz('pf',V,[(0,i+1,(i+1)%n+1) for i in range(n)],nass)
for x,y,r in ((5.6,-1.9,1.0),(7.4,-2.6,.5),(-3.6,.9,.62),(9.0,2.8,.8),(-6.8,-4.4,.7),(2.4,-5.4,.55)): pfuetze(x,y,r,x)
# Truhe mit Puppenteilen, Kostüme, Leiter, Sandsäcke, Thron aus Pappe
stell('treasure_chest',-12.2,5.0,0,1.5,.35); stell('WoodenChair_01',-6.0,5.35,0,1.35,-.5,None,(1.45,0)); stell('vintage_grandfather_clock_01',13.5,5.6,0,1.05,-.35,None,(0,.10)); stell('wooden_crate_01',-13.7,3.6,0,1.35,.3); stell('wooden_crate_02',-13.6,3.5,.92,.9,.8); stell('marble_bust_01',-13.6,3.5,1.35,1.1,.9); stell('ornate_mirror_01',10.8,7.4,0,1.2,-.3,None,(-.12,0)); stell('kite_shield',-9.7,6.2,0,1.1,.4,None,(-.35,0)); stell('Lantern_01',-7.6,5.2,0,1.5,.4)
def gliedm(L): rohr([(0,0,0),(0,0,L*.5)],[.05,.06],bl,2); kugel(0,0,L*.5,.06,bl,1,10); rohr([(0,0,L*.5),(.05,0,L)],[.055,.042],bl,2); kugel(.05,0,L+.05,.055,bl,1.3,10)
for x,y,z,d,kx,ky in ((-12.0,4.6,.75,0,.9,.4),(-12.4,4.55,.78,1,.8,-.5),(-11.7,4.3,.06,2,1.5,.2),(-10.9,4.5,.06,.6,1.5,0),(-9.3,4.6,.06,2.6,1.52,0),(5.2,5.0,.06,1.2,1.5,0),(11.2,3.4,.06,.3,1.5,0),(-13.2,1.0,.06,2.0,1.5,0),(13.6,.4,.06,1.0,1.5,0)): gruppe(lambda:gliedm(R.uniform(.6,.85)),x,y,z,d,(kx,ky))
for x,y in ((-11.2,4.15),(5.9,5.25),(12.1,3.2)): kugel(x,y,.14,.15,bl,1.15,18)
sack=fleck(stoff('riet_01',.7,(.62,.52,.38),.6,1,0,.6,True,.6),2)
for x,y,z in ((-10.6,6.0,2.6),(-10.2,6.1,1.7),(9.1,6.2,3.1),(4.9,7.6,3.8)): rohr([(x,y,z-.75),(x,y,z-.62),(x,y,z-.30),(x,y,z-.06),(x,y,z)],[.10,.22,.23,.13,.05],sack,4); rohr([(x,y,z),(x,y,10)],.02,seil,1)
for x,y,d in ((6.4,4.9,.3),(6.9,4.7,1.4)): gruppe(lambda:rohr([(0,0,0),(.12,0,0),(.42,0,0),(.62,0,0),(.70,0,0)],[.10,.21,.22,.12,.05],sack,4),x,y,.19,d)
def leiter():
    for sx in (-.26,.26): kiste(sx,0,0,.06,.05,4.6,holz)
    for i in range(12): kiste(0,0,.3+i*.37,.52,.04,.045,holz)
gruppe(leiter,8.9,8.6,0,-.25,(-.18,.05))
# Seile vom Schnürboden, eines aufgeschossen am Boden
for x,y,z in ((-7.6,7.4,1.4),(-1.0,8.0,3.6),(5.6,7.7,2.6),(10.1,6.0,.9),(-11.6,6.2,2.0)): rohr([(x+.05*math.sin(i),y,z+(10-z)*i/9) for i in range(10)],.024,seil,1)
rohr([(-8.4+(.55-.004*i)*math.cos(i*.42),3.9+(.40-.003*i)*math.sin(i*.42),.03+.0016*i) for i in range(90)],.026,seil,1)
# Schutt unter dem Loch, Notenblätter, Laub, das durchs Dach geweht ist, Federn
schutt(9.6,4.9,.05,1.5,46,E,R,(.10,.36)); pap=glatt('papier',(.40,.37,.30),.85)
for x,y,_ in nest(R,46,(-14,14,3.4,6.2),lambda x,y:.35+.65*math.exp(-((x+3.5)/2.6)**2),.6,4): a=R.random()*6; netz('blatt',[(x+.16*math.cos(a+k),y+.16*math.sin(a+k),.015+R.random()*.05) for k in (.6,2.5,3.75,5.65)],[(0,1,2,3)],pap)
la=blattstoff('laub',(.16,.10,.035),(.09,.07,.03),.7); blaetter([((x,y,.03),(R.gauss(0,.4),R.gauss(0,.4),1)) for x,y,p in nest(R,520,(-15,15,-7,7),lambda x,y:(.9 if y>3.2 or y<-4.4 else .10)*(.35+.65*math.exp(-((x-7)/5)**2)),.5,5)],la,R,(.05,.11),False)
sv=lambda a,b,n=9:[(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,a[2]+(b[2]-a[2])*i/n) for i in range(n+1)]
setz('stone_fire_pit',-10.2,2.6,.02,1.05)
X=vier(M=.62,mond=(-10.4,7,12),F=.55,lampen=((-7.6,5.0,.55),),wolke=(-10.4,7.4,12)); X['F'][0].extend(licht('POINT',(x,y,z+.1),(1,.52,.2),62,.06,name='F') for x,y,z in RL)
X['M'][0][0].data.color=(.42,.78,.84); X['M'][0][0].data.angle=.012; X['M']=(X['M'][0],(.20,.42,.46),.045); X['S'][0][0].data.angle=.012; X['S'][0][0].data.energy=5; X['S']=(X['S'][0],(.42,.62,.75),.10)
sitz((-13.6,3.5),(8.9,8.6),(9.6,4.9))
rechnen('theater',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
