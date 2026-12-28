"""Leibjäger (Foto des Auftraggebers), besonderer Gegner: Wolfsfell, Hand und Armbrust sind Tuschezeichnung. Reihe `s`: Er legt an und zielt (Schleife). Im Angriff reißt er die Armbrust hoch, drückt ab und fängt den Rückstoß. Fällt nach hinten auf den Hosenboden."""
from ding import *
RAHMEN=(720,460,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16),('s',10)]
def baue():
    global A,B
    A,o,K=figur('leibjaeger',3.1,{**BEINE,**HAENDE},relief=.6); A.o.rotation_euler=(0,0,math.radians(-26))
    B=Ding(A,karte('armbrust',1.3),{'R':(-.22,-.02),'L':(.10,-.02)}); return A
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(4,0,0),'kopf':(3,0,-6),'arm.L':(-30,-4,0),'arm.R':(-24,4,0),'elle.L':(-50,0,0),'elle.R':(-50,0,0),'ding':(-.33,-.50,1.72,204,0,0),'griff.R':(1,),'griff.L':(1,),**fuesse()}
ZIEL={'becken':(2,0,-14,-.03,-.04,-.05),'bauch':(1,0,-6),'brust':(3,0,-10),'hals':(4,0,-4),'kopf':(4,-8,-8),'arm.L':(-60,0,0),'arm.R':(-60,0,0),'elle.L':(-40,0,0),'elle.R':(-60,0,0),'ding':(-.24,-.02,.88,-23,0,0),'z_fuss.R':(0,0,0,-.02,-.22,0),'z_fuss.L':(4,0,0,.03,.16,.01)}
STAND={'becken':(6,3,-10,.03,.02,-.10),'bauch':(4,-1,-3),'brust':(9,-4,-6),'hals':(8,0,0),'kopf':(-23,8,-2),'ding':(-.08,-.02,-.04,-10,0,0),'z_fuss.R':(0,0,-8,-.05,-.24,0),'z_fuss.L':(0,0,8,.06,.14,0)}   # auf der Pirsch: Knie weich, ein Fuß vor, der Kopf tief zwischen den Schultern
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # Jäger: Der Kopf sucht das Feld ab, der Rest steht still
        a=welle(u,2); s=welle(u); blick=-10*weich((u-.10)/.12)+20*weich((u-.44)/.14)-10*weich((u-.80)/.14); H=H_(R,lebt(u),{'becken':(0,.6*s,.8*s,.02*s,0,-.006*a),'bauch':(-.7*a,0,0),'brust':(-1.4*a,.5*s,.12*blick),'kopf':(1*welle(u,2,-.12),0,blick),'schulter.L':(0,-1.5*welle(u,2,-.08),0),'schulter.R':(0,1.5*welle(u,2,-.08),0),'ding':(0,0,.010*a,1.4*welle(u,1,-.12),0,0)})
    elif z=='h':   # legt kurz an, schwenkt über das Feld und lässt die Armbrust wieder sinken
        an=H_(Z,ZIEL,{'becken':(3,0,0,0,0,-.05)}); sw=lambda k:H_(an,{'brust':(0,0,5*k),'becken':(0,0,3*k),'kopf':(0,0,2*k),'ding':(.06*k,0,.02*k,2*k,0,0)})
        H=lage(u,[(0,R),(.20,sw(1)),(.36,sw(.8)),(.52,sw(-1)),(.62,sw(-.9)),(.80,H_(R,{'brust':(-2,0,3),'kopf':(-3,-8,10)})),(1,R)])
    elif z=='s':   # zielt: nur der Atem und ein kleines Nachführen
        a=welle(u); H=H_(Z,ZIEL,{'brust':(-.8*a,0,.6*welle(u,1,.2)),'ding':(0,0,.008*a,.9*welle(u,1,-.1),0,0),'kopf':(.4*a,0,0)})
    elif z=='a':
        an=H_(Z,ZIEL); los=H_(an,{'becken':(-5,0,4,.05,.08,-.03),'brust':(-9,0,6),'kopf':(-6,0,4),'ding':(.16,0,.10,-13,0,0)})
        H=lage(u,[(0,R),(.24,H_(an,{'brust':(3,0,3),'ding':(.06,0,-.16,7,0,0)})),(.42,an),(.56,H_(an,{'brust':(1,0,-1),'becken':(2,0,0,0,0,-.02)})),(.6,los),(.68,H_(an,{'brust':(2,0,0),'ding':(.02,0,-.04,4,0,0)})),(.80,an),(1,R)])
    elif z=='t':
        H=lage(u,[(0,H_(Z,{'becken':(-10,0,8,.06,.14,-.05),'bauch':(-7,0,4),'brust':(-13,2,9),'hals':(-6,0,0),'kopf':(-18,6,12),'arm.L':(-10,-24,0),'elle.L':(-26,0,0),'griff.L':(-1,),'ding':(-.26,0,-.42,26,0,0)})),(.42,H_(Z,{'becken':(4,0,0,0,.03,-.08),'brust':(7,0,-2),'kopf':(6,0,0),'griff.L':(-.5,),'ding':(-.08,0,-.14,8,0,0)})),(1,R)])
    else:   # geht rückwärts zu Boden und bleibt sitzen, die Armbrust rutscht ihm weg
        wank=H_(Z,{'becken':(-12,2,4,.05,.18,-.12),'brust':(-10,0,6),'kopf':(-14,0,8),'griff.L':(-1,),'arm.L':(-10,-30,0),'ding':(-.16,0,-.20,20,0,0)})
        sitz=H_(Z,{'becken':(-12,0,-6,.08,.46,-.86),'bauch':(14,0,0),'brust':(16,0,0),'hals':(12,0,0),'kopf':(24,0,8),'arm.L':(6,-4,0),'arm.R':(0,2,0),'elle.L':(4,0,0),'elle.R':(4,0,0),'griff.L':(-1,),'griff.R':(-1,),'ding':(-.60,-.30,-1.22,-24,0,0),'ding.frei':(1,),'z_fuss.L':(-66,0,14,.14,-.50,.12),'z_fuss.R':(-66,0,-10,-.10,-.62,.12)})
        H=lage(u,[(0,H_(Z,{'brust':(-5,0,4)})),(.18,wank),(.46,sitz),(.55,H_(sitz,{'becken':(2,0,0,0,0,.05),'brust':(5,0,0),'kopf':(8,0,0)})),(.70,sitz),(1,sitz)])
    H=frei(H); A.stelle(H,f); B.stelle(H,f)
