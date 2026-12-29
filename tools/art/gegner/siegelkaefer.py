"""Siegelkäfer (Foto des Auftraggebers): Hirschkäfer groß wie ein Hund, auf dem Panzer ein Wachssiegel, Kopf, Zangen und Vorderbeine sind Tuschezeichnung. Trippelt heran, richtet sich auf und schnappt zu; stirbt auf dem Rücken."""
from fotofigur import *
RAHMEN=(620,330,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]; B=('1.L','1.R','2.L','3.L','3.R')
def baue():
    global A
    A,o,K=figur('siegelkaefer',.95,{'s'+b:(2,'f'+b) for b in B},relief=.6,rau=.45); A.o.rotation_euler=(0,0,math.radians(-66)); return A
Z={'leib':(0,0,0,0,0,-.03)}
def zange(k): return {'zange.R':(-16*k,0,-9*k),'zange.L':(15*k,0,9*k)}   # auf, minus: zu
def lauf(u,S_,k=1.):   # Dreifußgang: drei Beine stehen immer
    H={}
    for b,p in (('1.L',0),('2.L',.5),('3.L',0),('1.R',.5),('3.R',.5)):
        q=(u+p)%1; y,z=(S_*(q/.55-.5),0) if q<.55 else (S_*(.5-weich((q-.55)/.45)),.11*math.sin(math.pi*(q-.55)/.45)); H['z_f'+b]=(0,0,0,0,y*k,z*k)
    return H
def gang(u,f): A.stelle(H_(Z,{'leib':(1.5*welle(u,2),2*welle(u),2*welle(u),0,0,-.02+.015*welle(u,2)),'kopf':(3*welle(u,2,.2),0,3*welle(u,1,.1))},zange(.3+.3*welle(u,2)),lauf(u,.34)),f)
R=H_(Z,zange(.25),{'leib':(-4,2,4,0,.02,.02),'kopf':(-6,0,4),'z_f1.L':(0,0,0,0,-.10,0),'z_f1.R':(0,0,0,0,.05,0)})
def haltung(z,u,f):
    if z=='r':   # sitzt da und atmet mit dem ganzen Panzer, die Zangen tasten, ein Bein putzt
        a=welle(u,2); t=max(0,math.sin(2*math.pi*(u-.15)))**2; H=H_(R,zange(.5*max(0,welle(u,3))),{'leib':(1.6*a,1.6*welle(u),1.4*welle(u,1,-.1),.01*welle(u),0,-.016*a),'brust':(-1.2*a,0,2*welle(u,1,-.12)),'kopf':(3*welle(u,2,-.12),3*welle(u),7*welle(u,1,-.18)),'z_f1.L':(-20*t,0,0,0,-.05*t,.14*t),'z_f1.R':(0,0,0,0,0,.05*max(0,welle(u,2,.3)))})
    elif z=='h':   # droht: hebt die Zangen hoch, klappt sie dreimal zu und schüttelt sich
        droht=lambda k:H_(R,zange(1.6*k-.3),{'leib':(-13,0,0,0,.08,.10),'brust':(-6,0,0),'kopf':(-14,0,0),'z_f1.L':(-20,0,0,0,-.10,.18),'z_f1.R':(-20,0,0,0,-.10,.20)}); sch=lambda k:H_(R,{'leib':(3,7*k,4*k,.02*k,0,-.02),'kopf':(4,0,-10*k)})
        H=lage(u,[(0,R),(.20,droht(1)),(.27,droht(0)),(.34,droht(1)),(.40,droht(0)),(.47,droht(1)),(.60,sch(1)),(.67,sch(-1)),(.74,sch(.7)),(.81,sch(-.4)),(1,R)])
    elif z=='a':
        hol=H_(Z,zange(1.9),{'leib':(-24,0,0,0,.20,.20),'brust':(-8,0,0),'kopf':(-18,0,0),'z_f1.L':(-40,0,0,.02,-.02,.44),'z_f1.R':(-40,0,0,-.02,-.02,.46),'z_f2.L':(-6,0,0,0,.0,.06)})
        hieb=H_(Z,zange(-.9),{'leib':(9,0,0,0,-.34,-.08),'brust':(4,0,0),'kopf':(6,0,0),'z_f1.L':(0,0,0,.04,-.42,0),'z_f1.R':(0,0,0,-.04,-.40,0),'z_f2.L':(0,0,0,0,-.22,0),'z_f3.L':(8,0,0,0,-.06,0),'z_f3.R':(8,0,0,0,-.06,0)})
        reisst=lambda k:H_(hieb,{'kopf':(-4,8*k,12*k),'brust':(0,4*k,6*k),'leib':(-2,3*k,4*k)})
        H=lage(u,[(0,R),(.38,hol),(.48,H_(hol,zange(.4),{'leib':(-4,0,0,0,.02,.03)})),(.555,H_(hol,{'leib':(26,0,0,0,-.40,-.14)},zange(.2))),(.6,hieb),(.67,reisst(1)),(.74,reisst(-.8)),(1,R)])
        w=weich(u,.02,.10)*(1-weich(u,.24,.34)) if u<.5 else weich(u,.76,.84)*(1-weich(u,.94,1)); H=H_(H,mal(lauf((u*3)%1,.24),w))
    elif z=='t':
        H=lage(u,[(0,H_(Z,zange(1.2),{'leib':(-14,-9,9,0,.20,.05),'brust':(-6,0,4),'kopf':(-16,0,14),'z_f1.L':(-20,0,0,.04,.05,.26),'z_f1.R':(-20,0,0,-.04,.05,.20)})),(.42,H_(Z,zange(-.4),{'leib':(6,3,-2,0,.05,-.06),'kopf':(8,0,-4)})),(1,R)])
    else:   # wirft es auf den Rücken, die Beine rudern und rollen sich ein
        def ruecken(k,r): return {**{'ik:s'+b:0 for b in B},**{'leib':(0,176,0,.0,.0,HOCH),'kopf':(-10,0,6)},**{'k'+b:(10*r*(1 if i%2 else -1),(-26 if b[-1]=='L' else 26)*k,0) for i,b in enumerate(B)},**{'s'+b:(-8*r,(-52 if b[-1]=='L' else 52)*k,0) for b in B}}
        kipp={**{'ik:s'+b:.0 for b in B},'leib':(-10,86,0,.10,.05,.18),'kopf':(-14,0,8),**{'k'+b:(0,(-10 if b[-1]=='L' else 14),0) for b in B}}
        H=lage(u,[(0,H_(Z,{**{'ik:s'+b:1 for b in B}},{'leib':(-16,0,0,0,.1,.10)},zange(1.4))),(.20,kipp),(.40,ruecken(.2,1)),(.50,ruecken(.5,-1)),(.60,ruecken(.6,1)),(.74,ruecken(1,-.3)),(1,ruecken(1.1,0))])
    A.stelle(H,f)
HOCH=-.10   # so tief liegt er, wenn der Panzer den Boden berührt
