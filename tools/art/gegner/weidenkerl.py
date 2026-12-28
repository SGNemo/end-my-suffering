"""Weidenkerl (Foto des Auftraggebers): geborstene Kopfweide, die läuft. Ein Arm und das hohle Herz sind Tuschezeichnung. Schwerfällig, hebt beide Arme über den Stumpf und lässt sie fallen; stirbt wie ein gefällter Baum."""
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
        hol=H_(Z,{'becken':(-6,0,6,0,.12,-.12),'bauch':(-6,0,3),'brust':(-10,0,5),'kopf':(-4,0,-6),'schulter.L':(0,-10,0),'schulter.R':(0,10,0),'arm.L':(-128,-8,0),'arm.R':(-134,8,0),'elle.L':(-34,0,0),'elle.R':(-30,0,0),'hand.L':(-14,0,0),'hand.R':(-14,0,0),'klaue.L':(-12,0,0),'klaue.R':(-12,0,0)})
        hieb=H_(Z,{'becken':(13,0,-6,0,-.32,-.22),'bauch':(9,0,-3),'brust':(11,0,-4),'kopf':(-8,0,4),'arm.L':(-52,-3,0),'arm.R':(-54,2,0),'elle.L':(-2,0,0),'elle.R':(0,0,0),'hand.L':(8,0,0),'hand.R':(8,0,0),'klaue.L':(12,0,0),'klaue.R':(12,0,0),'z_fuss.R':(0,0,0,0,-.42,0),'z_fuss.L':(16,0,0,0,.20,.07)})
        nach=H_(hieb,{'becken':(5,0,0,0,-.02,-.07),'brust':(4,0,0),'arm.L':(20,0,0),'arm.R':(22,0,0),'kopf':(4,0,0)})
        H=lage(u,[(0,Z),(.39,hol),(.48,H_(hol,{'brust':(-4,0,0),'arm.L':(-5,0,0),'arm.R':(-5,0,0),'klaue.L':(-8,0,0),'klaue.R':(-8,0,0)})),(.6,hieb),(.71,nach),(1,Z)])
    elif z=='t':   # Holz gibt kaum nach
        H=lage(u,[(0,H_(Z,{'becken':(-6,0,5,0,.10,-.05),'bauch':(-6,0,4),'brust':(-9,0,7),'kopf':(-7,4,7),'arm.L':(-20,-8,0),'arm.R':(-18,10,0),'elle.L':(-14,0,0),'elle.R':(-14,0,0),'klaue.L':(-16,0,0),'klaue.R':(-16,0,0)})),(.4,H_(Z,{'becken':(4,0,0,0,.02,-.08),'brust':(6,0,-2),'arm.L':(6,0,0),'arm.R':(7,0,0)})),(1,Z)])
    else:   # wankt, die Wurzeln reißen, er fällt am Stück nach hinten
        wank=H_(Z,{'becken':(9,3,4,0,-.10,-.10),'brust':(8,0,0),'kopf':(6,0,0),'arm.L':(-14,-4,0),'arm.R':(-16,6,0)})
        halb=H_(Z,{'becken':(-34,6,-8,.04,.30,-.42),'brust':(-3,0,0),'arm.L':(-44,-16,0),'arm.R':(-46,18,0),'elle.L':(-14,0,0),'elle.R':(-14,0,0),'z_fuss.L':(-24,0,0,0,-.10,.06),'z_fuss.R':(-26,0,0,0,-.06,.06)})
        lieg=H_(Z,{'becken':(-86,8,-16,.08,.50,-1.22),'bauch':(0,0,0),'brust':(-2,0,0),'kopf':(0,4,6),'arm.L':(-2,-34,0),'arm.R':(0,36,0),'elle.L':(4,0,0),'elle.R':(4,0,0),'z_fuss.L':(-76,0,-6,.04,-.86,.10),'z_fuss.R':(-80,0,8,-.06,-.72,.10)})
        H=lage(u,[(0,H_(Z,{'brust':(-6,0,4)})),(.20,wank),(.36,halb),(.5,lieg),(.6,H_(lieg,{'becken':(4,0,0,0,0,.07),'arm.L':(-8,0,0),'arm.R':(-8,0,0)})),(.72,lieg),(1,lieg)])
    A.stelle(H,f)
