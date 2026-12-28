"""Weidenkerl (Foto des Auftraggebers): geborstene Kopfweide, die läuft. Ein Arm und das hohle Herz sind Tuschezeichnung. Schwerfällig, holt mit dem gezeichneten Arm aus und wirft sein ganzes Gewicht hinterher; stirbt wie ein gefällter Baum."""
from fotofigur import *
RAHMEN=(720,470,85)
def baue():
    global A
    A,o,K=figur('weidenkerl',3.5,{'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R')},relief=.9,fleck=.7)
    A.o.rotation_euler=(0,0,math.radians(-22)); return A
def steh(): return {'becken':(0,0,0,0,0,-.04),'brust':(2,0,0),'kopf':(0,0,-3),'arm.L':(-3,0,0),'arm.R':(-3,0,0),'elle.L':(-8,0,0),'elle.R':(-8,0,0),**fuesse()}
def haltung(z,u,f):
    Z=steh()
    if z=='r':   # knarrt im Wind: erst der Stamm, dann die Schultern, zuletzt die Finger
        a=welle(u,2); s=welle(u)
        H=H_(Z,{'becken':(0,1.4*s,1*s,.03*s,0,-.008*a),'bauch':(-.7*a,1*welle(u,1,-.06),0),'brust':(-1.6*a,1.5*welle(u,1,-.1),2.4*welle(u,1,-.1)),'kopf':(1.2*welle(u,2,-.14),1.6*welle(u,1,-.18),4*welle(u,1,-.18)),'schulter.L':(0,-2.4*welle(u,2,-.08),0),'schulter.R':(0,2.4*welle(u,2,-.08),0),
         'arm.L':(-3*welle(u,1,-.2),-1.5*s,0),'arm.R':(3*welle(u,1,-.2),-1.5*s,0),'elle.L':(-4*welle(u,1,-.26),0,0),'elle.R':(4*welle(u,1,-.26),0,0),'hand.L':(4*welle(u,1,-.32),0,0),'hand.R':(5*welle(u,1,-.32),0,0),'klaue.L':(7*welle(u,2,-.36),0,0),'klaue.R':(7*welle(u,2,-.4),0,0)})
    elif z=='a':
        hol=H_(Z,{'becken':(-6,0,12,0,.12,-.10),'bauch':(-6,0,6),'brust':(-9,0,12),'kopf':(-4,0,-14),'schulter.R':(0,14,0),'arm.R':(-76,28,0),'elle.R':(-64,0,0),'hand.R':(-14,0,0),'klaue.R':(-16,0,0),'arm.L':(-58,10,0),'elle.L':(-34,0,0),'klaue.L':(-8,0,0)})
        hieb=H_(Z,{'becken':(15,0,-12,0,-.32,-.24),'bauch':(12,0,-6),'brust':(15,0,-14),'kopf':(-12,0,8),'arm.R':(-54,-6,0),'elle.R':(-4,0,0),'hand.R':(10,0,0),'klaue.R':(18,0,0),'arm.L':(30,-16,0),'elle.L':(-18,0,0),'klaue.L':(-10,0,0),'z_fuss.R':(0,0,0,0,-.42,0),'z_fuss.L':(16,0,0,0,.20,.07)})
        nach=H_(hieb,{'becken':(5,0,0,0,-.02,-.07),'brust':(4,0,0),'arm.L':(-14,0,0),'arm.R':(22,0,0),'kopf':(4,0,0)})
        H=lage(u,[(0,Z),(.39,hol),(.48,H_(hol,{'brust':(-4,0,0),'arm.L':(-5,0,0),'arm.R':(-5,0,0),'klaue.L':(-8,0,0),'klaue.R':(-8,0,0)})),(.6,hieb),(.71,nach),(1,Z)])
    elif z=='t':   # Holz gibt kaum nach
        H=lage(u,[(0,H_(Z,{'becken':(-6,0,5,0,.10,-.05),'bauch':(-6,0,4),'brust':(-9,0,7),'kopf':(-7,4,7),'arm.L':(-50,-14,0),'arm.R':(-70,24,0),'elle.L':(-44,0,0),'elle.R':(-46,0,0),'klaue.L':(-16,0,0),'klaue.R':(-16,0,0)})),(.4,H_(Z,{'becken':(4,0,0,0,.02,-.08),'brust':(6,0,-2),'arm.L':(6,0,0),'arm.R':(7,0,0)})),(1,Z)])
    else:   # wankt, die Wurzeln reißen, er schlägt der Länge nach vornüber hin
        wank=H_(Z,{'becken':(-8,3,4,0,.10,-.08),'brust':(-8,0,0),'kopf':(-6,0,0),'arm.L':(-34,-10,0),'arm.R':(-40,12,0)})
        halb=H_(Z,{'becken':(38,0,-14,0,-.30,-.46),'bauch':(6,0,0),'brust':(6,0,0),'kopf':(-10,0,0),'arm.L':(-84,-14,0),'arm.R':(-88,14,0),'elle.L':(-14,0,0),'elle.R':(-14,0,0),'z_fuss.L':(36,0,0,0,.16,.10),'z_fuss.R':(40,0,0,0,.20,.10)})
        lieg=H_(Z,{'becken':(80,0,-46,-.30,-.30,-1.18),'bauch':(4,0,0),'brust':(2,0,0),'kopf':(-14,0,10),'arm.L':(-118,-22,0),'arm.R':(-104,26,0),'elle.L':(-30,0,0),'elle.R':(-46,0,0),'hand.L':(10,0,0),'hand.R':(10,0,0),'z_fuss.L':(76,0,-40,.36,.62,.14),'z_fuss.R':(78,0,-40,.46,.50,.14)})
        H=lage(u,[(0,H_(Z,{'brust':(-6,0,4)})),(.18,wank),(.36,halb),(.5,lieg),(.6,H_(lieg,{'becken':(-3,0,0,0,0,.06),'kopf':(-6,0,0)})),(.72,lieg),(1,lieg)])
    A.stelle(H,f)
