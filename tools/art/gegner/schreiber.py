"""Schreiber (Foto des Auftraggebers): barfüßiger Kanzlist mit einem Packen Akten auf dem Rücken, Arme, Hände und Mantelschöße sind Tuschezeichnung, statt Fingern hat er Federkiele. Schreibt in die Luft, was ihn trifft; sticht mit den Kielen zu und fällt unter seinen Akten aufs Gesicht."""
from ding import *
RAHMEN=(760,440,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]
def baue():
    global A,K_
    A,o,K=figur('schreiber',2.7,{**BEINE,**HAENDE},relief=.6); A.o.rotation_euler=(0,0,math.radians(-28))
    K_=AnHand(A,karte('kiele',.46,dick=.012),'R',KIEL,'kiele',.80,vor=.02,mit=True); return A
KIEL=(-.09,.15)   # dort wachsen die Kiele aus der Hand
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(4,0,0),'kopf':(4,0,-4),'arm.L':(-14,-6,0),'arm.R':(-24,8,0),'elle.L':(-40,0,0),'elle.R':(-56,0,0),'kiele':(0,),**fuesse()}
STAND={'becken':(10,5,-6,.06,.04,-.14),'bauch':(10,-2,-2),'brust':(16,-5,-6),'hals':(14,0,0),'kopf':(-34,8,-8),'arm.R':(-16,14,0),'elle.R':(-30,0,0),'hand.R':(20,0,0),'arm.L':(-12,-14,0),'elle.L':(-34,0,0),'hand.L':(14,0,0),'kiele':(-2,),'z_fuss.R':(0,0,-8,-.05,-.22,0),'z_fuss.L':(0,0,8,.06,.14,0)}   # krumm unter der Last, der Hals vorgereckt, beide Hände wie über einem Pult
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # kritzelt unablässig in die Luft, die Last auf dem Rücken wiegt nach
        a=welle(u,2); s=welle(u); k=lambda p:.5+.5*welle(u,1,p); H=H_(R,lebt(u),{'becken':(0,1.2*s,1*s,.03*s,0,-.01*a),'bauch':(-1.2*a,0,0),'brust':(-1.6*a,1*welle(u,1,-.1),1.4*welle(u,1,-.1)),'kopf':(2*welle(u,2,-.12),2*s,7*welle(u,1,-.2)),'arm.R':(2*welle(u,4),3*welle(u,2,.1),0),'elle.R':(3*welle(u,4,.12)-4*k(0),0,0),'hand.R':(9*welle(u,4,.2),0,0),'kiele':(8*welle(u,4,.2),),'arm.L':(-3*welle(u,1,-.2),0,0),'elle.L':(-5*welle(u,1,-.26),0,0),'hand.L':(6*welle(u,2,-.3),0,0)})
    elif z=='h':   # hält sich die Kiele dicht vors Auge, prüft sie und streicht einen großen Strich durch
        auge=lambda k:H_(R,{'becken':(-2,0,2,0,0,.02),'brust':(-6,0,4),'kopf':(16,-6,6+5*k),'arm.R':(-52,4,0),'elle.R':(-64,0,0),'hand.R':(10*k,0,0),'kiele':(8*k,)}); strich=H_(R,{'becken':(5,0,-4,-.04,-.06,-.03),'brust':(6,0,-10),'kopf':(4,0,-6),'arm.R':(-26,34,0),'elle.R':(14,0,0),'kiele':(-7,)}); zurueck=H_(R,{'brust':(-4,0,10),'kopf':(0,0,8),'arm.R':(-40,-16,0),'elle.R':(-30,0,0),'kiele':(6,)})
        H=lage(u,[(0,R),(.20,auge(0)),(.30,auge(1)),(.40,auge(-1)),(.54,zurueck),(.64,strich),(.72,H_(strich,{'arm.R':(4,-3,0)})),(1,R)])
    elif z=='a':
        hol=H_(Z,{'becken':(-4,0,-14,.06,.12,-.12),'bauch':(-4,0,-8),'brust':(-2,0,-18),'kopf':(-8,0,18),'arm.R':(-58,26,0),'elle.R':(-66,0,0),'hand.R':(50,0,0),'kiele':(8,),'arm.L':(-46,-6,0),'elle.L':(-24,0,0),'z_fuss.L':(4,0,0,.02,.16,.01)})
        hieb=H_(Z,{'becken':(18,0,4,-.12,-.42,-.26),'bauch':(12,0,8),'brust':(12,0,18),'kopf':(-22,0,-10),'arm.R':(-88,0,-34),'elle.R':(36,0,0),'hand.R':(0,0,0),'kiele':(-5,),'arm.L':(34,-30,0),'elle.L':(0,0,0),'z_fuss.R':(0,0,0,0,-.46,0),'z_fuss.L':(16,0,0,.03,.32,.06)})
        H=lage(u,[(0,R),(.40,hol),(.48,H_(hol,{'brust':(-4,0,-4),'arm.R':(-6,4,0),'kiele':(2,)})),(.55,H_(hol,{'becken':(12,0,12,-.10,-.28,-.08),'brust':(10,0,24),'arm.R':(10,-24,0),'elle.R':(50,0,0),'kiele':(-8,)})),(.6,hieb),(.70,H_(hieb,{'becken':(3,0,3,-.02,-.04,-.03),'arm.R':(14,-10,0),'kiele':(3,)})),(1,R)])
    elif z=='t':   # fährt zurück, beide Hände hoch, der Kopf im Nacken
        H=lage(u,[(0,H_(Z,{'becken':(-10,2,8,.06,.18,-.05),'bauch':(-10,0,4),'brust':(-14,2,9),'kopf':(-24,6,10),'arm.R':(-66,30,0),'elle.R':(-30,0,0),'kiele':(-14,),'arm.L':(-60,-16,0),'elle.L':(-30,0,0),'z_fuss.R':(-14,0,0,0,-.10,.20)})),(.42,H_(Z,{'becken':(8,0,0,0,.04,-.10),'bauch':(8,0,0),'brust':(10,0,-2),'kopf':(-6,0,0)})),(1,R)])
    else:   # stolpert, die Last drückt ihn aufs Gesicht
        knie=H_(Z,{'becken':(20,0,-6,0,-.06,-.82),'bauch':(12,0,0),'brust':(14,0,0),'kopf':(-10,0,0),'arm.L':(-70,-10,0),'arm.R':(-76,10,0),'elle.L':(-10,0,0),'elle.R':(-8,0,0),'z_fuss.L':(66,0,0,0,.52,.12),'z_fuss.R':(66,0,0,0,.44,.12)})
        lieg=H_(Z,{'becken':(82,0,-60,.12,.0,-1.14),'bauch':(4,0,0),'brust':(2,0,0),'hals':(-6,0,0),'kopf':(-8,40,0),'arm.L':(-116,-24,0),'arm.R':(-96,30,0),'elle.L':(20,0,0),'elle.R':(30,0,0),'kiele':(4,),'z_fuss.L':(84,0,-60,1.02,.52,.10),'z_fuss.R':(84,0,-60,1.0,.26,.10)})
        H=lage(u,[(0,H_(Z,{'brust':(-6,0,4),'kopf':(-10,0,0)})),(.24,knie),(.46,lieg),(.54,H_(lieg,{'becken':(-3,0,0,0,0,.04),'brust':(-5,0,0)})),(.68,lieg),(1,lieg)])
    H=frei(H); A.stelle(H,f); K_.stelle(H,f)
