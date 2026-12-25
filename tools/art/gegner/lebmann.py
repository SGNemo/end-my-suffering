"""Lebkuchenmann: dicker, angebrannter Teig mit Rissen, aus denen Marmelade quillt, Resten von Zuckerguss, abgebissenem Kopf, aufgerissenem Maul und einer spitz gelutschten Zuckerstange."""
from form import *
RAHMEN=(330,262,65); D=.115
K={'becken':((0,0,.74),(0,0,.94),None),'brust':((0,0,.94),(0,0,1.22),'becken'),'kopf':((0,0,1.24),(0,0,1.72),'brust')}
for q,x in (('.L',1),('.R',-1)): K.update({'arm'+q:((.18*x,0,1.10),(.42*x,0,1.08),'brust'),'elle'+q:((.42*x,0,1.08),(.64*x,0,1.06),'arm'+q),'schenkel'+q:((.11*x,0,.72),(.18*x,0,.40),'becken'),'bein'+q:((.18*x,0,.40),(.25*x,0,.10),'schenkel'+q),'fuss'+q:((.25*x,0,.10),(.25*x,-.12,.06),'bein'+q)})
RISS=[([(-.02,1.20),(.03,1.10),(-.03,1.03),(.05,.95),(.02,.86),(.09,.78)],.017),([(.05,.95),(.13,.97),(.19,.93)],.012),([(-.03,1.03),(-.12,1.06),(-.17,1.01)],.012),([(.10,1.74),(.07,1.66),(.12,1.61),(.09,1.57)],.012),([(.33,1.17),(.36,1.08),(.32,1.01),(.35,.96)],.014),([(-.23,.50),(-.17,.44),(-.20,.37),(-.12,.33)],.014)]
MAUL=[(-.150,1.415),(-.10,1.375),(-.04,1.388),(.02,1.360),(.08,1.385),(.15,1.440)]
def zug(q,P,r):
    """Abstand zu einem gezackten Strich auf der Vorderseite, für Risse und Maul."""
    d=np.full(q.shape[:-1],9.)
    for i,(a,b) in enumerate(zip(P,P[1:])): d=np.minimum(d,kapsel(q,(a[0],0,a[1]),(b[0],0,b[1]),r))
    return d
def flach(p,loch=True):
    q=p.copy(); q[...,1]=0; f=eins(.05,kugel(q,(0,0,1.50),(.225,.3,.25)),kapsel(q,(0,0,.82),(0,0,1.08),.185,.205),*[kapsel(q,(.14*x,0,1.10),(.60*x,0,1.06),.115,.098) for x in (1,-1)],*[kapsel(q,(.11*x,0,.70),(.26*x,0,.15),.125,.110) for x in (1,-1)])
    for c,r in (((.25,0,1.68),.10),((.17,0,1.76),.075),((.28,0,1.58),.05),((-.235,0,.93),.075),((-.25,0,.85),.05),((.73,0,1.10),.055),((-.36,0,.20),.05),((.10,0,.14),.045)): f=np.maximum(f,-kugel(q,c,r))   # abgebissen und abgebröckelt
    return f
def rund(d,y,r): return np.minimum(np.maximum(d+r,y+r),0)+np.sqrt(np.maximum(d+r,0)**2+np.maximum(y+r,0)**2)-r
def f(p):
    q=p.copy(); q[...,1]=0; d=rund(flach(p),np.abs(p[...,1])-D,.06); vorn=p[...,1]+D-.075
    for P,r in RISS: d=np.maximum(d,-np.maximum(zug(q,P,r),vorn))
    d=np.maximum(d,-np.maximum(zug(q,MAUL,.034),vorn))
    for x in (-.088,.092): d=np.maximum(d,-kugel(p,(x,-D-.005,1.525),(.064,.10,.050)))
    x,z=p[...,0],p[...,2]; return d+.006*np.sin(x*31+2*np.sin(z*13))*np.sin(z*27+p[...,1]*20)
