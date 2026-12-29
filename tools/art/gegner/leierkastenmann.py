"""Leierkastenmann (Foto des Auftraggebers): Mann in Hut und Mantel, das Gesicht im Tuch, die Kurbelhand und der Leierkasten sind Tuschezeichnung. Reihe `s`: Er dreht die Kurbel und treibt die anderen an. Schlägt mit dem ganzen Kasten zu und stirbt im Sitzen, den Kasten auf dem Schoß."""
from ding import *
RAHMEN=(760,440,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16),('s',14)]
def baue():
    global A,K_,C
    A,o,K=figur('leierkastenmann',2.8,{**BEINE,**HAENDE},relief=.6); A.o.rotation_euler=(0,0,math.radians(-28))
    K_=Ding(A,karte('kasten',.76,dick=.10),{'R':(-.38,.09),'L':(.35,.02)},name='kasten',hand=.05,vor=-.06); C=karte('kurbel',.13,dick=.02); C.parent=A.o; C.rotation_mode='QUATERNION'; return A
ACHSE,LANG=(-.38,.09),.15   # wo die Kurbel sitzt, und wie weit sie ausschlägt
def kurbel(H,f):   # der Stab reicht von der Achse zur Hand
    x,z=(tuple(H.get('griff.R',(0,)))+(0,0))[1:3]; l=math.hypot(x,z) or .01; w=math.atan2(x,z); m=(ACHSE[0]+x/2,ACHSE[1]+z/2); q=(K_.R@Matrix.Rotation(w,3,'Y')).to_quaternion(); C.location=K_.O+K_.R@V3((m[0],-.09,m[1])); C.rotation_quaternion=q; C.scale=(1,1,(l+.06)/.433); [C.keyframe_insert(k,frame=f) for k in ('location','rotation_quaternion','scale')]
