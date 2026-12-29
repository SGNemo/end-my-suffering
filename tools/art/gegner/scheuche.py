"""Vogelscheuche (Foto des Auftraggebers): Mantel und Glieder aus Stroh, Kopf, Hut, Halskrause und die Hand mit der Sichel sind Tuschezeichnung. Hampelt auf einem Bein, mäht mit der Sichel und klappt ohne Pfahl zusammen."""
from ding import *
RAHMEN=(780,480,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]
def baue():
    global A,K_
    A,o,K=figur('scheuche',3.35,{**BEINE,**HAENDE},relief=.6,boden=True); A.o.rotation_euler=(0,0,math.radians(-28))
    K_=AnHand(A,karte('sichel',.88,dick=.012),'R',(-.33,-.17),'sichel',.6); return A
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(2,0,0),'kopf':(-10,0,-4),'arm.L':(-8,-10,0),'arm.R':(-16,12,0),'elle.L':(-16,0,0),'elle.R':(-26,0,0),'sichel':(250,),**fuesse()}
STAND={'becken':(-2,7,-6,.08,.02,-.06),'bauch':(4,-8,-2),'brust':(8,-10,-6),'hals':(6,6,0),'kopf':(-8,22,-6),'arm.L':(-4,-40,0),'elle.L':(-10,0,-10),'hand.L':(50,0,0),'arm.R':(0,18,0),'elle.R':(-22,0,0),'z_fuss.R':(16,0,-14,-.12,-.16,.05),'z_fuss.L':(0,0,12,.05,.06,0)}   # hängt schief wie an einem unsichtbaren Pfahl, der Kopf auf der Schulter, ein Arm baumelt vom Querholz
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # schwankt im Wind, der baumelnde Unterarm und der Kopf kommen immer zu spät
        a=welle(u,2); s=welle(u); H=H_(R,lebt(u,1.1),{'becken':(0,1.6*s,1.4*s,.03*s,0,-.008*a),'brust':(0,2*welle(u,1,-.1),1.6*welle(u,1,-.1)),'kopf':(2*welle(u,2,-.16),6*welle(u,1,-.22),3*welle(u,1,-.2)),'arm.L':(0,-3*welle(u,1,-.12),0),'elle.L':(10*welle(u,1,-.28),0,0),'hand.L':(12*welle(u,1,-.36),0,0),'arm.R':(-3*welle(u,1,-.2),2*s,0),'sichel':(9*welle(u,1,-.28),)})
    elif z=='h':   # der Kopf kippt auf die andere Schulter, dann wetzt sie die Sichel zweimal am Strohärmel
        kipp=H_(R,{'becken':(0,-12,4,-.08,0,.02),'brust':(-4,14,4),'kopf':(6,-46,10),'arm.L':(0,18,0),'elle.L':(20,0,0)}); wetz=lambda k:H_(R,{'becken':(3,-6,-4,-.04,0,-.02),'bauch':(3,6,0),'brust':(6,8,-8),'kopf':(16,-24,14),'arm.L':(-48,30,0),'elle.L':(-60,0,0),'arm.R':(-44-6*k,-18+8*k,0),'elle.R':(-56,0,0),'sichel':(-120-14*k,)})
        H=lage(u,[(0,R),(.14,kipp),(.26,H_(kipp,{'kopf':(0,6,0)})),(.42,wetz(-1)),(.50,wetz(1)),(.58,wetz(-1)),(.66,wetz(1)),(1,R)])
    elif z=='a':   # zieht ein Knie hoch, die Sichel hinter dem Kopf, und mäht im Fallen
        hol=H_(Z,{'becken':(-8,0,-16,.08,.12,-.05),'bauch':(-6,0,-8),'brust':(-8,-6,-20),'kopf':(4,8,24),'arm.R':(-104,44,0),'elle.R':(-46,0,0),'arm.L':(-70,-8,0),'elle.L':(-6,0,0),'hand.L':(20,0,0),'sichel':(-196,),'z_fuss.R':(6,0,0,-.06,-.40,.52),'z_fuss.L':(2,0,0,.02,.10,0)})
        hieb=H_(Z,{'becken':(18,0,8,-.14,-.42,-.28),'bauch':(10,0,8),'brust':(12,4,18),'kopf':(-22,-10,-12),'arm.R':(-56,4,0),'elle.R':(-4,0,0),'arm.L':(20,-54,0),'elle.L':(-6,0,0),'hand.L':(30,0,0),'sichel':(-64,),'z_fuss.R':(0,0,0,0,-.50,0),'z_fuss.L':(16,0,0,.04,.32,.06)})
        H=lage(u,[(0,R),(.16,H_(Z,{'becken':(4,4,-6,.04,.02,-.10),'brust':(6,0,-10),'kopf':(4,14,6),'arm.R':(-50,26,0),'elle.R':(-50,0,0),'sichel':(-80,)})),(.40,hol),(.48,H_(hol,{'brust':(-4,0,-4),'kopf':(0,6,0),'sichel':(-8,)})),(.55,H_(hol,{'becken':(14,0,14,-.10,-.26,-.12),'bauch':(8,0,8),'brust':(10,4,24),'kopf':(-8,-10,-20),'arm.R':(26,-22,0),'elle.R':(24,0,0),'sichel':(70,),'z_fuss.R':(0,0,0,.04,-.08,-.34)})),(.6,hieb),(.70,H_(hieb,{'becken':(3,0,6,0,0,-.03),'brust':(3,0,8),'arm.R':(4,-16,0),'sichel':(24,)})),(.84,H_(Z,{'becken':(8,0,0,0,-.12,-.08),'brust':(8,-4,2),'kopf':(0,14,0),'arm.L':(0,-24,0),'sichel':(8,)})),(1,R)])
    elif z=='t':   # knickt in der Mitte ein wie ein Sack, ein Bein fliegt hoch
        H=lage(u,[(0,H_(Z,{'becken':(4,-4,8,.08,.20,-.08),'bauch':(16,4,4),'brust':(18,4,8),'kopf':(10,18,6),'arm.R':(-60,34,0),'elle.R':(-50,0,0),'arm.L':(-56,-6,0),'elle.L':(-46,0,0),'hand.L':(30,0,0),'sichel':(-140,),'z_fuss.R':(-20,0,0,-.04,-.34,.34)})),(.42,H_(Z,{'becken':(-3,2,0,.02,.06,-.05),'brust':(-6,-6,-3),'kopf':(-10,-16,0),'arm.L':(0,-30,0),'sichel':(-20,)})),(1,R)])
    else:   # die Knie drehen sich weg, sie klappt zur Seite und bleibt mit angezogenen Beinen liegen
        wank=H_(Z,{'becken':(-4,-8,8,.05,.10,-.14),'bauch':(8,-6,0),'brust':(8,-8,6),'kopf':(10,-30,8),'arm.L':(-20,-50,0),'arm.R':(-30,20,0),'sichel':(-20,)})
        halb=H_(Z,{'becken':(14,-36,6,-.18,.04,-.72),'bauch':(10,-8,0),'brust':(10,-8,0),'kopf':(8,-20,0),'arm.R':(-50,34,0),'arm.L':(-40,-10,0),'sichel':(-50,),'z_fuss.L':(30,-20,0,.24,.10,.08),'z_fuss.R':(30,-20,0,.18,-.06,.08)})
        lieg=H_(Z,{'becken':(10,-84,12,-.34,-.02,-1.50),'bauch':(8,-2,0),'brust':(8,4,0),'hals':(0,4,0),'kopf':(4,12,-14),'arm.R':(-84,16,0),'arm.L':(-30,14,0),'elle.R':(-8,0,0),'elle.L':(-70,0,0),'sichel':(-62,),'sichel.liegt':(-1.55,-.62,.13,1),'z_fuss.L':(6,-50,0,.92,-.10,.10),'z_fuss.R':(20,-70,0,1.10,-.26,.10)})
        H=lage(u,[(0,H_(Z,{'brust':(-5,0,4)})),(.18,wank),(.36,halb),(.52,lieg),(.60,H_(lieg,{'becken':(0,4,0,0,0,.05),'kopf':(0,-8,0)})),(.72,lieg),(1,lieg)])
    H=frei(H); A.stelle(H,f); K_.stelle(H,f)
