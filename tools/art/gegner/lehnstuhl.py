"""Lehnstuhl (Foto des Auftraggebers): Sessel mit Tatzen, Klauenhänden und einem Maul im Polster, die Lehne ist Tuschezeichnung. Trabt wie ein Hund, bäumt sich auf den Hinterbeinen auf und greift mit beiden Armen zu; stirbt auf dem Rücken."""
from fotofigur import *
RAHMEN=(700,420,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]; FU=('vbein.R','vbein.L','hbein.R','hbein.L')
def baue():
    global A
    A,o,K=figur('lehnstuhl',2.45,{b:(2,b.replace('bein','fuss')) for b in FU},relief=.6,rau=.75); A.o.rotation_euler=(0,0,math.radians(-40)); return A
Z={'becken':(0,0,0,0,0,-.05)}
def fuss(v=(0,0,0),h=(0,0,0),r=(0,0)):   # Tatzen: vorn und hinten (seitlich, vor, hoch), rechte und linke gegeneinander versetzt
    return {f'z_{q}fuss.{s}':(d if q=='v' else 0,0,0,p[0]*k,p[1]+k*e,p[2]) for q,p,e,d in (('v',v,r[0],30*min(1,v[2]*2)),('h',h,r[1],0)) for s,k in (('L',1),('R',-1))}
def gang(u,f):   # Trab: über Kreuz, das ganze Möbel wippt
    H={'becken':(3*welle(u,2,.1),2.4*welle(u),0,0,0,-.03+.05*abs(welle(u))),'lehne':(-3*welle(u,2),0,0),'arm.R':(-8+6*welle(u,1),0,0),'arm.L':(-8-6*welle(u,1),0,0),'klaue.R':(10*welle(u,2),0,0),'klaue.L':(10*welle(u,2,.2),0,0)}
    for b,p in (('v.L',0),('h.R',0),('v.R',.5),('h.L',.5)):
        q,s=b.split('.'); t=(u+p)%1; y,z=(.20*(4*t-1),0) if t<.5 else (.20*(1-2*weich((t-.5)*2)),.15*math.sin(math.pi*(t-.5)*2)); H[f'z_{q}fuss.{s}']=(30*z/.15 if z else 0,0,0,0,y,z)
    A.stelle(H_(Z,H),f)
