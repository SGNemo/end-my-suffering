"""Kerzendiener: ein Diener aus Wachs, der seit Jahren herunterbrennt. Schädeldecke geschmolzen, Docht mit Flamme, Tropfen am ganzen Leib, lila Livree, langer Löscher."""
from leute import *
RAHMEN=(460,320,90)
def loescher(unten,oben):
    me=glatt('messing',(.52,.34,.12),.36,1,beule=.25,korn=6); T=[rohr('stab',[(0,0,-unten),(0,0,0),(0,0,oben*.8),(0,-.02,oben),(0,-.14,oben+.16),(0,-.32,oben+.14),(0,-.36,oben+.02)],.022,me,3)]; h=dreh('hut',[(.001,.22),(.03,.20),(.06,.10),(.125,-.04),(.13,-.055),(.118,-.05),(.05,.08),(.001,.12)],me,28,.02); h.location=(0,-.36,oben-.14); T.append(h)
    for z in (-.3,.3,oben*.6): T.append(dreh('ring',[(.02,z-.03),(.038,z-.015),(.038,z+.015),(.02,z+.03)],me,16))
    return T
def baue():
    global A,M
    M=Mensch({'head/head-age-incr':1,'head/head-scale-vert-incr':.8,'nose/nose-scale-vert-incr':.8,'nose/nose-hump-incr':.8,'neck/neck-scale-vert-incr':.6,'expression/units/caucasian/eyebrows-left-inner-up':1,'expression/units/caucasian/eyebrows-right-inner-up':1,'expression/units/caucasian/mouth-depression':.8},{'male-old-minmuscle-minweight':1.},hoehe=2.25,extra=lambda K:{'flamme':(tuple(V3(K['kopf'][1])+V3((0,0,.1))),tuple(V3(K['kopf'][1])+V3((0,0,.4))),'kopf')},schmutz=0,spreiz=5)
    M.zieh('outfits','male_elegantsuit01',(.46,.24,.56),1.5,.6); M.zieh('shoes','shoes02',(.4,.35,.35),.35); M.koerper(1); A=M.sk; K=M.K; wa=stoff_wachs(); k=[o for o in M.teile if o.name.startswith('koerper')][0]; k.data.materials[0]=wa; top=V3(K['kopf'][1]); kz=V3(K['kopf'][0]); R=random.Random(7); s=2.25/2.9
    kt=max((v.co.z for v in k.data.vertices)); cy=sum(v.co.y for v in k.data.vertices if v.co.z>kt-.12)/max(1,sum(1 for v in k.data.vertices if v.co.z>kt-.12))
    st=dreh('stumpf',[(.07,-.10),(.112,-.055),(.118,.0),(.112,.10),(.106,.20),(.098,.225),(.075,.21),(.04,.185),(.001,.18)],wa,40,.05,3); st.location=(0,cy,kt-.03); A.haenge(st,'kopf')
    do=rohr('docht',[(0,cy,kt+.14),(.005,cy,kt+.22),(.02,cy-.01,kt+.28)],.012,glatt('kohle',(.01,.008,.006),.9),2); A.haenge(do,'kopf')
    fl=dreh('flamme',[(.001,-.02),(.022,.0),(.042,.05),(.046,.09),(.034,.16),(.016,.25),(.004,.32),(.001,.34)],leucht('flamme',(1.,.42,.09),3.2),16); fl.location=(.02,cy-.01,kt+.25); A.haenge(fl,'flamme'); ke=dreh('kern',[(.001,-.0),(.015,.03),(.018,.07),(.001,.14)],leucht('kern',(1.,.80,.42),7),12); ke.location=(.02,cy-.06,kt+.25); A.haenge(ke,'flamme')
    T=baum(M,None)   # Tropfen laufen über Kopf, Schultern und Ärmel
    for i in range(15):
        a=R.random()*6.28; d=V3((math.sin(a),-math.cos(a),0)); L=R.uniform(.10,.42); P=[]; z=kt+.16-R.uniform(0,.05)
        if -.6<math.sin(a)<.6 and math.cos(a)>0: continue   # Gesicht bleibt frei
        for j in range(7):
            zz=z-L*j/6; t=T.ray_cast(V3((0,cy,zz))+d*1.5,-d) if zz<kt-.10 else (None,); q=t[0] if t[0] else V3((0,cy,zz))+d*(.108+.01*j/6 if zz<kt+.02 else .106); P.append(q+d*.006)
        A.haenge(rohr('tropfen',P,[.016+.006*math.sin(j*1.3+i)+(.014 if j==6 else 0) for j in range(7)],wa,3),'kopf')
    for x in '.L','.R':
        c=V3(K['schulter'+x][0]).lerp(V3(K['schulter'+x][1]),.7)
        for i in range(9):
            a=R.random()*6.28; p=c+V3((math.cos(a)*.13,math.sin(a)*.10,.5)); t=T.ray_cast(p,V3((0,0,-1)))
            if t[0] and t[0].z>c.z-.12: L=R.uniform(.05,.2); A.haenge(rohr('tropfen',[t[0]+V3((0,0,.012)),t[0]+V3((math.cos(a)*L*.4,math.sin(a)*L*.4,-.02-L*.1)),t[0]+V3((math.cos(a)*L*.55,math.sin(a)*L*.55,-L))],[.03,.022,.026],wa,3),'schulter'+x)
        a,b=V3(K['hand'+x][0]),V3(K['hand'+x][1])
        for i in range(4): p=a.lerp(b,R.random())+V3((R.uniform(-.03,.03),R.uniform(-.03,.03),0)); A.haenge(rohr('tropfen',[p,p+V3((0,-.01,-.07)),p+V3((0,-.01,-.15))],[.02,.012,.017],wa,3),'hand'+x)
    um=foto('rough_linen',.4,ton=(.22,.08,.30),hell=.65,sat=.1,relief=.35); b=V3(K['hals'][0]).z; u=M.rock('umhang',um,b-.0,.34,.22,1.18,reihen=30,falten=.07,saat=6,fetzen=4,knochen=('brust','becken','bauch','bein.L','bein.R'),flare=.45)
    import bmesh; bm=bmesh.new(); bm.from_mesh(u.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.calc_center_median().y<V3(K['becken'][0]).y+.02],context='FACES'); bm.to_mesh(u.data); bm.free()
    in_hand(M,'R',loescher(1.25,1.15),math.pi); A.o.rotation_euler=(0,0,math.radians(-54)); return A
