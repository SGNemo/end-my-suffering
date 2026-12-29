"""Hungriger Riese (Foto des Auftraggebers): barfüßiger Kerl im Sackleinen, der Schlagarm und die ausgerissene Wurzel darin sind Tuschezeichnung. Hebt die Wurzel über den Kopf und drischt sie neben sich in den Boden. Fällt der Länge nach auf den Bauch."""
from ding import *
RAHMEN=(1060,650,115); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]
def baue():
    global A,K_
    A,o,K=figur('riese',4.4,{**BEINE,**HAENDE},relief=.6,boden=True); A.o.rotation_euler=(0,0,math.radians(-28))
    K_=AnHand(A,karte('wurzel',2.0,dick=.09),'R',(-.70,.0),'wurzel',.6); return A
def steh(): return {'becken':(0,0,0,0,0,-.04),'brust':(4,0,0),'kopf':(2,0,-4),'arm.L':(-8,-8,0),'arm.R':(-14,10,0),'elle.L':(-20,0,0),'elle.R':(-16,0,0),'wurzel':(236,),**fuesse()}
STAND={'becken':(7,5,-6,.08,.02,-.13),'bauch':(8,-3,-2),'brust':(12,-6,-8),'hals':(10,0,0),'kopf':(-26,8,-4),'arm.L':(-10,-16,0),'elle.L':(-36,0,0),'hand.L':(14,0,0),'z_fuss.R':(0,0,-12,-.10,-.26,0),'z_fuss.L':(0,0,12,.12,.16,0)}   # schwer vornüber, der Kopf zwischen den Schultern, die Wurzel schleift am Boden
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # schnauft mit dem ganzen Oberkörper, der leere Bauch zieht ihn nach vorn
        a=welle(u,2); s=welle(u); H=H_(R,lebt(u,1.1),{'becken':(0,.8*s,1*s,.04*s,0,-.012*a),'bauch':(-1.6*a,.6*welle(u,1,-.06),0),'brust':(-2.2*a,.8*welle(u,1,-.1),1.6*welle(u,1,-.1)),'kopf':(2*welle(u,2,-.12),1*s,6*welle(u,1,-.2)),'schulter.L':(0,-2.4*welle(u,2,-.08),0),'schulter.R':(0,2.4*welle(u,2,-.08),0),'arm.L':(-3*welle(u,1,-.2),0,0),'elle.L':(-5*welle(u,1,-.26),0,0),'arm.R':(-2*welle(u,1,-.2),0,0),'wurzel':(4*welle(u,1,-.24),)})
    elif z=='h':   # der Magen knurrt: Er krümmt sich, hält sich den Bauch und wittert dann nach oben
        bauch=lambda k:H_(R,{'becken':(4,0,0,0,.03,-.05),'bauch':(9+2*k,0,0),'brust':(8+2*k,2,4),'kopf':(14,0,4),'arm.L':(-22,30,20),'elle.L':(-66,0,0)}); witter=lambda k:H_(R,{'becken':(-5,0,-3,0,.02,.06),'bauch':(-6,0,0),'brust':(-10,0,-6),'hals':(-8,0,0),'kopf':(-6+2*k,-8,-16+4*k),'wurzel':(-6,)})
        H=lage(u,[(0,R),(.18,bauch(0)),(.26,bauch(1)),(.34,bauch(0)),(.42,bauch(1)),(.60,witter(-1)),(.68,witter(1)),(.76,witter(-1)),(1,R)])
    elif z=='a':
        hol=H_(Z,{'becken':(-7,0,-12,.08,.16,-.12),'bauch':(-8,0,-7),'brust':(-12,-4,-16),'kopf':(6,0,20),'arm.R':(-128,36,0),'elle.R':(-52,0,0),'arm.L':(-58,-14,0),'elle.L':(-24,0,0),'wurzel':(-198,),'z_fuss.L':(4,0,0,.02,.18,.01)})
        hieb=H_(Z,{'becken':(24,0,6,-.16,-.46,-.44),'bauch':(18,0,8),'brust':(20,0,14),'kopf':(-18,0,-8),'arm.R':(-46,6,0),'elle.R':(-8,0,0),'arm.L':(-44,26,16),'elle.L':(-26,0,0),'wurzel':(-20,),'z_fuss.R':(0,0,0,0,-.56,0),'z_fuss.L':(16,0,0,.04,.40,.07)})
        H=lage(u,[(0,R),(.18,H_(Z,{'becken':(4,0,-4,.02,.02,-.10),'brust':(4,0,-8),'arm.R':(-46,24,0),'elle.R':(-40,0,0),'wurzel':(-60,)})),(.40,hol),(.48,H_(hol,{'becken':(-2,0,-2),'brust':(-4,0,-3),'arm.R':(-4,0,0),'wurzel':(-10,)})),(.55,H_(hol,{'becken':(14,0,10,-.10,-.30,-.12),'bauch':(12,0,8),'brust':(14,0,18),'kopf':(-10,0,-14),'arm.R':(8,-10,0),'wurzel':(92,)})),(.6,hieb),(.70,H_(hieb,{'becken':(4,0,2,0,0,-.06),'brust':(4,0,0),'wurzel':(8,)})),(.84,H_(Z,{'becken':(12,0,0,0,-.14,-.16),'bauch':(8,0,0),'brust':(10,0,2),'arm.L':(-20,0,0),'wurzel':(0,)})),(1,R)])
    elif z=='t':   # taumelt zurück, die Hand fährt an die Brust, der Kopf in den Nacken
        H=lage(u,[(0,H_(Z,{'becken':(-9,2,8,.08,.22,-.07),'bauch':(-8,0,4),'brust':(-13,3,9),'kopf':(-18,6,10),'arm.L':(-46,20,14),'elle.L':(-74,0,0),'arm.R':(-16,16,0),'wurzel':(-12,),'z_fuss.R':(-14,0,0,0,-.14,.20)})),(.42,H_(Z,{'becken':(5,0,0,0,.04,-.12),'brust':(8,0,-2),'kopf':(6,0,0),'arm.L':(-30,10,6),'elle.L':(-50,0,0),'wurzel':(4,)})),(1,R)])
    else:   # knickt ein und schlägt der Länge nach hin, die Wurzel liegt vor ihm
        knie=H_(Z,{'becken':(18,0,-6,0,-.04,-1.30),'bauch':(12,0,0),'brust':(14,0,0),'kopf':(-10,0,0),'arm.L':(-70,-10,0),'arm.R':(-70,14,0),'elle.L':(-10,0,0),'elle.R':(-10,0,0),'wurzel':(-24,),'z_fuss.L':(66,0,0,0,.84,.18),'z_fuss.R':(66,0,0,0,.74,.18)})
        lieg=H_(Z,{'becken':(80,0,-60,.18,0,-1.84),'bauch':(2,0,0),'brust':(0,0,0),'hals':(-10,0,0),'kopf':(-16,34,0),'arm.L':(-120,-24,0),'arm.R':(-128,40,0),'elle.L':(20,0,0),'elle.R':(4,0,0),'wurzel':(-54,),'wurzel.liegt':(-2.3,-1.5,.10,1),'z_fuss.L':(84,0,-60,1.64,.84,.16),'z_fuss.R':(84,0,-60,1.60,.42,.16)})
        H=lage(u,[(0,H_(Z,{'brust':(-6,0,4),'kopf':(-10,0,0)})),(.26,knie),(.48,lieg),(.56,H_(lieg,{'becken':(-3,0,0,0,0,.05),'brust':(-5,0,0)})),(.70,lieg),(1,lieg)])
    H=frei(H); A.stelle(H,f); K_.stelle(H,f)
