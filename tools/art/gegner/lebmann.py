"""Lebkuchenmann: dicker, angebrannter Teig mit Rissen, Zuckerguss, abgebissenem Ohr und einer spitz gelutschten Zuckerstange."""
from form import *
RAHMEN=(330,240,65); D=.115
K={'becken':((0,0,.52),(0,0,.72),None),'brust':((0,0,.72),(0,0,1.0),'becken'),'kopf':((0,0,1.02),(0,0,1.5),'brust')}
for q,x in (('.L',1),('.R',-1)): K.update({'arm'+q:((.20*x,0,.88),(.42*x,0,.86),'brust'),'elle'+q:((.42*x,0,.86),(.64*x,0,.84),'arm'+q),'schenkel'+q:((.12*x,0,.50),(.20*x,0,.27),'becken'),'bein'+q:((.20*x,0,.27),(.25*x,0,.10),'schenkel'+q),'fuss'+q:((.25*x,0,.10),(.25*x,-.12,.06),'bein'+q)})
def flach(p):
    q=p.copy(); q[...,1]=0; f=eins(.07,kugel(q,(0,0,1.27),.27),kapsel(q,(0,0,.60),(0,0,.86),.23,.215),*[kapsel(q,(.16*x,0,.87),(.60*x,0,.84),.125,.125) for x in (1,-1)],*[kapsel(q,(.11*x,0,.50),(.24*x,0,.15),.15,.145) for x in (1,-1)]); f=np.maximum(f,-kugel(q,(.30,0,1.45),.11)); f=np.maximum(f,-kugel(q,(.20,0,1.53),.075)); return f
def f(p):
    d=flach(p); y=np.abs(p[...,1])-D; r=.075; return np.minimum(np.maximum(d+r,y+r),0)+np.sqrt(np.maximum(d+r,0)**2+np.maximum(y+r,0)**2)-r
def baue():
    global A
    te=stoff_teig('teig',(.13,.055,.022),(.035,.014,.007),.9,11,1.1,.015,.045); gu=glatt('guss',(.34,.30,.22),.75,sss=.02,mantel=0,beule=.25,korn=12); o=koerper('koerper',f,(-.85,-.2,-.05),(.85,.2,1.62),.028,te); A=Skelett('leb',K,{'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R')})
    R={'becken':.24,'brust':.24,'kopf':.30,'arm':.14,'elle':.14,'schenkel':.16,'bein':.15,'fuss':.13}; A.binde(o,R,None,8,5); mod(o,'SUBSURF',levels=1,render_levels=1); t=bpy.data.textures.new('w','CLOUDS'); t.noise_scale=.22; mod(o,'DISPLACE',texture=t,strength=.05,mid_level=.5); mod(o,'SUBSURF',levels=1,render_levels=1); t=bpy.data.textures.new('w2','CLOUDS'); t.noise_scale=.045; mod(o,'DISPLACE',texture=t,strength=.022,mid_level=.5)
    y=-D-.004; G=[]; r_=random.Random(4)
    def spritz(P,d=.020,kn=None):
        w=rohr('guss',[(x+r_.uniform(-.006,.006),y,z) for x,z in P],[d*r_.uniform(.8,1.2) for _ in P],gu,3); w=zu_netz(w); A.binde(w,R,None,0,5)
    def zick(a,b,n,h):
        a,b=V3((a[0],0,a[1])),V3((b[0],0,b[1])); d=(b-a); q=V3((-d.z,0,d.x)).normalized(); return [((a+d*i/n+q*h*(1 if i%2 else -1)).x,(a+d*i/n+q*h*(1 if i%2 else -1)).z) for i in range(n+1)]
    for x in (1,-1): spritz(zick((.53*x,.74),(.53*x,.96),6,.028)); spritz(zick((.12*x,.13),(.35*x,.17),6,.028))
    spritz([(-.15,1.20),(-.10,1.135),(-.03,1.115),(.05,1.13),(.12,1.17),(.16,1.23)],.017)
    for i in range(5): x=-.11+.055*i; spritz([(x,1.17+.6*x*x),(x+.012,1.09+.8*x*x)],.010)
    spritz(zick((-.20,1.44),(.10,1.51),7,.02),.016)
    sch=glatt('zucker',(.012,.010,.012),.12,mantel=1); rot=glatt('drops',(.16,.010,.012),.5,sss=.02,mantel=.1); gl=leucht('blick',(1.,.32,.08),7)
    for x in (-.095,.095):
        e=dreh('auge',[(.001,-.03),(.045,-.02),(.052,0),(.036,.022),(.001,.032)],sch,20); e.rotation_euler=(math.pi/2,0,0); e.location=(x,y+.004,1.30); A.haenge(e,'kopf'); e=dreh('glut',[(.001,-.012),(.016,0),(.001,.012)],gl,12); e.rotation_euler=(math.pi/2,0,0); e.location=(x+.01,y-.030,1.30); A.haenge(e,'kopf')
        spritz([(x-.05*(1 if x>0 else -1),1.355),(x+.05*(1 if x>0 else -1),1.405)],.015)
    for z,kn in ((.92,'brust'),(.76,'brust'),(.60,'becken')): e=dreh('knopf',[(.001,-.035),(.05,-.024),(.06,0),(.04,.022),(.001,.028)],rot,20); e.rotation_euler=(math.pi/2,0,0); e.location=(0,y,z); A.haenge(e,kn)
    for P in ([(.30,.10,1.05),(.25,.02,.98),(.12,.05,.94)],[(-.24,.06,.42),(-.12,.03,.48)]): pass
    st=dreh('stange',[(.001,-.24),(.030,-.23),(.036,-.2),(.036,.55),(.026,.72),(.001,.92)],gestreift('stange',(.36,.31,.23),(.20,.014,.014),2.4),20); ausrichten([st],V3((-.63,-.11,.84)),(0,-1,.0)); A.haenge(st,'elle.R'); gr=rohr('klebt',[(-.70,-.10,.80),(-.66,-.16,.84),(-.58,-.16,.86),(-.55,-.10,.82)],.03,gu,3); A.haenge(gr,'elle.R')
    A.o.rotation_euler=(0,0,math.radians(-42)); return A
