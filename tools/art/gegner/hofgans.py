"""Hofgans (Foto des Auftraggebers): Gans mit Samthalsband und Schild, Kopf und Hals sind Tuschezeichnung. Watschelt schnell heran, reckt die Flügel, schießt mit langem Hals vor und beißt."""
from fotofigur import *
from galgenrabe import offene_fluegel,schlage
RAHMEN=(520,330,75); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]
IK={'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R')}
def baue():
    global A,FL
    A,o,K=figur('hofgans',1.55,IK,relief=.6,fleck=.25); FL=offene_fluegel(A,'hofgans',460,.0040,(('nah','L',(125,186),SCHULTER[0]),('fern','R',(100,178),SCHULTER[1]))); A.o.rotation_euler=(0,0,math.radians(-70)); A.o.location=(.1,0,0); return A
SCHULTER=((.20,-.22,.92),(-.14,-.24,.94))
def stelle(H,f):
    H=dict(H); o,w=(tuple(H.pop('offen',(0,0,0)))+(0,0))[:2]; A.stelle(H,f); schlage(FL,max(0,min(1,o)),w,f)
Z={'becken':(0,0,0,0,0,-.03),**fuesse()}
ST={'ik:bein.L':1,'ik:bein.R':1}
def lang(k):   # der Hals streckt sich nach vorn, der Kopf bleibt waagerecht
    return {'brust':(10*k,0,0),'hals':(32*k,0,0),'hals2':(30*k,0,0),'kopf':(-66*k,0,0)}
def gang(u,f):   # Watscheln: der Bauch schaukelt über dem Standbein, der Kopf bleibt vorn stehen und ruckt nach
    H={'becken':(3*welle(u,2),9*welle(u),6*welle(u,1,.25),.05*welle(u),0,.03*abs(welle(u))),'brust':(2,-3*welle(u),-4*welle(u,1,.25)),'hals':(8+8*welle(u,2,.1),0,0),'hals2':(4-6*welle(u,2,.1),0,0),'kopf':(-10-3*welle(u,2,.1),-5*welle(u),0),'schwanz':(0,0,14*welle(u,1,.1)),'offen':(1,.68+.24*welle(u,2),0)}
    for s,p in (('L',0),('R',.5)):
        t=(u+p)%1; y,z=(.17*(4*t-1),0) if t<.5 else (.17*(1-2*weich((t-.5)*2)),.15*math.sin(math.pi*(t-.5)*2)); H[f'z_fuss.{s}']=(200*z,0,0,0,y,z)
    stelle(H_(Z,H),f)
