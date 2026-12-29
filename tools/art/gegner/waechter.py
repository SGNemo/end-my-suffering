"""Nachtwächter (Foto des Auftraggebers): alter Mann in Umhang und Schlapphut, Bart, Laternenarm und Laterne sind Tuschezeichnung, das Glas leuchtet grün. Schläft im Stehen, stößt im Schlaf mit der Hellebarde zu. Setzt sich zuletzt hin und schläft weiter."""
from ding import *
RAHMEN=(960,480,88); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]
def baue():
    global A,K_,L_
    A,o,K=figur('waechter',3.15,{**BEINE,**HAENDE},relief=.6,boden=True); A.o.rotation_euler=(0,0,math.radians(-28))
    K_=Ding(A,karte('hellebardeW',3.0,tinte=False,dick=.03,rau=.6,metall=.2),{'R':(.10,0),'L':(-.72,0)},name='speer',hand=.05)
    L_=AnHand(A,karte('laterne',.36,dick=.05,glut=(.22,1.,.46,1.)),'L',(0,.40),'laterne',.75); return A
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(4,0,0),'kopf':(-6,0,-4),'arm.L':(-26,-12,0),'arm.R':(-30,12,0),'elle.L':(-30,0,0),'elle.R':(-40,0,0),'speer':(-.80,-.34,1.53,86,180,0),'griff.R':(1,),'griff.L':(0,),'laterne':(0,),**fuesse()}
STAND={'becken':(3,6,-6,.07,.02,-.08),'bauch':(6,-3,-2),'brust':(10,-7,-6),'hals':(10,0,0),'kopf':(4,8,-4),'arm.L':(4,-4,0),'elle.L':(-8,0,0),'speer':(-.05,0,0,8,0,0),'z_fuss.R':(0,0,-12,-.08,-.18,0),'z_fuss.L':(0,0,10,.08,.10,0)}   # schläft im Stehen: an die Hellebarde gelehnt, das Kinn auf der Brust, die Laterne hängt am langen Arm
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND); sw=lambda k,p=0.: k*welle(u,1,-.3+p)
    if z=='r':   # atmet tief im Schlaf, der Kopf sinkt weg und ruckt zurück
        a=welle(u,2); s=welle(u); H=H_(R,lebt(u),{'becken':(0,1*s,1*s,.03*s,0,-.008*a),'bauch':(-1*a,0,0),'brust':(-2*a,1*welle(u,1,-.1),1*welle(u,1,-.1)),'kopf':(5*welle(u,1,-.2)+2*welle(u,2,-.3),3*welle(u,1,-.24),0),'arm.L':(-2*welle(u,1,-.2),0,0),'laterne':(sw(6),),'speer':(.02*welle(u,1,-.1),0,0,1.4*welle(u,1,-.16),0,0)})
    elif z=='h':   # schreckt hoch, leuchtet mit der Laterne in die Nacht, das Kinn sinkt wieder
        hoch=lambda k:H_(R,{'becken':(-4,-4,6,-.05,-.03,.05),'bauch':(-6,0,3),'brust':(-10,4,10+8*k),'hals':(-8,0,0),'kopf':(-20,-6,10*k),'arm.L':(-62,-4+10*k,0),'elle.L':(26,0,0),'speer':(.04,0,.02,-6,0,0),'laterne':(8*k,)})
        H=lage(u,[(0,R),(.12,hoch(0)),(.28,hoch(-1)),(.48,hoch(1)),(.58,H_(hoch(.8),{'kopf':(6,0,0)})),(.80,H_(R,{'kopf':(6,2,0),'laterne':(-8,)})),(1,R)])
    elif z=='a':   # holt im Schlaf aus: Die Laterne schwingt voraus, dann sticht die Hellebarde
        hol=H_(Z,{'becken':(-4,0,-14,.08,.16,-.12),'bauch':(-4,0,-6),'brust':(-6,0,-14),'kopf':(4,0,18),'arm.R':(-50,10,0),'elle.R':(-60,0,0),'arm.L':(-70,10,0),'elle.L':(-8,0,0),'speer':(1.02,-.30,.36,-58,0,0),'griff.R':(1,-.16),'laterne':(-26,),'z_fuss.L':(4,0,0,.04,.20,.01)})
        hieb=H_(Z,{'becken':(16,0,8,-.12,-.42,-.26),'bauch':(10,0,8),'brust':(10,0,16),'kopf':(-10,0,-12),'arm.R':(-70,0,0),'elle.R':(-8,0,0),'arm.L':(-20,-6,0),'elle.L':(-40,0,0),'speer':(-.34,-.40,.50,-60,0,0),'griff.L':(1,),'laterne':(24,),'z_fuss.R':(0,0,0,-.02,-.50,0),'z_fuss.L':(16,0,0,.05,.34,.06)})
        H=lage(u,[(0,R),(.18,H_(Z,{'becken':(2,0,-4,.02,.04,-.06),'brust':(2,0,-4),'kopf':(-10,0,4),'arm.L':(-36,0,0),'speer':(.36,-.10,.24,-28,0,0),'laterne':(-14,)})),(.41,hol),(.49,H_(hol,{'brust':(-3,0,-3),'speer':(.08,.02,.02,-2,0,0),'laterne':(8,)})),(.555,H_(hol,{'becken':(10,0,12,-.10,-.26,-.08),'brust':(8,0,18),'speer':(-.62,-.06,.06,0,0,0),'griff.L':(.6,),'arm.L':(30,0,0),'laterne':(20,),'z_fuss.R':(0,0,0,0,-.24,.06)})),(.6,hieb),(.71,H_(hieb,{'becken':(3,0,3,0,0,-.03),'speer':(-.05,0,-.05,3,0,0),'laterne':(-34,)})),(.86,H_(Z,{'becken':(8,0,0,0,-.12,-.10),'brust':(8,0,2),'kopf':(6,0,0),'speer':(-.08,-.06,.20,-24,0,0),'griff.L':(.4,),'laterne':(14,)})),(1,R)])
    elif z=='t':   # reißt die Laterne vors Gesicht
        H=lage(u,[(0,H_(Z,{'becken':(-8,2,8,.06,.16,-.05),'bauch':(-6,0,4),'brust':(-10,2,9),'kopf':(-10,6,8),'arm.L':(-84,22,0),'elle.L':(-52,0,0),'speer':(-.06,0,.06,-8,0,0),'laterne':(22,),'z_fuss.R':(-12,0,0,0,-.14,.18)})),(.42,H_(Z,{'becken':(4,0,0,0,.03,-.08),'brust':(6,0,-2),'kopf':(8,0,0),'arm.L':(-50,14,0),'elle.L':(-50,0,0),'laterne':(-22,),'speer':(.02,0,0,4,0,0)})),(1,R)])
    else:   # rutscht an der Hellebarde herunter, sitzt und schläft weiter, die Laterne steht neben ihm
        wank=H_(Z,{'becken':(-6,2,4,.05,.14,-.16),'brust':(-2,0,6),'kopf':(6,0,8),'speer':(-.02,0,.02,-4,0,0),'laterne':(12,)})
        sitz=H_(Z,{'becken':(-4,0,-14,.10,.42,-1.16),'bauch':(14,0,0),'brust':(10,0,0),'hals':(4,0,0),'kopf':(8,8,4),'arm.R':(-30,8,0),'elle.R':(-60,0,0),'arm.L':(-34,-14,0),'elle.L':(-24,0,0),'griff.R':(1,-.42),'speer':(.34,-.05,.10,-16,0,0),'speer.frei':(1,),'laterne':(0,),'laterne.liegt':(.98,-.55,.42,1),'schenkel.L':(-80,0,0),'schenkel.R':(-80,0,0),'bein.L':(16,0,0),'bein.R':(16,0,0),'z_fuss.L':(-60,0,14,.12,-.92,-.04),'z_fuss.R':(-60,0,-16,-.24,-1.0,-.04)})
        H=lage(u,[(0,H_(Z,{'brust':(-5,0,4)})),(.18,wank),(.46,sitz),(.55,H_(sitz,{'becken':(2,0,0,0,0,.05),'brust':(6,0,0),'kopf':(8,0,0)})),(.70,sitz),(1,H_(sitz,{'kopf':(5,3,0)}))])
    H=frei(H); A.stelle(H,f); K_.stelle(H,f); L_.stelle(H,f)
