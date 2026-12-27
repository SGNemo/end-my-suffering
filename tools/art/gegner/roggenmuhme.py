"""Roggenmuhme (Foto des Auftraggebers): alte Frau im Strohkleid, Gesicht tief in der Kapuze, lange schwarze Krallen. Geduckt und lauernd, reißt mit beiden Händen von oben."""
from fotofigur import *
RAHMEN=(470,350,80)
def baue():
    global A
    A,o,K=figur('roggenmuhme',2.95,{'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R')},relief=.6)
    A.o.rotation_euler=(0,0,math.radians(-36)); return A
def steh(): return {'becken':(4,0,0,0,0,-.05),'bauch':(8,0,0),'brust':(9,0,0),'hals':(4,0,0),'kopf':(-10,0,-4),'arm.L':(-22,-4,0),'elle.L':(-34,0,0),'hand.L':(8,0,0),'arm.R':(-14,4,0),'elle.R':(-26,0,0),'hand.R':(6,0,0),'klaue.L':(-6,0,0),'klaue.R':(-6,0,0),**fuesse((0,0,0,.02,-.10,0),(0,0,0,-.02,.08,0))}
def haltung(z,u,f):
    Z=steh()
    if z=='r':
        a=welle(u,2); s=welle(u); g=lambda p:9*welle(u,3,p)
        H=H_(Z,{'becken':(0,.9*s,1.5*s,.03*s,0,-.010*a),'bauch':(-.6*a,0,0),'brust':(-1.6*a,-.8*s,2*welle(u,1,-.08)),'hals':(1*a,0,3*welle(u,1,-.15)),'kopf':(1.4*welle(u,2,-.12),3*welle(u,1,-.2),7*welle(u,1,-.18)),'arm.L':(3*welle(u,2,-.1),-2*a,0),'elle.L':(-5*welle(u,1,.1),0,0),'hand.L':(6*welle(u,2,.2),0,4*s),'klaue.L':(g(0),0,0),'arm.R':(3*welle(u,2,.05),2*a,0),'elle.R':(-5*welle(u,1,.4),0,0),'hand.R':(6*welle(u,2,.45),0,-4*s),'klaue.R':(g(.4),0,0)})
    elif z=='a':
        hol=H_(Z,{'becken':(-8,0,0,0,.12,-.10),'bauch':(-10,0,0),'brust':(-16,0,0),'hals':(-4,0,0),'kopf':(16,0,0),'arm.L':(-112,-22,0),'elle.L':(-22,0,0),'hand.L':(-26,0,0),'klaue.L':(-22,0,0),'arm.R':(-122,24,0),'elle.R':(-26,0,0),'hand.R':(-26,0,0),'klaue.R':(-22,0,0)})
        hieb=H_(Z,{'becken':(16,0,0,0,-.24,-.24),'bauch':(14,0,0),'brust':(16,0,0),'hals':(-10,0,0),'kopf':(-24,0,0),'arm.L':(-30,14,0),'elle.L':(10,0,0),'hand.L':(20,0,0),'klaue.L':(26,0,0),'arm.R':(-38,-14,0),'elle.R':(6,0,0),'hand.R':(20,0,0),'klaue.R':(26,0,0),'z_fuss.L':(0,0,0,0,-.34,0),'z_fuss.R':(16,0,0,0,.16,.05)})
        nach=H_(hieb,{'becken':(6,0,0,0,-.03,-.05),'arm.L':(38,10,0),'arm.R':(44,-10,0),'elle.L':(8,0,0),'elle.R':(8,0,0),'hand.L':(6,0,0),'hand.R':(6,0,0)})
        H=lage(u,[(0,Z),(.38,hol),(.47,H_(hol,{'brust':(-3,0,0),'arm.L':(-6,0,0),'arm.R':(-6,0,0)})),(.6,hieb),(.70,nach),(1,Z)])
    elif z=='t':
        H=lage(u,[(0,H_(Z,{'becken':(-12,0,10,0,.12,-.08),'bauch':(-10,0,4),'brust':(-15,0,10),'hals':(-8,0,0),'kopf':(-14,8,10),'arm.L':(-30,-28,0),'elle.L':(-20,0,0),'hand.L':(-20,0,0),'arm.R':(-26,30,0),'elle.R':(-22,0,0),'hand.R':(-20,0,0),'z_fuss.R':(0,0,0,0,.16,0)})),(.4,H_(Z,{'becken':(6,0,0,0,.05,-.08),'brust':(9,0,0),'kopf':(10,0,0),'arm.L':(12,0,0),'arm.R':(10,0,0)})),(1,Z)])
    else:
        knie=H_(Z,{'becken':(6,0,8,0,.05,-.80),'bauch':(8,0,0),'brust':(12,0,0),'kopf':(24,0,0),'arm.L':(-20,-14,0),'arm.R':(-14,14,0),'elle.L':(10,0,0),'elle.R':(10,0,0),'z_fuss.L':(0,0,0,0,-.10,0),'z_fuss.R':(55,0,0,0,.50,.10)}); lieg=H_(Z,{'becken':(80,20,14,0,-.25,-1.28),'bauch':(-8,0,0),'brust':(-10,0,0),'hals':(-8,0,14),'kopf':(-4,8,26),'arm.L':(-100,-18,0),'elle.L':(16,0,0),'arm.R':(-110,16,0),'elle.R':(10,0,0),'schenkel.L':(-8,-2,0),'schenkel.R':(-14,4,0),'bein.L':(4,0,0),'bein.R':(14,0,0),'fuss.L':(46,0,0),'fuss.R':(46,0,0),**FREI}); lieg.update({k:knie[k] for k in ('z_fuss.L','z_fuss.R')})
        H=lage(u,[(0,H_(Z,{'kopf':(-22,0,12),'brust':(-12,0,6),'arm.L':(-30,-20,0),'arm.R':(-30,20,0)})),(.28,knie),(.5,lieg),(.6,H_(lieg,{'becken':(-3,0,0,0,0,.05),'kopf':(-6,0,0)})),(.72,lieg),(1,lieg)])
    A.stelle(H,f)
