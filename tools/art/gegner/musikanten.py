"""Stadtmusikanten: müder grauer Esel, darauf ein Hund, eine Katze und oben der Hahn. Jeder bewegt sich für sich, das Licht in ihren Augen ist grün."""
from vierbein import *
import re
RAHMEN=(500,400,85); F=.47
ESEL={'becken':((0,1.45,2.65),(0,.4,2.60),None),'brust':((0,.4,2.60),(0,-.9,2.55),'becken'),'ruecken':((0,.2,3.05),(0,.2,3.5),'becken'),'hals':((0,-1.0,2.75),(0,-2.05,3.65),'brust'),'kopf':((0,-2.05,3.70),(0,-3.05,3.35),'hals'),'kiefer':((0,-2.2,3.40),(0,-3.0,3.15),'kopf'),'s1':((0,1.68,2.95),(0,1.85,2.2),'becken'),'s2':((0,1.85,2.2),(0,1.88,1.5),'s1')}
for q,x in (('.L',1),('.R',-1)): ESEL.update({'ohr'+q:((.20*x,-2.12,3.98),(.42*x,-1.95,4.85),'kopf'),'schenkel'+q:((.32*x,1.25,2.4),(.40*x,1.15,1.75),'becken'),'bein'+q:((.40*x,1.15,1.75),(.42*x,1.72,1.35),'schenkel'+q),'lauf'+q:((.42*x,1.72,1.35),(.42*x,1.58,.22),'bein'+q),'zeh'+q:((.42*x,1.58,.22),(.42*x,1.38,.02),'lauf'+q),'arm'+q:((.34*x,-1.0,2.2),(.36*x,-1.05,1.15),'brust'),'elle'+q:((.36*x,-1.05,1.15),(.36*x,-1.12,.25),'arm'+q),'hand'+q:((.36*x,-1.12,.25),(.36*x,-1.30,.02),'elle'+q)})
RE={'becken':.85,'brust':.85,'hals':.55,'kopf':.45,'kiefer':.22,'schenkel':.42,'bein':.28,'lauf':.18,'zeh':.18,'arm':.32,'elle':.2,'hand':.2,'s1':.12,'s2':.12}
def esel():
    o=tier('stag','Stag')
    for v in o.data.vertices:
        c=v.co; m=weich(-c.y,2.35,3.1)
        if c.z>3: c.y=-2.3+(c.y+2.3)*(1+.18*m) if c.y<-2.3 else c.y; c.x*=1+.45*m; c.z-=.10*m
        b=weich(c.z,1.6,2.0)*(1-weich(-c.y,1.2,1.7)); c.x*=1+.12*b; c.z-=.12*b*weich(2.6-c.z,0,.6)
    gr=haar('esel',(.115,.108,.100),.55,.4); he=haar('mehl',(.30,.28,.25),.55,.3); du=haar('maehne',(.030,.027,.025),.55,.4); h=glatt('eselhaut',(.08,.072,.066),.8); huf=glatt('huf',(.03,.025,.02),.5,beule=.4)
    for i in range(len(o.data.materials)): o.data.materials[i]=h
    A=Skelett('esel',ESEL,IKH); A.binde(o,RE,lambda x:not x.startswith(('ohr','ruecken')),5); mod(o,'SUBSURF',levels=1,render_levels=1)
    gruppe(o,'dicht',lambda c,n:1-weich(-c.y,3.12,3.3)*.7-weich(.16-c.z,0,.08)); gruppe(o,'lang',lambda c,n:.5+.5*weich(c.z,1.2,2.6)*(1-weich(-c.y,1.8,2.3))*(.7+.5*noise.noise(c*1.7)))
    gruppe(o,'maul',lambda c,n:max(weich(-c.y,2.85,3.05),weich(-n.z,.3,.7)*(c.z>1.8)*.8)); gruppe(o,'kamm',lambda c,n:float(abs(c.x)<.10 and n.z>.25 and -2.15<c.y<-.6 and c.z>2.9))
    fell(o,2600,.018,gr,26,.008,'dicht',.02,.5,zug=(0,.5,-.45),laenge='lang',normal=.85); fell(o,900,.013,he,24,.007,'maul',.02,.4,zug=(0,.4,-.5),normal=.8,saat=3); fell(o,420,.055,du,30,.009,'kamm',.03,.5,zug=(.25,.25,-.1),normal=.8,saat=4)
    for q,x in (('.L',1),('.R',-1)):   # lange Ohren
        V=[];n=12;m=11
        for i in range(m+1):
            u=i/m; w=.165*math.sin(math.pi*min(1,u*.86+.10))**.8*(1-.55*u**3); c=V3((.20*x+.24*x*u,-2.10+.14*u,3.92+.98*u))
            for j in range(n+1): a=math.radians(-125+250*j/n); V.append(c+V3((math.sin(a)*w,.55*w-math.cos(a)*w*.75 if False else .5*w*math.cos(a)*1.0,0)))
        e=netz('ohr',V,[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(m) for j in range(n)],h); mod(e,'SOLIDIFY',thickness=.035); mod(e,'SUBSURF',levels=1,render_levels=1); A.binde(e,{},lambda y:y=='ohr'+q,0); fell(e,160,.016,gr,24,.007,None,.02,.4,zug=(0,.1,.6),normal=.4)
        k=dreh('auge',[(.001,-.07),(.055,-.045),(.075,0),(.055,.045),(.001,.07)],glatt('eselauge',(.012,.010,.008),.05,mantel=1),16); k.location=(x*.275,-2.42,3.72); A.haenge(k,'kopf'); k=dreh('glut',[(.001,-.026),(.024,0),(.001,.026)],leucht('blick',(.12,1.,.42),4),10); k.location=(x*.335,-2.44,3.735); A.haenge(k,'kopf')
        for kn,y in (('hand',-1.24),('zeh',1.47)): k=dreh('huf',[(.001,.0),(.17,.0),(.15,.12),(.12,.24),(.001,.24)],huf,24,.03); k.location=(x*(.36 if kn=='hand' else .42),y,-.02); k.scale=(1,1.15,1); A.haenge(k,kn+q)
        k=dreh('nuester',[(.001,-.02),(.045,0),(.001,.02)],glatt('nuester',(.01,.008,.007),.6),12); k.location=(x*.15,-3.30,3.28); A.haenge(k,'kopf')
    q=rohr('schweif',[(0,1.70,2.98),(0,1.82,2.75),(0,1.86,2.3),(0,1.88,1.95)],[.06,.05,.04,.05],h,3); q=zu_netz(q); A.binde(q,{'s1':.2,'s2':.2},lambda y:y in('s1','s2'),1); gruppe(q,'unten',lambda c,n:weich(2.5-c.z,0,.4)); fell(q,120,.10,du,34,.009,'unten',.04,.5,zug=(0,.1,-.9),normal=.25)
    # Decke mit Strick
    from mathutils.bvhtree import BVHTree
    B=BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices],[p.vertices[:] for p in o.data.polygons]); V=[];n=26;m=16
    for i in range(m+1):
        for j in range(n+1):
            y=-.62+1.75*i/m+.03*math.sin(j*1.7); a=math.radians(-104+208*j/n); d=V3((math.sin(a),0,math.cos(a))); t=B.ray_cast(V3((0,y,2.45))+d*2,-d); p=(t[0] or V3((0,y,2.45))+d*.6)+d*(.075+.025*math.sin(i*1.9+j*.8)); V.append(p)
    k=netz('decke',V,[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(m) for j in range(n)],foto('rough_linen',.8,ton=(.10,.22,.16),hell=.7,sat=.1,relief=.4)); mod(k,'SOLIDIFY',thickness=.03); mod(k,'SUBSURF',levels=1,render_levels=1); A.binde(k,{'becken':.85,'brust':.85},lambda y:y in('becken','brust'),3); return A
