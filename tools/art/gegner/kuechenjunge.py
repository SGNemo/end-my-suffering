"""Schlafwandelnder Küchenjunge: Kind mit geschlossenen Augen, Kittel, Mütze, viel zu großer Kupferpfanne, Dornen an Beinen und Schulter."""
from leute import *
RAHMEN=(330,250,65)
def pfanne():
    ku=glatt('kupfer',(.62,.24,.10),.34,1,beule=.35,korn=5); ru=glatt('russ',(.02,.017,.015),.75,beule=.4,korn=9); T=[]
    p=dreh('pfanne',[(.001,-.05),(.24,-.05),(.29,-.03),(.33,.07),(.345,.075),(.335,.085),(.32,.07),(.28,-.01),(.23,-.03),(.001,-.03)],ku,48,.012); p.matrix_world=Matrix.Translation((0,0,.98))@Matrix.Rotation(math.pi/2,4,'Y'); T.append(p); b=dreh('boden',[(.001,-.056),(.235,-.056),(.24,-.05)],ru,40); b.matrix_world=p.matrix_world; T.append(b)
    T.append(rohr('stiel',[(0,0,-.22),(0,0,0),(-.01,0,.35),(-.02,0,.66),(-.01,0,.80)],[.032,.028,.024,.034,.030],foto('dark_wood',.3,hell=.5),3)); T.append(rohr('oese',[(0,.03,-.22),(0,.05,-.28),(0,0,-.32),(0,-.05,-.28),(0,-.03,-.22)],.009,ku,2)); return T
def baue():
    global A,M
    M=Mensch({ZU_[0]:1,ZU_[1]:1,'expression/units/caucasian/mouth-open':.3,'nose/nose-volume-incr':.3},{'male-child-averagemuscle-minweight':1.},hoehe=1.72,haut='young_caucasian_male',ton=(.80,.80,.74),hell=.75,sat=.55,rau=.5,beule=.08,spreiz=8,schmutz=.6)
    M.zieh('outfits','male_casualsuit04',(.80,.72,.60),.7,.12); M.zieh('hair','short03',(.7,.5,.36),.6); M.zieh('shoes','shoes01',(.5,.42,.35),.4); M.koerper(1); A=M.sk; h=V3(M.K['becken'][0]).z
    M.rock('kittel',foto('rough_linen',.4,ton=(.62,.56,.44),hell=.8,sat=.1,relief=.35),h+.24,h-.40,.12,1.14,reihen=18,falten=.05,fetzen=4,flare=.35,dick=.015); M.rock('strick',foto('rough_linen',.2,ton=(.6,.45,.28),hell=.6),h+.16,h+.11,0,1.24,reihen=4,falten=.004,dick=.03)
    in_hand(M,'R',pfanne(),math.radians(90)); T=baum(M); wickel(M,.35,1.12,1.8,.020,3,1.,T=T); um_glied(M,'arm.L',.10,2.4,.016,5); um_glied(M,'bein.L',.10,2.6,.016,6); um_glied(M,'elle.L',.075,2,.014,2)
    A.o.rotation_euler=(0,0,math.radians(-54)); return A