def stoff_wachs():
    m=glatt('wachs',(.66,.55,.36),.36,sss=.05,radius=(1.,.62,.32),mantel=.25,beule=.22,korn=5); return m
def flackern(H,u,n,stark=1.):
    """Die Flamme steht immer nach oben, zieht der Bewegung nach und flackert."""
    r=summe(H,'becken','bauch','brust','hals','kopf'); g=sum((H.get(k,(0,0))+(0,0))[1] for k in ('becken','bauch','brust','hals','kopf')); H['flamme']=(-r+7*stark*welle(u,n),-g+6*stark*welle(u,n+1,.3),0,0,0,0,1+.10*welle(u,2*n+1,.2)); return H
def steh(): return H_({'becken':(4,0,-6,0,0,-.05),'bauch':(8,0,0),'brust':(12,0,0),'hals':(8,0,0),'kopf':(-8,4,6),'arm.R':(-2,10,0),'elle.R':(-112,0,0),'hand.R':(0,0,0),'arm.L':(14,-8,0),'elle.L':(-70,0,-40),'hand.L':(-10,0,0)},M.faust('R'),M.faust('L',.5),fuesse((0,0,12,.02,-.06,0),(0,0,-10,-.02,.08,0)))
def haltung(z,u,f):
    Z=steh(); n=5
    if z=='r':   # Dienerhaltung, zittrig; er schielt nach oben zu seiner Flamme
        a=welle(u,2); s=welle(u); k=weich((u-.5)/.12)-weich((u-.82)/.12); H=H_(Z,{'becken':(0,1.2*s,1.5*s,.025*s,0,-.008*a),'brust':(-2*a,0,1.5*s),'hals':(-4*k,0,3*s),'kopf':(1.6*a-12*k,3*s,5*welle(u,1,.1)-8*k),'arm.L':(1.5*a,0,0),'elle.L':(1.5*welle(u,7)*.5,0,3*a),'arm.R':(.8*a,0,0),'elle.R':(-.8*a+.5*welle(u,6),0,0),'finger1.L':(0,8*welle(u,2,-.2),0)})
    elif z=='a':   # schwingt den Löscher von oben, als wäre der Gegner eine Kerze
        hol=H_(Z,{'becken':(-8,0,18,0,.12,-.02),'bauch':(-8,0,6),'brust':(-16,0,10),'kopf':(10,0,-20),'arm.R':(-104,14,0),'elle.R':(40,0,0),'hand.R':(10,0,0),'arm.L':(-60,-20,0),'elle.L':(20,0,30)}); hieb=H_(Z,{'becken':(18,0,-18,0,-.22,-.18),'bauch':(12,0,-6),'brust':(16,0,-12),'hals':(-10,0,0),'kopf':(-20,0,16),'arm.R':(-58,0,0),'elle.R':(82,0,0),'hand.R':(24,0,0),'arm.L':(40,-24,0),'z_fuss.L':(0,0,0,0,-.32,0),'z_fuss.R':(16,0,0,0,.14,.05)})
        H=rechts(Z,lage(u,[(0,Z),(.36,hol),(.46,H_(hol,{'brust':(-3,0,0)})),(.6,hieb),(.70,H_(hieb,{'becken':(3,0,0,0,0,-.04),'hand.R':(8,0,0)})),(1,Z)])); n=3
    elif z=='t': H=lage(u,[(0,H_(Z,{'becken':(-12,4,14,0,.13,-.04),'bauch':(-8,0,4),'brust':(-18,0,10),'hals':(-16,0,0),'kopf':(-22,16,18),'arm.L':(-70,-36,0),'elle.L':(20,0,40),'arm.R':(10,18,0)})),(.4,H_(Z,{'becken':(6,-2,0,0,.02,-.07),'brust':(10,0,0),'kopf':(14,-6,0),'arm.L':(10,0,0)})),(1,Z)]); H=flackern(H,u,3,2.2); A.stelle(H,f); return
    else:   # sinkt in sich zusammen wie Wachs, die Flamme wird klein
        knie=H_(Z,{'becken':(6,0,8,0,.06,-.60),'bauch':(10,0,0),'brust':(14,0,0),'kopf':(26,0,0),'arm.R':(30,12,0),'arm.L':(-20,0,0),'z_fuss.L':(30,0,0,0,.10,.06),'z_fuss.R':(55,0,0,0,.42,.10)}); lieg=H_(Z,{'becken':(78,-20,14,0,-.16,-.92),'bauch':(0,0,0),'brust':(-6,0,0),'hals':(-8,0,-14),'kopf':(-4,-16,-26),'arm.R':(-80,18,0),'elle.R':(96,0,0),'arm.L':(-120,-26,0),'elle.L':(20,0,20),'schenkel.L':(-38,-6,0),'schenkel.R':(-24,8,0),'bein.L':(26,0,0),'bein.R':(6,0,0),'fuss.L':(40,0,0),'fuss.R':(46,0,0),**FREI}); lieg.update({k:knie[k] for k in ('z_fuss.L','z_fuss.R')})
        H=flackern(lage(u,[(0,H_(Z,{'kopf':(-20,0,10),'brust':(-10,0,0)})),(.28,knie),(.5,lieg),(.6,H_(lieg,{'becken':(-3,0,0,0,0,.04)})),(.7,lieg),(1,lieg)]),u,3,1.4); x=1-weich((u-.45)/.4)*.93; H['flamme']=(*H['flamme'][:6],H['flamme'][6]*x); A.stelle(H,f); return
    A.stelle(flackern(H,u,n),f)