def hahn():
    """Hahn aus lauter einzelnen Federn, mit den Bausteinen der Krähe."""
    p_=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'platz'); import sys; sys.path.insert(0,p_); t=open(os.path.join(p_,'kraehe.py')).read(); t=t[t.index('def feder'):t.index('\nB=[]')]; ns={}; exec('from lib import *\nimport cv2\n',ns); exec(t,ns); vor=set(bpy.data.objects)
    fs=[('hals',(.30,.12,.018)),('leib',(.020,.030,.026)),('schweif',(.010,.060,.042))]; ma={}
    for k,c in fs: m=glatt('feder_'+k,c,.36,mantel=.4); ma[k]=m
    R=random.Random(4); ns['FE']=ma['leib']; ns['HO']=glatt('horn',(.30,.20,.07),.4); ns['AU']=leucht('hahnauge',(.12,1.,.42),3); V=[];Fl=[]; P=[V3((-.26,0,.40)),V3((-.14,0,.36)),V3((.02,0,.35)),V3((.14,0,.42)),V3((.19,0,.54)),V3((.20,0,.66)),V3((.205,0,.72))]; ns['koerper'](P,[.05,.10,.135,.125,.085,.058,.05],R,V,Fl,.10); K_=V3((.215,0,.74)); ns['kugel'](*K_,.055,ma['hals'])
    netz('federn',V,Fl,ma['leib']); V=[];Fl=[]
    for i in range(190): # Halskragen
        a=R.random()*6.283; u=R.random(); c=V3((.14,0,.44)).lerp(V3((.205,0,.70)),u); n=V3((math.cos(a),math.sin(a),.1)); ns['blatt'](V,Fl,c+n*(.085-.03*u),V3((-.25,0,-1))+n*.45,n,.17*R.uniform(.8,1.1),.014,.10)
    netz('kragen',V,Fl,ma['hals']); V=[];Fl=[]
    for i in range(24): # Sichelfedern
        s=(i%12-5.5)/5.5; b=i//12; d=V3((-1,s*.28,1.25-.55*b-.25*abs(s))).normalized(); p=V3((-.24,s*.05,.42)); L=.62*R.uniform(.8,1.05)-.12*b; ns['blatt'](V,Fl,p,d,V3((-.7,s*.2,.4)),L,.038,.75)
    netz('sicheln',V,Fl,ma['schweif']); V=[];Fl=[]
    for sx in (-1,1):
        for la,(n_,l,b,z0) in enumerate(((9,.26,.026,.33),(10,.18,.024,.38),(10,.11,.022,.42))):
            for i in range(n_): u=i/(n_-1); ns['blatt'](V,Fl,V3((-.02+.12*u,sx*(.125+.012*la),z0+.04*u)),V3((-1,-sx*.10,-.22-.12*u)),V3((0,sx,.4)),l,b,.05)
    netz('fluegel',V,Fl,ma['schweif']); rot=glatt('kamm',(.42,.014,.014),.4,sss=.02,beule=.3,korn=20)
    U=[(.27,.775),(.285,.85),(.255,.82),(.245,.895),(.215,.83),(.195,.90),(.175,.825),(.145,.87),(.150,.77)]; V=[(x,y,z) for y in(-.010,.010) for x,z in U]; n=len(U); netz('kamm',V,[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],rot,False)
    for y in(-.018,.018): e=dreh('lappen',[(.001,.03),(.016,.015),(.022,-.025),(.012,-.05),(.001,-.055)],rot,12); e.location=(.262,y,.685); e.scale=(1,.6,1)
    rohr('schnabel',[(.255,0,.735),(.30,0,.732),(.325,0,.715)],[.022,.014,.003],ns['HO'],3)
    for y in(-.045,.045): e=dreh('auge',[(.001,-.011),(.011,0),(.001,.011)],ns['AU'],10); e.location=(.235,y,.75)
    for y in(-.05,.05): rohr('bein',[(.02,y,.26),(.035,y,.14),(.02,y,.02)],[.03,.014,.012],ns['HO'],2); [rohr('zehe',[(.02,y,.02),(.02+.05*a,y+.03*b,.012),(.02+.09*a,y+.055*b,.0)],[.012,.010,.004],ns['HO'],2) for a,b in((1,0),(.8,.8),(.8,-.8),(-.8,0))]
    return [o for o in bpy.data.objects if o not in vor and o.type in('MESH','CURVE')]
