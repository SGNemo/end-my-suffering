"""Küchenjunge (Foto des Auftraggebers): dünner Bursche in Kittel und Mütze, von Dornen umwachsen, beide Unterarme und die Pfanne sind Tuschezeichnung. Schleift die Pfanne im Schlaf hinter sich her und schwingt sie mit beiden Händen. Kippt rücklings um, die Pfanne auf dem Bauch."""
from ding import *
RAHMEN=(820,440,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]
def baue():
    global A,K_
    A,o,K=figur('kuechenjunge',2.75,{**BEINE,**HAENDE},relief=.6,boden=True); A.o.rotation_euler=(0,0,math.radians(-28))
    K_=Ding(A,karte('pfanne',1.45,dick=.07),{'R':(-.44,-.055),'L':(-.64,-.055)},name='pfanne',hand=.05); return A
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(4,0,0),'kopf':(-4,0,-4),'arm.L':(-26,8,0),'arm.R':(-24,0,0),'elle.L':(-20,0,0),'elle.R':(-20,0,0),'pfanne':(-.36,-.58,.88,250,0,0),'griff.R':(1,),'griff.L':(1,),**fuesse()}
STAND={'becken':(6,6,-6,.06,.03,-.09),'bauch':(8,-3,-2),'brust':(13,-6,-6),'hals':(12,0,0),'kopf':(12,14,-4),'pfanne':(-.03,-.04,-.06,-4,0,0),'z_fuss.R':(0,0,14,-.02,-.12,0),'z_fuss.L':(0,0,-6,.04,.10,0)}   # schläft im Stehen, über die Pfanne gehängt, die Knie zusammen
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # pendelt um die schwere Pfanne, der Kopf nickt tiefer und tiefer
        a=welle(u,2); s=welle(u); H=H_(R,lebt(u,1.1),{'becken':(0,1.6*s,1.4*s,.04*s,0,-.01*a),'brust':(-1.6*a,1.4*welle(u,1,-.1),1*welle(u,1,-.1)),'kopf':(6*welle(u,1,-.2)+2*welle(u,2,-.3),5*welle(u,1,-.24),2*s),'schulter.L':(0,-1.8*welle(u,2,-.08),0),'pfanne':(-.02*welle(u,1,-.1),0,0,2.4*welle(u,1,-.22),0,0)})
    elif z=='h':   # sackt im Schlaf weg, fängt sich und schwenkt etwas in der Pfanne, das längst verbrannt ist
        weg=H_(R,{'becken':(6,4,0,.04,.02,-.14),'bauch':(8,0,0),'brust':(8,4,0),'kopf':(12,6,0),'pfanne':(0,0,.06,6,0,0)}); schwenk=lambda k:H_(R,{'becken':(-4,-3,4,-.03,.05,.04),'brust':(-9,3,6),'kopf':(-8,-14,0),'arm.R':(-20,0,0),'arm.L':(-20,0,0),'pfanne':(-.30-.04*k,-.02,.86+.05*k,-56-9*k,0,0)})
        H=lage(u,[(0,R),(.14,weg),(.30,schwenk(0)),(.38,schwenk(1)),(.45,schwenk(-1)),(.52,schwenk(1)),(.59,schwenk(-1)),(.68,schwenk(0)),(1,R)])
    elif z=='a':   # schleift die Pfanne hinter sich und lässt sich von ihrem Schwung drehen
        hol=H_(Z,{'becken':(4,0,26,.08,.08,-.10),'bauch':(6,-2,14),'brust':(8,-4,24),'kopf':(4,4,-34),'arm.L':(-10,-10,0),'arm.R':(-30,-30,0),'elle.L':(-10,0,0),'elle.R':(-14,0,0),'pfanne':(.96,-.14,.14,62,0,0),'z_fuss.L':(4,0,10,.05,.14,.01)})
        hieb=H_(Z,{'becken':(8,0,-14,-.12,-.36,-.20),'bauch':(4,0,-8),'brust':(4,0,-16),'kopf':(0,0,14),'arm.L':(-76,10,0),'arm.R':(-76,0,0),'elle.L':(-4,0,0),'elle.R':(-4,0,0),'pfanne':(-.52,-.62,.96,-66,0,0),'z_fuss.R':(0,0,0,-.02,-.42,0),'z_fuss.L':(14,0,0,.05,.32,.05)})
        H=lage(u,[(0,R),(.18,H_(Z,{'becken':(4,0,10,.03,.02,-.08),'brust':(6,0,10),'pfanne':(.42,-.12,.04,26,0,0)})),(.40,hol),(.48,H_(hol,{'becken':(0,0,4),'brust':(0,0,5),'pfanne':(.08,.06,.04,8,0,0)})),(.55,H_(Z,{'becken':(8,0,4,-.06,-.22,-.16),'bauch':(6,0,2),'brust':(6,0,0),'kopf':(2,0,0),'pfanne':(.10,-.30,.06,18,0,0),'z_fuss.R':(0,0,0,0,-.30,.04),'z_fuss.L':(8,0,0,.04,.22,.03)})),(.6,hieb),(.70,H_(hieb,{'becken':(-2,0,-10,-.02,0,.02),'brust':(-3,0,-12),'pfanne':(.10,.10,.34,-40,0,0)})),(.84,H_(Z,{'becken':(6,0,-4,0,-.12,-.08),'brust':(8,0,-4),'kopf':(6,0,0),'pfanne':(-.10,-.06,.20,-18,0,0)})),(1,R)])
    elif z=='t':   # reißt die Pfanne vors Gesicht
        H=lage(u,[(0,H_(Z,{'becken':(4,0,6,.06,.14,-.12),'bauch':(8,0,3),'brust':(8,2,6),'kopf':(14,4,6),'arm.L':(-60,10,0),'arm.R':(-60,0,0),'elle.L':(-60,0,0),'elle.R':(-60,0,0),'pfanne':(-.02,-.06,1.46,-164,0,0),'z_fuss.R':(-10,0,0,0,-.10,.14)})),(.42,H_(Z,{'becken':(4,0,0,0,.03,-.10),'brust':(6,0,-2),'kopf':(6,0,0),'arm.L':(-40,6,0),'arm.R':(-40,0,0),'pfanne':(-.10,-.02,.96,-110,0,0)})),(1,R)])
    else:   # kippt stocksteif nach hinten, die Pfanne fällt ihm auf den Bauch
        wank=H_(Z,{'becken':(-14,0,-20,.10,.26,-.08),'brust':(-6,0,0),'kopf':(-10,0,0),'pfanne':(.04,.0,.40,-50,0,0)})
        lieg=H_(Z,{'becken':(-84,0,-62,.10,.10,-1.10),'bauch':(0,0,0),'brust':(-2,0,0),'hals':(4,0,0),'kopf':(4,20,0),'arm.L':(-20,0,0),'arm.R':(-20,0,0),'elle.L':(-30,0,0),'elle.R':(-30,0,0),'griff.R':(0,),'griff.L':(0,),'pfanne':(.30,-.20,-.10,-242,0,0),'pfanne.frei':(1,),'z_fuss.L':(-70,0,-62,-1.0,-.40,.06),'z_fuss.R':(-70,0,-62,-.96,-.70,.06)})
        H=lage(u,[(0,H_(Z,{'brust':(-5,0,4)})),(.20,wank),(.48,lieg),(.56,H_(lieg,{'becken':(3,0,0,0,0,.05),'pfanne':(0,0,.06,6,0,0)})),(.70,lieg),(1,lieg)])
    H=frei(H); A.stelle(H,f); K_.stelle(H,f)
