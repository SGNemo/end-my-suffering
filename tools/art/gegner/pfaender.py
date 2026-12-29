"""Pfänder (Foto des Auftraggebers): Gerichtsvollzieher im Ledermantel, behängt mit fremden Sachen, Hut, Gesicht und Schulter sind Tuschezeichnung. Schlägt mit dem Eisenhaken zu; Reihe `s`: Er hakt dem Helden den Schild ab. Sinkt auf ein Knie und bleibt so."""
from ding import *
RAHMEN=(760,450,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16),('s',14)]
def baue():
    global A,K_
    A,o,K=figur('pfaender',3.1,{**BEINE,**HAENDE},relief=.6); A.o.rotation_euler=(0,0,math.radians(-28))
    K_=AnHand(A,karte('haken',.95,tinte=False,dick=.035,rau=.5,metall=.35),'R',(-.30,.15),'haken',.6); return A
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(3,0,0),'kopf':(4,0,-4),'arm.L':(-8,-6,0),'arm.R':(-14,8,0),'elle.L':(-16,0,0),'elle.R':(-30,0,0),'haken':(-98,),**fuesse()}
STAND={'becken':(5,5,-6,.06,.02,-.08),'bauch':(3,-3,-2),'brust':(9,-6,-8),'hals':(8,0,0),'kopf':(-16,8,-6),'arm.L':(-14,-18,0),'elle.L':(-44,0,0),'hand.L':(-10,0,0),'haken':(-14,),'z_fuss.R':(0,0,-10,-.08,-.22,0),'z_fuss.L':(0,0,10,.10,.12,0)}   # breit vor der Tür: ein Fuß im Spalt, der Haken lose am Bein, die andere Hand offen zum Zugreifen
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # wippt schwer, der Haken schwingt am Bein, alles, was an ihm hängt, zieht nach
        a=welle(u,2); s=welle(u); H=H_(R,lebt(u),{'becken':(0,1*s,1*s,.03*s,0,-.008*a),'brust':(-1.4*a,.8*welle(u,1,-.1),1.4*welle(u,1,-.1)),'kopf':(1.4*welle(u,2,-.12),1*s,6*welle(u,1,-.2)),'schulter.L':(0,-1.8*welle(u,2,-.08),0),'arm.L':(-3*welle(u,1,-.2),0,0),'elle.L':(-5*welle(u,1,-.26),0,0),'hand.L':(-8*welle(u,2,-.3),0,0),'haken':(7*welle(u,1,-.24),)})
    elif z=='h':   # tippt sich mit dem Haken an die Hutkrempe und schlägt ihn dann in die offene Hand
        hut=lambda k:H_(R,{'becken':(-3,0,2,-.02,.02,.02),'brust':(-7,3,6),'kopf':(6*k,-6,6),'arm.R':(-60,20,0),'elle.R':(-90,0,0),'haken':(150+8*k,)}); hand=lambda k:H_(R,{'becken':(3,0,-3,0,0,-.03),'brust':(5,-2,-6),'kopf':(6,0,-4),'arm.L':(-34,0,0),'elle.L':(-50,0,0),'haken':(96-14*k,)})
        H=lage(u,[(0,R),(.20,hut(0)),(.28,hut(1)),(.36,hut(0)),(.52,hand(-1.6)),(.60,hand(1)),(.68,hand(-1)),(.75,hand(1)),(1,R)])
    elif z=='s':   # greift weit vor, hakt ein und reißt den Schild zu sich
        vor=H_(Z,{'becken':(12,0,2,-.14,-.34,-.18),'bauch':(8,0,4),'brust':(10,0,12),'kopf':(-10,0,-8),'arm.R':(-60,0,0),'elle.R':(-10,0,0),'arm.L':(10,-20,0),'haken':(-88,),'z_fuss.R':(0,0,0,-.05,-.40,0),'z_fuss.L':(12,0,0,.02,.22,.04)})
        zug=H_(Z,{'becken':(-9,0,-12,.10,.16,-.10),'bauch':(-6,0,-6),'brust':(-10,0,-16),'kopf':(6,0,14),'arm.R':(-40,20,0),'elle.R':(-90,0,0),'arm.L':(-60,-6,0),'elle.L':(-50,0,0),'haken':(-70,),'z_fuss.R':(-8,0,0,-.05,-.24,.03),'z_fuss.L':(0,0,0,.06,.20,0)})
        H=lage(u,[(0,R),(.14,H_(Z,{'becken':(-4,0,-6,.04,.05,-.05),'brust':(-6,0,-8),'haken':(20,)})),(.34,vor),(.44,H_(vor,{'haken':(14,)})),(.58,zug),(.74,H_(zug,{'becken':(3,0,2),'haken':(4,)})),(1,R)])
    elif z=='a':
        hol=H_(Z,{'becken':(-6,0,-14,.06,.12,-.08),'bauch':(-6,0,-8),'brust':(-10,0,-18),'kopf':(6,0,20),'arm.R':(-100,40,0),'elle.R':(-60,0,0),'arm.L':(-50,-10,0),'elle.L':(-20,0,0),'haken':(150,),'z_fuss.L':(4,0,0,.02,.14,.01)})
        hieb=H_(Z,{'becken':(20,0,4,-.12,-.40,-.30),'bauch':(12,0,6),'brust':(14,0,14),'kopf':(-14,0,-8),'arm.R':(-50,0,0),'elle.R':(-8,0,0),'arm.L':(36,-24,0),'elle.L':(-20,0,0),'haken':(-68+360,),'z_fuss.R':(0,0,0,0,-.44,0),'z_fuss.L':(16,0,0,.03,.30,.06)})
        H=lage(u,[(0,R),(.40,hol),(.48,H_(hol,{'brust':(-4,0,-3),'haken':(-8,)})),(.55,H_(hol,{'becken':(12,0,10,-.08,-.26,-.10),'brust':(12,0,18),'haken':(70,)})),(.6,hieb),(.70,H_(hieb,{'becken':(3,0,3,0,0,-.04),'haken':(24,)})),(.84,H_(Z,{'becken':(8,0,0,0,-.12,-.10),'brust':(8,0,2),'haken':(366,)})),(1,H_(R,{'haken':(360,)}))])
    elif z=='t':   # die Hand fährt an den Hut
        H=lage(u,[(0,H_(Z,{'becken':(-8,2,8,.05,.14,-.05),'bauch':(-6,0,4),'brust':(-11,2,9),'kopf':(14,6,8),'arm.L':(-118,-8,0),'elle.L':(-86,0,0),'haken':(-24,),'z_fuss.R':(-10,0,0,0,-.06,.12)})),(.42,H_(Z,{'becken':(4,0,0,0,.03,-.07),'brust':(6,0,-2),'kopf':(10,0,0),'arm.L':(-90,-4,0),'elle.L':(-80,0,0),'haken':(8,)})),(1,R)])
    else:   # ein Knie gibt nach, die gezeichnete Hand stützt sich auf den Boden, der Haken fällt
        wank=H_(Z,{'becken':(-8,2,4,.03,.12,-.08),'brust':(-9,0,4),'kopf':(-10,0,6),'arm.L':(-40,-24,0),'haken':(-20,)})
        knie=H_(Z,{'becken':(20,0,-14,.06,.06,-.98),'bauch':(16,0,-2),'brust':(18,0,-4),'hals':(12,0,0),'kopf':(20,0,4),'arm.L':(-50,-8,0),'elle.L':(-6,0,0),'arm.R':(-20,8,0),'elle.R':(-40,0,0),'haken':(96,),'haken.liegt':(-.95,-.62,.10,1),'z_fuss.L':(74,0,0,.06,.62,.16),'z_fuss.R':(0,0,-10,-.16,-.42,0)})
        H=lage(u,[(0,H_(Z,{'brust':(-5,0,4)})),(.18,wank),(.46,knie),(.56,H_(knie,{'becken':(3,0,0,0,0,-.04),'brust':(5,0,0),'kopf':(6,0,0)})),(.72,knie),(1,knie)])
    H=frei(H); A.stelle(H,f); K_.stelle(H,f)
