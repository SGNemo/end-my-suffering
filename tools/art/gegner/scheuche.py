"""Vogelscheuche: Sackkopf mit vernähtem Maul und Glut in den Augenlöchern, geflickter Mantel voller Stroh, hüpft auf ihrem Pfahl, Sichel in der Strohhand."""
from leute import *
RAHMEN=(440,330,80)
def extra(K):
    alt=dict(K); K.clear(); b=alt['becken']; K['pfahl']=((0,float(b[0][1]),0),(0,float(b[0][1]),.5),None); alt['becken']=(b[0],b[1],'pfahl'); K.update(alt); return {}
def baue():
    global A,M
    M=Mensch({},{'male-old-minmuscle-minweight':1.},hoehe=2.5,spreiz=8,extra=extra,schmutz=0)
    M.zieh('outfits','male_worksuit01',(.62,.60,.50),.42,.35); M.koerper(1); A=M.sk; K=M.K; R=random.Random(5); h=V3(K['becken'][0]); b=V3(K['hals'][0])
    for o in M.teile:   # nur die Kleidung bleibt, ohne Unterschenkel
        if o.name.startswith(('koerper','teil','high','eyes','teeth','auge','zahn')) or o.data.materials[0].name.startswith(('haut','auge','zahn')): o.hide_render=True; continue
        w=o.vertex_groups.new(name='weg'); g_=[g.index for g in o.vertex_groups if g.name.startswith(('bein','fuss','zehen','hand','finger','daumen'))]; w.add([v.index for v in o.data.vertices if sum(g.weight for g in v.groups if g.group in g_)>.55+.35*noise.noise(v.co*9)],1,'REPLACE'); mod(o,'MASK',vertex_group='weg',invert_vertex_group=True)
    ho=foto('pine_bark',.6,ton=(.75,.68,.6),hell=.7,relief=1.5); p=dreh('pfahl',[(.001,-.0),(.03,.0),(.05,.10),(.055,h.z-.1),(.05,b.z+.1),(.001,b.z+.1)],ho,14,.08); p.location=(0,h.y,0); A.haenge(p,'pfahl')
    leinen=foto('rough_linen',.42,ton=(.62,.50,.31),hell=.95,sat=.1,relief=.4); st=haar('stroh',(.40,.27,.085),.55,.55)
    def buschel(ort,ri,kn,n=60,l=.06,r=.05):
        ri=V3(ri).normalized(); q=ri.orthogonal().normalized(); s=ri.cross(q); g=netz('buschel',[V3(ort)+(q*math.cos(a)+s*math.sin(a))*r*k for k in (.3,1) for a in [6.283*j/8 for j in range(8)]],[(j,(j+1)%8,8+(j+1)%8,8+j) for j in range(8)],st); A.binde(g,{},lambda x:x==kn,0); fell(g,n,l,st,14,.009,None,.04,.15,zug=tuple(ri),normal=.25,saat=R.randint(1,99))
    for q,x in (('.L',1),('.R',-1)):
        c=V3(K['hand'+q][0]); buschel(c+V3((0,0,.03)),(0,-.1,-1),'hand'+q,70,.075,.045); buschel(V3(K['bein'+q][0])+V3((0,0,-.05)),(x*.1,0,-1),'schenkel'+q,60,.075,.07); buschel(V3(K['arm'+q][0])+V3((x*.05,-.02,.07)),(x*.8,-.2,.35),'arm'+q,26,.035,.05)
    buschel(b+V3((0,-.03,.02)),(0,-.25,-.7),'hals',80,.06,.10); buschel((0,h.y-.14,h.z+.28),(0,-1,-.4),'bauch',34,.045,.05)
    T0=baum(M,None); ae=foto('rough_linen',.4,ton=(.16,.23,.26),hell=.8,sat=.1,relief=.4)
    for q in ('.L','.R'):
        e=huelse(M,'aermel','elle'+q,[(-.55,1.75),(-.3,1.8),(0,1.85),(.3,2.0),(.6,2.25),(.85,2.5),(.93,2.6)],ae,n=36,rund=.8,T=T0,dick=.012,fest=False)
        for i,v in enumerate(e.data.vertices): v.co+=V3((math.sin(i*2.4),math.cos(i*1.7),0))*.012; v.co.z-=(i>=36*6)*R.uniform(0,.06)
        A.binde(e,{'arm':.3,'elle':.3},lambda x:x in ('arm'+q,'elle'+q),4,5)
    # Sackkopf
    kz=V3(K['kopf'][0])+V3((0,-.02,.13)); V=[];n=40;m=26; w=[(R.uniform(3,9),R.random()*6,R.uniform(.4,1)) for _ in range(6)]
    for i in range(m+1):
        t=math.pi*i/m
        for j in range(n):
            a=6.283*j/n; r=.205*(1+.07*math.sin(2*a+1)*math.sin(t))*math.sin(t)**.85; zz=.235*math.cos(t); f=.010*sum(g*math.sin(k*a+p+t*2) for k,p,g in w)/3*(1+2*(t>2.3)); r=max(.03,r+f*math.sin(t)) if i<m else .05; V.append((r*math.sin(a),-r*math.cos(a)*.95,zz-(.05*(t/math.pi)**6)))
    s=netz('sack',V,[(i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n) for i in range(m) for j in range(n)],leinen); mod(s,'SUBSURF',levels=1,render_levels=2); s.location=kz; s.scale=(1,1,1.08)
    fa=glatt('faden',(.035,.022,.014),.7); lo=glatt('loch',(.004,.003,.003),1); gl=leucht('glut',(1.,.36,.06),5)
    T=[s]
    for x in (-1,1):
        e=dreh('loch',[(.001,-.012),(.052,-.004),(.050,.008),(.001,.004)],lo,14,.18,3+x); e.rotation_euler=(math.radians(84),0,math.radians(x*22)); e.location=kz+V3((x*.080,-.190,.035)); e.scale=(1,1.25,1); T.append(e); g=dreh('glut',[(.001,-.02),(.017,0),(.001,.02)],gl,10); g.location=kz+V3((x*.078,-.200,.030)); T.append(g)
    P=[(x_*.125,-.198+.55*x_*x_*.10,-.088+.03*math.cos(x_*3)) for x_ in [i/6-1 for i in range(13)]]; T.append(rohr('mund',[kz+V3(p) for p in P],.010,fa,2))
    for i in range(1,12,1): p=V3(P[i]); T.append(rohr('stich',[kz+p+V3((R.uniform(-.008,.008),-.006,.032)),kz+p+V3((0,-.012,0)),kz+p+V3((R.uniform(-.008,.008),-.004,-.032))],.0065,fa,2))
    for i in range(5): z=.10+.025*i; T.append(rohr('naht',[kz+V3((.02,-.185+.03*i,z)),kz+V3((.055,-.18+.03*i,z+.01))],.006,fa,2))
    for t in T: A.haenge(t,'kopf')
    M.rock('strick',foto('rough_linen',.2,ton=(.6,.45,.28),hell=.7),b.z+.05,b.z+.0,0,1.05,reihen=4,falten=.004,dick=.035,knochen=('hals','brust'))
    M.rock('mantel',foto('rough_linen',.4,ton=(.16,.23,.26),hell=.75,sat=.1,relief=.4),b.z-.30,h.z-.62,.42,1.16,reihen=30,falten=.09,schlitz=.07,fetzen=7,flare=.55,knochen=('brust','bauch','becken')); M.rock('guertel',foto('rough_linen',.2,ton=(.6,.45,.28),hell=.7),h.z+.17,h.z+.12,0,1.3,reihen=4,falten=.005,dick=.035)
    # Hut: breite, durchhängende Krempe, Spitze geknickt
    fz=foto('rough_linen',.5,ton=(.30,.20,.12),hell=.65,sat=.1,relief=.4); H=dreh('hut',[(.37,-.02),(.38,-.012),(.28,.02),(.205,.03),(.195,.06),(.18,.16),(.12,.32),(.06,.46),(.02,.55),(.001,.56)],fz,48,.05,6)
    for v in H.data.vertices:
        c=v.co; r=math.hypot(c.x,c.y); a=math.atan2(c.y,c.x)
        if r>.21: c.z-=(r-.2)*(.30*(c.y>-.05)+.0+.35*math.sin(a*2+.6)+.15*math.sin(a*5))
        c.y+=.20*weich(c.z,.15,.55)**1.4; c.x+=.12*weich(c.z,.2,.55)**1.4; c.z-=.10*weich(c.z,.35,.56)
    mod(H,'SOLIDIFY',thickness=.012); mod(H,'SUBSURF',levels=1,render_levels=1); H.location=kz+V3((0,.015,.095)); H.rotation_euler=(math.radians(-20),math.radians(7),0); A.haenge(H,'kopf'); 
    # Sichel
    me=stahl(.55,.9); U=[]; n=16
    for i in range(n+1): a=math.radians(-50+235*i/n); U.append((.30*math.cos(a)-.19,.30*math.sin(a)+.55))
    for i in range(n,-1,-1): a=math.radians(-50+235*i/n); d=.075*(1-i/n)**.5*min(1,(i+2)/4); U.append(((.30-d)*math.cos(a)-.19,(.30-d)*math.sin(a)+.55))
    m_=len(U)//2; V=[(0,y,z) for y,z in U]; kl=netz('sichel',V,[(i,i+1,2*m_-2-i,2*m_-1-i) for i in range(m_-1)],me,False); mod(kl,'SOLIDIFY',thickness=.018,offset=0); gr=dreh('griff',[(.001,-.14),(.032,-.14),(.026,0),(.03,.2),(.018,.42),(.001,.42)],foto('dark_wood',.3,hell=.7),12); in_hand(M,'R',[kl,gr])
    A.o.rotation_euler=(0,0,math.radians(-54)); return A
