"""Herold (Foto des Auftraggebers): alter Hofdiener, Kiefer, Hals und eine Hand sind Tuschezeichnung. Setzt die lange Trompete an und bläst dem Helden ins Gesicht; Reihe `s`: Er bläst zum Angriff für die anderen. Stirbt auf den Knien, auf die Trompete gestützt."""
from ding import *
RAHMEN=(760,440,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16),('s',14)]
def baue():
    global A,T,W
    A,o,K=figur('herold',2.9,{**BEINE,**HAENDE},relief=.6); A.o.rotation_euler=(0,0,math.radians(-28))
    T=Ding(A,karte('trompete',1.5,tinte=False,dick=.05,rau=.38,metall=.75,ton=(1.25,1.1,.85)),{'R':(-.10,0),'L':(-.32,0)},name='horn'); W=Fahne(T,karte('fahne',.36,tinte=False,dick=.004,rau=.95),.24).keys(); return A
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(5,0,0),'kopf':(6,0,-4),'arm.L':(-20,-4,0),'arm.R':(-20,4,0),'elle.L':(-60,0,0),'elle.R':(-60,0,0),'horn':(-.02,-.46,1.30,-50,0,0),'griff.R':(1,-.10),'griff.L':(1,.36),**fuesse()}
BLAS={'becken':(-6,0,4,.03,.06,-.04),'bauch':(-6,0,2),'brust':(-10,0,4),'hals':(-8,0,-6),'kopf':(-18,0,-12),'arm.L':(-70,0,0),'arm.R':(-80,0,0),'elle.L':(-60,0,0),'elle.R':(-60,0,0),'horn':(-.66,-.02,1.57,-157,0,0),'griff.R':(0,.06),'griff.L':(0,-.40)}
STAND={'becken':(5,4,-6,.05,.02,-.07),'bauch':(5,-2,-2),'brust':(12,-6,-6),'hals':(8,2,0),'kopf':(-38,9,-4),'horn':(-.10,-.02,-.04,8,0,0),'z_fuss.R':(0,0,-8,-.05,-.20,0),'z_fuss.L':(0,0,6,.05,.10,0)}   # gebeugt, das Kinn vorgereckt, ein Bein vor: So steht jemand, der gleich loslegt
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # dünner Atem, die Trompete wiegt schwer, das Tuch hängt nach
        a=welle(u,2); s=welle(u); H=H_(R,lebt(u),{'becken':(0,.7*s,1*s,.02*s,0,-.006*a),'bauch':(-.8*a,0,0),'brust':(-1.8*a,.6*welle(u,1,-.1),1.4*welle(u,1,-.1)),'hals':(1*welle(u,2,-.1),0,0),'kopf':(1.4*welle(u,2,-.14),1.4*s,6*welle(u,1,-.2)),'schulter.L':(0,-1.6*welle(u,2,-.08),0),'schulter.R':(0,1.6*welle(u,2,-.08),0),'horn':(0,0,.012*welle(u,2,-.08),1.6*welle(u,1,-.15),0,0),'horn.weht':(.10*welle(u,1,-.3),)})
    elif z=='h':   # hebt die Trompete an, muss husten und setzt wieder ab
        hebt=H_(R,{'becken':(-4,0,3,.0,.04,.02),'bauch':(-4,0,0),'brust':(-9,2,4),'hals':(-6,0,0),'kopf':(-6,-4,-2),'horn':(-.28,-.02,.52,-78,0,0),'griff.L':(0,-.25),'horn.weht':(.3,)}); hust=lambda k:H_(hebt,{'becken':(3*k,0,0,0,0,-.03*k),'bauch':(8*k,0,0),'brust':(13*k,0,-3*k),'kopf':(14*k,0,5*k),'horn':(.06*k,0,-.20*k,16*k,0,0),'horn.weht':(-.5*k,)})
        H=lage(u,[(0,R),(.22,hebt),(.34,H_(hebt,{'brust':(-3,0,0),'horn':(-.03,0,.05,-5,0,0)})),(.42,hust(1)),(.48,hust(.4)),(.55,hust(1.15)),(.66,hust(.5)),(.84,H_(R,{'brust':(3,0,0),'kopf':(4,0,8)})),(1,R)])
    elif z=='s':   # zum Angriff blasen: ansetzen, zwei lange Stöße, absetzen
        b=H_(Z,BLAS); st=lambda k:H_(b,{'brust':(3*k,0,0),'kopf':(2*k,0,0),'horn':(-.03*k,0,.02*k,1.5*k,0,0),'horn.weht':(-.35*k,)})
        H=lage(u,[(0,R),(.24,H_(b,{'brust':(-5,0,0),'horn.weht':(.2,)})),(.34,st(1)),(.48,st(.4)),(.58,st(1.2)),(.74,st(.7)),(1,R)])
    elif z=='a':
        hol=H_(Z,BLAS,{'brust':(-3,0,4),'horn.weht':(.25,)})
        stoss=H_(Z,{'becken':(12,0,-10,-.06,-.30,-.24),'bauch':(8,0,-4),'brust':(10,0,-6),'hals':(-8,0,0),'kopf':(-16,0,-2),'arm.L':(-70,0,0),'arm.R':(-80,0,0),'elle.L':(-40,0,0),'elle.R':(-40,0,0),'horn':(-.84,.0,1.20,-126,0,0),'griff.R':(0,.06),'griff.L':(0,-.40),'horn.weht':(-.5,),'z_fuss.R':(0,0,0,0,-.40,0),'z_fuss.L':(14,0,0,0,.26,.05)})
        H=lage(u,[(0,R),(.16,H_(Z,{'becken':(3,0,3,0,0,-.05),'horn':(-.30,-.02,.42,-62,0,0),'horn.weht':(.4,),'griff.L':(0,-.2)})),(.40,hol),(.48,H_(hol,{'brust':(-4,0,1),'horn':(.02,0,.02,-2,0,0)})),(.6,stoss),(.71,H_(stoss,{'becken':(2,0,0,0,-.02,-.03),'horn':(-.03,0,-.02,3,0,0),'horn.weht':(.7,)})),(.86,H_(Z,{'becken':(5,0,-2,0,-.08,-.08),'horn':(-.26,0,.32,-56,0,0),'griff.L':(0,-.2)})),(1,R)])
    elif z=='t':   # taumelt rückwärts, die Hand fährt an die Kehle
        H=lage(u,[(0,H_(Z,{'becken':(-12,0,8,.06,.14,-.05),'bauch':(-7,0,4),'brust':(-13,2,8),'hals':(-8,0,0),'kopf':(-20,6,10),'arm.R':(-26,10,0),'elle.R':(-66,0,0),'griff.R':(-1,0),'horn':(.10,0,.02,6,0,0),'horn.weht':(.6,),'z_fuss.R':(-14,0,0,0,-.10,.24)})),(.42,H_(Z,{'becken':(4,0,0,0,.04,-.07),'brust':(6,0,-2),'kopf':(6,0,0),'arm.R':(-26,10,0),'elle.R':(-60,0,0),'griff.R':(-.8,0),'horn.weht':(-.3,)})),(1,R)])
    else:   # die Luft geht ihm aus: Er stellt die Trompete auf und sinkt daran auf die Knie
        wank=H_(Z,{'becken':(-9,2,4,.03,.12,-.07),'brust':(-9,0,4),'kopf':(-14,0,6),'horn':(-.06,0,.10,10,0,0),'horn.weht':(.4,)})
        knie=H_(Z,{'becken':(12,0,-8,.10,.14,-.98),'bauch':(16,0,-2),'brust':(16,0,-4),'hals':(10,0,0),'kopf':(24,0,-4),'arm.R':(-50,0,0),'elle.R':(-50,0,0),'arm.L':(24,-6,0),'elle.L':(26,0,0),'griff.L':(-1,),'griff.R':(0,-.24),'horn':(-.86,.0,-.54,-46,0,0),'horn.frei':(1,),'z_fuss.L':(74,0,0,.05,.66,.15),'z_fuss.R':(74,0,0,-.04,.56,.15)})
        H=lage(u,[(0,H_(Z,{'brust':(-5,0,4)})),(.18,wank),(.48,knie),(.58,H_(knie,{'becken':(3,0,0,0,0,-.05),'brust':(6,0,0),'kopf':(8,0,0),'horn.weht':(.2,)})),(.72,knie),(1,knie)])
    H=frei(H); A.stelle(H,f); T.stelle(H,f); W.stelle(H,f)
