"""Mundschenk (Foto des Auftraggebers): dicker Hofdiener, Mund und Hals, Krug und Becher sind Tuschezeichnung. Schwingt den Zinnkrug wie eine Keule; Reihe `s`: Er schenkt den anderen ein. Fällt auf den Hosenboden, der Becher rollt weg."""
from ding import *
RAHMEN=(720,430,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16),('s',14)]
def baue():
    global A,K_,B
    A,o,K=figur('mundschenk',2.8,{**BEINE,**HAENDE},relief=.6); A.o.rotation_euler=(0,0,math.radians(-24))
    K_=Ding(A,karte('krug',.36,dick=.05),{'R':(.07,.11)},name='krug',vor=.10); B=Ding(A,karte('becher',.21,dick=.04),{'L':(.05,-.05)},name='becher',vor=.10); return A
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(-2,0,0),'kopf':(4,0,-6),'arm.L':(-20,-6,0),'arm.R':(-24,8,0),'elle.L':(-70,0,0),'elle.R':(-50,0,0),'krug':(-.70,-.58,1.62,4,0,0),'becher':(.14,-.74,1.68,-4,0,0),'griff.R':(1,),'griff.L':(1,),**fuesse()}
STAND={'becken':(-3,5,-6,.07,.02,-.07),'bauch':(-5,-2,-2),'brust':(4,-6,-6),'hals':(4,0,0),'kopf':(-4,10,-8),'krug':(-.04,-.02,-.06,8,0,0),'becher':(.04,-.02,.08,-8,0,0),'z_fuss.R':(0,0,-12,-.06,-.18,0),'z_fuss.L':(0,0,12,.08,.08,0)}   # der Bauch voran, betrunken auf einem Bein, der Kopf schwer
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # der Bauch atmet, er wiegt sich und schwenkt den Becher
        a=welle(u,2); s=welle(u); H=H_(R,lebt(u),{'becken':(0,1.4*s,1.2*s,.035*s,0,-.008*a),'bauch':(-1.4*a,-.6*s,0),'brust':(-1.4*a,.8*welle(u,1,-.1),1.4*welle(u,1,-.1)),'kopf':(1.6*welle(u,2,-.14),2*s,6*welle(u,1,-.2)),'schulter.L':(0,-1.6*welle(u,2,-.08),0),'schulter.R':(0,1.6*welle(u,2,-.08),0),'krug':(.02*welle(u,1,-.12),0,.012*a,3*welle(u,1,-.2),0,0),'becher':(.015*welle(u,2,-.1),0,.015*a,5*welle(u,2,-.2),0,0)})
    elif z=='h':   # nimmt selbst einen Schluck, legt den Kopf in den Nacken und schwankt
        trinkt=lambda k:H_(R,{'becken':(-3*k,-2,2,-.03,.05*k,0),'bauch':(-4*k,0,0),'brust':(-7*k,3,4),'hals':(-6*k,0,0),'kopf':(-14*k,-8,4),'becher':(-.24,.20,.56+.05*k,30+16*k,0,0),'krug':(.02,0,-.04,-4,0,0)})
        H=lage(u,[(0,R),(.20,trinkt(.3)),(.32,trinkt(1)),(.46,trinkt(1.2)),(.58,H_(R,{'brust':(6,-3,-4),'kopf':(10,-4,4),'becher':(.02,0,-.04,-10,0,0)})),(.72,H_(R,{'becken':(3,-6,4,-.08,-.04,0),'brust':(4,5,3),'kopf':(4,-10,6),'krug':(.04,0,.04,-10,0,0)})),(.86,H_(R,{'becken':(0,3,0,.03,0,0),'brust':(0,-3,0),'kopf':(0,5,0)})),(1,R)])
    elif z=='s':   # hebt den Krug und gießt nach links aus
        giess=H_(Z,{'becken':(4,0,-6,-.04,-.06,-.05),'brust':(6,0,-8),'kopf':(6,0,-6),'arm.R':(-40,0,0),'krug':(.44,-.22,.50,-62,0,0),'becher':(.10,-.06,.02,6,0,0)})   # Der Schnabel kippt über den Becher
        H=lage(u,[(0,R),(.22,H_(Z,{'becken':(-3,0,4),'brust':(-6,0,4),'krug':(.20,-.08,.54,-6,0,0)})),(.38,giess),(.52,H_(giess,{'krug':(-.03,0,.08,-10,0,0)})),(.70,giess),(1,R)])
    elif z=='a':
        hol=H_(Z,{'becken':(-6,0,-14,.05,.10,-.06),'bauch':(-6,0,-6),'brust':(-10,0,-14),'kopf':(4,0,18),'arm.R':(-60,30,0),'elle.R':(-60,0,0),'krug':(.06,.30,.78,-24,0,0),'becher':(.06,0,-.10,-8,0,0)})
        hieb=H_(Z,{'becken':(14,0,2,-.10,-.32,-.24),'bauch':(10,0,4),'brust':(12,0,8),'kopf':(-12,0,-6),'arm.R':(-50,0,0),'elle.R':(-20,0,0),'krug':(-.46,.06,.30,-74,0,0),'becher':(.20,.10,.02,-22,0,0),'z_fuss.R':(0,0,0,0,-.40,0),'z_fuss.L':(14,0,0,.02,.26,.05)})
        H=lage(u,[(0,R),(.40,hol),(.48,H_(hol,{'brust':(-3,0,-3),'krug':(.03,.02,.03,10,0,0)})),(.55,H_(hol,{'becken':(10,0,8,-.06,-.22,-.08),'brust':(10,0,14),'krug':(-.40,-.16,-.18,-20,0,0)})),(.6,hieb),(.71,H_(hieb,{'becken':(3,0,2,0,0,-.04),'krug':(.06,0,-.34,30,0,0)})),(1,R)])
    elif z=='t':
        H=lage(u,[(0,H_(Z,{'becken':(-9,2,8,.06,.14,-.05),'bauch':(-8,0,4),'brust':(-12,2,8),'kopf':(-16,6,10),'krug':(.08,0,-.24,14,0,0),'becher':(.08,0,.16,-20,0,0),'z_fuss.R':(-12,0,0,0,-.08,.18)})),(.42,H_(Z,{'becken':(4,0,0,0,.03,-.07),'bauch':(4,0,0),'brust':(5,0,-2),'kopf':(6,0,0),'krug':(-.02,0,-.03,-6,0,0)})),(1,R)])
    else:   # plumpst hin und bleibt sitzen
        wank=H_(Z,{'becken':(-11,2,4,.05,.18,-.12),'brust':(-9,0,6),'kopf':(-14,0,8),'krug':(.06,0,.10,-10,0,0),'becher':(.14,0,.18,-30,0,0)})
        sitz=H_(Z,{'becken':(-8,0,-16,.06,.44,-1.0),'bauch':(12,0,0),'brust':(14,0,0),'hals':(10,0,0),'kopf':(22,0,4),'arm.R':(0,-4,0),'arm.L':(0,2,0),'elle.L':(26,0,0),'elle.R':(10,0,0),'griff.R':(-.0,),'griff.L':(-1,),'krug':(.12,-.02,-1.26,-4,0,0),'krug.frei':(1,),'becher':(.50,-.20,-1.55,-82,0,0),'becher.frei':(1,),'schenkel.L':(-84,0,0),'schenkel.R':(-84,0,0),'bein.L':(10,0,0),'bein.R':(10,0,0),'z_fuss.L':(-74,0,12,.12,-.95,-.10),'z_fuss.R':(-74,0,-14,-.18,-1.0,-.10)})
        H=lage(u,[(0,H_(Z,{'brust':(-5,0,4)})),(.18,wank),(.46,sitz),(.55,H_(sitz,{'becken':(2,0,0,0,0,.06),'brust':(6,0,0),'kopf':(8,0,0)})),(.70,sitz),(1,sitz)])
    H=frei(H); A.stelle(H,f); K_.stelle(H,f); B.stelle(H,f)
