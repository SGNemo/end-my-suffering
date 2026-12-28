"""Alraune (Foto des Auftraggebers): Wurzelmännlein mit offenem Mund, Blätter und Arme sind zur Tuschezeichnung geworden. Watschelt los, springt und reißt mit beiden Wurzelhänden herunter. Stirbt mit weit aufgerissenen Armen (dazu der Schrei, `schrei` in tinte.ts) und sackt vornüber auf die Knie."""
from fotofigur import *
RAHMEN=(430,300,75)
def baue():
    global A
    A,o,K=figur('alraune',2.15,{'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R')},relief=.8,fleck=.6)
    A.o.rotation_euler=(0,0,math.radians(-24)); return A
def steh(): return {'becken':(2,0,0,0,0,-.03),'bauch':(2,0,0),'brust':(2,0,0),'kopf':(-4,0,-4),'arm.L':(-6,0,0),'arm.R':(-6,0,0),'elle.L':(-10,0,0),'elle.R':(-10,0,0),**fuesse()}
def haltung(z,u,f):
    Z=steh()
    if z=='r':   # schwankt wie im Wind, die Finger tasten, das Laub kommt nach
        a=welle(u,2); s=welle(u); t=weich((u-.35)/.08)-weich((u-.62)/.10)
        H=H_(Z,{'becken':(0,2.6*s,2*s,.03*s,0,-.012*a),'bauch':(-1.4*a,-1.4*s,0),'brust':(-2*a,-1.6*s,3*welle(u,1,-.08)),'kopf':(2.4*welle(u,2,-.12)-5*t,4*welle(u,1,-.18)+7*t,8*welle(u,1,-.16)),'laub.L':(3*welle(u,2,-.2),6*welle(u,1,-.28)+2*a,0),'laub.R':(3*welle(u,2,-.24),6*welle(u,1,-.32)-2*a,0),
         'arm.L':(-3*welle(u,1,-.1),-2*a,0),'arm.R':(4*welle(u,1,-.14),2*a,0),'elle.L':(-5*welle(u,1,-.2),0,0),'elle.R':(-6*welle(u,1,-.24)-10*t,0,0),'hand.L':(6*welle(u,2,-.3),0,0),'hand.R':(6*welle(u,2,-.36),0,0),'klaue.L':(9*welle(u,2,-.4),0,0),'klaue.R':(9*welle(u,2,-.46)-12*t,0,0)})
    elif z=='a':
        hol=H_(Z,{'becken':(-6,0,6,0,.10,-.10),'bauch':(-8,0,3),'brust':(-12,0,4),'kopf':(-12,0,-8),'laub.L':(16,0,0),'laub.R':(16,0,0),'arm.L':(-104,4,0),'arm.R':(-104,-4,0),'elle.L':(-84,0,0),'elle.R':(-84,0,0),'hand.L':(-14,0,0),'hand.R':(-14,0,0),'klaue.L':(-16,0,0),'klaue.R':(-16,0,0)})
        hieb=H_(Z,{'becken':(18,0,-8,0,-.26,-.15),'bauch':(12,0,-4),'brust':(12,0,-6),'kopf':(-24,0,6),'laub.L':(-30,0,0),'laub.R':(-30,0,0),'arm.L':(-52,-6,0),'arm.R':(-56,4,0),'elle.L':(-4,0,0),'elle.R':(-2,0,0),'hand.L':(16,0,0),'hand.R':(16,0,0),'klaue.L':(22,0,0),'klaue.R':(22,0,0),'z_fuss.R':(0,0,0,0,-.30,0),'z_fuss.L':(24,0,0,0,.16,.06)})
        nach=H_(hieb,{'becken':(6,0,0,0,-.02,-.05),'arm.L':(34,0,0),'arm.R':(40,0,0),'laub.L':(20,0,0),'laub.R':(20,0,0),'kopf':(6,0,0)})
        H=lage(u,[(0,Z),(.38,hol),(.48,H_(hol,{'brust':(-4,0,0),'arm.L':(-6,0,0),'arm.R':(-6,0,0)})),(.6,hieb),(.70,nach),(1,Z)])
    elif z=='t':
        H=lage(u,[(0,H_(Z,{'becken':(-12,0,8,0,.15,-.05),'bauch':(-10,0,6),'brust':(-14,0,8),'kopf':(-18,10,12),'laub.L':(-34,0,0),'laub.R':(-34,0,0),'arm.L':(-62,-34,0),'arm.R':(-66,34,0),'elle.L':(-74,0,0),'elle.R':(-70,0,0),'z_fuss.R':(-10,0,0,0,-.18,.26)})),(.4,H_(Z,{'becken':(8,0,0,0,.03,-.09),'brust':(8,0,-2),'kopf':(10,-6,0),'laub.L':(26,0,0),'laub.R':(26,0,0)})),(1,Z)])
    else:   # der Schrei wirft Kopf und Arme zurück, dann leert er sich und kippt nach vorn
        schrei=H_(Z,{'becken':(-10,0,4,0,.06,-.10),'bauch':(-12,0,0),'brust':(-18,0,0),'kopf':(-26,0,4),'laub.L':(-20,18,0),'laub.R':(-20,-18,0),'arm.L':(-104,4,0),'arm.R':(-104,-4,0),'elle.L':(-84,0,0),'elle.R':(-84,0,0),'klaue.L':(-24,0,0),'klaue.R':(-24,0,0)})
        KN={'schenkel.L':(-34,0,0),'schenkel.R':(-34,0,0),'bein.L':(110,0,0),'bein.R':(110,0,0)}
        sinkt=H_(Z,KN,{'becken':(14,0,2,0,-.02,-.30),'bauch':(8,0,0),'brust':(12,0,0),'kopf':(0,0,0),'laub.L':(-20,0,0),'laub.R':(-20,0,0),'arm.L':(-50,-14,0),'arm.R':(-56,12,0),'z_fuss.L':(56,0,0,0,.26,.08),'z_fuss.R':(60,0,0,0,.32,.08)})
        lieg=H_(Z,KN,{'becken':(18,0,-10,0,.02,-.50),'bauch':(16,0,0),'brust':(16,0,0),'kopf':(-14,0,6),'laub.L':(26,0,0),'laub.R':(26,0,0),'arm.L':(-84,-6,0),'arm.R':(-92,6,0),'elle.L':(-8,0,0),'elle.R':(-6,0,0),'hand.L':(20,0,0),'hand.R':(20,0,0),'z_fuss.L':(92,0,0,0,.42,.04),'z_fuss.R':(92,0,0,0,.48,.04)})
        H=lage(u,[(0,Z),(.12,schrei),(.24,H_(schrei,{'kopf':(-4,3,0),'arm.L':(-6,-4,0),'arm.R':(-6,4,0)})),(.38,sinkt),(.5,lieg),(.62,H_(lieg,{'becken':(-4,0,0,0,0,.05),'laub.L':(-20,0,0),'laub.R':(-20,0,0)})),(.74,lieg),(1,lieg)])
    A.stelle(H,f)