def baue():
    global A,D,C,H
    A=esel()
    D,_=hund('dhund',1,(.10,.065,.035),(.22,.17,.11),.021,900,24,auge=leucht('hblick',(.12,1.,.42),2.5),dick=.010); D.o.scale=(.60,)*3; D.o.location=(0,.35,3.12); A.haenge(D.o,'ruecken')
    # die Katze: gedrungener, kurze Schnauze, langer hochgestellter Schwanz
    C,o=hund('katze',1,(.055,.055,.060),(.20,.20,.20),.016,900,24,('husky','Cube'),.010,auge=leucht('kblick',(.12,1.,.42),3))
    C.o.scale=(.66,)*3; C.o.location=(0,.35,2.02); D.haenge(C.o,'brust') if False else None
    bpy.context.view_layer.update(); C.o.matrix_world=D.o.matrix_world@Matrix.Translation((0,.15,2.32))@Matrix.Scale(.62,4); D.haenge(C.o,'becken')
    T=hahn(); e=bpy.data.armatures.new('hahn'); H=Skelett('hahn',{'leib':((0,0,0),(0,0,.4),None),'kopf':((.18,0,.55),(.24,0,.75),'leib')})
    for t in T:
        if t.type=='CURVE': t=zu_netz(t)
        g1=t.vertex_groups.new(name='leib'); g2=t.vertex_groups.new(name='kopf')
        for v in t.data.vertices: c=t.matrix_world@v.co; w=weich(c.z-.25*(.2-c.x),.52,.68)*weich(c.x,.02,.12); g1.add([v.index],1-w,'REPLACE'); g2.add([v.index],w,'REPLACE')
        w=t.matrix_world.copy(); t.parent=H.o; t.matrix_world=w; mod(t,'ARMATURE',object=H.o)
    bpy.context.view_layer.update(); H.o.matrix_world=C.o.matrix_world@Matrix.Translation((0,.30,2.20))@Matrix.Scale(2.6,4)@Matrix.Rotation(-math.pi/2,4,'Z'); C.haenge(H.o,'becken'); A.o.scale=(F,)*3; A.o.rotation_euler=(0,0,math.radians(-62)); return A
