"""Topfdeckelratte: echte Ratte (Poly Haven street_rat, CC0) mit eigenem Skelett und Fell, verbeulter Deckel als Helm."""
from basis import *
ZU=ZU+[('h',16)]   # h: zweite Ruhe, lässt sich auf alle viere nieder und schnüffelt (`gegnerbild.ts` wechselt ab)
RAHMEN=(290,270,60); F=.031   # Modell in Millimetern gemessen
K={'becken':((0,20,19),(0,10,21),None),'bauch':((0,10,21),(0,0,21),'becken'),'brust':((0,0,21),(0,-10,19),'bauch'),'hals':((0,-10,19),(0,-19,18),'brust'),'kopf':((0,-19,18),(0,-39,12),'hals'),'kiefer':((0,-24,11),(0,-35,9),'kopf'),
 'ohr.L':((5.5,-18,23),(7.5,-17,30),'kopf'),'ohr.R':((-5.5,-18,23),(-7.5,-17,30),'kopf'),
 's1':((0,25,15),(0,37,9.5),'becken'),'s2':((0,37,9.5),(0,52,6),'s1'),'s3':((0,52,6),(0,70,3),'s2'),'s4':((0,70,3),(0,88,1.5),'s3'),'s5':((0,88,1.5),(0,107,1),'s4')}
for n,x in (('L',1),('R',-1)): K.update({'schenkel.'+n:((9*x,19,18),(12*x,9,11),'becken'),'bein.'+n:((12*x,9,11),(10*x,19,5),'schenkel.'+n),'fuss.'+n:((10*x,19,5),(9*x,10,1),'bein.'+n),'arm.'+n:((8*x,-12,14),(9*x,-6,9),'brust'),'elle.'+n:((9*x,-6,9),(8*x,-14,4),'arm.'+n),'hand.'+n:((8*x,-14,4),(8*x,-22,1),'elle.'+n)})
IKE={'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R'),'elle.L':(2,'hand.L'),'elle.R':(2,'hand.R')}
def tier(dunkel=1.):
    o=lade('street_rat')[0]
    for g in list(o.vertex_groups):
        if g.name.startswith('DEF-'): o.vertex_groups.remove(g)
    for q in o.particle_systems:
        t=q.settings
        if q.name=='Fur': t.rendered_child_count=int(36*FELL); t.radius_scale*=2.2/FELL**.5; t.roughness_2=.0012; t.clump_factor=.35
    a=Skelett('ratte',K,IKE,.001); a.binde(o,{'becken':12,'bauch':12,'brust':11,'hals':9,'kopf':8,'kiefer':3,'ohr':3.5,'schenkel':7,'bein':3.2,'fuss':2.6,'arm':5,'elle':2.6,'hand':2.4,'s1':5,'s2':3,'s3':2.5,'s4':2,'s5':2}); a.o.scale=(1000*F,)*3; return a,o
def helm(a):
    """Topfdeckel aus Blech: Kuppel, Rand, Holzknauf, sitzt schief zwischen den Ohren."""
    b=foto('metal_plate_02',1.6,ton=(1.0,.80,.50),hell=2.2,rau=.62,metall=1,relief=.2); d=dreh('deckel',[(.001,.150),(.10,.146),(.20,.125),(.28,.085),(.325,.035),(.335,.012),(.375,.004),(.385,-.008),(.372,-.014),(.33,-.004),(.30,.02),(.0,.10)],b,56,.022,4)
    kn=dreh('knauf',[(.001,.27),(.045,.265),(.062,.235),(.05,.20),(.026,.185),(.03,.15)],foto('dark_wood',.3,rau=.7),24); kn.parent=d; M=Matrix.Translation(V3((.03,-.028,.0235*1000*F/1000))*1); d.scale=(.80,.80,.92); d.location=V3((0,-.0235,.0262))*1000*F; d.rotation_euler=(math.radians(14),math.radians(-9),0); a.haenge(d,'kopf'); return d
