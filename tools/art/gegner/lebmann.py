"""Lebkuchenmann (Foto des Auftraggebers): ein Mann aus rissigem Lebkuchen im Lendentuch, Kopf und ein Bein sind Tuschezeichnung. Drischt mit einer abgebrochenen Zuckerstange zu und bricht im Sitzen zusammen."""
from ding import *
RAHMEN=(760,470,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]
def baue():
    global A,K_
    A,o,K=figur('lebmann',3.15,{**BEINE,**HAENDE},relief=.6,boden=True); A.o.rotation_euler=(0,0,math.radians(-28))
    K_=Ding(A,karte('stange',1.4,tinte=False,dick=.06,rau=.5),{'R':(-.26,0),'L':(-.54,0)},name='stange',hand=.06); return A
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(3,0,0),'kopf':(-6,0,-4),'arm.L':(-8,-10,0),'arm.R':(-24,12,0),'elle.L':(-20,0,0),'elle.R':(-24,0,0),'stange':(-.84,-.42,1.12,236,0,0),'griff.R':(1,),'griff.L':(0,),**fuesse()}
STAND={'becken':(6,6,-6,.08,.02,-.11),'bauch':(8,-4,-2),'brust':(12,-6,-8),'hals':(8,0,0),'kopf':(-20,12,-6),'arm.L':(-14,-18,0),'elle.L':(-44,0,0),'hand.L':(24,0,0),'stange':(-.02,0,.02,4,0,0),'z_fuss.R':(0,0,-12,-.10,-.20,0),'z_fuss.L':(0,0,14,.12,.16,0)}   # steht schief auf dem brüchigen Bein, eine Schulter hängt, die Stange schleift
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # jede Bewegung knirscht: Er schiebt das Gewicht vom kranken Bein weg und sackt zurück
        a=welle(u,2); s=welle(u); H=H_(R,lebt(u,1.1),{'becken':(0,1.4*s,1.2*s,.04*s,0,-.012*a),'brust':(-1.6*a,1*welle(u,1,-.1),1.6*welle(u,1,-.1)),'kopf':(2*welle(u,2,-.12),3*welle(u,1,-.2),6*welle(u,1,-.2)),'arm.L':(-3*welle(u,1,-.2),0,0),'elle.L':(-6*welle(u,1,-.26),0,0),'hand.L':(6*welle(u,2,-.3),0,0),'stange':(.02*welle(u,1,-.1),0,.01*a,3*welle(u,1,-.22),0,0)})
    elif z=='h':   # befühlt das gezeichnete Bein, dann den Sprung im eigenen Kopf
        bein=lambda k:H_(R,{'becken':(8,-4,4,-.03,.05,-.06),'bauch':(10,0,4),'brust':(10,2,6),'kopf':(24,-6,10),'arm.L':(-18+4*k,6,0),'elle.L':(30,0,0),'hand.L':(-10,0,0),'stange':(0,-.05,-.04,0,0,0)}); kopf=lambda k:H_(R,{'becken':(-4,0,2,0,.02,.04),'brust':(-8,4,4),'kopf':(12,-20+4*k,8),'arm.L':(-84,38,0),'elle.L':(-56+6*k,0,0)})
        H=lage(u,[(0,R),(.20,bein(0)),(.28,bein(1)),(.36,bein(-1)),(.54,kopf(0)),(.62,kopf(1)),(.70,kopf(-1)),(1,R)])
    elif z=='a':
        hol=H_(Z,{'becken':(-6,0,-4,.08,.14,-.10),'bauch':(-6,0,-2),'brust':(-11,0,-4),'kopf':(6,0,8),'arm.L':(-110,20,0),'arm.R':(-110,0,0),'elle.L':(-50,0,0),'elle.R':(-50,0,0),'stange':(.82,.0,1.62,-192,0,0),'griff.L':(1,),'z_fuss.L':(4,0,0,.03,.18,.01)})
        hieb=H_(Z,{'becken':(22,0,-2,-.12,-.42,-.34),'bauch':(16,0,0),'brust':(16,0,2),'kopf':(-16,0,0),'arm.L':(-60,20,0),'arm.R':(-60,0,0),'elle.L':(-10,0,0),'elle.R':(-10,0,0),'stange':(.06,-.40,.56,-30,0,0),'griff.L':(1,),'z_fuss.R':(0,0,0,0,-.48,0),'z_fuss.L':(16,0,0,.05,.34,.06)})
        H=lage(u,[(0,R),(.18,H_(Z,{'becken':(4,0,4,0,0,-.08),'brust':(4,0,4),'stange':(.20,-.10,.60,-70,0,0),'griff.L':(.8,),'arm.L':(-60,20,0),'elle.L':(-50,0,0)})),(.41,hol),(.49,H_(hol,{'brust':(-4,0,0),'stange':(.03,.03,.0,-8,0,0)})),(.555,H_(hol,{'becken':(14,0,2,-.10,-.28,-.12),'bauch':(8,0,0),'brust':(16,0,2),'stange':(-.86,-.44,-.16,86,0,0),'z_fuss.R':(0,0,0,0,-.24,.06)})),(.6,hieb),(.71,H_(hieb,{'becken':(3,0,0,0,0,-.04),'brust':(3,0,0),'stange':(.02,0,-.06,10,0,0)})),(.86,H_(Z,{'becken':(10,0,-2,0,-.10,-.12),'brust':(8,0,0),'stange':(.02,-.04,.12,-10,0,0),'griff.L':(.5,),'arm.L':(-36,10,0)})),(1,R)])
    elif z=='t':   # prallt zurück, eine Hand an den Rissen in der Brust
        H=lage(u,[(0,H_(Z,{'becken':(-10,2,8,.08,.20,-.06),'bauch':(-8,0,4),'brust':(-13,3,9),'kopf':(-22,10,10),'arm.L':(-50,18,14),'elle.L':(-88,0,0),'stange':(-.04,0,.24,-52,0,0),'z_fuss.R':(-14,0,0,0,-.14,.22)})),(.42,H_(Z,{'becken':(5,0,0,0,.03,-.10),'brust':(8,0,-2),'kopf':(8,-4,0),'arm.L':(-34,10,8),'elle.L':(-60,0,0),'stange':(.02,0,0,8,0,0)})),(1,R)])
    else:   # das gezeichnete Bein gibt nach, er sitzt mit gestreckten Beinen da, die Hände im Schoß
        wank=H_(Z,{'becken':(-9,4,4,.06,.18,-.14),'brust':(-7,0,6),'kopf':(-14,6,8),'arm.L':(-40,-16,0),'stange':(-.04,0,.10,-14,0,0)})
        sitz=H_(Z,{'becken':(-4,0,-14,.10,.42,-1.20),'bauch':(14,0,0),'brust':(16,0,0),'hals':(12,0,0),'kopf':(22,6,4),'arm.R':(2,-16,0),'arm.L':(-34,10,0),'elle.L':(-20,0,0),'elle.R':(-6,0,0),'griff.R':(-1,),'griff.L':(-1,),'stange':(.98,-.50,-1.02,-62,0,0),'stange.frei':(1,),'schenkel.L':(-80,0,0),'schenkel.R':(-80,0,0),'bein.L':(10,0,0),'bein.R':(10,0,0),'z_fuss.L':(-70,0,14,.12,-1.0,-.08),'z_fuss.R':(-70,0,-16,-.24,-1.08,-.08)})
        H=lage(u,[(0,H_(Z,{'brust':(-5,0,4)})),(.18,wank),(.46,sitz),(.55,H_(sitz,{'becken':(2,0,0,0,0,.06),'brust':(6,0,0),'kopf':(8,0,0)})),(.70,sitz),(1,H_(sitz,{'kopf':(6,2,0)}))])
    H=frei(H); A.stelle(H,f); K_.stelle(H,f)
