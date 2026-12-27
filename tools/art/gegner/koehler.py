"""Köhler (Foto des Auftraggebers): schwerer Mann in Lederschürze, die Haut zu Kruste verbrannt, in den Rissen glüht er noch. Stützt sich auf seinen Schürhaken, reißt ihn über die Schulter und schlägt ihn von oben herunter."""
from fotofigur import *
RAHMEN=(560,400,80)
def baue():
    global A
    A,o,K=figur('koehler',2.8,{'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R')},relief=.75,fleck=.7)
    A.o.rotation_euler=(0,0,math.radians(-24)); return A
def steh(): return {'becken':(2,0,0,0,0,-.03),'bauch':(4,0,0),'brust':(5,0,0),'hals':(-1,0,0),'kopf':(-9,0,-4),'arm.L':(-8,0,0),'elle.L':(-18,0,0),'hand.L':(4,0,0),'arm.R':(-6,0,0),'elle.R':(0,0,0),'hand.R':(-2,0,0),'stange':(4,0,0),**fuesse((0,0,0,.02,-.06,0),(0,0,0,-.02,.06,0))}
def haltung(z,u,f):
    Z=steh()
    if z=='r':   # schwerer Atem, der ganze Brustkorb hebt sich, einmal je Runde rollt er die Schultern und hebt den Blick
        a=welle(u,2); s=welle(u)
        H=H_(Z,{'becken':(0,1.2*s,1.6*s,.03*s,0,-.010*a),'bauch':(-.8*a,0,0),'brust':(-2.2*a,-1*s,2*welle(u,1,-.08)),'schulter.L':(0,-2.2*welle(u,2,-.06),0),'schulter.R':(0,1.6*welle(u,2,-.06),0),'hals':(1.4*a,1*s,3*welle(u,1,-.14)),'kopf':(2.4*welle(u,2,-.12)-2*s,3*welle(u,1,-.2),8*welle(u,1,-.18)),'arm.L':(3*welle(u,1,-.1),-1.6*a,0),'elle.L':(-5*welle(u,2,-.15),0,0),'hand.L':(7*welle(u,2,-.25),0,0),'arm.R':(1.4*a,-.8*a,0),'elle.R':(-1.2*a,0,0),'stange':(-.4*a,0,0)})
    elif z=='a':
        hol=H_(Z,{'becken':(-7,0,16,0,.14,-.14),'bauch':(-7,0,8),'brust':(-12,0,12),'hals':(-2,0,-8),'kopf':(8,0,-18),'arm.R':(-62,8,0),'elle.R':(-82,0,0),'hand.R':(-14,0,0),'stange':(-34,0,0),'arm.L':(-20,0,0),'elle.L':(-34,0,0)})
        hieb=H_(Z,{'becken':(10,0,-18,0,-.30,-.20),'bauch':(8,0,-9),'brust':(10,0,-14),'hals':(-4,0,5),'kopf':(-10,0,14),'arm.R':(-52,-8,0),'elle.R':(-4,0,0),'hand.R':(-6,0,0),'stange':(-24,0,0),'arm.L':(14,-8,0),'elle.L':(-26,0,0),'z_fuss.L':(0,0,0,0,-.40,0),'z_fuss.R':(24,0,0,0,.20,.07)})
        nach=H_(hieb,{'becken':(3,0,-4,0,-.02,-.05),'brust':(3,0,-3),'arm.R':(16,0,0),'hand.R':(4,0,0),'stange':(6,0,0),'arm.L':(8,-4,0)})
        H=lage(u,[(0,Z),(.38,hol),(.47,H_(hol,{'brust':(-4,0,2),'arm.R':(-8,0,0),'stange':(-6,0,0)})),(.6,hieb),(.70,nach),(1,Z)])
    elif z=='t':   # er weicht kaum, nur der Oberkörper reißt nach hinten
        H=lage(u,[(0,H_(Z,{'becken':(-8,0,8,0,.11,-.07),'bauch':(-9,0,5),'brust':(-13,0,10),'hals':(-8,0,0),'kopf':(-10,7,10),'arm.L':(-22,-9,0),'elle.L':(-24,0,0),'arm.R':(-12,10,0),'elle.R':(-10,0,0),'stange':(16,0,0),'z_fuss.R':(0,0,0,0,.14,0)})),(.4,H_(Z,{'becken':(6,0,0,0,.04,-.08),'brust':(9,0,0),'kopf':(10,0,0),'arm.L':(10,0,0),'arm.R':(4,0,0),'stange':(-6,0,0)})),(1,Z)])
    else:   # auf die Knie, er hält sich noch am Haken, dann kippt er nach vorn
        knie=H_(Z,{'becken':(4,0,8,0,.05,-.74),'bauch':(8,0,0),'brust':(12,0,0),'kopf':(22,0,0),'arm.L':(-16,-12,0),'elle.L':(10,0,0),'arm.R':(-46,6,0),'elle.R':(-20,0,0),'stange':(30,0,0),'z_fuss.L':(0,0,0,0,-.10,0),'z_fuss.R':(55,0,0,0,.50,.10)}); lieg=H_(Z,{'becken':(78,18,14,0,-.25,-1.09),'bauch':(-6,0,0),'brust':(-8,0,0),'hals':(-6,0,12),'kopf':(-2,8,22),'arm.L':(6,-6,0),'elle.L':(16,0,0),'arm.R':(4,4,0),'elle.R':(4,0,0),'stange':(-2,0,0),'schenkel.L':(-8,-3,0),'schenkel.R':(-14,5,0),'bein.L':(6,0,0),'bein.R':(15,0,0),'fuss.L':(44,0,0),'fuss.R':(44,0,0),**FREI}); lieg.update({k:knie[k] for k in ('z_fuss.L','z_fuss.R')})
        H=lage(u,[(0,H_(Z,{'kopf':(-16,0,10),'brust':(-12,0,6),'arm.L':(-20,-8,0)})),(.28,knie),(.5,lieg),(.6,H_(lieg,{'becken':(-3,0,0,0,0,.05),'kopf':(-6,0,0)})),(.72,lieg),(1,lieg)])
    A.stelle(H,f)
