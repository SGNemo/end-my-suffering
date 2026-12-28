"""Torfmann (Foto des Auftraggebers): Moorleiche, die im Stehen schläft, Gesichtshälfte und rechter Arm sind zur Tuschezeichnung geworden. Schlurft los, der gezeichnete Arm holt weit aus und schlägt wie eine nasse Peitsche. Sackt auf die Knie und stemmt sich genauso wieder hoch (`steht` in tinte.ts spielt den Tod rückwärts)."""
from fotofigur import *
RAHMEN=(560,400,80)
def baue():
    global A
    A,o,K=figur('torfmann',2.85,{'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R')},relief=.75,fleck=.6)
    A.o.rotation_euler=(0,0,math.radians(-22)); return A
def steh(): return {'becken':(2,0,0,0,0,-.03),'bauch':(0,0,0),'brust':(0,0,0),'hals':(-6,0,0),'kopf':(-6,-7,-6),'arm.R':(-2,0,0),'elle.R':(-6,0,0),'arm.L':(0,0,0),**fuesse((0,0,0,.02,-.03,0),(0,0,0,-.02,.03,0))}
def haltung(z,u,f):
    Z=steh()
    if z=='r':   # schläft im Stehen: schwankt langsam, der Kopf sackt weg und kommt wieder hoch, die Hand pendelt nach
        a=welle(u,2); s=welle(u); nick=weich((u-.40)/.22)-weich((u-.66)/.10)
        H=H_(Z,{'becken':(.8*welle(u,1,.2),2.4*s,1.5*s,.045*s,0,-.008*a),'bauch':(-.7*a+2*nick,-1*s,0),'brust':(-1.6*a+3*nick,-1.5*s,2*welle(u,1,-.08)),'schulter.R':(0,1.6*welle(u,2,-.06),0),'schulter.L':(0,-1.6*welle(u,2,-.06),0),'hals':(1*a+6*nick,0,2*welle(u,1,-.12)),'kopf':(1.6*welle(u,2,-.12)+11*nick,4*welle(u,1,-.18),3*welle(u,1,-.2)),
         'arm.R':(4*welle(u,1,-.16),1.5*s,0),'elle.R':(5*welle(u,1,-.24),0,0),'hand.R':(7*welle(u,1,-.32),0,0),'klaue.R':(9*welle(u,1,-.38),0,0),'arm.L':(-2*welle(u,1,-.2),0,0),'elle.L':(-2*welle(u,1,-.26),0,0),'hand.L':(3*welle(u,1,-.3),0,0)})
    elif z=='a':
        hol=H_(Z,{'becken':(-9,0,8,0,.12,-.08),'bauch':(-9,0,5),'brust':(-13,0,8),'hals':(-4,0,-6),'kopf':(-4,0,-12),'schulter.R':(0,14,0),'arm.R':(-138,10,0),'elle.R':(-62,0,0),'hand.R':(-24,0,0),'klaue.R':(-10,0,0),'schulter.L':(0,-12,0),'arm.L':(-150,-14,0),'elle.L':(-30,0,0),'hand.L':(-14,0,0),'z_fuss.R':(0,0,0,0,-.16,0),'z_fuss.L':(0,0,0,0,.16,0)})
        hieb=H_(Z,{'becken':(16,0,-12,0,-.30,-.20),'bauch':(12,0,-6),'brust':(14,0,-12),'hals':(-10,0,4),'kopf':(-16,0,8),'schulter.R':(0,0,-8),'arm.R':(-52,-4,0),'elle.R':(-6,0,0),'hand.R':(12,0,0),'klaue.R':(16,0,0),'arm.L':(-44,-2,0),'elle.L':(-20,0,0),'hand.L':(10,0,0),'z_fuss.R':(0,0,0,0,-.40,0),'z_fuss.L':(26,0,0,0,.24,.07)})
        nach=H_(hieb,{'becken':(5,0,-4,0,-.03,-.06),'bauch':(4,0,0),'brust':(6,0,-4),'arm.R':(30,0,0),'elle.R':(-6,0,0),'hand.R':(6,0,0),'klaue.R':(-6,0,0),'kopf':(-4,0,0)})
        H=lage(u,[(0,Z),(.38,hol),(.48,H_(hol,{'brust':(-4,0,3),'arm.R':(-10,0,0),'hand.R':(-12,0,0),'klaue.R':(-14,0,0)})),(.6,hieb),(.70,nach),(1,Z)])
    elif z=='t':   # reißt die Augen nicht auf: der Kopf schlackert nur
        H=lage(u,[(0,H_(Z,{'becken':(-9,0,-8,0,.13,-.07),'bauch':(-9,0,-6),'brust':(-13,0,-10),'hals':(-16,0,4),'kopf':(-22,12,8),'arm.R':(-86,18,0),'elle.R':(-50,0,0),'hand.R':(-24,0,0),'arm.L':(-10,-6,0),'elle.L':(-14,0,0),'z_fuss.R':(24,0,0,0,.06,.16),'z_fuss.L':(0,0,0,0,.10,0)})),(.4,H_(Z,{'becken':(6,0,0,0,.03,-.08),'brust':(8,0,3),'hals':(8,0,0),'kopf':(14,-8,0),'arm.R':(8,0,0),'arm.L':(6,0,0)})),(1,Z)])
    else:   # Knie weg, er sackt in sich zusammen und bleibt gebeugt sitzen, die gezeichnete Hand auf dem Boden
        KN={'schenkel.L':(-34,0,0),'schenkel.R':(-34,0,0),'bein.L':(110,0,0),'bein.R':(110,0,0)}
        faellt=H_(Z,KN,{'becken':(2,0,-6,0,.02,-.55),'bauch':(6,0,0),'brust':(8,0,0),'hals':(8,0,0),'kopf':(16,8,0),'arm.R':(-40,14,0),'elle.R':(-20,0,0),'arm.L':(-30,-8,0),'elle.L':(-16,0,0),'z_fuss.L':(60,0,0,0,.42,.10),'z_fuss.R':(60,0,0,0,.50,.10)})
        sitzt=H_(Z,KN,{'becken':(14,0,-10,0,.10,-.98),'bauch':(16,0,0),'brust':(20,0,-4),'hals':(4,0,4),'kopf':(0,6,8),'arm.R':(-58,4,0),'elle.R':(-6,0,0),'hand.R':(10,0,0),'arm.L':(-52,-4,0),'elle.L':(-14,0,0),'z_fuss.L':(92,0,0,0,.62,.04),'z_fuss.R':(92,0,0,0,.70,.04)})
        H=lage(u,[(0,H_(Z,{'kopf':(-18,0,8),'brust':(-12,0,-6),'arm.R':(-24,8,0)})),(.27,faellt),(.42,sitzt),(.54,H_(sitzt,{'brust':(7,0,0),'kopf':(10,0,0),'becken':(2,0,0,0,0,-.03)})),(.68,sitzt),(1,sitzt)])
    A.stelle(H,f)
