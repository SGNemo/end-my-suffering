import sys; sys.path.insert(0,sys.argv[1]); from licht4 import *; from bau import *
# Der Hohlweg: Die Kutsche des Königs ist im tiefen Weg zwischen den Buchen zusammengebrochen. An der leeren Achse fehlt ein Rad, von dort führt eine einzelne Radspur quer übers Feld. Die Lampen brennen noch, die Tür steht offen, niemand ist mehr da.
q=float(sys.argv[2]); s=neu(int(1920*q),int(1080*q),int(sys.argv[3])); R=random.Random(12)
W=Weg([(7.6,24),(6.2,17),(6.6,13),(5.6,9.6),(3.4,6.6),(1.4,3.4),(-2.6,.6),(-8.0,-1.2),(-14,-1.8),(-22,-2.0)])
SP=Weg([(.55,5.0),(1.6,2.9),(4.0,1.4),(7.2,1.5),(10.4,.3),(15,-1.6)]) # die Spur des einen Rads
PF=((-4.6,-.9,1.5,.42),(.4,1.5,.9,.4),(-9.8,-2.2,1.5,.5),(4.7,8.0,.7,.6),(9.0,-2.6,1.2,.4)) # Pfützen in den Fahrrinnen
def pf(x,y): return max(math.exp(-(((x-a)/c)**2+((y-b)/d)**2)*1.4*(1+.8*n2(x,y,.9,a))) for a,b,c,d in PF)
def wand(x,y):
    """0 im Weg, 1 oben auf der Böschung. Die Wände stehen steil, sind ausgewaschen und kommen verschieden nah heran."""
    d=W.d(x,y); links=x<W_x(y); br=(3.7 if links else 2.1)+.55*n2(x,y,.45,3)+.22*n2(x,y,1.3,4)
    if links: br+=1.7*ss(9.5,6.0,y) # Bucht, in der die Kutsche liegt
    return ss(br,br+1.25,d)*ss(4.6 if links else 3.9,6.6,y+.6*n2(x,0,.6,9))
_WX=[W.punkt(W.lang*i/90,0)[:2] for i in range(91)]
def W_x(y): return min(_WX,key=lambda p:abs(p[1]-y))[0]
def hoch(x,y):
    d=W.d(x,y); w=wand(x,y); h=.12*n2(x,y,.33)+.045*n2(x,y,1.2,3)+.02*n2(x,y,4,1)
    h+=w*(2.75+.55*n2(x,y,.22,7)+.05*max(0,y-8))-.26*w*(1-w)*4*max(0,n2(x*1.6,y,1.1,6))-.10*math.exp(-((d-.72)/.17)**2)*(1+.6*n2(x,y,.8,5))+.07*math.exp(-(d/.32)**2)
    h+=.14*ss(1.3,3.2,d)*(1-w)+max(0,y-10)*.05*(1-w); k=SP.d(x,y); h+=-.085*math.exp(-(k/.10)**2)+.030*math.exp(-((k-.20)/.08)**2)
    return h-.24*pf(x,y)-.05
