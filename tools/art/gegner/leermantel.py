"""Leermantel (Foto des Auftraggebers): roter Hofrock ohne jemanden darin, die Schöße und ein Handschuh sind Tuschezeichnung. Holt weit aus und schlägt mit leerem Ärmel zu. Fällt in sich zusammen, als hätte jemand den Bügel weggezogen."""
from ding import *
RAHMEN=(700,420,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]
def baue():
    global A,Fa
    A,o,K=figur('leermantel',2.6,{**BEINE,**HAENDE},relief=.6); A.o.rotation_euler=(0,0,math.radians(-26)); e=bpy.data.objects.new('faust',None); bpy.context.scene.collection.objects.link(e); Fa=Ding(A,e,{'R':(0,0)},name='faust',hand=.05); return A   # unsichtbarer Zielpunkt: streckt die Faust beim Hieb ganz aus
def steh(): return {'becken':(0,0,0,0,0,-.03),'brust':(-2,0,0),'arm.L':(-10,-8,0),'arm.R':(-14,8,0),'elle.L':(-18,0,0),'elle.R':(-24,0,0),'faust':(-1.32,-.24,2.05,0,0,0),'griff.R':(0,),**fuesse()}
STAND={'becken':(3,6,-6,.06,.02,-.07),'bauch':(4,-4,-2),'brust':(8,-11,-6),'hals':(4,-4,0),'arm.R':(-26,12,0),'elle.R':(-28,0,0),'hand.R':(-14,0,0),'arm.L':(14,-12,0),'elle.L':(-30,0,0),'hand.L':(20,0,0),'z_fuss.R':(0,0,-8,-.06,-.20,0),'z_fuss.L':(0,0,6,.05,.10,0)}   # hängt schief an einer Schulter wie an einem Haken, die rechte Hand tastet voraus
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # bläht sich wie im Wind und hängt wieder durch, die Handschuhe tasten
        a=welle(u,2); s=welle(u); H=H_(R,lebt(u),{'becken':(0,1.4*s,1.6*s,.03*s,0,-.010*a),'bauch':(-2.4*a,1*welle(u,1,-.08),0),'brust':(-3.2*welle(u,2,-.06),1.6*welle(u,1,-.12),2.6*welle(u,1,-.12)),'hals':(-3*welle(u,2,-.14),2*welle(u,1,-.2),0),'kopf':(-3*welle(u,2,-.2),0,3*welle(u,1,-.24)),'schulter.L':(0,-4*welle(u,2,-.08),0),'schulter.R':(0,4*welle(u,2,-.08),0),'arm.L':(-5*welle(u,1,-.2),-3*a,0),'arm.R':(5*welle(u,1,-.2),3*a,0),'elle.L':(-7*welle(u,1,-.28),0,0),'elle.R':(7*welle(u,1,-.28),0,0),'hand.L':(10*welle(u,2,-.34),0,0),'hand.R':(10*welle(u,2,-.4),0,0)})
    elif z=='h':   # greift dorthin, wo der Kopf sein müsste, findet nichts und sackt durch
        tast=lambda k:H_(R,{'becken':(-3,-4,2,-.02,0,.02),'brust':(-10,8,4),'arm.L':(-124+8*k,10,0),'elle.L':(-62-14*k,0,0),'hand.L':(-20+24*k,0,0),'arm.R':(10,4,0)}); sack=H_(R,{'becken':(5,2,0,.02,.02,-.10),'bauch':(9,0,0),'brust':(14,-3,0),'arm.L':(-14,6,0),'arm.R':(4,-6,0),'elle.R':(16,0,0),'elle.L':(20,0,0)})
        H=lage(u,[(0,R),(.22,tast(0)),(.32,tast(1)),(.42,tast(-.6)),(.52,tast(.8)),(.70,sack),(.84,H_(R,{'brust':(-6,3,0),'arm.R':(-8,4,0)})),(1,R)])
    elif z=='a':
        hol=H_(Z,{'becken':(-4,0,-16,.06,.12,-.08),'bauch':(-6,0,-10),'brust':(-8,0,-22),'arm.R':(10,66,0),'elle.R':(-84,0,0),'hand.R':(-10,0,0),'arm.L':(-52,-14,0),'elle.L':(-10,0,0),'z_fuss.L':(4,0,0,.02,.16,.01)})
        hieb=H_(Z,{'becken':(12,0,2,-.12,-.38,-.22),'bauch':(8,0,8),'brust':(8,0,16),'hals':(8,0,0),'arm.R':(-72,6,0),'elle.R':(20,0,0),'griff.R':(1,),'arm.L':(44,-22,0),'elle.L':(-26,0,0),'z_fuss.R':(0,0,0,0,-.44,0),'z_fuss.L':(16,0,0,.02,.30,.06)})
        H=lage(u,[(0,R),(.40,hol),(.48,H_(hol,{'brust':(-3,0,-3),'arm.R':(4,4,0)})),(.55,H_(hol,{'becken':(8,0,10,-.08,-.24,-.06),'brust':(6,0,20),'arm.R':(-40,-24,0),'elle.R':(30,0,0),'griff.R':(.7,)})),(.6,hieb),(.70,H_(hieb,{'becken':(3,0,3,-.02,-.05,-.02),'brust':(4,0,4),'faust':(-.05,0,-.03)})),(1,R)])
    elif z=='t':   # knickt um den Hieb zusammen: Da ist nichts, was ihn aufhält
        H=lage(u,[(0,H_(Z,{'becken':(8,0,8,.08,.22,-.06),'bauch':(18,0,4),'brust':(20,2,8),'hals':(10,0,0),'arm.L':(-60,0,0),'arm.R':(-62,0,0),'elle.L':(-10,0,0),'elle.R':(-8,0,0)})),(.42,H_(Z,{'becken':(-5,0,0,0,.05,-.05),'bauch':(-6,0,0),'brust':(-8,0,-3),'arm.L':(12,-14,0),'arm.R':(12,14,0)})),(1,R)])
    else:
        leer=H_(Z,{'becken':(4,0,4,.02,.02,-.40),'bauch':(20,4,0),'brust':(26,6,0),'hals':(16,0,0),'arm.L':(-30,-6,0),'arm.R':(-30,6,0),'z_fuss.L':(20,0,0,0,.14,.04),'z_fuss.R':(20,0,0,0,.10,.04)})
        lieg=H_(Z,{'becken':(74,0,-52,.10,.10,-1.10),'bauch':(8,4,0),'brust':(10,6,0),'hals':(6,0,0),'kopf':(4,0,0),'arm.L':(-110,-16,0),'arm.R':(-96,30,0),'elle.L':(-26,0,0),'elle.R':(-50,0,0),'z_fuss.L':(74,0,-46,.72,.60,.12),'z_fuss.R':(76,0,-46,.76,.40,.12)})
        H=lage(u,[(0,H_(Z,{'brust':(-8,0,4),'arm.L':(-20,-20,0),'arm.R':(-20,20,0)})),(.22,leer),(.44,lieg),(.52,H_(lieg,{'becken':(-2,0,0,0,0,.04)})),(.66,lieg),(1,lieg)])
    H=frei(H); A.stelle(H,f); Fa.stelle(H,f)