def steh(): return H_({'becken':(0,0,-6,0,0,-.03),'brust':(6,0,0),'hals':(8,4,0),'kopf':(8,14,4),'arm.R':(10,12,0),'elle.R':(-22,0,0),'hand.R':(40,0,0),'arm.L':(-58,-6,0),'elle.L':(-26,0,0),'hand.L':(34,0,0)},M.faust('R'),M.faust('L',.2),fuesse((0,0,16,.02,-.07,0),(0,0,-12,-.02,.06,0)))
def haltung(z,u,f):
    Z=steh()
    if z=='r':
        a=welle(u,2); s=welle(u); n=max(0,welle(u,1,.3))**4; H=H_(Z,{'becken':(2*s,4*s,2*s,.05*s,.02*s,-.008*a),'bauch':(0,-3*s,0),'brust':(-2*a,-3*welle(u,1,-.07),3*s),'hals':(3*a+10*n,5*welle(u,1,-.13),0),'kopf':(14*n,8*welle(u,1,-.18),6*s),'arm.L':(5*welle(u,1,-.14),4*s,0),'elle.L':(-5*welle(u,2,-.2),0,0),'hand.L':(10*welle(u,2,-.3),0,0),'arm.R':(6*welle(u,1,-.2),2*s,0),'hand.R':(4*welle(u,1,-.3),0,0)})
    elif z=='a':   # reißt die Pfanne mit beiden Beinen vom Boden hoch und lässt sich von ihr mitziehen
        aus=H_(Z,{'becken':(4,0,46,0,.10,-.12),'bauch':(4,0,14),'brust':(4,0,26),'kopf':(0,-8,-44),'arm.R':(28,30,0),'elle.R':(4,0,0),'hand.R':(-36,0,0)}); oben=H_(Z,{'becken':(-10,0,20,0,0,.10),'brust':(-14,0,10),'kopf':(-10,-10,-10),'arm.R':(-168,14,0),'elle.R':(-10,0,0),'hand.R':(-30,0,0),'arm.L':(-70,-20,0),'z_fuss.L':(16,0,0,0,0,.10),'z_fuss.R':(20,0,0,0,0,.10)}); hieb=H_(Z,{'becken':(24,0,-26,0,-.18,-.18),'bauch':(16,0,-10),'brust':(20,0,-16),'kopf':(0,-10,20),'arm.R':(-74,0,0),'elle.R':(16,0,0),'hand.R':(-30,0,0),'arm.L':(60,-30,0),'z_fuss.L':(0,0,0,0,-.24,0)})
        H=rechts(Z,lage(u,[(0,Z),(.24,aus),(.46,oben),(.6,hieb),(.72,H_(hieb,{'becken':(6,0,-6,0,0,-.05),'brust':(6,0,-6)})),(.86,H_(Z,{'becken':(-4,3,0,.05,0,0),'brust':(-6,4,0)})),(1,Z)]))
    elif z=='t': H=lage(u,[(0,H_(Z,{'becken':(-16,8,22,.03,.12,0),'brust':(-18,8,12),'hals':(-20,0,0),'kopf':(-30,-20,20),'arm.L':(-30,-40,0),'arm.R':(26,34,0),'z_fuss.R':(0,0,0,0,.14,.04)})),(.4,H_(Z,{'becken':(8,-6,0,-.04,.03,-.06),'brust':(10,-6,0),'kopf':(16,10,0),'arm.L':(20,0,0)})),(.7,H_(Z,{'becken':(-2,3,0),'brust':(-3,3,0),'kopf':(-4,-3,0)})),(1,Z)])
    else:   # rollt sich im Fallen zur Seite wie ein Kind im Bett
        kipp=H_(Z,{'becken':(10,40,20,.05,.16,-.36),'brust':(10,10,0),'kopf':(10,14,0),'arm.L':(-20,0,0),'arm.R':(-20,40,0),**FREI,'schenkel.L':(-50,0,0),'schenkel.R':(-40,0,0),'bein.L':(70,0,0),'bein.R':(60,0,0)}); lieg=H_({'becken':(6,86,30,.10,.12,-.86),'bauch':(14,0,0),'brust':(14,0,0),'hals':(12,0,0),'kopf':(14,10,0),'arm.L':(-60,10,0),'elle.L':(-90,0,0),'arm.R':(-40,-14,0),'elle.R':(-40,0,0),'hand.R':(40,0,0),'schenkel.L':(-76,0,0),'schenkel.R':(-50,0,0),'bein.L':(96,0,0),'bein.R':(80,0,0),'fuss.L':(20,0,0),'fuss.R':(20,0,0),**FREI},M.faust('R',.7),M.faust('L',.5))
        H=lage(u,[(0,H_(Z,{'kopf':(-24,0,0)})),(.27,kipp),(.5,lieg),(.62,H_(lieg,{'becken':(0,-6,0,0,0,.03)})),(.76,lieg),(1,H_(lieg,{'schenkel.L':(-8,0,0),'kopf':(4,0,0)}))])
    A.stelle(H,f)
