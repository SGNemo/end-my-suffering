"""Der Koch (Foto des Auftraggebers): schwerer Mann mit Mütze und Lederschürze, von Dornen überwachsen, der Schlagarm und das Hackbeil sind Tuschezeichnung. Schläft im Stehen, holt langsam aus und hackt. Legt sich zuletzt auf die Seite, den Kopf auf dem Arm."""
from ding import *
RAHMEN=(780,480,88); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]
def baue():
    global A,K_
    A,o,K=figur('koch',3.3,{**BEINE,**HAENDE},relief=.6,boden=True); A.o.rotation_euler=(0,0,math.radians(-28))
    K_=AnHand(A,karte('beil_koch',.98,dick=.02),'R',(-.34,.02),'beil',.6); return A
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(4,0,0),'kopf':(-4,0,-4),'arm.L':(-8,-10,0),'arm.R':(-14,12,0),'elle.L':(-18,0,0),'elle.R':(-20,0,0),'beil':(-66,180),**fuesse()}
STAND={'becken':(3,6,-6,.08,.02,-.09),'bauch':(4,-4,-2),'brust':(9,-7,-6),'hals':(8,0,0),'kopf':(10,14,-4),'arm.L':(-2,-10,0),'elle.L':(-14,0,0),'hand.L':(14,0,0),'z_fuss.R':(0,0,-14,-.10,-.18,0),'z_fuss.L':(0,0,14,.10,.12,0)}   # schläft im Stehen, der Bauch trägt ihn, der Kopf ist auf die Schulter gesunken
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # schnarcht: Bauch und Schultern heben sich, der Kopf rollt
        a=welle(u,2); s=welle(u); H=H_(R,lebt(u,1.1),{'becken':(0,1*s,1*s,.03*s,0,-.01*a),'bauch':(-2*a,0,0),'brust':(-2.4*a,1*welle(u,1,-.1),1*welle(u,1,-.1)),'kopf':(4*welle(u,1,-.2)+2*welle(u,2,-.3),5*welle(u,1,-.24),0),'schulter.L':(0,-2.4*welle(u,2,-.08),0),'schulter.R':(0,2.4*welle(u,2,-.08),0),'arm.L':(-3*welle(u,1,-.2),0,0),'arm.R':(-2*welle(u,1,-.24),0,0),'beil':(5*welle(u,1,-.28),)})
    elif z=='h':   # kippt fast um, fängt sich, hackt im Traum zweimal in die Luft
        kipp=H_(R,{'becken':(8,0,0,.0,-.05,-.03),'bauch':(8,0,0),'brust':(8,0,0),'kopf':(10,0,0),'arm.L':(-14,-10,0)}); fang=H_(R,{'becken':(-5,0,4,0,.04,.04),'brust':(-8,3,6),'kopf':(-16,-8,6),'arm.L':(-12,-14,0)}); hack=lambda k:H_(R,{'brust':(2-3*k,0,4),'kopf':(-4,-4,2),'arm.R':(-34-14*k,4,0),'elle.R':(-40-14*k,0,0),'beil':(44+34*k,)})
        H=lage(u,[(0,R),(.18,kipp),(.28,fang),(.42,hack(1)),(.49,hack(-1)),(.58,hack(1)),(.65,hack(-1)),(1,R)])
    elif z=='a':
        hol=H_(Z,{'becken':(-6,0,-14,.08,.14,-.10),'bauch':(-7,0,-8),'brust':(-10,-3,-18),'kopf':(8,0,18),'arm.R':(-122,34,0),'elle.R':(-46,0,0),'arm.L':(-16,-14,0),'elle.L':(-30,0,0),'beil':(188,),'z_fuss.L':(4,0,0,.02,.18,.01)})
        hieb=H_(Z,{'becken':(22,0,6,-.14,-.42,-.34),'bauch':(16,0,8),'brust':(18,0,16),'kopf':(-6,0,-10),'arm.R':(-54,4,0),'elle.R':(-6,0,0),'arm.L':(30,-30,0),'elle.L':(-20,0,0),'beil':(20,),'z_fuss.R':(0,0,0,0,-.50,0),'z_fuss.L':(16,0,0,.04,.34,.06)})
        H=lage(u,[(0,R),(.18,H_(Z,{'becken':(4,0,-4,.02,.02,-.08),'brust':(4,0,-8),'arm.R':(-48,22,0),'elle.R':(-46,0,0),'beil':(70,)})),(.40,hol),(.49,H_(hol,{'brust':(-4,0,-3),'arm.R':(-4,0,0),'beil':(12,)})),(.55,H_(hol,{'becken':(12,0,10,-.10,-.28,-.10),'bauch':(10,0,8),'brust':(12,0,20),'kopf':(-8,0,-14),'arm.R':(12,-14,0),'beil':(-86,)})),(.6,hieb),(.70,H_(hieb,{'becken':(4,0,3,0,0,-.05),'brust':(3,0,2),'arm.R':(8,-6,0),'beil':(-26,)})),(.84,H_(Z,{'becken':(10,0,0,0,-.12,-.12),'bauch':(6,0,0),'brust':(9,0,2),'arm.L':(0,-10,0),'beil':(4,)})),(1,R)])
    elif z=='t':   # wacht halb auf: Der Bauch fängt es ab, der Kopf fliegt in den Nacken
        H=lage(u,[(0,H_(Z,{'becken':(-9,2,8,.08,.20,-.06),'bauch':(-9,0,4),'brust':(-13,3,9),'kopf':(-26,8,10),'arm.L':(-30,20,14),'elle.L':(-70,0,0),'arm.R':(-26,18,0),'beil':(14,),'z_fuss.R':(-14,0,0,0,-.14,.20)})),(.42,H_(Z,{'becken':(4,0,0,0,.04,-.10),'brust':(6,0,-2),'kopf':(10,-4,0),'arm.L':(-20,10,6),'elle.L':(-44,0,0),'beil':(-8,)})),(1,R)])
    else:   # sinkt auf die Seite und schläft endlich, das Beil liegt vor ihm
        wank=H_(Z,{'becken':(-6,-4,8,.05,.10,-.14),'brust':(-6,-4,6),'kopf':(-4,-10,8),'arm.L':(-30,-14,0),'arm.R':(-24,18,0),'beil':(10,)})
        halb=H_(Z,{'becken':(16,-34,6,-.18,.04,-.74),'bauch':(8,-8,0),'brust':(10,-8,0),'kopf':(8,-14,0),'arm.R':(-54,30,0),'arm.L':(-40,-10,0),'beil':(30,),'z_fuss.L':(40,-20,0,.24,.22,.08),'z_fuss.R':(40,-20,0,.18,.10,.08)})
        lieg=H_(Z,{'becken':(20,-82,10,-.34,-.02,-1.42),'bauch':(6,-4,0),'brust':(8,4,0),'hals':(0,4,0),'kopf':(6,10,-10),'arm.R':(-124,8,0),'arm.L':(-62,0,0),'elle.R':(-50,0,0),'elle.L':(-30,0,0),'beil':(62,),'beil.liegt':(-.55,-1.0,.14,1),'z_fuss.L':(44,-80,0,1.02,.22,.18),'z_fuss.R':(44,-80,0,1.14,.0,.11)})
        H=lage(u,[(0,H_(Z,{'brust':(-5,0,4)})),(.18,wank),(.36,halb),(.52,lieg),(.60,H_(lieg,{'becken':(0,3,0,0,0,.05),'kopf':(0,-5,0)})),(.72,lieg),(1,lieg)])
    H=frei(H); A.stelle(H,f); K_.stelle(H,f)
