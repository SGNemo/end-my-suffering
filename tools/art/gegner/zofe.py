"""Zofe (Foto des Auftraggebers): Dienstmädchen mit Porzellanmaske, Rock und Schürze sind unten Tuschezeichnung. Hält zwei lange Haarnadeln, kreuzt sie vor der Brust und sticht weit ausgestreckt zu. Sinkt auf die Seite."""
from ding import *
RAHMEN=(720,430,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]
def baue():
    global A,N
    A,o,K=figur('zofe',2.7,{**BEINE,**HAENDE},relief=.55); A.o.rotation_euler=(0,0,math.radians(-26)); m=glatt('nadel',(.62,.64,.70),.22,1.); N=[]
    for s in 'RL':   # Nadel mit Knauf: Spitze zeigt bei 0 Grad nach rechts, die Hand fasst sie am Knauf
        q=dreh('nadel_'+s,[(0,-.16),(.034,-.15),(.040,-.115),(.018,-.085),(.017,0),(.014,.35),(.001,.80)],m,10); q.data.transform(Matrix.Rotation(math.radians(90),4,'Y')); N.append(Ding(A,q,{s:(0,0)},name='nadel'+s,hand=.10))
    return A
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(4,0,0),'kopf':(2,0,-6),'arm.L':(-14,4,0),'arm.R':(-18,-4,0),'elle.L':(-34,0,0),'elle.R':(-40,0,0),'hand.L':(-8,0,0),'hand.R':(-8,0,0),'nadelR':(-.62,-.42,1.42,214,0,0),'nadelL':(.26,-.42,1.26,226,0,0),'griff.R':(1,),'griff.L':(1,),**fuesse()}
STAND={'becken':(7,-5,-8,-.03,.02,-.10),'bauch':(4,3,-2),'brust':(8,5,-8),'hals':(4,0,0),'kopf':(-21,-14,0),'nadelR':(-.06,-.04,.10,-10,0,0),'nadelL':(-.04,-.06,.16,-22,0,0),'z_fuss.R':(0,0,-6,-.03,-.20,0),'z_fuss.L':(0,0,6,.04,.12,0)}   # sprungbereit geduckt, der Kopf liegt schief wie bei einer Puppe
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # still wie eine Puppe, nur der Kopf neigt sich ruckweise und die Nadeln zucken
        a=welle(u,2); s=welle(u); n=9*weich((u-.22)/.06)-9*weich((u-.58)/.10); H=H_(R,lebt(u),{'becken':(0,.6*s,.8*s,.02*s,0,-.006*a),'bauch':(-.7*a,0,0),'brust':(-1.4*a,.5*s,1.2*welle(u,1,-.1)),'hals':(0,.4*n,0),'kopf':(.8*a,1.1*n,.5*n),'arm.L':(-1.5*welle(u,1,-.2),0,0),'arm.R':(1.5*welle(u,1,-.2),0,0),'elle.L':(-3*welle(u,1,-.26),0,0),'elle.R':(3*welle(u,1,-.26),0,0),'nadelR':(0,0,.012*a,1.3*n,0,0),'nadelL':(0,0,.012*a,4*welle(u,2,-.3),0,0)})
    elif z=='h':   # wetzt die Nadeln aneinander, dabei kippt der Kopf langsam weg und schnappt zurück
        w=lambda k:H_(R,{'becken':(1,1,4,.02,.02,.02),'brust':(-3,-2,6+3*k),'kopf':(4,-10-6*k,6),'nadelR':(.30+.10*k,-.10,.20,-34+4*k,0,0),'nadelL':(-.20-.12*k,-.12,.34+.05*k,-116-6*k,0,0),'arm.L':(-20,0,0)})
        H=lage(u,[(0,R),(.18,w(-.5)),(.28,w(1)),(.38,w(-.6)),(.48,w(1)),(.60,H_(w(-.2),{'kopf':(2,-14,0)})),(.70,H_(R,{'kopf':(-3,-16,0)})),(.77,H_(R,{'kopf':(-4,18,-6)})),(.90,H_(R,{'kopf':(0,3,0)})),(1,R)])
    elif z=='a':
        hol=H_(Z,{'becken':(6,0,-10,.04,.10,-.14),'bauch':(6,0,-6),'brust':(10,0,-14),'kopf':(-8,0,16),'arm.R':(-34,-22,0),'arm.L':(-44,34,0),'elle.R':(-78,0,34),'elle.L':(-66,0,-40),'nadelR':(.34,-.10,.40,-146,0,0),'nadelL':(-.38,-.02,.50,-100,0,0),'z_fuss.L':(4,0,0,.02,.16,.01)})
        stich=H_(Z,{'becken':(14,0,4,-.16,-.40,-.30),'bauch':(8,0,6),'brust':(8,0,14),'kopf':(-14,0,-14),'arm.R':(-60,-20,0),'elle.R':(30,0,0),'arm.L':(48,-24,0),'elle.L':(20,0,0),'nadelR':(-.52,.24,.62,-30,0,0),'nadelL':(.46,.62,.42,16,0,0),'z_fuss.R':(0,0,0,-.04,-.46,0),'z_fuss.L':(16,0,0,.04,.36,.06)})
        H=lage(u,[(0,R),(.38,hol),(.48,H_(hol,{'becken':(2,0,-2,0,.02,-.03),'brust':(3,0,-3)})),(.6,stich),(.70,H_(stich,{'becken':(3,0,2,-.02,-.05,-.02),'nadelR':(-.05,0,-.02,2,0,0)})),(1,R)])
    elif z=='t':   # reißt die Hand vor die gesprungene Maske
        H=lage(u,[(0,H_(Z,{'becken':(-10,0,8,.06,.14,-.05),'bauch':(-8,0,4),'brust':(-12,2,8),'kopf':(-14,8,14),'arm.L':(-70,20,0),'elle.L':(-76,0,0),'nadelL':(-.18,-.04,1.02,-150,0,0),'nadelR':(-.10,.1,.02,20,0,0),'z_fuss.R':(-12,0,0,0,-.10,.18)})),(.45,H_(Z,{'becken':(4,0,0,0,.03,-.08),'brust':(8,0,-2),'kopf':(10,0,4),'arm.L':(-50,18,0),'elle.L':(-64,0,0),'nadelL':(-.16,-.04,.90,-140,0,0)})),(1,R)])
    else:   # dreht sich halb und sinkt wie ein Kleid ohne Bügel auf die Seite
        wank=H_(Z,{'becken':(-6,-4,10,.05,.10,-.12),'brust':(-8,-4,8),'kopf':(-10,-10,10),'arm.L':(-40,-10,0),'arm.R':(-30,16,0)})
        halb=H_(Z,{'becken':(16,-34,6,-.16,.04,-.60),'bauch':(8,-8,0),'brust':(10,-8,0),'kopf':(6,-14,0),'arm.R':(-50,30,0),'arm.L':(-40,-10,0),'griff.R':(-1,),'griff.L':(-1,),'nadelR':(-.50,-.1,-1.0,-20,0,0),'nadelL':(-.1,-.2,-.9,-40,0,0),'nadelR.frei':(.8,),'nadelL.frei':(.8,),'z_fuss.L':(40,-20,0,.20,.20,.08),'z_fuss.R':(40,-20,0,.16,.10,.08)})
        lieg=H_(Z,{'becken':(24,-80,10,-.30,-.05,-1.20),'bauch':(8,-4,0),'brust':(8,4,0),'hals':(0,4,0),'kopf':(6,8,-10),'arm.R':(-84,20,0),'arm.L':(-60,-6,0),'elle.R':(-10,0,0),'elle.L':(-44,0,0),'griff.R':(-1,),'griff.L':(-1,),'nadelR':(-.74,-.20,-1.38,-32,0,0),'nadelL':(-.60,-.34,-1.22,-62,0,0),'nadelR.frei':(1,),'nadelL.frei':(1,),'z_fuss.L':(50,-80,0,.86,.20,.16),'z_fuss.R':(50,-80,0,.98,.0,.10)})
        H=lage(u,[(0,H_(Z,{'brust':(-5,0,4)})),(.18,wank),(.36,halb),(.52,lieg),(.60,H_(lieg,{'becken':(0,3,0,0,0,.04),'kopf':(0,-5,0)})),(.72,lieg),(1,lieg)])
    H=frei(H); A.stelle(H,f); [n.stelle(H,f) for n in N]