def baue():
    global A
    A,o=tier(); helm(A); A.o.rotation_euler=(0,0,math.radians(-62)); return A
SITZ={'becken':(-54,0,0,0,-3,-6),'bauch':(-10,0,0),'brust':(4,0,0),'hals':(14,0,0),'kopf':(34,0,0),'s1':(56,0,0),'s2':(-6,0,10),'s3':(-4,0,16),'s4':(0,0,18),'s5':(0,0,14),'arm.L':(18,0,8),'arm.R':(10,0,-8),'elle.L':(-34,0,0),'elle.R':(-26,0,0),'hand.L':(30,0,0),'hand.R':(26,0,0),'ik:elle.L':0,'ik:elle.R':0}
def ruhe(u):
    a=welle(u,2); s=welle(u,1); schn=max(0,welle(u,1,-.1))*welle(u,7)
    return plus(SITZ,{'brust':(-1.6*a,0,1.5*s),'bauch':(-1.2*a,0,0),'hals':(-3*s,0,6*welle(u,1,.1)),'kopf':(2.2*a+3.2*schn-4*max(0,s),4*welle(u,1,.3),9*welle(u,1,.16)),'kiefer':(1.5+1.5*schn,0,0),'ohr.L':(0,6*schn,8*s),'ohr.R':(0,-5*schn,-6*welle(u,2,.2)),
     'arm.L':(4*welle(u,2,.2),0,0),'arm.R':(5*welle(u,2,.35),0,0),'hand.L':(9*welle(u,2,.45),0,0),'hand.R':(9*welle(u,2,.6),0,0),'s2':(0,0,6*s),'s3':(0,0,9*welle(u,1,-.12)),'s4':(-3*max(0,s),0,12*welle(u,1,-.24)),'s5':(-5*max(0,s),0,16*welle(u,1,-.36))})
DUCK={'becken':(-6,0,0,0,6,-6),'bauch':(4,0,0),'brust':(6,0,0),'hals':(-8,0,0),'kopf':(-4,0,0),'s1':(8,0,0),'s2':(-10,0,-8),'s3':(-8,0,-14),'s4':(-6,0,-16),'s5':(0,0,-14),'ik:elle.L':1,'ik:elle.R':1,'ohr.L':(-30,0,0),'ohr.R':(-30,0,0)}
FLUG={'becken':(-20,0,0,0,-14,16),'bauch':(-6,0,0),'brust':(2,0,0),'hals':(-4,0,0),'kopf':(4,0,0),'kiefer':(20,0,0),'schenkel.L':(62,0,0),'schenkel.R':(48,0,0),'bein.L':(-50,0,0),'bein.R':(-38,0,0),'fuss.L':(70,0,0),'fuss.R':(60,0,0),'arm.L':(-52,0,10),'arm.R':(-40,0,-10),'elle.L':(-24,0,0),'elle.R':(-30,0,0),'hand.L':(-20,0,0),'hand.R':(-10,0,0),'s1':(16,0,0),'s2':(10,0,4),'s3':(8,0,6),'s4':(6,0,6),'ik:elle.L':0,'ik:elle.R':0,'ik:bein.L':0,'ik:bein.R':0}
BISS=plus(FLUG,{'becken':(24,0,0,0,-3,-2),'hals':(14,0,0),'kopf':(20,0,-10),'kiefer':(-12,0,0),'arm.L':(20,0,0),'arm.R':(26,0,0),'s1':(-34,0,0),'s2':(-22,0,0),'s3':(-20,0,0),'s4':(-14,0,0)})
VIER={'becken':(-4,0,0,0,2,-5),'bauch':(3,0,0),'brust':(5,0,0),'hals':(0,0,0),'kopf':(4,0,0),'s1':(4,0,0),'s2':(-4,0,8),'s3':(-3,0,14),'s4':(0,0,16),'s5':(0,0,12),'ik:elle.L':1,'ik:elle.R':1}
def schnueffelt(u):
    n=welle(u,6)*weich(u,.22,.3)*(1-weich(u,.72,.8)); H=lage(u,[(0,SITZ),(.12,plus(SITZ,{'becken':(18,0,0,0,2,0),'kopf':(-10,0,0)})),(.27,VIER),(.42,plus(VIER,{'hals':(0,0,16),'kopf':(3,0,18),'s1':(0,0,-8)})),(.55,plus(VIER,{'hals':(0,0,2),'kopf':(2,0,-4)})),(.68,plus(VIER,{'hals':(-14,0,-14),'kopf':(-22,0,-16),'s1':(0,0,8)})),(.78,VIER),(.9,plus(SITZ,{'becken':(14,0,0,0,2,0),'kopf':(-6,0,0)})),(1,SITZ)])
    return plus(H,{'kopf':(3*n,0,0),'kiefer':(2+2*n,0,0),'ohr.L':(0,6*n,0),'ohr.R':(0,-5*n,0),'s4':(0,0,10*welle(u,2)),'s5':(0,0,14*welle(u,2,-.12))})
