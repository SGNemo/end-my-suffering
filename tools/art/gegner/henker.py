"""Henker (Foto des Auftraggebers): Kapuze aus Leder, Arme und Richtbeil sind Tuschezeichnung. Trägt das Beil tief, schwingt es mit beiden Händen über die Schulter und schlägt es vor sich in den Boden. Fällt auf die Knie und bleibt am Beil gelehnt."""
from ding import *
RAHMEN=(760,470,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]
def baue():
    global A,B
    A,o,K=figur('henker',3.2,{**BEINE,**HAENDE},relief=.6); A.o.rotation_euler=(0,0,math.radians(-28))
    B=Ding(A,karte('beil',1.75),{'R':(-.20,0),'L':(-.62,0)},hand=.05); return A
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(4,0,0),'kopf':(2,0,-4),'arm.L':(-6,-4,0),'arm.R':(-14,4,0),'elle.L':(-16,0,0),'elle.R':(-26,0,0),'ding':(-.76,-.40,1.18,216,0,0),'griff.R':(1,),'griff.L':(0,),**fuesse()}
STAND={'becken':(6,4,-6,.05,.0,-.10),'bauch':(6,-2,-2),'brust':(12,-6,-8),'hals':(10,0,0),'kopf':(-27,6,-2),'arm.L':(-10,-14,0),'elle.L':(-34,0,0),'ding':(-.04,.0,.14,15,0,0),'z_fuss.R':(0,0,-10,-.08,-.18,0),'z_fuss.L':(0,0,10,.10,.12,0)}   # breitbeinig, der Buckel vor dem Kopf, die freie Hand offen
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # schwer und geduldig: Die Brust hebt sich, das Beil pendelt nach
        a=welle(u,2); s=welle(u); H=H_(R,lebt(u),{'becken':(0,.8*s,1*s,.03*s,0,-.008*a),'bauch':(-.8*a,.6*welle(u,1,-.06),0),'brust':(-1.6*a,.8*welle(u,1,-.1),1.6*welle(u,1,-.1)),'kopf':(1.6*welle(u,2,-.12),1*s,5*welle(u,1,-.2)),'schulter.L':(0,-1.8*welle(u,2,-.08),0),'schulter.R':(0,1.8*welle(u,2,-.08),0),'arm.L':(-2*welle(u,1,-.2),0,0),'elle.L':(-3*welle(u,1,-.26),0,0),'ding':(.02*welle(u,1,-.12),0,.012*a,2.4*welle(u,1,-.2),0,0)})
    elif z=='h':   # hebt das Beil an, lässt es in den Boden fallen und rollt die Schultern
        hebt=H_(R,{'becken':(-4,0,5,.03,.05,.02),'brust':(-8,3,8),'kopf':(-2,0,-8),'ding':(.12,-.02,.42,-26,0,0),'arm.L':(-14,-8,0)}); fall=H_(R,{'becken':(4,0,-2,-.02,-.03,-.06),'brust':(7,-2,-4),'kopf':(-6,0,2),'ding':(-.03,0,-.07,5,0,0)})
        H=lage(u,[(0,R),(.24,hebt),(.36,H_(hebt,{'ding':(.02,0,.05,-4,0,0),'brust':(-2,0,0)})),(.44,fall),(.52,H_(R,{'ding':(0,0,.02,-2,0,0)})),(.66,H_(R,{'brust':(-6,8,4),'kopf':(4,-16,0),'schulter.L':(0,-10,0)})),(.80,H_(R,{'brust':(-3,-7,-3),'kopf':(2,14,-4),'schulter.R':(0,9,0)})),(1,R)])
    elif z=='a':
        hol=H_(Z,{'becken':(-4,0,10,.04,.10,-.06),'bauch':(-5,0,6),'brust':(-10,0,14),'kopf':(4,0,-20),'arm.L':(-120,0,0),'arm.R':(-120,0,0),'elle.L':(-40,0,0),'elle.R':(-40,0,0),'ding':(.92,.10,2.02,-181,0,0),'griff.L':(1,)})
        hoch=H_(hol,{'brust':(4,0,-6),'ding':(-.50,-.25,.35,70,0,0)})
        hieb=H_(Z,{'becken':(24,0,-10,-.10,-.30,-.40),'bauch':(16,0,-6),'brust':(18,0,-8),'kopf':(-14,0,8),'arm.L':(-60,0,0),'arm.R':(-60,0,0),'elle.L':(-14,0,0),'elle.R':(-14,0,0),'ding':(.16,-.22,.30,-13,0,0),'griff.L':(1,),'z_fuss.R':(0,0,0,0,-.34,0),'z_fuss.L':(14,0,0,.04,.30,.05)})
        nach=H_(hieb,{'becken':(3,0,0,0,0,-.04),'brust':(3,0,0),'ding':(0,0,-.03,3,0,0)})
        H=lage(u,[(0,R),(.20,H_(Z,{'becken':(4,0,6,0,0,-.06),'brust':(4,0,8),'ding':(.42,-.05,.50,-70,0,0),'griff.L':(.9,),'arm.L':(-60,0,0),'elle.L':(-40,0,0)})),(.41,hol),(.49,H_(hol,{'brust':(-4,0,2),'ding':(.04,.02,.03,-7,0,0)})),(.555,hoch),(.6,hieb),(.71,nach),(.86,H_(Z,{'becken':(8,0,-3,0,-.10,-.10),'brust':(6,0,0),'ding':(.05,0,.25,0,0,0),'griff.L':(.5,),'arm.L':(-30,0,0)})),(1,R)])
    elif z=='t':   # nimmt es hin, nur die Schultern geben nach
        H=lage(u,[(0,H_(Z,{'becken':(-8,0,8,.05,.12,-.05),'bauch':(-6,0,4),'brust':(-12,2,9),'kopf':(-12,5,10),'arm.L':(-30,-22,0),'elle.L':(-30,0,0),'ding':(-.10,0,.08,16,0,0)})),(.4,H_(Z,{'becken':(4,0,0,0,.02,-.07),'brust':(6,0,-2),'kopf':(5,0,0),'ding':(.03,0,0,-5,0,0)})),(1,R)])
    else:   # wankt, stellt das Beil auf und sinkt daran auf die Knie
        wank=H_(Z,{'becken':(-8,2,4,.03,.12,-.08),'brust':(-9,0,4),'kopf':(-10,0,6),'arm.L':(-40,-14,0),'elle.L':(-40,0,0),'ding':(-.02,0,.1,10,0,0)})
        knie=H_(Z,{'becken':(10,0,-10,.10,.10,-1.02),'bauch':(14,0,-2),'brust':(18,0,-4),'hals':(8,0,0),'kopf':(20,0,2),'arm.L':(-70,0,0),'arm.R':(-70,0,0),'elle.L':(-60,0,0),'elle.R':(-60,0,0),'ding':(-.16,-.34,-.32,54,180,0),'ding.frei':(1,),'griff.L':(1,),'z_fuss.L':(74,0,0,.06,.72,.16),'z_fuss.R':(74,0,0,-.04,.62,.16)})
        H=lage(u,[(0,H_(Z,{'brust':(-5,0,4)})),(.18,wank),(.48,knie),(.58,H_(knie,{'becken':(3,0,0,0,0,-.05),'brust':(5,0,0),'kopf':(6,0,0)})),(.72,knie),(1,knie)])
    H=frei(H); A.stelle(H,f); B.stelle(H,f)
