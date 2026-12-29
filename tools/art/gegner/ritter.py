"""Hohler Ritter (Foto des Auftraggebers): leere Rüstung, Helm, Halsberge und Brustplatte sind Tuschezeichnung, darin ist niemand. Führt die Hellebarde mit beiden Händen von oben über die Schulter. Setzt sich zuletzt einfach hin, der Helm sinkt auf die Brust."""
from ding import *
RAHMEN=(980,500,90); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]
def baue():
    global A,K_
    A,o,K=figur('ritter',3.4,{**BEINE,**HAENDE},relief=.6,boden=True); A.o.rotation_euler=(0,0,math.radians(-28))
    K_=Ding(A,karte('hellebarde',3.2,tinte=False,dick=.03,rau=.55,metall=.25),{'R':(.12,-.02),'L':(-.70,-.02)},name='speer',hand=.05); return A
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(2,0,0),'kopf':(-10,0,-4),'arm.L':(-8,-8,0),'arm.R':(-30,12,0),'elle.L':(-18,0,0),'elle.R':(-40,0,0),'speer':(-.63,-.34,1.68,86,180,0),'griff.R':(1,),'griff.L':(0,),**fuesse()}
STAND={'becken':(2,5,-8,.07,.02,-.06),'bauch':(2,-3,-2),'brust':(3,-6,-8),'hals':(4,0,0),'kopf':(6,10,-10),'arm.L':(-6,-18,0),'elle.L':(-30,0,0),'hand.L':(16,0,0),'speer':(-.04,.0,.0,7,0,0),'z_fuss.R':(0,0,-14,-.10,-.20,0),'z_fuss.L':(0,0,12,.10,.12,0)}   # auf die Hellebarde gelehnt, das Gewicht auf einem Bein, der leere Helm hängt schief
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # niemand atmet darin: Das Blech wiegt sich nur, der Helm rutscht jedes Mal ein Stück nach
        a=welle(u,2); s=welle(u); H=H_(R,lebt(u,.9),{'becken':(0,1.2*s,1.2*s,.03*s,0,0),'brust':(0,1.4*welle(u,1,-.1),1.6*welle(u,1,-.1)),'kopf':(3*welle(u,2,-.2),4*welle(u,1,-.24),6*welle(u,1,-.2)),'arm.L':(-3*welle(u,1,-.2),0,0),'elle.L':(-5*welle(u,1,-.26),0,0),'speer':(.02*welle(u,1,-.1),0,0,1.6*welle(u,1,-.16),0,0)})
    elif z=='h':   # der Helm kippt nach hinten, die leere Hand rückt ihn zurecht, dann stößt er den Schaft auf
        auf=H_(R,{'becken':(-3,0,3,0,.03,.02),'brust':(-6,2,6),'kopf':(-34,-4,10)}); rueck=lambda k:H_(R,{'becken':(-1,0,3,0,.02,.01),'brust':(-3,4,8),'kopf':(-14+14*k,-6,8),'arm.L':(-104,8,0),'elle.L':(-78,0,0)}); stoss=lambda k:H_(R,{'brust':(-3*k,3,4),'kopf':(-6,-8,4),'speer':(0,0,.13*k,-3,0,0)})
        H=lage(u,[(0,R),(.14,auf),(.30,rueck(0)),(.40,rueck(1)),(.56,stoss(1)),(.62,stoss(-.1)),(.72,stoss(0)),(1,R)])
    elif z=='a':
        hol=H_(Z,{'becken':(-5,0,-6,.08,.16,-.12),'bauch':(-6,0,-4),'brust':(-10,0,-8),'kopf':(6,0,10),'arm.L':(-110,20,0),'arm.R':(-110,0,0),'elle.L':(-40,0,0),'elle.R':(-40,0,0),'speer':(.46,-.24,1.14,44,0,0),'griff.L':(1,),'z_fuss.L':(4,0,0,.04,.20,.01),'z_fuss.R':(0,0,0,-.04,-.10,0)})
        hieb=H_(Z,{'becken':(18,0,-4,-.12,-.40,-.32),'bauch':(12,0,-2),'brust':(14,0,-2),'kopf':(-14,0,2),'arm.L':(-60,10,0),'arm.R':(-60,0,0),'elle.L':(-14,0,0),'elle.R':(-14,0,0),'speer':(-.10,-.34,.74,-76,0,0),'griff.L':(1,),'z_fuss.R':(0,0,0,-.02,-.50,0),'z_fuss.L':(16,0,0,.05,.36,.06)})
        H=lage(u,[(0,R),(.20,H_(Z,{'becken':(3,0,4,.02,.02,-.08),'brust':(2,0,6),'speer':(.14,-.10,.44,8,0,0),'griff.L':(1,),'arm.L':(-60,10,0),'elle.L':(-50,0,0)})),(.41,hol),(.49,H_(hol,{'brust':(-4,0,0),'speer':(.04,.02,.02,8,0,0)})),(.555,H_(hol,{'becken':(12,0,0,-.10,-.26,-.10),'brust':(14,0,2),'speer':(-.45,-.16,-.02,-62,0,0),'z_fuss.R':(0,0,0,0,-.24,.06)})),(.6,hieb),(.71,H_(hieb,{'becken':(3,0,0,0,0,-.04),'speer':(.02,0,-.06,-6,0,0)})),(.86,H_(Z,{'becken':(8,0,-2,0,-.12,-.10),'brust':(6,0,0),'speer':(.14,-.04,.40,-24,0,0),'griff.L':(.6,),'arm.L':(-36,0,0)})),(1,R)])
    elif z=='t':   # es scheppert: Der Helm fliegt in den Nacken, der freie Arm rudert
        H=lage(u,[(0,H_(Z,{'becken':(-9,2,8,.07,.18,-.05),'bauch':(-6,0,4),'brust':(-13,3,9),'kopf':(-34,8,12),'arm.L':(-60,-34,0),'elle.L':(-24,0,0),'speer':(-.06,0,.10,-12,0,0),'z_fuss.R':(-14,0,0,0,-.18,.24)})),(.42,H_(Z,{'becken':(4,0,0,0,.03,-.08),'brust':(6,0,-2),'kopf':(16,-6,-4),'speer':(.02,0,0,5,0,0)})),(1,R)])
    else:   # die Beine geben nach, er sitzt mit gestreckten Beinen da, der Helm fällt auf die Brust, die Hellebarde kippt um
        wank=H_(Z,{'becken':(-10,2,4,.05,.18,-.12),'brust':(-8,0,6),'kopf':(-18,0,8),'arm.L':(-40,-20,0),'speer':(-.06,0,.06,-8,0,0)})
        sitz=H_(Z,{'becken':(-6,0,-14,.10,.46,-1.36),'bauch':(8,0,0),'brust':(10,0,0),'hals':(10,0,0),'kopf':(24,8,4),'arm.R':(16,2,0),'arm.L':(-6,-10,0),'elle.L':(-20,0,0),'elle.R':(16,0,0),'hand.L':(-20,0,0),'griff.R':(-1,),'griff.L':(-1,),'speer':(.16,-.90,-1.50,-80,0,0),'speer.frei':(1,),'schenkel.L':(-84,0,0),'schenkel.R':(-84,0,0),'bein.L':(10,0,0),'bein.R':(10,0,0),'z_fuss.L':(-74,0,12,.10,-1.18,-.12),'z_fuss.R':(-74,0,-14,-.22,-1.24,-.12)})
        H=lage(u,[(0,H_(Z,{'brust':(-5,0,4)})),(.18,wank),(.46,sitz),(.55,H_(sitz,{'becken':(2,0,0,0,0,.06),'brust':(6,0,0),'kopf':(10,0,0)})),(.70,sitz),(1,H_(sitz,{'kopf':(5,3,2)}))])
    H=frei(H); A.stelle(H,f); K_.stelle(H,f)
