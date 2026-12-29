"""Wachsmann (Foto des Auftraggebers): Büßer, dessen Arm und Leib aus rotem Siegelwachs sind, Kopf, Schulter und der andere Arm sind Tuschezeichnung. Schlägt mit dem ganzen Wachsarm zu; jeder Treffer macht ihn weicher. Sackt am Ende in sich zusammen wie eine heruntergebrannte Kerze."""
from ding import *
RAHMEN=(760,470,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]
def baue():
    global A,Fa
    A,o,K=figur('wachsmann',3.1,{**BEINE,**HAENDE},relief=.6,rau=.94,ton=(.54,.54,.54)); A.o.rotation_euler=(0,0,math.radians(-28)); return A   # matt und dunkel: Es soll Wachs sein, kein Blut
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(4,0,0),'kopf':(4,0,-4),'arm.L':(-12,-8,0),'arm.R':(-8,8,0),'elle.L':(-26,0,0),'elle.R':(-14,0,0),**fuesse()}
STAND={'becken':(6,8,-6,.08,.02,-.12),'bauch':(8,-3,-2),'brust':(12,8,-8),'hals':(10,0,0),'kopf':(-14,-6,-6),'schulter.R':(0,8,0),'arm.R':(-6,2,0),'arm.L':(-20,-10,0),'elle.L':(-34,0,0),'hand.L':(-14,0,0),'z_fuss.R':(0,0,-10,-.08,-.20,0),'z_fuss.L':(0,0,8,.08,.12,0)}   # der schwere Wachsarm zieht ihn schief zur Seite
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # zäh und langsam, der Wachsarm pendelt weit nach
        a=welle(u,2); s=welle(u); H=H_(R,lebt(u),{'becken':(0,1.6*s,1.4*s,.04*s,0,-.012*a),'bauch':(-1.4*a,.8*welle(u,1,-.08),0),'brust':(-2*a,1.2*welle(u,1,-.12),2*welle(u,1,-.12)),'kopf':(2.4*welle(u,2,-.16),2*s,5*welle(u,1,-.24)),'arm.R':(7*welle(u,1,-.22),2*welle(u,1,-.1),0),'elle.R':(6*welle(u,1,-.32),0,0),'hand.R':(9*welle(u,1,-.40),0,0),'arm.L':(-3*welle(u,1,-.2),0,0),'elle.L':(-6*welle(u,1,-.28),0,0)})
    elif z=='h':   # hebt den Arm vors Gesicht, sieht zu, wie er tropft, und lässt ihn fallen
        hebt=lambda k:H_(R,{'becken':(-3,-4,3,-.03,.02,.02),'brust':(-8,-6,10),'kopf':(12,8,8+4*k),'arm.R':(-54,10,0),'elle.R':(-52-4*k,0,0),'hand.R':(-20+14*k,0,0),'arm.L':(-20,0,0)}); faellt=H_(R,{'becken':(3,5,0,.02,0,-.04),'brust':(6,4,-3),'arm.R':(12,2,0),'kopf':(6,0,-2)})
        H=lage(u,[(0,R),(.26,hebt(0)),(.38,hebt(1)),(.50,hebt(-1)),(.62,faellt),(.72,H_(R,{'arm.R':(-8,0,0)})),(.86,H_(R,{'brust':(-3,-2,2)})),(1,R)])
    elif z=='a':
        hol=H_(Z,{'becken':(-6,0,-18,.08,.14,-.12),'bauch':(-6,0,-10),'brust':(-12,0,-22),'kopf':(4,0,26),'arm.R':(-70,84,0),'elle.R':(-60,0,0),'hand.R':(-10,0,0),'arm.L':(-60,-4,0),'elle.L':(-14,0,0),'z_fuss.L':(4,0,0,.02,.16,.01)})
        hieb=H_(Z,{'becken':(22,0,4,-.14,-.42,-.34),'bauch':(14,0,8),'brust':(16,0,18),'kopf':(-20,0,-8),'arm.R':(-68,0,-34),'elle.R':(4,0,0),'arm.L':(30,-34,0),'elle.L':(-10,0,0),'z_fuss.R':(0,0,0,0,-.46,0),'z_fuss.L':(16,0,0,.03,.32,.06)})
        H=lage(u,[(0,R),(.42,hol),(.49,H_(hol,{'brust':(-4,0,-4),'arm.R':(-6,6,0)})),(.555,H_(hol,{'becken':(14,0,12,-.12,-.30,-.10),'brust':(14,0,26),'arm.R':(0,-30,0),'elle.R':(44,0,0)})),(.6,hieb),(.71,H_(hieb,{'becken':(4,0,4,-.02,-.04,-.06),'brust':(5,0,4),'arm.R':(20,-10,0)})),(.86,H_(Z,{'becken':(10,2,0,0,-.10,-.14),'brust':(12,4,4),'arm.R':(14,0,0)})),(1,R)])
    elif z=='t':   # der Leib gibt nach wie warmes Wachs, der Arm fliegt hoch
        H=lage(u,[(0,H_(Z,{'becken':(-8,4,8,.06,.16,-.08),'bauch':(-14,4,4),'brust':(-14,4,10),'kopf':(-26,8,10),'arm.R':(-40,60,0),'elle.R':(-40,0,0),'arm.L':(-50,-44,0),'elle.L':(-30,0,0),'z_fuss.R':(-10,0,0,0,-.08,.14)})),(.44,H_(Z,{'becken':(8,2,0,.02,.04,-.16),'bauch':(12,0,0),'brust':(12,4,-4),'kopf':(6,0,0),'arm.R':(8,4,0)})),(1,R)])
    else:   # schmilzt: Die Knie geben nach, er sitzt in sich zusammen und stützt sich auf beide Arme
        weich_=H_(Z,{'becken':(4,6,0,.05,.06,-.34),'bauch':(14,4,0),'brust':(16,4,0),'hals':(10,0,0),'kopf':(14,0,0),'arm.R':(-10,0,0),'arm.L':(-10,-6,0),'z_fuss.L':(10,0,0,.04,.12,.03),'z_fuss.R':(6,0,0,-.04,-.06,.02)})
        lieg=H_(Z,{'becken':(22,8,-16,.10,.14,-1.16),'bauch':(20,4,0),'brust':(20,2,0),'hals':(12,0,0),'kopf':(16,0,6),'arm.R':(-54,10,0),'elle.R':(-6,0,0),'arm.L':(-52,-8,0),'elle.L':(-8,0,0),'hand.L':(-30,0,0),'hand.R':(-20,0,0),'z_fuss.L':(76,0,-20,.34,.70,.12),'z_fuss.R':(20,0,-40,-.10,-.36,.02)})
        H=lage(u,[(0,H_(Z,{'brust':(-8,0,4),'kopf':(-10,0,0)})),(.24,weich_),(.52,lieg),(.62,H_(lieg,{'bauch':(4,0,0),'brust':(5,0,0),'kopf':(6,0,0),'becken':(0,0,0,0,0,-.03)})),(1,H_(lieg,{'bauch':(6,0,0),'brust':(8,0,0),'kopf':(10,0,0),'becken':(0,0,0,0,0,-.05)}))])
    A.stelle(frei(H),f)
