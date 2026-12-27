"""Spindelspinne (Foto des Auftraggebers): acht gedrechselte Beine, auf dem Rücken ein Spinnrad, das sich beim Angriff dreht. Die Füße stehen fest, der Leib schwebt dazwischen; sie bäumt sich auf und sticht mit den Vorderbeinen zu."""
from fotofigur import *
RAHMEN=(470,330,80)
def beine_(): return [n for n in A.o.pose.bones.keys() if n.startswith('z_s')]
def baue():
    global A,BE
    npz=json.loads(str(np.load(S+'form/spindelspinne.npz')['knochen'])); BE=sorted(k[1:] for k in npz if k[0]=='s')   # z. B. 1.R
    A,o,K=figur('spindelspinne',1.72,{'k'+b:(2,'s'+b) for b in BE},relief=.6,rau=.7)
    A.achse={'rad':V3((0,-.3686,.9296))}; A.o.rotation_euler=(0,0,math.radians(-30)); return A
# Reihenfolge der Schritte: je vier Beine über Kreuz
GR={'1.R':0,'2.L':0,'3.R':0,'4.L':0,'1.L':.5,'2.R':.5,'3.L':.5,'4.R':.5}
def gang(u,f,S_=.42,k=1.):
    H={'leib':(2*welle(u,2),2.2*welle(u),0,.02*welle(u),0,-.03+.025*welle(u,2)),'rad':(0,0,-60*u if k else 0),'kopf':(2*welle(u,2,.2),0,3*welle(u))}
    H.update(lauf(u,S_)); A.stelle(H,f)
def lauf(u,S_,k=1.):
    H={}
    for b in BE:
        p=(u+GR.get(b,0)+.06*int(b[0]))%1
        if p<.55: t=p/.55; y=S_*(t-.5); z=0
        else: t=(p-.55)/.45; y=S_*(.5-weich(t)); z=.26*math.sin(math.pi*t)
        H['z_s'+b]=(-10*(z>0)*math.sin(math.pi*(t if z else 0))*k,0,0,0,y*k,z*k)
    return H
def haltung(z,u,f):
    Z={'leib':(0,0,0,0,0,-.03)}; H={}
    if z=='r':
        a=welle(u,2); H={'leib':(1.2*welle(u,1,.1),1.6*welle(u),2*welle(u,1,-.1),.04*welle(u),0,-.03-.035*a),'kopf':(3*welle(u,2,-.1),2*welle(u,1),6*welle(u,1,-.15)),'rad':(0,0,7*welle(u,1,-.2))}
        t=max(0,math.sin(2*math.pi*(u*1-.10))) ; H['z_s1.R']=(-8*t**2,0,0,0,-.05*t**2,.16*t**2); t=max(0,math.sin(2*math.pi*(u-.60))); H['z_s1.L']=(-8*t**2,0,0,0,-.05*t**2,.14*t**2); t=max(0,math.sin(2*math.pi*(u*2-.3)))**3*(u<.5); H['z_s3.L']=(0,0,0,.03*t,0,.09*t)
    elif z=='a':
        hol={'leib':(-26,0,0,0,.26,.16),'kopf':(-6,0,0),'rad':(0,0,-160),'z_s1.R':(-72,0,0,.05,.30,1.30),'z_s1.L':(-78,0,0,-.05,.34,1.22),'z_s2.R':(-14,0,0,0,-.10,.40),'z_s2.L':(-14,0,0,0,-.10,.34)}
        hieb={'leib':(16,0,0,0,-.42,-.16),'kopf':(-8,0,0),'rad':(0,0,-420),'z_s1.R':(-34,0,0,.26,-.92,.10),'z_s1.L':(-34,0,0,-.20,-.92,.06),'z_s2.R':(-8,0,0,.05,-.44,0),'z_s2.L':(-8,0,0,-.05,-.44,0)}
        nach=H_(hieb,{'leib':(4,0,0,0,-.03,-.06),'rad':(0,0,-90)}); H=lage(u,[(0,Z),(.38,hol),(.47,H_(hol,{'leib':(-4,0,0,0,.02,.03),'rad':(0,0,-60)})),(.6,hieb),(.70,nach),(1,{**Z,'rad':(0,0,-720)})])
        w=weich(u,0,.09)*(1-weich(u,.24,.36)) if u<.5 else weich(u,.76,1)*(1-weich(u,.94,1)); L=lauf((u/.42*1.5 if u<.5 else (1-u)/.26*.5)%1,.5); H=H_(H,mal(L,w))
    elif z=='t':
        H=lage(u,[(0,{'leib':(-14,8,8,0,.22,-.10),'kopf':(-16,0,14),'rad':(0,0,26),'z_s1.R':(-24,0,0,.08,.05,.42),'z_s1.L':(-24,0,0,-.05,.05,.36)}),(.4,{'leib':(8,-4,0,0,.05,-.18),'kopf':(8,0,0),'rad':(0,0,-14)}),(1,Z)])
    else:   # sie knickt ein, die Beine rollen sich nach innen, wie bei jeder toten Spinne
        ein=lambda k:{'z_s'+b:(0,0,0,(-1 if b[-1]=='L' else 1)*.42*k,(.30 if b[0]=='1' else -.22 if b[0]=='3' else 0)*k,.05*k) for b in BE}
        fall={**{'leib':(3,8,0,0,.05,-.36),'kopf':(10,0,0),'rad':(0,0,-40)},**ein(.35)}; lieg={**{'leib':(4,12,6,.05,.05,-.55),'kopf':(6,0,8),'rad':(0,0,-54)},**ein(1)}
        H=lage(u,[(0,{'leib':(-10,-6,0,0,.10,.04),'z_s1.R':(-30,0,0,0,0,.5),'z_s1.L':(-20,0,0,0,0,.3)}),(.26,fall),(.48,lieg),(.58,H_(lieg,{'leib':(-2,-2,0,0,0,.05)})),(.70,lieg),(1,lieg)])
    A.stelle(H,f)