mat=zwei((('forest_leaves_03',3.4),dict(ton=(1.10,.62,.40),hell=1.0,rau=1.,nass=.10,objekt=False,sat=1.15)),(('muddy_tracks',5.2),dict(ton=(.86,.90,1),hell=.52,rau=.74,nass=.22,objekt=False,sat=.55)))
fleck(mat,.30,(.45,.46,.46),(1.25,1.08,.95)); g=boden(hoch,mat,(640,660),(-19,19),(-13,25)); H=lambda x,y:hoch(x,y)-.05; wasser(-.235,y1=11,rau=.03)
def lehm(x,y): w=wand(x,y); return max(1-ss(-.3,.9,W.d(x,y)-1.25+.9*n2(x,y,.8,5)+.5*n2(x,y,2.6,2)),min(1,4.2*w*(1-w))*(.55+.7*n2(x,y,1.3,8)+.3),.8*math.exp(-(SP.d(x,y)/.26)**2))
attribut(g,lehm)
fels=stoff('mossy_rock',1.6,(.80,.84,.84),.72,sat=.4); EM=brocken(fels,8,5); buche=stoff('bark_brown_02',1.9,(.72,.80,.92),.95,sat=.25,relief=1.1); wurz=stoff('pine_bark',1.1,(.80,.76,.74),.72,sat=.45); ast=stoff('pine_bark',1.4,(.7,.72,.78),.5,sat=.4); laub=blattstoff('kupfer',(.21,.066,.018),(.105,.032,.012),.62)
# ---- Die Kutsche: schwarzer Lack, Goldleisten, innen roter Samt
def lack():
    m=glatt('lack',(.022,.018,.020),.22,.0); N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; p.inputs['Coat Weight'].default_value=.5; t=N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=2.2; t.inputs['Detail'].default_value=12; g_=N.new('ShaderNodeNewGeometry'); L.new(g_.outputs['Position'],t.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.50; e[0].color=(.018,.013,.016,1); e[1].position=.74; e[1].color=(.075,.050,.034,1); L.new(t.outputs[0],r.inputs[0]); L.new(r.outputs[0],p.inputs['Base Color']); u=N.new('ShaderNodeMapRange'); u.inputs[1].default_value=.48; u.inputs[2].default_value=.74; u.inputs[3].default_value=.16; u.inputs[4].default_value=.75; L.new(t.outputs[0],u.inputs[0]); L.new(u.outputs[0],p.inputs['Roughness']); return m
lk=lack(); gold=glatt('gold',(.46,.29,.09),.38,.9); samt=glatt('samt',(.24,.018,.022),.9); leder=glatt('leder',(.055,.032,.022),.5); eis=rauh(glatt('eis',(.10,.095,.09),.5,.8),14,.02,.5); hz=stoff('medieval_wood',1.1,(.95,.86,.76),.62,sat=.7); glut_=leucht('lampe',(1,.40,.10),5.5); dun=glatt('dunkel',(.010,.008,.008),.9)
def schale(P,m,dicke=.05):
    """Wagenkasten als Spanten: P = Liste (z, halbe Länge vorn, hinten, halbe Breite). Vorn und hinten gerundet."""
    K=36; V=[]; 
    for z,a,b,w in P:
        for k in range(K): t=k*math.tau/K; c,s_=math.cos(t),math.sin(t); e=.42; X=math.copysign(abs(c)**e,c)*(a if c>0 else b); V.append((X,math.copysign(abs(s_)**e,s_)*w,z))
    o=netz('schale',V,[(i*K+k,i*K+(k+1)%K,(i+1)*K+(k+1)%K,(i+1)*K+k) for i in range(len(P)-1) for k in range(K)],m,True); d=o.modifiers.new('d','SOLIDIFY'); d.thickness=dicke; return o
def ring(z,a,b,w,r,m): K=48; pts=[]; [pts.append((math.copysign(abs(math.cos(t))**.42,math.cos(t))*(a if math.cos(t)>0 else b),math.copysign(abs(math.sin(t))**.42,math.sin(t))*w,z)) for t in (k*math.tau/K for k in range(K))]; rohr(pts,r,m,2,True)
def rad_(r,x,y,dreh=0,zahl=12):
    def f():
        n=44; rohr([(r*math.cos(i*math.tau/n),0,r*math.sin(i*math.tau/n)) for i in range(n)],.075,hz,2,True); w=walze(0,0,0,r+.075,.11,eis,56); w.rotation_euler=(math.pi/2,0,0); w.location=(0,.055,0); import bmesh; b=bmesh.new(); b.from_mesh(w.data); bmesh.ops.delete(b,geom=[p for p in b.faces if len(p.verts)>4],context='FACES_ONLY'); w.data=w.data.copy(); b.to_mesh(w.data); b.free()
        for i in range(zahl): a=i*math.tau/zahl; rohr([(.1*math.cos(a),0,.1*math.sin(a)),(r*.5*math.cos(a),0,r*.5*math.sin(a)),(r*math.cos(a),0,r*math.sin(a))],[.052,.034,.042],hz,2)
        for y0,y1,q_ in ((-.17,.17,.13),(-.21,-.13,.15),(.12,.18,.15)): w=walze(0,0,0,q_,y1-y0,hz if q_<.14 else eis,18); w.rotation_euler=(math.pi/2,0,0); w.location=(0,y1,0)
    gruppe(f,x,y,r+.08,0,(0,dreh))
def laterne(x,y,z):
    kiste(x,y,z,.20,.20,.34,glut_); [rohr([(x+a*.11,y+b*.11,z-.02),(x+a*.11,y+b*.11,z+.36)],.016,gold,1) for a in (-1,1) for b in (-1,1)]; walze(x,y,z+.36,.17,.14,gold,12,.05); walze(x,y,z-.07,.10,.07,gold,12,.15); rohr([(x,y*.93,z+.05),(x,y*.80,z+.10)],.022,gold)
def kutsche():
    B=[(.92,.70,.72,.52),(1.02,1.02,1.08,.68),(1.25,1.16,1.26,.78),(1.62,1.24,1.32,.84),(1.94,1.27,1.34,.86)]; schale(B,lk); kiste(0,0,.95,1.9,1.2,.05,hz); ring(1.94,1.28,1.36,.88,.028,gold); ring(1.27,1.18,1.28,.80,.018,gold); ring(1.03,1.04,1.10,.70,.022,gold)
    for x,y in ((1.17,.80),(1.17,-.80),(-1.24,.80),(-1.24,-.80),(.40,.86),(.40,-.86),(-.42,.86),(-.42,-.86)): rohr([(x,y,1.92),(x*1.02,y*1.02,2.35),(x*1.0,y,2.80)],.052,lk,2)
    schale([(2.76,1.30,1.38,.90),(2.86,1.36,1.44,.95),(2.98,1.10,1.18,.80),(3.07,.60,.66,.48),(3.09,.05,.05,.05)],lk,.04); ring(2.80,1.35,1.43,.94,.034,gold)
    for a in (-1,1): # Dachgeländer und Kronen an den Ecken
        rohr([(-1.1,a*.72,2.96),(-1.1,a*.72,3.14),(1.0,a*.72,3.14),(1.0,a*.72,2.94)],.020,gold)
        for x in (1.22,-1.30): walze(x,a*.80,2.88,.05,.20,gold,10,.02); kugel(x,a*.80,3.13,.06,gold)
    # Zurückgeschlagener Vorhang, Samtbank, gesprungenes Fenster hinten
    kiste(-.92,0,1.0,.60,1.3,.52,samt,0,.08); kiste(-1.16,0,1.5,.16,1.3,.95,samt,0,.06); kiste(.92,0,1.0,.42,1.3,.50,samt,0,.08); tuch(((-1.18,-.84,2.74),(-.50,-.86,2.74),(-.86,-.90,1.98),(-1.20,-.88,1.96)),samt,R,18,18,.05,.0,3); tuch(((.46,-.86,2.74),(1.12,-.84,2.74),(1.14,-.88,1.96),(.86,-.90,1.98)),samt,R,18,18,.05,.0,3)
    # Wappen: goldene Krone auf der Seite, weit offene Tür
    def tuer(): kiste(.40,0,0,.80,.05,1.02,lk,0,.02); [rohr([(.03,-.03,z),(.77,-.03,z)],.016,gold) for z in (.06,.96)]; [rohr([(x,-.03,.06),(x,-.03,.96)],.016,gold) for x in (.05,.75)]; [rohr([(x,0,1.0),(x,0,1.80)],.035,lk) for x in (.03,.77)]; rohr([(.03,0,1.80),(.77,0,1.80)],.04,lk); rohr([(.26+.028*k,-.045,.42+(.16 if k%4==0 else .07 if k%2==0 else .10)) for k in range(11)],.013,gold); rohr([(.26,-.045,.42),(.54,-.045,.42)],.022,gold)
    gruppe(tuer,-.42,-.88,1.0,-1.95,(0,.10)); kiste(0,-.84,1.02,.80,.03,.05,gold); 
    # Fahrgestell: Langbaum, Achsen, C-Federn, Kutschbock
    rohr([(-1.75,0,.86),(-.8,0,.62),(.9,0,.62),(1.75,0,.80)],.065,hz)
    for x,r in ((-1.62,.90),(1.66,.66)): rohr([(x,-1.10,r+.02),(x,1.10,r+.02)],.055,eis)
    for a in (-1,1):
        for x,v in ((-1.62,-1),(1.66,1)): rohr([(x-v*.05,a*.62,.88),(x+v*.26,a*.62,1.05),(x+v*.36,a*.62,1.42),(x+v*.18,a*.62,1.72),(x-v*.14,a*.62,1.70)],.042,eis); rohr([(x-v*.14,a*.62,1.70),(x-v*.60,a*.60,1.02)],.030,leder)
    kiste(1.62,0,1.66,.50,1.16,.12,lk,0,.03); kiste(1.62,0,1.78,.46,1.10,.12,samt,0,.05); kiste(1.40,0,1.84,.08,1.10,.40,leder,0,.03,0); kiste(2.02,0,1.18,.46,1.10,.05,hz,0,.01); o=kiste(2.28,0,1.16,.05,1.12,.56,leder,0,.02); o.rotation_euler=(0,.35,0); [rohr([(1.45,a*.5,1.05),(1.62,a*.5,1.68)],.03,eis) for a in (-1,1)]
    rad_(.90,-1.62,-1.12,.2); rad_(.90,-1.62,1.12,.5); rad_(.66,1.66,1.12,.1) # vorn auf der Seite zu uns fehlt eins
    laterne(1.22,-1.06,1.96); laterne(1.22,1.06,1.96)
    rohr([(1.7,0,.70),(2.9,.06,.60),(3.5,.10,.44)],[.06,.055,.05],hz); o=rohr([(3.62,.16,.34),(4.4,.4,.16),(5.2,.62,.10)],[.05,.05,.04],hz)
KX,KY=-2.1,7.3; gruppe(kutsche,KX,KY,hoch(KX,KY)-.10,-.42,(.17,.13),1.36)
# Heruntergefallenes Gepäck, Zaumzeug, ein gesplittertes Stück Felge an der leeren Achse
for n_,x,y,k,d,kp in (('treasure_chest',-5.3,5.5,1.5,.5,(.1,.22)),('wooden_crate_01',-6.3,6.5,1.2,.9,(0,.1)),('wicker_basket_01',-4.3,4.9,1.4,.2,(1.2,.2)),('wooden_crate_02',-7.2,5.7,1.0,.2,(.5,.1))): stell(n_,x,y,hoch(x,y)-.10,k,d,None,kp)
rohr([(1.7+.12*math.sin(i*.9)+i*.22,4.9-.16*i+.18*math.sin(i*1.4),hoch(1.7+i*.22,4.9-.16*i)+.05) for i in range(13)],.022,leder)
for i in range(16): a=R.random()*6; x,y=.35+R.gauss(0,.55),5.0+R.gauss(0,.35); L=R.uniform(.12,.5); o=kiste(0,0,0,L,.05,.03,hz,0,.004); o.location=(x,y,hoch(x,y)+.03); o.rotation_euler=(R.gauss(0,.2),R.gauss(0,.2),a)
# ---- Buchen oben auf beiden Böschungen, ihre Wurzeln greifen über die Kante hinunter
def wurzeln(x,y,k,zahl,ziel):
    for i in range(zahl):
        a=ziel+R.gauss(0,.75); px,py=x+.25*k*math.cos(a),y+.25*k*math.sin(a); P=[(x,y,hoch(x,y)+.5*k)]; w=[.17*k]; n=R.randrange(12,24); r0=R.uniform(.08,.17)*k
        for j in range(n):
            a+=R.gauss(0,.24)+.06*math.sin(j); l=.17*k; px+=l*math.cos(a); py+=l*math.sin(a); P.append((px,py,hoch(px,py)+.05+.10*max(0,n2(px*2,py*2,1,i))+(.16*R.random() if wand(px,py)<.8 else 0))); w.append(max(.012,r0*(1-(j+1)/n)**.75))
        rohr(P,w,wurz,3)
BU=((-9.6,9.0,1.15,3,.10,-1.2),(-5.7,10.2,1.0,11,-.05,-1.35),(-1.2,11.6,1.1,21,.06,-1.1),(2.4,12.6,.95,31,.10,-.6),(9.6,7.9,1.25,41,-.12,-2.3),(12.8,6.6,1.0,52,-.06,-1.9),(10.4,12.0,1.05,61,-.05,-2.6),(-13.2,7.4,1.2,71,.08,-1.0),(14.6,10.2,1.1,83,-.1,-2.2))
for x,y,k,sd,ne_,z in BU: o=baum(sd,x,y,k,buche,7.2,.46,.55,ne_); o.location.z=hoch(x,y)-.15; o.pass_index=0; wurzeln(x,y,k,13,z)
for i in range(34):
    x,y=R.uniform(-17,17),R.uniform(12.5,20)
    if W.d(x,y)>2.6: k=R.uniform(.09,.22); rohr([(x,y,hoch(x,y)-.3),(x+R.gauss(0,.15),y,hoch(x,y)+2.5),(x+R.gauss(0,.4),y,hoch(x,y)+7)],[k*1.25,k,k*.7],buche,3)
for x,y,k,i in ((-7.4,5.9,.9,0),(8.3,4.9,1.1,1),(12.2,3.9,.9,2),(-12.4,4.6,1.0,3),(13.8,-4.4,1.0,4),(-14.6,-5.2,1.1,5),(6.9,6.7,.55,6),(-10.2,5.4,.6,7)): stell('rock_moss_set_01' if i%2 else 'rock_moss_set_02',x,y,H(x,y)-.24,k,i*1.7,i)
for x,y,k,d in ((10.9,5.3,1.5,.4),(-10.4,6.6,1.3,2.2)): stell('root_cluster_02',x,y,H(x,y)-.05,k,d)
stell('dead_tree_trunk',13.6,-1.2,H(13.6,-1.2)-.1,1.1,2.0); stell('dead_tree_trunk_02',-12.6,3.0,H(-12.6,3.0)-.1,1.2,.5)
# Bewuchs an den Böschungen, Steine in den Rinnen, Laub: am Fuß der Wände hoch zusammengeweht
frei=lambda x,y: (0 if -13+n2(y,0,.5)<x<13 and -4.2+1.1*n2(x,1,.5)<y<3.6 else 1)*ss(1.5,2.4,W.d(x,y))*(0 if ((x-KX)/3.4)**2+((y-KY+.4)/2.0)**2<1 else 1)
for x,y,p in nest(R,330,(-16,16,-8.5,14),frei,.32,2): stell('fern_02',x,y,H(x,y)+.02,R.uniform(.9,2.0),R.random()*6,R.randrange(4),wind=True)
for x,y,p in nest(R,170,(-15,15,-8.5,13),frei,.45,9): gras(x,y,H(x,y)+.03,R.uniform(.6,1.0),R)
for x,y,p in nest(R,70,(-15,15,4,14),frei,.4,14): stell('shrub_02',x,y,H(x,y),R.uniform(.6,1.1),R.random()*6,R.randrange(4),wind=True)
for x,y,p in nest(R,34,(-14,14,-7,10),lambda x,y:.25+.75*frei(x,y),.5,33): stell('dry_branches_medium_01',x,y,hoch(x,y)+.03,R.uniform(.7,1.3),R.random()*6,R.randrange(4))
for x,y,p in nest(R,330,(-14,14,-7,12),lambda x,y:.10+.6*math.exp(-((W.d(x,y)-1.2)/.8)**2)+.5*min(1,4*wand(x,y)*(1-wand(x,y))),.7,35): g_=.05+.18*R.random()**3; block(EM,x,y,hoch(x,y)-g_*.3,g_*1.4,g_,g_*.8,R,R.random()*6)
L=[]
for x,y,p in nest(R,9000,(-15,15,-7.5,12),lambda x,y:.10+.5*math.exp(-((W.d(x,y)-2.0)/.7)**2)+.9*math.exp(-((wand(x,y)-.12)/.14)**2)*ss(3,5,y),.8,40): L.append(((x,y,max(hoch(x,y),-.235)+.02+.05*R.random()*(W.d(x,y)>1.6)),(R.gauss(0,.4),R.gauss(0,.4),1)))
blaetter(L,laub,R,(.09,.19),False)
sitz((-2.6,7.0),(-5.3,5.5),(8.3,4.9),(13.6,-1.2),(-.3,6.4))
M=Matrix.Translation((KX,KY,hoch(KX,KY)-.10))@Matrix.Rotation(-.42,4,'Z')@Matrix.Rotation(.17,4,'X')@Matrix.Rotation(.13,4,'Y')@Matrix.Scale(1.36,4)
lp=[tuple(M@Vector(v)) for v in ((1.22,-1.38,2.12),(1.22,1.38,2.12),(0,0,2.2))]; print('LAMPEN',[tuple(round(c,2) for c in p) for p in lp],flush=True)
for p in (Vector((1.22,-1.06,2.12)),): u=M@p; print('PIXEL',960+69*u.x,540-69*((u.z-1.3)*.8387+u.y*.5446))
X=vier(M=.50,lampen=lp[:1],lf=(1,.44,.13),mond=(9,12,12),wolke=(8,-9,11)); X['F'][0][0].hide_render=True
F_=[o for o in X['F'][0][1:]]; F_[0].data.energy=190; F_+=[licht('POINT',lp[1],(1,.44,.13),70,.15,name='F'),licht('POINT',lp[2],(1,.24,.10),46,.3,name='F'),licht('POINT',(6.4,15.5,1.4),(1,.10,.05),170,.8,name='F')]
X['F']=(F_,(0,0,0),0); X['M']=(X['M'][0],(.26,.36,.60),.026)
rechnen('hohlweg',X,q,int(sys.argv[3]),sys.argv[4].split(',') if len(sys.argv)>4 else None)