def dreh(w): return (1,.55*LANG*math.cos(math.radians(w)),LANG*math.sin(math.radians(w)))   # von schräg vorn gesehen ist der Kreis eine Ellipse
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(2,0,0),'kopf':(4,0,-4),'arm.L':(-20,-6,0),'arm.R':(-24,8,0),'elle.L':(-60,0,0),'elle.R':(-60,0,0),'kasten':(-.06,-.40,1.50,0,0,0),'griff.L':(1,),**fuesse()}
STAND={'becken':(-3,5,-6,.06,.02,-.07),'bauch':(-3,-3,-2),'brust':(8,-6,-6),'hals':(8,0,0),'kopf':(4,10,-10),'kasten':(-.02,0,-.02,4,0,0),'z_fuss.R':(0,0,-10,-.06,-.18,0),'z_fuss.L':(0,0,10,.07,.10,0)}   # der Kasten zieht am Riemen, der Kopf hängt schief zum Lauschen
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND); w=130
    if z=='r':   # dreht träge vor sich hin, einmal herum je Runde
        a=welle(u,2); s=welle(u); w=130-360*u; H=H_(R,lebt(u),{'becken':(0,1.2*s,1*s,.03*s,0,-.008*a),'brust':(-1.4*a,.8*welle(u,1,-.1),1.4*welle(u,1,-.1)),'kopf':(2*welle(u,2,-.12),3*s,4*welle(u,1,-.2)),'schulter.R':(0,3*welle(u,1,.2),0),'kasten':(.012*welle(u,1,-.12),0,.012*a,1.6*welle(u,1,-.2),0,0)})
    elif z=='h':   # die Kurbel klemmt: Er rüttelt, schlägt mit der Hand auf den Kasten und horcht
        klemmt=lambda k:H_(R,{'brust':(5,0,-2+2*k),'kopf':(8,0,2*k),'kasten':(.02*k,0,0,3*k,0,0)}); haut=lambda k:H_(R,{'brust':(3+4*k,0,4),'kopf':(6,0,8),'arm.L':(-60,0,0),'elle.L':(-50,0,0),'griff.L':(0,-.24,.42-.12*k),'kasten':(0,0,-.05*k,-3*k,0,0)}); horcht=H_(R,{'becken':(4,0,-4,-.03,-.03,-.04),'bauch':(8,0,0),'brust':(12,8,-4),'hals':(6,8,0),'kopf':(6,16,4)})
        w=130 if u<.12 else 130-24*math.sin(u*110)*(u<.32) if u<.62 else 130-360*weich((u-.62)/.38); H=lage(u,[(0,R),(.12,klemmt(1)),(.20,klemmt(-1)),(.28,klemmt(1)),(.38,haut(-1)),(.43,haut(1)),(.48,haut(-1)),(.53,haut(1)),(.68,horcht),(.80,horcht),(1,R)])
    elif z=='s':   # kurbelt mit dem ganzen Leib, zwei Umdrehungen
        p=2*math.pi*2*u; w=130-720*u; k=min(1,u/.12,(1-u)/.12); H=H_(R,{'becken':(4*k*math.sin(p),0,5*k*math.cos(p),0,-.03*k,-.05*k),'bauch':(5*k,0,3*k*math.cos(p)),'brust':(8*k+4*k*math.sin(p),0,8*k*math.cos(p)),'kopf':(-10*k-5*k*math.sin(p-.6),0,-6*k*math.cos(p)),'schulter.R':(0,10*k*math.sin(p),0),'kasten':(.02*k*math.cos(p),0,.03*k*math.sin(p),4*k*math.cos(p),0,0)})
    elif z=='a':
        hol=H_(Z,{'becken':(-8,0,-8,.06,.12,-.06),'bauch':(-8,0,-4),'brust':(-14,0,-8),'kopf':(4,0,8),'arm.R':(-120,20,0),'arm.L':(-120,-20,0),'kasten':(.06,.02,.98,-24,0,0),'z_fuss.L':(4,0,0,.02,.14,.01)})
        hieb=H_(Z,{'becken':(24,0,2,-.10,-.38,-.34),'bauch':(14,0,2),'brust':(16,0,4),'kopf':(-20,0,-4),'arm.R':(-60,0,0),'arm.L':(-60,0,0),'elle.R':(40,0,0),'elle.L':(40,0,0),'kasten':(-.40,-.10,.02,26,0,0),'z_fuss.R':(0,0,0,0,-.42,0),'z_fuss.L':(16,0,0,.03,.30,.06)})
        H=lage(u,[(0,R),(.18,H_(Z,{'becken':(6,0,4,0,-.04,-.10),'brust':(10,0,0),'kasten':(.04,0,-.20,6,0,0)})),(.41,hol),(.49,H_(hol,{'brust':(-4,0,0),'kasten':(.04,.02,.03,-6,0,0)})),(.555,H_(hol,{'becken':(14,0,4,-.06,-.22,-.06),'brust':(14,0,6),'kasten':(-.34,-.18,-.20,28,0,0)})),(.6,hieb),(.71,H_(hieb,{'becken':(3,0,0,0,0,-.04),'brust':(3,0,0),'kasten':(.03,0,-.10,6,0,0)})),(.86,H_(Z,{'becken':(8,0,0,0,-.10,-.10),'brust':(8,0,0),'kasten':(0,0,-.14,4,0,0)})),(1,R)])
    elif z=='t':   # beugt sich schützend über den Kasten
        H=lage(u,[(0,H_(Z,{'becken':(4,2,8,.06,.18,-.10),'bauch':(14,0,4),'brust':(18,2,9),'hals':(8,0,0),'kopf':(14,6,8),'kasten':(.14,.10,-.02,-12,0,0),'z_fuss.R':(-8,0,0,0,-.04,.10)})),(.42,H_(Z,{'becken':(-3,0,0,0,.05,-.06),'brust':(4,0,-2),'kopf':(4,0,0),'kasten':(.03,.03,-.02,4,0,0)})),(1,R)])
    else:   # sackt auf den Hosenboden, der Kasten auf dem Schoß dudelt noch eine halbe Runde
        wank=H_(Z,{'becken':(-9,2,4,.05,.16,-.12),'brust':(-6,0,6),'kopf':(-12,0,8),'kasten':(.06,0,.08,-10,0,0)})
        sitz=H_(Z,{'becken':(-10,0,-16,.10,.44,-1.02),'bauch':(14,0,0),'brust':(18,0,2),'hals':(14,0,0),'kopf':(26,0,8),'kasten':(-.10,.02,-.02,-9,0,0),'schenkel.L':(-84,0,0),'schenkel.R':(-84,0,0),'z_fuss.L':(-74,0,16,.20,-.92,-.10),'z_fuss.R':(-60,0,-14,-.20,-.98,-.06)})
        w=130-200*weich(u/.8); H=lage(u,[(0,H_(Z,{'brust':(6,0,4)})),(.20,wank),(.46,sitz),(.55,H_(sitz,{'becken':(2,0,0,0,0,.05),'brust':(6,0,0),'kopf':(6,0,0)})),(.70,sitz),(1,H_(sitz,{'kopf':(6,0,4)}))])
    H['griff.R']=dreh(w); H=frei(H); A.stelle(H,f); K_.stelle(H,f); kurbel(H,f)