def innen(p): return rund(flach(p)+.045,np.abs(p[...,1])-D+.045,.05)
def baue():
    global A
    te=stoff_teig('teig',(.13,.055,.022),(.030,.012,.006),.9,11,1.1,.015,.045); gu=glatt('guss',(.30,.26,.19),.8,sss=.02,mantel=0,beule=.25,korn=12); ma=glatt('marmelade',(.095,.004,.005),.22,sss=.03,mantel=.5,beule=.5,korn=16)
    o=koerper('koerper',f,(-.85,-.2,-.05),(.85,.2,1.86),.0165,te); i_=koerper('mark',innen,(-.85,-.2,-.05),(.85,.2,1.86),.03,ma); A=Skelett('leb',K,{'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R')})
    R={'becken':.22,'brust':.24,'kopf':.28,'arm':.13,'elle':.13,'schenkel':.15,'bein':.14,'fuss':.13}
    for w in (o,i_): A.binde(w,R,None,8,5); t=bpy.data.textures.new('w','CLOUDS'); t.noise_scale=.22; mod(w,'DISPLACE',texture=t,strength=.05,mid_level=.5)
    t=bpy.data.textures.new('w2','CLOUDS'); t.noise_scale=.045; mod(o,'DISPLACE',texture=t,strength=.022,mid_level=.5)
    y=-D-.004; r_=random.Random(4)
    def spritz(P,d=.020,m=gu,y=y):
        w=rohr('guss',[(x+r_.uniform(-.006,.006),y,z) for x,z in P],[d*r_.uniform(.7,1.2) for _ in P],m,3); w=zu_netz(w); A.binde(w,R,None,0,5)
    def zick(a,b,n,h):
        a,b=V3((a[0],0,a[1])),V3((b[0],0,b[1])); d=(b-a); q=V3((-d.z,0,d.x)).normalized(); return [((a+d*i/n+q*h*(1 if i%2 else -1)).x,(a+d*i/n+q*h*(1 if i%2 else -1)).z) for i in range(n+1)]
    # Zuckerguss nur noch in Resten
    spritz(zick((.52,.98),(.52,1.15),5,.022)); spritz(zick((-.50,.98),(-.50,1.08),3,.022)); spritz(zick((-.34,.17),(-.18,.14),4,.022)); spritz(zick((.15,.15),(.30,.18),4,.022)); spritz(zick((-.17,1.64),(-.01,1.68),5,.016),.013)
    for x in (-.088,.092): v=1 if x>0 else -1; spritz([(x-.055*v,1.560),(x,1.582),(x+.058*v,1.618)],.014)
    # Zähne: Splitter von hartem Zucker; Marmelade läuft aus Maul und Riss
    zu=glatt('zahn',(.50,.42,.30),.3,sss=.02); L_=[V3((a,0,b)) for a,b in MAUL]
    for i in range(17):
        u=(i+.5)/17*(len(L_)-1); j=min(int(u),len(L_)-2); c=L_[j].lerp(L_[j+1],u-j); s=1 if i%2 else -1; g=r_.uniform(.034,.058); P=[V3((c.x,-D+.022,c.z+s*.044)),V3((c.x+r_.uniform(-.006,.006),-D+.004,c.z+s*.018)),V3((c.x+r_.uniform(-.012,.012),-D-.006,c.z+s*(.044-g)))]; A.haenge(rohr('zahn',P,[.013,.011,.0015],zu,2),'kopf')
    for x,z,l in ((-.09,1.36,.085),(.03,1.335,.13),(.10,1.37,.05),(.03,.99,.09),(.05,.86,.15),(.33,1.0,.05)): spritz([(x,z),(x+.004,z-l*.5),(x-.003,z-l)],.010,ma,y+.004)
    sch=glatt('auge',(.004,.003,.003),.5); gl=leucht('blick',(1.,.30,.07),3.2); rot=glatt('drops',(.10,.008,.010),.6,sss=.02,mantel=.05)
    for x in (-.088,.092):
        e=dreh('auge',[(.001,-.03),(.056,-.016),(.060,.01),(.001,.02)],sch,16); e.rotation_euler=(math.pi/2,0,0); e.location=(x,-D+.075,1.525); A.haenge(e,'kopf'); e=dreh('glut',[(.001,-.010),(.013,0),(.001,.010)],gl,12); e.rotation_euler=(math.pi/2,0,0); e.location=(x*.94,-D+.040,1.520); A.haenge(e,'kopf')
    for z,kn,x in ((1.13,'brust',-.09),(.79,'becken',-.02)): e=dreh('knopf',[(.001,-.035),(.043,-.024),(.052,0),(.036,.020),(.001,.024)],rot,20); e.rotation_euler=(math.pi/2,.1,0); e.location=(x,y,z); A.haenge(e,kn)
    st=dreh('stange',[(.001,-.24),(.030,-.23),(.036,-.2),(.036,.55),(.026,.72),(.001,.98)],gestreift('stange',(.30,.25,.18),(.13,.012,.012),2.4),20,.06,3); ausrichten([st],V3((-.62,-.11,1.05)),(0,-1,.0)); A.haenge(st,'elle.R'); gr=rohr('klebt',[(-.69,-.10,1.02),(-.65,-.16,1.06),(-.57,-.16,1.08),(-.54,-.10,1.04)],.026,gu,3); A.haenge(gr,'elle.R')
    A.o.rotation_euler=(0,0,math.radians(-42)); return A
