"""Butzemann (Foto des Auftraggebers): in Lumpen gewickelt, leere Augenlöcher, schleppt einen geflickten Sack. Geht tief, springt vor und schwingt den Sack über die Schulter hinterher, der Sack kommt immer nach dem Körper an."""
from fotofigur import *
RAHMEN=(480,340,80)
def baue():
    global A
    A,o,K=figur('butzemann',2.72,{'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R')},relief=.55)
    A.o.rotation_euler=(0,0,math.radians(-24)); return A
def steh(): return {'becken':(-3,0,0,0,0,-.04),'bauch':(-3,0,0),'brust':(-3,0,0),'hals':(-9,0,0),'kopf':(-17,0,-5),'arm.L':(-10,0,0),'elle.L':(-22,0,0),'arm.R':(-16,0,0),'elle.R':(-28,0,0),'hand.L':(6,0,0),'hand.R':(6,0,0),**fuesse((0,0,0,.02,-.06,0),(0,0,0,-.02,.06,0))}
def haltung(z,u,f):
    Z=steh(); sw=0; sd=0
    if z=='r':
        a=welle(u,2); s=welle(u)
        H=H_(Z,{'becken':(0,1.6*s,2*s,.05*s,0,-.014*a),'bauch':(-.8*a,-.8*s,0),'brust':(-1.8*a,-1.2*s,2*welle(u,1,-.08)),'hals':(1.2*a,2*s,4*welle(u,1,-.14)),'kopf':(2*welle(u,2,-.12),7*welle(u,1,-.16),9*welle(u,1,-.2)),'arm.L':(4*welle(u,1,-.1),-1.5*a,0),'elle.L':(-4*welle(u,2,-.15),0,0),'hand.L':(8*welle(u,2,-.25),0,0),'arm.R':(-5*welle(u,1,-.12),1.5*a,0),'elle.R':(-4*welle(u,2,.1),0,0),'hand.R':(8*welle(u,2,.2),0,0)}); sw=3*welle(u,2,-.2); sd=4*welle(u,1,-.2)
    elif z=='a':
        hol=H_(Z,{'becken':(4,0,14,.0,.16,-.26),'bauch':(4,0,8),'brust':(4,0,12),'hals':(-4,0,-6),'kopf':(-8,0,-14),'arm.L':(20,-12,0),'elle.L':(-28,0,0),'hand.L':(-14,0,0),'arm.R':(34,14,0),'elle.R':(-30,0,0),'hand.R':(-14,0,0)})
        hieb=H_(Z,{'becken':(10,0,-16,0,-.34,-.14),'bauch':(3,0,-8),'brust':(2,0,-14),'hals':(-6,0,4),'kopf':(-10,0,12),'arm.L':(-66,6,0),'elle.L':(12,0,0),'hand.L':(-10,0,0),'arm.R':(-84,-6,0),'elle.R':(8,0,0),'hand.R':(-10,0,0),'z_fuss.L':(0,0,0,0,-.44,0),'z_fuss.R':(26,0,0,0,.22,.08)})
        pack=H_(hieb,{'becken':(4,0,-4,0,.02,-.06),'arm.L':(10,16,0),'elle.L':(-52,0,0),'hand.L':(26,0,0),'arm.R':(10,-16,0),'elle.R':(-56,0,0),'hand.R':(26,0,0)})
        H=lage(u,[(0,Z),(.38,hol),(.46,H_(hol,{'becken':(2,0,2,0,.02,-.04)})),(.6,hieb),(.72,pack),(1,Z)]); w=lage(u,[(0,{'x':(0,)}),(.42,{'x':(-10,)}),(.56,{'x':(-22,)}),(.68,{'x':(26,)}),(.82,{'x':(-9,)}),(1,{'x':(0,)})])['x'][0]; sw=w; sd=-w*.3
    elif z=='t':
        H=lage(u,[(0,H_(Z,{'becken':(-9,0,-4,0,.13,-.10),'bauch':(-8,0,-3),'brust':(-10,0,-6),'hals':(-8,0,0),'kopf':(-4,8,4),'arm.L':(-34,-26,0),'elle.L':(4,0,0),'arm.R':(-28,26,0),'elle.R':(4,0,0),'z_fuss.R':(0,0,0,0,.16,0)})),(.4,H_(Z,{'becken':(7,0,0,0,.05,-.10),'brust':(9,0,0),'kopf':(12,-8,0),'arm.L':(12,0,0),'arm.R':(12,0,0)})),(1,Z)]); sw=lage(u,[(0,{'x':(-16,)}),(.3,{'x':(18,)}),(.6,{'x':(-8,)}),(1,{'x':(0,)})])['x'][0]
    else:   # er bricht in die Knie, der Sack drückt ihn mit dem Gesicht voran zu Boden
        knie=H_(Z,{'becken':(4,0,8,0,.05,-.70),'bauch':(4,0,0),'brust':(6,0,0),'kopf':(12,0,0),'arm.L':(-16,-10,0),'arm.R':(-14,14,0),'elle.L':(10,0,0),'elle.R':(10,0,0),'z_fuss.L':(0,0,0,0,-.10,0),'z_fuss.R':(55,0,0,0,.50,.10)}); lieg=H_(Z,{'becken':(72,14,14,0,-.25,-1.08),'bauch':(-4,0,0),'brust':(-6,0,0),'hals':(0,0,10),'kopf':(6,8,18),'arm.L':(-70,-14,0),'elle.L':(14,0,0),'arm.R':(-104,16,0),'elle.R':(10,0,0),'schenkel.L':(-6,-4,0),'schenkel.R':(-14,6,0),'bein.L':(8,0,0),'bein.R':(18,0,0),'fuss.L':(42,0,0),'fuss.R':(42,0,0),**FREI}); lieg.update({k:knie[k] for k in ('z_fuss.L','z_fuss.R')})
        H=lage(u,[(0,H_(Z,{'kopf':(-4,8,6),'brust':(-10,0,6)})),(.28,knie),(.5,lieg),(.6,H_(lieg,{'becken':(-3,0,0,0,0,.05),'kopf':(-6,0,0)})),(.72,lieg),(1,lieg)]); sw=lage(u,[(0,{'x':(-8,)}),(.3,{'x':(-6,)}),(.52,{'x':(10,)}),(.64,{'x':(16,)}),(1,{'x':(13,)})])['x'][0]
    H['sack']=(sw,sd,0); A.stelle(H,f)