def haltung(z,u,f):
    if z=='r': H=ruhe(u)
    elif z=='h': H=schnueffelt(u)
    elif z=='a': H=lage(u,[(0,SITZ),(.2,DUCK),(.27,DUCK),(.47,FLUG),(.6,BISS),(.7,plus(BISS,{'kopf':(-4,14,26)})),(.8,plus(BISS,{'kopf':(0,-12,-18)})),(1,SITZ)])
    elif z=='t': H=lage(u,[(0,plus(SITZ,{'becken':(-22,0,10,0,4,2),'hals':(-18,0,0),'kopf':(-26,10,24),'kiefer':(20,0,0),'arm.L':(-40,0,20),'arm.R':(-50,0,-20),'s1':(20,0,0)})),(.45,plus(SITZ,{'becken':(8,0,4,0,0,-2),'hals':(8,0,0),'kopf':(12,0,8),'kiefer':(6,0,0),'arm.L':(20,0,0)})),(1,SITZ)])
    else:
        AUF=plus(FLUG,{'becken':(-46,-30,20,0,16,20),'kopf':(-34,0,20),'arm.L':(-20,0,20),'arm.R':(-30,0,0)}); LIEG={'becken':(0,-94,14,0,4,-10),'bauch':(12,0,0),'brust':(8,0,0),'hals':(14,0,0),'kopf':(6,8,0),'kiefer':(9,0,0),'schenkel.L':(26,0,0),'schenkel.R':(52,0,0),'bein.L':(-14,0,0),'bein.R':(-34,0,0),'fuss.L':(40,0,0),'fuss.R':(30,0,0),'arm.L':(-30,0,0),'arm.R':(4,0,0),'elle.L':(-20,0,0),'elle.R':(10,0,0),'s1':(6,0,16),'s2':(0,0,12),'s3':(0,0,10),'s4':(0,0,-14),'s5':(0,0,-20),'ik:elle.L':0,'ik:elle.R':0,'ik:bein.L':0,'ik:bein.R':0}
        H=lage(u,[(0,plus(SITZ,{'kopf':(-20,0,14),'ik:bein.L':0,'ik:bein.R':0})),(.25,AUF),(.5,plus(LIEG,{'becken':(0,10,0,0,0,-1),'kopf':(12,0,0),'arm.L':(-14,0,0),'schenkel.R':(-18,0,0)})),(.68,plus(LIEG,{'becken':(0,-7,0,0,0,2),'kopf':(-8,0,0),'schenkel.R':(14,0,0)})),(.85,LIEG),(1,plus(LIEG,{'schenkel.L':(-4,0,0),'kopf':(3,0,0)}))])
    A.stelle(H,f)