from mathutils import noise
def steh(): return {'pfahl':(0,0,0),'becken':(0,0,-4),'brust':(6,0,0),'hals':(6,4,0),'kopf':(2,8,6),'arm.R':(-46,30,0),'elle.R':(-46,0,0),'hand.R':(0,0,0),'arm.L':(-14,-58,0),'elle.L':(-6,0,20),'hand.L':(0,0,0),'schenkel.L':(-8,-4,0),'schenkel.R':(6,4,0),**FREI}
def haltung(z,u,f):
    Z=steh()
    if z=='r':   # schwankt am Pfahl wie im Wind, alles Lose kommt später
        s=welle(u); a=welle(u,2,.1); H=H_(Z,{'pfahl':(1.5*a,4.5*s,3*s),'becken':(1.2*a,2*welle(u,1,-.05),0),'brust':(-1.5*a,2*welle(u,1,-.08),4*s),'hals':(4*welle(u,2,-.1),4*welle(u,1,-.14),0),'kopf':(5*welle(u,2,-.16),9*welle(u,1,-.2),10*welle(u,1,-.12)),'arm.L':(7*welle(u,2,-.12),8*welle(u,1,-.12),0),'elle.L':(12*welle(u,1,-.2),0,10*welle(u,2,-.22)),'hand.L':(16*welle(u,1,-.28),0,0),'arm.R':(5*welle(u,1,-.1),3*s,0),'elle.R':(-6*welle(u,1,-.17),0,0),'hand.R':(7*welle(u,1,-.24),0,0),'schenkel.L':(12*welle(u,1,-.18),5*a,0),'schenkel.R':(12*welle(u,1,-.24),5*a,0)})
    elif z=='a':   # drückt sich ab, springt mit dem Pfahl voran und mäht quer
        duck=H_(Z,{'pfahl':(-10,0,0,0,.05,-.05),'becken':(6,0,20),'bauch':(8,0,8),'brust':(6,0,20),'kopf':(-6,0,-34),'arm.R':(30,42,-20),'elle.R':(18,0,-20),'arm.L':(-30,20,0)}); flug=H_(Z,{'pfahl':(-16,0,0,0,-.05,.46),'becken':(6,0,24),'brust':(-6,0,26),'kopf':(6,0,-44),'arm.R':(-24,52,-34),'elle.R':(20,0,0),'arm.L':(-60,0,0),'schenkel.L':(30,0,0),'schenkel.R':(40,0,0)}); hieb=H_(Z,{'pfahl':(22,0,0,0,-.12,.0),'becken':(12,0,-20),'bauch':(10,0,-10),'brust':(12,0,-26),'kopf':(-24,0,44),'arm.R':(-30,-10,40),'elle.R':(30,0,0),'hand.R':(40,0,0),'arm.L':(60,-10,0),'schenkel.L':(-46,0,0),'schenkel.R':(-40,0,0)})
        H=rechts(Z,lage(u,[(0,Z),(.24,duck),(.31,duck),(.47,flug),(.6,hieb),(.70,H_(hieb,{'pfahl':(4,0,0),'schenkel.L':(30,0,0),'schenkel.R':(26,0,0),'brust':(6,0,0)})),(.84,H_(Z,{'pfahl':(-7,0,0),'schenkel.L':(12,0,0),'kopf':(-8,0,0)})),(1,Z)]))
    elif z=='t': H=lage(u,[(0,H_(Z,{'pfahl':(-20,6,30,0,0,0),'brust':(-12,0,14),'hals':(-16,0,0),'kopf':(-24,16,30),'arm.L':(-50,-20,0),'arm.R':(-20,30,0),'schenkel.L':(-50,0,0),'schenkel.R':(-40,0,0)})),(.3,H_(Z,{'pfahl':(11,-4,-8),'brust':(8,0,0),'kopf':(22,-14,-10),'arm.L':(26,0,0),'schenkel.L':(26,0,0),'schenkel.R':(20,0,0)})),(.58,H_(Z,{'pfahl':(-5,2,3),'kopf':(-9,6,0),'arm.L':(-10,0,0),'schenkel.L':(-9,0,0)})),(.8,H_(Z,{'pfahl':(2,0,0),'kopf':(4,-2,0)})),(1,Z)])
    else:   # der Pfahl kippt, alles klatscht lose hinterher
        kipp=H_(Z,{'pfahl':(-34,-10,20,0,.10,.02),'brust':(16,0,0),'kopf':(34,0,0),'arm.L':(-40,20,0),'arm.R':(-60,0,0),'schenkel.L':(-20,0,0),'schenkel.R':(-24,0,0)}); lieg=H_(Z,{'pfahl':(-86,0,34,0,.30,.10),'becken':(0,14,0),'brust':(-8,0,0),'hals':(-6,0,0),'kopf':(-6,20,20),'arm.R':(30,42,0),'elle.R':(40,0,0),'arm.L':(-2,-26,0),'elle.L':(0,0,-20),'schenkel.L':(4,-20,0),'schenkel.R':(-8,16,0)})
        H=lage(u,[(0,H_(Z,{'kopf':(-20,0,20)})),(.29,kipp),(.5,lieg),(.59,H_(lieg,{'pfahl':(5,0,0,0,0,.02),'kopf':(16,0,0),'arm.L':(-26,0,0),'arm.R':(-20,0,0),'schenkel.L':(-20,0,0)})),(.70,lieg),(1,H_(lieg,{'kopf':(0,8,6)}))])
    A.stelle(H,f)