R=H_(Z,{'becken':(7,3,0,.02,0,-.03),'lehne':(-9,-5,0),'arm.R':(3,2,0),'arm.L':(4,-2,0)},{'z_vfuss.R':(0,0,0,-.03,-.16,0),'z_vfuss.L':(0,0,0,.02,.05,0),'z_hfuss.R':(0,0,0,0,.08,0)})   # lauert wie ein Hund: vorn tief, eine Tatze vor, die Lehne zurückgelegt
def haltung(z,u,f):
    if z=='r':   # tut so, als wäre er ein Sessel. Nur die Finger trommeln und das Polster atmet
        a=welle(u,2); s=welle(u); t=lambda p:10*max(0,welle(u,3,p))*weich(.5+.8*welle(u,1,.1)); H=H_(R,{'becken':(1.8*a,2.2*s,1.5*s,.03*s,0,-.022*a),'lehne':(-3*welle(u,2,-.08),2.4*welle(u,1,-.12),0),'arm.R':(-3*welle(u,1,-.2),0,0),'arm.L':(3*welle(u,1,-.25),0,0),'hand.R':(-.5*t(0),0,0),'klaue.R':(t(-.1),0,0),'hand.L':(-.5*t(-.4),0,0),'klaue.L':(t(-.5),0,0)})
    elif z=='h':   # streckt sich, die Klauen fahren weit aus, dann schüttelt er sich
        streck=H_(R,{'becken':(12,0,0,0,.08,-.05),'lehne':(-14,0,0),'arm.R':(-7,4,-4),'arm.L':(-7,-4,4),'hand.R':(-22,0,0),'hand.L':(-22,0,0),'klaue.R':(-40,0,0),'klaue.L':(-40,0,0)}); sch=lambda k:H_(R,{'becken':(-4,5*k,4*k,.02*k,0,.02),'lehne':(4,-9*k,0),'arm.R':(6*k,0,0),'arm.L':(-6*k,0,0),'klaue.R':(20,0,0),'klaue.L':(20,0,0)})
        H=lage(u,[(0,R),(.26,streck),(.42,H_(streck,{'becken':(2,0,0,0,.01,-.01),'klaue.R':(-10,0,0),'klaue.L':(-10,0,0)})),(.54,sch(1)),(.61,sch(-1)),(.68,sch(.8)),(.75,sch(-.6)),(.86,H_(R,{'lehne':(3,0,0)})),(1,R)])
    elif z=='a':
        hol=H_(Z,{'becken':(-24,0,0,0,.18,.16),'lehne':(-8,0,0),'arm.R':(-34,14,18),'arm.L':(-34,-14,-18),'hand.R':(-40,0,0),'hand.L':(-40,0,0),'klaue.R':(-46,0,0),'klaue.L':(-46,0,0)},fuss(v=(.06,-.08,.52),r=(.10,0)))
        hieb=H_(Z,{'becken':(9,0,0,0,-.42,-.10),'lehne':(12,0,0),'arm.R':(4,0,-14),'arm.L':(4,0,14),'hand.R':(-16,0,0),'hand.L':(-16,0,0),'klaue.R':(-20,0,0),'klaue.L':(-20,0,0)},fuss(v=(.05,-.46,0),h=(0,.06,0),r=(.10,-.12)))
        H=lage(u,[(0,R),(.14,H_(Z,{'becken':(6,0,0,0,.04,-.12),'lehne':(6,0,0)})),(.40,hol),(.48,H_(hol,{'becken':(-4,0,0,0,.02,.02),'klaue.R':(-10,0,0),'klaue.L':(-10,0,0)})),(.6,hieb),(.67,H_(hieb,{'becken':(4,0,0,0,-.03,-.05),'klaue.R':(48,0,0),'klaue.L':(48,0,0),'hand.R':(20,0,0),'hand.L':(20,0,0)})),(.84,H_(Z,{'becken':(3,0,0,0,-.10,-.07),'lehne':(3,0,0)},fuss(v=(0,-.10,.10)))),(1,R)])
    elif z=='t':
        H=lage(u,[(0,H_(Z,{'becken':(-15,0,0,0,.20,.08),'lehne':(-14,3,0),'arm.R':(-46,10,0),'arm.L':(-14,-8,0),'hand.R':(-30,0,0),'klaue.R':(-30,0,0),'klaue.L':(-30,0,0)},fuss(v=(.04,-.02,.32),r=(.06,0)))),(.42,H_(Z,{'becken':(5,0,0,0,.02,-.05),'lehne':(6,0,0),'klaue.R':(16,0,0),'klaue.L':(16,0,0)})),(1,R)])
    else:   # kippt nach hinten, die Beine in der Luft, zappelt noch einmal
        luft=lambda k:{f'{q}{t}.{s}':(w*k,0,0) for q in 'vh' for t,w in (('schenkel',-14),('bein',26),('fuss',18)) for s in 'LR'}
        kipp=H_(Z,{'becken':(-46,0,0,0,.42,.10),'lehne':(-6,0,0),'arm.R':(-40,12,0),'arm.L':(-40,-12,0),'klaue.R':(-40,0,0),'klaue.L':(-40,0,0),**{'ik:'+b:0 for b in FU}},luft(.6)); lieg=H_(Z,{'becken':(-88,0,0,0,.70,-.36),'lehne':(-4,0,0),'arm.R':(26,20,0),'arm.L':(10,-20,0),'hand.R':(10,0,0),'klaue.R':(10,0,0),'klaue.L':(-20,0,0),**{'ik:'+b:0 for b in FU}},luft(1))
        vor=H_(Z,{'becken':(-20,0,0,0,.18,.10),'lehne':(-10,0,0),'arm.R':(-40,10,0),'arm.L':(-30,-10,0),'klaue.R':(-40,0,0),'klaue.L':(-40,0,0)},fuss(v=(.05,-.06,.45)),{'ik:'+b:1 for b in FU})
        H=lage(u,[(0,H_(Z,{'lehne':(-5,0,0)},{'ik:'+b:1 for b in FU})),(.18,vor),(.34,kipp),(.5,lieg),(.58,H_(lieg,{'becken':(4,0,0,0,0,.05)},luft(-.6))),(.70,lieg),(1,lieg)])
    A.stelle(H,f)
