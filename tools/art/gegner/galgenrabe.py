"""Galgenrabe (Foto des Auftraggebers): Rabe so groß wie ein Hund, ein Flügel ist Tuschezeichnung, am Fuß hängt noch der Strick. Hüpft flatternd heran, bäumt sich mit beiden Flügeln auf und hackt zu."""
from fotofigur import *
RAHMEN=(460,320,85)
IK={'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R')}
def baue():
    global A
    A,o,K=figur('galgenrabe',1.45,IK,relief=.6,fleck=.4); A.o.rotation_euler=(0,0,math.radians(-70)); A.o.location=(.15,0,0); return A
Z={'becken':(0,0,0,0,0,-.03),'fl1.L':(0,0,0),**fuesse()}
def fluegel(w,spreiz=1.):   # w: 0 angelegt, 1 hoch über dem Rücken, unter 0 nach unten geschlagen. Der gezeichnete Flügel hängt schräg am Körper, er hebt sich um zwei Achsen
    l=(46,-46,0) if w>0 else (10,-10,0); return {'fl1.L':tuple(v*w for v in l),'fl2.L':(20*w,-16*w,0),'fl1.R':(-66*w,0,18*spreiz*max(0,w)),'fl2.R':(-30*w,0,0)}
def in_der_luft(h,y=0.): return {'becken':(0,0,0,0,y,h),'z_fuss.L':(34*min(1,h*4),0,0,0,y+.10*min(1,h*4),h*.94),'z_fuss.R':(34*min(1,h*4),0,0,0,y+.06*min(1,h*4),h*.90)}
def gang(u,f):   # ein flatternder Hüpfer je Runde
    p=math.sin(math.pi*max(0,min(1,(u-.18)/.64))); k=weich(u/.18)*(1-weich((u-.18)/.14))+.7*weich((u-.78)/.10)*(1-weich((u-.90)/.10)); w=.75*math.sin(2*math.pi*(u*2-.12))*max(p,.0)+.12*k
    A.stelle(H_(Z,in_der_luft(.34*p),fluegel(w),{'becken':(8*k-7*p,0,0,0,0,-.10*k),'brust':(-3*p,0,0),'hals':(5*p-4*k,0,0),'kopf':(6*k,0,0),'schwanz':(-10*w,0,0)}),f)
def haltung(z,u,f):
    if z=='r':   # Rabenkopf: ruckt von Blick zu Blick, dazwischen steht er; einmal lüftet er die Flügel
        a=welle(u,2); ruck=lambda P:[sum((b-c)*weich((u-t)/.035) for t,b,c in zip((.12,.34,.52,.80),P,(P[-1],)+P[:-1]))+P[-1]][0]; k=weich((u-.56)/.07)-weich((u-.70)/.08)
        H=H_(Z,fluegel(.16*k+.012*a),{'becken':(.8*a+2*k,1*welle(u),0,0,0,-.008*a),'brust':(-1*a,0,0),'hals':(ruck((-4,6,-8,0)),0,ruck((10,-6,4,0))),'kopf':(ruck((6,-4,8,0)),ruck((14,-10,6,0)),ruck((16,-12,8,0))),'schwanz':(3*a-8*k,0,4*welle(u))})
    elif z=='a':
        hopp=lambda h,w,x,y=0.,**k: H_(Z,in_der_luft(h,y),fluegel(w),{'becken':(x,0,0),**k})
        hol=hopp(.34,1.05,-26,.04,brust=(-8,0,0),hals=(-20,0,0),kopf=(-10,0,0),schwanz=(16,0,0))
        hack=hopp(.10,-.10,24,-.20,brust=(12,0,0),hals=(26,0,0),kopf=(12,0,0),schwanz=(-14,0,0))
        H=lage(u,[(0,Z),(.07,hopp(0,.1,8)),(.16,hopp(.26,.7,-6)),(.25,hopp(.22,-.35,4)),(.33,hopp(.28,.6,-12)),(.45,hol),(.6,hack),(.67,H_(hack,{'hals':(-22,0,6),'kopf':(-8,8,6)})),(.74,H_(hack,{'hals':(-4,0,-5),'kopf':(0,-8,-6)})),(.86,hopp(.12,.55,-8)),(1,Z)])
    elif z=='t':
        H=lage(u,[(0,H_(Z,in_der_luft(.14,.10),fluegel(.75),{'becken':(-20,-8,8),'hals':(-20,0,10),'kopf':(-16,14,12),'schwanz':(14,0,0)})),(.4,H_(Z,fluegel(-.12),{'becken':(8,0,0,0,.03,-.07),'hals':(8,0,-4),'kopf':(6,-6,0)})),(1,Z)])
    else:   # ein letzter Flügelschlag, dann liegt er mit offenem Flügel da
        lieg=H_(Z,{'becken':(14,-16,8,.02,-.06,-.46),'brust':(8,0,0),'hals':(20,0,-14),'kopf':(8,-20,-10),'schwanz':(-14,0,0),'fl1.L':(16,-10,0),'fl2.L':(10,-6,0),'fl1.R':(-34,0,8),'fl2.R':(6,0,0),'z_fuss.L':(40,0,0,0,.22,.02),'z_fuss.R':(46,0,0,0,.26,.02)})
        H=lage(u,[(0,H_(Z,in_der_luft(.10),fluegel(.6),{'becken':(-16,0,0),'hals':(-14,0,8)})),(.22,H_(Z,in_der_luft(.16),fluegel(.9),{'becken':(-24,-16,0),'kopf':(-16,0,0)})),(.5,lieg),(.62,H_(lieg,{'fl1.L':(12,-10,0),'fl1.R':(-12,0,0),'becken':(0,3,0,0,0,.03)})),(.76,lieg),(1,lieg)])
    A.stelle(H,f)