R=H_(Z,{'becken':(5,3,-4,.02,0,-.04),'brust':(6,0,0),'hals':(16,0,-6),'hals2':(12,4,0),'kopf':(-30,6,-6),'schwanz':(10,0,0),'z_fuss.R':(0,0,0,0,-.12,0),'z_fuss.L':(0,0,0,0,.05,0)})   # drohend: Hals schräg vor, ein Fuß voraus, Schwanz hoch
def haltung(z,u,f):
    if z=='r':   # steht nie still: Sie wiegt sich, der Hals pendelt wie eine Schlange, der Kopf ruckt
        a=welle(u,2); ruck=lambda P:[sum((b-c)*weich((u-t)/.04) for t,b,c in zip((.12,.36,.58,.82),P,(P[-1],)+P[:-1]))+P[-1]][0]; zisch=weich((u-.60)/.06)-weich((u-.76)/.10)
        H=H_(R,{'becken':(1.6*a,3.4*welle(u),2*welle(u),.028*welle(u),0,-.014*a),'brust':(-1.2*a,0,0),'hals':(3*a+14*zisch,0,ruck((8,-6,2,0))),'hals2':(ruck((4,-3,5,0)),0,5*welle(u,1,.15)),'kopf':(ruck((4,-6,2,0))-14*zisch,ruck((8,-6,4,0)),ruck((14,-12,6,0))),'schwanz':(2*a,0,ruck((10,-10,8,0)))})
    elif z=='h':   # reißt die Flügel auf, zischt mit langem Hals und schüttelt sich zurecht
        z_=lambda k,w:H_(Z,lang(.75+.1*k),{'becken':(-4,0,0,0,-.04,0),'hals':(0,0,8*k),'kopf':(0,0,-10*k),'schwanz':(14,0,0),'offen':(1,w,0),'z_fuss.R':(0,0,0,0,-.12,0),'z_fuss.L':(0,0,0,0,.05,0)}); sch=lambda k:H_(R,{'becken':(0,6*k,4*k),'hals':(-14,0,-4*k),'hals2':(-8,0,0),'kopf':(16,8*k,14*k),'schwanz':(0,0,24*k),'offen':(.35,.2,0)})
        H=lage(u,[(0,R),(.16,H_(Z,{'becken':(-10,0,0,0,.05,.02),'hals':(-12,0,0),'offen':(1,1.,0)})),(.28,z_(1,.8)),(.38,z_(-1,.95)),(.48,z_(.6,.75)),(.60,sch(1)),(.67,sch(-1)),(.74,sch(.7)),(.84,H_(R,{'offen':(0,0,0)})),(1,R)])
    elif z=='a':
        hol=H_(Z,{'becken':(-20,0,0,0,.10,.06),'brust':(-8,0,0),'hals':(-24,0,0),'hals2':(26,0,0),'kopf':(6,0,0),'schwanz':(12,0,0),'offen':(1,1.05,0),'z_fuss.R':(44,0,0,0,-.10,.24)})
        biss=H_(Z,lang(1),{'becken':(14,0,0,0,-.30,-.10),'brust':(10,0,0),'schwanz':(-16,0,0),'offen':(1,.55,0),'z_fuss.R':(0,0,0,0,-.40,0),'z_fuss.L':(24,0,0,0,.06,.02)})
        H=lage(u,[(0,R),(.10,H_(Z,{'becken':(6,0,0,0,.02,-.05),'offen':(.6,.2,0)})),(.36,hol),(.47,H_(hol,{'becken':(-3,0,0,0,.02,.01),'offen':(0,.1,0)})),(.6,biss),(.66,H_(biss,{'kopf':(0,14,16),'hals2':(0,0,8),'offen':(0,.2,0)})),(.72,H_(biss,{'kopf':(0,-14,-16),'hals2':(0,0,-8)})),(.86,H_(Z,lang(.3),{'becken':(4,0,0,0,-.10,-.02),'offen':(.7,.4,0)})),(1,R)])
    elif z=='t':
        H=lage(u,[(0,H_(Z,{'becken':(-22,-6,6,0,.14,.14),'brust':(-8,0,0),'hals':(-18,0,8),'hals2':(-10,0,0),'kopf':(-4,12,8),'schwanz':(12,0,0),'offen':(1,1.1,0),'z_fuss.R':(50,0,0,0,-.10,.22),'z_fuss.L':(36,0,0,0,.02,.12)})),(.4,H_(Z,{'becken':(8,0,0,0,.02,-.06),'hals':(10,0,0),'kopf':(6,-6,0),'offen':(.8,.3,0)})),(1,R)])
    else:   # ein letzter Flügelschlag, dann liegt sie flach, der Hals lang auf dem Boden
        lieg=H_(Z,{'becken':(8,-4,4,0,.02,-.56),'brust':(22,0,0),'hals':(36,0,0),'hals2':(26,0,-6),'kopf':(-84,-6,0),'schwanz':(-6,0,0),'offen':(.0,-.2,0),'schenkel.L':(54,0,0),'bein.L':(46,0,0),'fuss.L':(40,0,0),'schenkel.R':(46,0,0),'bein.R':(46,0,0),'fuss.R':(40,0,0),'ik:bein.L':0,'ik:bein.R':0})
        H=lage(u,[(0,H_(Z,ST,{'becken':(-16,0,0,0,.06,.06),'hals':(-12,0,6),'offen':(1,.9,0)})),(.20,H_(Z,ST,{'becken':(-20,-8,0,0,.08,.10),'hals':(-16,0,0),'kopf':(-10,0,0),'offen':(1,1.1,0),'z_fuss.R':(40,0,0,0,-.06,.14)})),(.48,H_(lieg,{'hals2':(-14,0,0),'offen':(.8,.1,0)})),(.60,H_(lieg,{'becken':(0,3,0,0,0,.03),'offen':(.45,-.1,0)})),(.76,lieg),(1,lieg)])
    stelle(H,f)
