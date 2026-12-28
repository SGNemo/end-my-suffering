"""Torfmann (Foto des Auftraggebers): Moorleiche, die im Stehen schläft, Gesichtshälfte und rechter Arm sind zur Tuschezeichnung geworden. Schlurft los, der gezeichnete Arm holt weit aus und schlägt wie eine nasse Peitsche. Fällt nach hinten und stemmt sich genauso wieder hoch (`steht` in tinte.ts spielt den Tod rückwärts)."""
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
        hol=H_(Z,{'becken':(-8,0,16,0,.14,-.10),'bauch':(-8,0,8),'brust':(-12,0,14),'hals':(-2,0,-8),'kopf':(4,0,-16),'schulter.R':(0,14,0),'arm.R':(-128,14,0),'elle.R':(-46,0,0),'hand.R':(-30,0,0),'klaue.R':(-20,0,0),'arm.L':(-16,0,0),'elle.L':(-10,0,0)})
        hieb=H_(Z,{'becken':(12,0,-14,0,-.30,-.18),'bauch':(9,0,-8),'brust':(11,0,-16),'hals':(-8,0,6),'kopf':(-14,0,12),'schulter.R':(0,0,-8),'arm.R':(-58,-4,0),'elle.R':(-4,0,0),'hand.R':(12,0,0),'klaue.R':(18,0,0),'arm.L':(26,-8,0),'elle.L':(-8,0,0),'z_fuss.R':(0,0,0,0,-.40,0),'z_fuss.L':(24,0,0,0,.18,.07)})
        nach=H_(hieb,{'becken':(5,0,-4,0,-.03,-.06),'bauch':(4,0,0),'brust':(6,0,-4),'arm.R':(30,0,0),'elle.R':(-6,0,0),'hand.R':(6,0,0),'klaue.R':(-6,0,0),'kopf':(-4,0,0)})
        H=lage(u,[(0,Z),(.38,hol),(.48,H_(hol,{'brust':(-4,0,3),'arm.R':(-10,0,0),'hand.R':(-12,0,0),'klaue.R':(-14,0,0)})),(.6,hieb),(.70,nach),(1,Z)])
    elif z=='t':   # reißt die Augen nicht auf: der Kopf schlackert nur
        H=lage(u,[(0,H_(Z,{'becken':(-9,0,-8,0,.13,-.07),'bauch':(-9,0,-6),'brust':(-13,0,-10),'hals':(-16,0,4),'kopf':(-22,12,8),'arm.R':(-30,12,0),'elle.R':(-24,0,0),'hand.R':(-20,0,0),'arm.L':(-24,-6,0),'elle.L':(-14,0,0),'z_fuss.L':(0,0,0,0,.14,0)})),(.4,H_(Z,{'becken':(6,0,0,0,.03,-.08),'brust':(8,0,3),'hals':(8,0,0),'kopf':(14,-8,0),'arm.R':(8,0,0),'arm.L':(6,0,0)})),(1,Z)])
    else:   # Knie weg, setzt sich, kippt auf den Rücken zur Seite
        knie=H_(Z,{'becken':(-8,0,-10,0,.16,-.62),'bauch':(8,0,0),'brust':(6,0,0),'hals':(10,0,0),'kopf':(20,8,0),'arm.R':(-26,16,0),'elle.R':(-20,0,0),'arm.L':(-20,-8,0),'elle.L':(-16,0,0),'z_fuss.L':(-8,0,0,0,-.24,0),'z_fuss.R':(-8,0,0,0,-.16,0)})
        lieg=H_(Z,{'becken':(-84,4,-16,.05,.30,-1.20),'bauch':(-6,0,0),'brust':(-6,0,0),'hals':(4,0,0),'kopf':(2,16,20),'arm.R':(12,38,0),'elle.R':(-4,0,0),'hand.R':(-4,0,0),'arm.L':(14,-26,0),'elle.L':(6,0,0),'z_fuss.L':(-70,0,-10,.06,-.80,.02),'z_fuss.R':(-76,0,10,-.10,-.62,.02)})
        H=lage(u,[(0,H_(Z,{'kopf':(-18,0,8),'brust':(-12,0,-6),'arm.R':(-24,8,0)})),(.27,knie),(.5,lieg),(.6,H_(lieg,{'becken':(3,0,0,0,0,.05),'kopf':(-8,0,0),'arm.R':(-8,0,0)})),(.72,lieg),(1,lieg)])
    A.stelle(H,f)