Z={'becken':(0,0,-4,0,0,-.05),'brust':(9,0,0),'kopf':(2,0,4),'arm.R':(0,18,34),'elle.R':(-70,0,10),'arm.L':(0,-34,-20),'elle.L':(0,-22,-20),'z_fuss.L':(0,0,0,.02,-.05,0),'z_fuss.R':(0,0,0,-.02,.05,0)}
def haltung(z,u,f):
    if z=='r':   # wippt von einem Bein aufs andere, der Kopf bröselt nach
        s=welle(u); a=welle(u,2,.1); k=abs(s); H=H_(Z,{'becken':(0,7*s,3*s,.07*s,0,-.015*k),'brust':(-1.5*a,-6*welle(u,1,-.05),0),'kopf':(3*a,-9*welle(u,1,-.12),8*s),'arm.L':(0,8*welle(u,1,-.1),0),'elle.L':(0,10*welle(u,1,-.2),0),'arm.R':(0,-5*welle(u,1,-.1),0),'elle.R':(8*welle(u,2,-.16),0,0),'z_fuss.L':(0,-10*max(0,-s),0,0,0,.05*max(0,-s)),'z_fuss.R':(0,10*max(0,s),0,0,0,.05*max(0,s))})
    elif z=='a':
        hol=H_(Z,{'becken':(0,0,44,0,.08,-.10),'brust':(-8,0,24),'kopf':(0,0,-50),'arm.R':(0,10,-24),'elle.R':(30,0,-10)}); stich=H_(Z,{'becken':(14,0,-34,0,-.20,-.10),'brust':(12,0,-24),'kopf':(-10,0,46),'arm.R':(0,-14,-26),'elle.R':(58,0,0),'arm.L':(0,-20,40),'z_fuss.L':(0,0,0,0,-.28,0),'z_fuss.R':(20,0,0,0,.12,.06)})
        H=rechts(Z,lage(u,[(0,Z),(.36,hol),(.46,H_(hol,{'becken':(0,0,4,0,.02,-.02)})),(.6,stich),(.72,H_(stich,{'becken':(3,0,0,0,.02,-.02)})),(1,Z)]))
    elif z=='t': H=lage(u,[(0,H_(Z,{'becken':(-18,-6,16,0,.12,0),'brust':(-14,0,8),'kopf':(-20,14,10),'arm.L':(0,-50,0),'arm.R':(0,40,0)})),(.4,H_(Z,{'becken':(8,4,0,0,.02,-.05),'brust':(8,0,0),'kopf':(12,-8,0),'arm.L':(0,14,0)})),(1,Z)])
    else:   # fällt flach auf den Rücken wie ein Keks vom Blech
        kipp=H_(Z,{'becken':(-46,-6,14,0,.36,-.10),'kopf':(-10,0,0),'arm.L':(0,-60,0),'arm.R':(0,50,0),**FREI,'schenkel.L':(-24,0,0),'schenkel.R':(-8,0,0)}); lieg=H_(Z,{'becken':(-90,0,18,0,.40,-.60),'brust':(-4,0,0),'kopf':(-3,14,6),'arm.R':(0,24,-30),'elle.R':(66,0,0),'arm.L':(0,-26,22),'schenkel.L':(0,-16,0),'schenkel.R':(0,14,0),**FREI})
        H=lage(u,[(0,Z),(.26,kipp),(.5,lieg),(.60,H_(lieg,{'becken':(7,4,0,0,0,.05)})),(.70,lieg),(1,lieg)])
    A.stelle(H,f)
