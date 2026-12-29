"""Kerzendiener (Foto des Auftraggebers): Diener im Kutschermantel, statt des Kopfs eine heruntergebrannte Kerze, sie und das Wachs auf den Schultern sind Tuschezeichnung, der Docht glimmt. Führt den Stab mit der Glocke. Sinkt auf die Knie, die Kerze neigt sich."""
from ding import *
RAHMEN=(860,500,90); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]
def baue():
    global A,K_
    A,o,K=figur('kerze',3.35,{**BEINE,**HAENDE},relief=.6,boden=True); A.o.rotation_euler=(0,0,math.radians(-28))
    K_=Ding(A,karte('glocke',2.5,tinte=False,dick=.02,rau=.45,metall=.4),{'R':(.24,-.085),'L':(-.42,-.085)},name='stab',hand=.05)
    d=dreh('glut',[(.001,-.05),(.030,-.01),(.020,.03),(.001,.06)],leucht('glut',(1.,.34,.06),9),12); d.location=DOCHT; A.haenge(d,'kopf'); return A
DOCHT=(0,-.11,3.36)   # Spitze des Dochts
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(2,0,0),'kopf':(-20,0,-4),'arm.L':(-8,-8,0),'arm.R':(-30,12,0),'elle.L':(-18,0,0),'elle.R':(-40,0,0),'stab':(-.84,-.32,1.27,92,0,0),'griff.R':(1,),'griff.L':(0,),**fuesse()}
STAND={'becken':(3,5,-6,.06,.02,-.06),'bauch':(3,-4,-2),'brust':(6,-6,-6),'hals':(4,2,0),'kopf':(6,8,-4),'arm.L':(-30,14,10),'elle.L':(-74,0,0),'hand.L':(20,0,0),'stab':(-.03,0,0,-4,0,0),'z_fuss.R':(0,0,-12,-.08,-.16,0),'z_fuss.L':(0,0,10,.08,.10,0)}   # Dienerhaltung, die schon wegschmilzt: eine Hand vor dem Bauch, die Kerze neigt sich
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # die Kerze sinkt langsam zur Seite und richtet sich wieder auf
        a=welle(u,2); s=welle(u); H=H_(R,lebt(u),{'becken':(0,1*s,1*s,.02*s,0,-.006*a),'brust':(-1*a,1.4*welle(u,1,-.1),1.4*welle(u,1,-.1)),'kopf':(3*welle(u,2,-.2),7*welle(u,1,-.24),4*welle(u,1,-.2)),'arm.L':(-2*welle(u,1,-.2),0,0),'hand.L':(6*welle(u,1,-.3),0,0),'stab':(.015*welle(u,1,-.1),0,0,1.8*welle(u,1,-.2),0,0)})
    elif z=='h':   # hebt den Stab und läutet zweimal, dann verbeugt er sich steif
        laeut=lambda k:H_(R,{'becken':(-2,0,2,0,.02,.02),'brust':(-4,2,4),'kopf':(-6,-6+4*k,6),'stab':(-.02,-.02,.24,7*k,0,0)}); beug=H_(R,{'becken':(12,0,0,0,.10,-.02),'bauch':(12,0,0),'brust':(12,0,0),'kopf':(16,0,0),'arm.L':(-10,6,8)})
        H=lage(u,[(0,R),(.16,laeut(0)),(.23,laeut(1)),(.30,laeut(-1)),(.37,laeut(1)),(.44,laeut(-1)),(.62,beug),(.74,H_(beug,{'kopf':(4,2,0)})),(1,R)])
    elif z=='a':
        hol=H_(Z,{'becken':(-5,0,-14,.07,.14,-.09),'bauch':(-5,0,-8),'brust':(-9,-2,-16),'kopf':(4,-4,16),'arm.R':(-100,40,0),'elle.R':(-40,0,0),'arm.L':(-30,-14,0),'elle.L':(-24,0,0),'stab':(.66,.20,1.46,-66,0,0),'griff.R':(0,-.70),'z_fuss.L':(4,0,0,.02,.18,.01)})
        hieb=H_(Z,{'becken':(20,0,0,-.12,-.40,-.30),'bauch':(14,2,2),'brust':(16,4,4),'kopf':(-6,12,-4),'arm.L':(-60,16,0),'arm.R':(-60,0,0),'elle.L':(-14,0,0),'elle.R':(-14,0,0),'stab':(.16,-.36,.86,113,0,0),'griff.L':(1,),'z_fuss.R':(0,0,0,-.02,-.46,0),'z_fuss.L':(16,0,0,.05,.32,.06)})
        H=lage(u,[(0,R),(.18,H_(Z,{'becken':(3,0,-4,.02,.02,-.08),'brust':(3,0,-6),'stab':(.16,-.06,.44,-16,0,0)})),(.41,hol),(.49,H_(hol,{'brust':(-4,0,-3),'kopf':(0,-4,0),'stab':(.04,.02,.02,-6,0,0)})),(.555,H_(hol,{'becken':(12,0,8,-.10,-.26,-.10),'brust':(14,0,14),'stab':(-.70,-.20,.10,90,0,0),'griff.L':(.6,),'arm.L':(-40,30,0),'z_fuss.R':(0,0,0,0,-.24,.06)})),(.6,hieb),(.71,H_(hieb,{'becken':(3,0,0,0,0,-.04),'kopf':(6,4,0),'stab':(.02,0,-.06,8,0,0)})),(.86,H_(Z,{'becken':(8,0,-2,0,-.10,-.10),'brust':(6,0,0),'stab':(.16,-.06,.50,40,0,0),'griff.L':(.5,),'arm.L':(-36,10,0),'elle.L':(-30,0,0)})),(1,R)])
    elif z=='t':   # zuckt weg, die Hand hebt sich schützend vor den Docht
        H=lage(u,[(0,H_(Z,{'becken':(-8,2,8,.06,.16,-.05),'bauch':(-6,2,4),'brust':(-11,4,9),'kopf':(-14,14,10),'arm.L':(-112,16,0),'elle.L':(-60,0,0),'hand.L':(-20,0,0),'stab':(-.06,0,.06,14,0,0),'z_fuss.R':(-14,0,0,0,-.16,.22)})),(.42,H_(Z,{'becken':(4,0,0,0,.03,-.07),'brust':(6,-4,-2),'kopf':(8,-10,0),'arm.L':(-80,14,0),'elle.L':(-66,0,0),'stab':(.02,0,0,-5,0,0)})),(1,R)])
    else:   # sinkt auf die Knie, die Hände in den Schoß, die Kerze neigt sich nach vorn, der Stab liegt am Boden
        wank=H_(Z,{'becken':(-8,2,4,.03,.12,-.08),'brust':(-8,2,4),'kopf':(-8,10,6),'arm.L':(-40,-14,0),'elle.L':(-40,0,0),'stab':(-.02,0,.06,10,0,0)})
        knie=H_(Z,{'becken':(8,0,-10,.10,.12,-1.10),'bauch':(12,0,-2),'brust':(14,2,-4),'hals':(10,2,0),'kopf':(24,16,2),'arm.L':(-22,10,0),'arm.R':(6,-14,0),'elle.L':(-46,0,0),'elle.R':(-10,0,0),'griff.R':(-1,),'griff.L':(-1,),'stab':(.32,-.30,-1.15,91,0,0),'stab.frei':(1,),'z_fuss.L':(74,0,0,.06,.74,.16),'z_fuss.R':(74,0,0,-.04,.64,.16)})
        H=lage(u,[(0,H_(Z,{'brust':(-5,0,4)})),(.18,wank),(.48,knie),(.58,H_(knie,{'becken':(3,0,0,0,0,-.04),'brust':(5,0,0),'kopf':(8,0,0)})),(.72,knie),(1,H_(knie,{'kopf':(6,4,0)}))])
    H=frei(H); A.stelle(H,f); K_.stelle(H,f)