Z={'becken':(0,0,-4,0,0,-.03),'brust':(4,0,0),'kopf':(3,0,4),'arm.R':(0,18,34),'elle.R':(-70,0,10),'arm.L':(0,-34,-20),'elle.L':(0,-22,-20),'z_fuss.L':(0,0,0,.02,-.05,0),'z_fuss.R':(0,0,0,-.02,.05,0)}
def haltung(z,u,f):
    if z=='r':   # wippt von einem Bein aufs andere, der Kopf bröselt nach
        s=welle(u); a=welle(u,2,.1); k=abs(s); H=H_(Z,{'becken':(0,7*s,3*s,.07*s,0,-.015*k),'brust':(-1.5*a,-6*welle(u,1,-.05),0),'kopf':(3*a,-9*welle(u,1,-.12),8*s),'arm.L':(0,8*welle(u,1,-.1),0),'elle.L':(0,10*welle(u,1,-.2),0),'arm.R':(0,-5*welle(u,1,-.1),0),'elle.R':(8*welle(u,2,-.16),0,0),'z_fuss.L':(0,-10*max(0,-s),0,0,0,.05*max(0,-s)),'z_fuss.R':(0,10*max(0,s),0,0,0,.05*max(0,s))})
    elif z=='a':
        hol=H_(Z,{'becken':(0,0,44,0,.08,-.10),'brust':(-8,0,24),'kopf':(0,0,-50),'arm.R':(0,10,-24),'elle.R':(30,0,-10)}); stich=H_(Z,{'becken':(14,0,-34,0,-.20,-.10),'brust':(12,0,-24),'kopf':(-10,0,46),'arm.R':(0,-14,-26),'elle.R':(58,0,0),'arm.L':(0,-20,40),'z_fuss.L':(0,0,0,0,-.28,0),'z_fuss.R':(20,0,0,0,.12,.06)})
        H=rechts(Z,lage(u,[(0,Z),(.36,hol),(.46,H_(hol,{'becken':(0,0,4,0,.02,-.02)})),(.6,stich),(.72,H_(stich,{'becken':(3,0,0,0,.02,-.02)})),(1,Z)]))
    elif z=='t': H=lage(u,[(0,H_(Z,{'becken':(-18,-6,16,0,.12,0),'brust':(-14,0,8),'kopf':(-20,14,10),'arm.L':(0,-50,0),'arm.R':(0,40,0)})),(.4,H_(Z,{'becken':(8,4,0,0,.02,-.05),'brust':(8,0,0),'kopf':(12,-8,0),'arm.L':(0,14,0)})),(1,Z)])
    else:   # fällt flach auf den Rücken wie ein Keks vom Blech
        kipp=H_(Z,{'becken':(-46,-6,14,0,.30,-.02),'kopf':(-10,0,0),'arm.L':(0,-60,0),'arm.R':(0,50,0),**FREI,'schenkel.L':(-24,0,0),'schenkel.R':(-8,0,0)}); lieg=H_(Z,{'becken':(-90,0,18,0,.40,-.38),'brust':(-4,0,0),'kopf':(-3,14,6),'arm.R':(0,24,-30),'elle.R':(66,0,0),'arm.L':(0,-26,22),'schenkel.L':(0,-16,0),'schenkel.R':(0,14,0),**FREI})
        H=lage(u,[(0,Z),(.26,kipp),(.5,lieg),(.60,H_(lieg,{'becken':(7,4,0,0,0,.05)})),(.70,lieg),(1,lieg)])
    A.stelle(H,f)