SITZ_={'becken':(-6,0,0),'hals':(0,0,0),**LOSE}
Z={'becken':(0,0,0,0,0,-.04),'hals':(16,0,3),'kopf':(6,0,3),'ohr.L':(10,-16,0),'ohr.R':(-6,14,0)}
DH={'hals':(-10,0,0),'kopf':(4,0,0),'s1':(-20,0,0)}; KA={'hals':(-14,0,0),'kopf':(6,0,0),'s1':(20,0,0),'s2':(30,0,0),'ohr.L':(0,0,0)}
def haltung(z,u,f):
    s=welle(u); a=welle(u,2); d=dict(DH); k=dict(KA); h={'leib':(0,0,0),'kopf':(0,0,0)}
    if z=='r':   # der Esel verlagert sein Gewicht, oben gleicht jeder später aus
        e=H_(Z,{'becken':(.6*s,1.6*s,.8*s,.05*s,0,-.02*abs(s)),'brust':(-.8*a,-.8*s,0),'hals':(3*welle(u,2,-.1),0,4*welle(u,1,-.1)),'kopf':(4*welle(u,2,-.16),2*s,4*welle(u,1,-.18)),'kiefer':(4*max(0,welle(u,5))*(u<.5),3*welle(u,5)*(u<.5),0),'ohr.L':(14*welle(u,1,-.2),8*a,0),'ohr.R':(20*weich((u-.6)/.06)-20*weich((u-.8)/.1),0,0),'s1':(4*a,0,10*welle(u,2,-.1)),'s2':(0,0,16*welle(u,2,-.2)),'ruecken':(0,-1.6*welle(u,1,-.05),0),'z_zeh.L':(14*max(0,s),0,0,0,0,.05*max(0,s))})
        d=H_(d,{'becken':(0,-1.8*welle(u,1,-.08),0),'hals':(3*a,0,12*welle(u,1,-.15)),'kopf':(2*a,6*s,8*welle(u,1,-.2)),'kiefer':(8+6*welle(u,6),0,0),'s1':(0,0,22*welle(u,4))}); k=H_(k,{'becken':(0,-2*welle(u,1,-.12),0),'hals':(4*welle(u,1,.2),0,-18*welle(u,1,-.05)),'kopf':(0,0,-10*s),'s1':(0,0,18*welle(u,2,-.1)),'s2':(0,0,26*welle(u,2,-.2))}); ku=weich((u-.35)/.05)-weich((u-.45)/.05)+weich((u-.6)/.05)-weich((u-.68)/.05); h={'leib':(0,-3*welle(u,1,-.16)-10*ku,0),'kopf':(0,-22*ku+10*a,26*welle(u,1,.1))}
    elif z=='a':   # der Esel steigt hoch und schlägt mit den Vorderhufen, oben klammern sich alle fest
        duck=H_(Z,{'becken':(4,0,0,0,.25,-.22),'hals':(-10,0,0),'kopf':(-14,0,0),'ohr.L':(-30,0,0),'ohr.R':(-30,0,0)}); hoch=H_(Z,{'becken':(-34,0,0,0,.30,-.30),'brust':(-10,0,0),'hals':(-16,0,0),'kopf':(20,0,0),'kiefer':(16,0,0),'arm.L':(-60,0,0),'arm.R':(-44,0,0),'elle.L':(70,0,0),'elle.R':(60,0,0),'ik:elle.L':0,'ik:elle.R':0,'ohr.L':(-50,0,0),'ohr.R':(-50,0,0),'s1':(-30,0,0)}); hieb=H_(Z,{'becken':(7,0,0,0,-.45,-.24),'brust':(8,0,0),'hals':(6,0,0),'kopf':(-10,0,0),'kiefer':(20,0,0),'arm.L':(-34,0,0),'arm.R':(-20,0,0),'elle.L':(10,0,0),'elle.R':(16,0,0),'ohr.L':(-40,0,0),'ohr.R':(-40,0,0),'z_hand.L':(0,0,0,0,-.75,0),'z_hand.R':(0,0,0,0,-.55,0)})
        e=lage(u,[(0,Z),(.2,duck),(.43,hoch),(.5,H_(hoch,{'arm.L':(-14,0,0),'elle.L':(-40,0,0)})),(.62,hieb),(.74,H_(hieb,{'becken':(-2,0,0,0,.05,-.06)})),(1,Z)]); w=lage(u,[(0,{'x':(0,)}),(.2,{'x':(-4,)}),(.46,{'x':(24,)}),(.66,{'x':(-16,)}),(.82,{'x':(8,)}),(1,{'x':(0,)})])['x'][0]; e['ruecken']=(w*.7,0,0); d=H_(d,{'becken':(w*.35,0,0),'hals':(-w,0,0),'kiefer':(20,0,0),'s1':(w,0,0)}); k=H_(k,{'becken':(w*.35,0,0),'hals':(-w,0,0),'kiefer':(20*(abs(w)>5),0,0),'s1':(-w,0,0)}); h={'leib':(0,w*.6,0),'kopf':(0,-w,0)}
    elif z=='t':
        e=lage(u,[(0,H_(Z,{'becken':(-4,-6,8,0,.24,-.10),'hals':(-26,0,18),'kopf':(-16,14,16),'kiefer':(20,0,0),'ohr.L':(-40,0,0),'ohr.R':(-40,0,0)})),(.4,H_(Z,{'becken':(2,3,0,0,.05,-.12),'hals':(8,0,-4),'kopf':(6,-4,0)})),(1,Z)]); w=lage(u,[(0,{'x':(10,)}),(.25,{'x':(-12,)}),(.55,{'x':(6,)}),(1,{'x':(0,)})])['x'][0]; e['ruecken']=(0,w*.6,0); d=H_(d,{'becken':(0,w*.5,0),'hals':(-w,0,w)}); k=H_(k,{'becken':(0,w*.6,0),'hals':(-w,0,-w)}); h={'leib':(w*.8,0,0),'kopf':(0,w,w)}
    else:   # der Esel sinkt um, der Turm rutscht nacheinander herunter
        knick=H_(Z,{'becken':(10,16,0,.05,0,-1.0),'hals':(-10,0,0),'kopf':(6,0,0),**LOSE,'arm.L':(30,0,0),'arm.R':(40,0,0),'elle.L':(-90,0,0),'elle.R':(-110,0,0),'schenkel.L':(-34,0,0),'schenkel.R':(-30,0,0),'bein.L':(50,0,0),'bein.R':(50,0,0),'lauf.L':(-70,0,0),'lauf.R':(-60,0,0)}); lieg=H_(Z,{'becken':(0,78,0,.2,0,-1.95),'hals':(4,0,0),'kopf':(0,0,0),**LOSE,'arm.L':(-16,0,0),'arm.R':(10,0,0),'elle.L':(-10,0,0),'elle.R':(-40,0,0),'schenkel.L':(-10,0,0),'schenkel.R':(8,0,0),'bein.L':(10,0,0),'bein.R':(20,0,0),'lauf.L':(-10,0,0),'lauf.R':(-20,0,0)})
        e=lage(u,[(0,H_(Z,{'hals':(-20,0,0)})),(.28,knick),(.5,lieg),(.6,H_(lieg,{'becken':(0,-3,0,0,0,.05)})),(.72,lieg),(1,lieg)]); r=weich((u-.12)/.46); e['ruecken']=(0,4*r,0,.55*r,-.2*r,-.60*r); d=H_(d,{'becken':(0,4*r,0,0,0,-.62*r),**(LOSE if r>.05 else {}),'schenkel.L':(-24*r,0,0),'schenkel.R':(-30*r,0,0),'bein.L':(50*r,0,0),'bein.R':(56*r,0,0),'arm.L':(-60*r,0,0),'arm.R':(-50*r,0,0),'hals':(40*r,0,0),'s1':(60*r,0,0)}); q=weich((u-.2)/.45); k=H_(k,{'becken':(0,6*q,0,1.3*q,-.8*q,-1.5*q),'arm.L':(-60*q,0,0),'arm.R':(-50*q,0,0),'schenkel.L':(-30*q,0,0),'schenkel.R':(-30*q,0,0),**(LOSE if q>.05 else {}),'hals':(36*q,0,0)}); q=weich((u-.25)/.5); h={'leib':(0,10*q,0,.0,.40*q,-.62*q),'kopf':(0,60*q,0)}
    A.stelle(e,f); D.stelle(d,f); C.stelle(k,f); H.stelle(h,f)
