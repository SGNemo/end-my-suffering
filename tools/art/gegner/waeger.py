"""Wäger (Foto des Auftraggebers): blinder Alter im Büßerkleid, er selbst ist die Waage. Die Arme sind Tuschezeichnung, an Eisenschellen hängen zwei Schalen. Reihe `s`: Die Waage schlägt aus, erste Hälfte für den Helden, zweite für ihn. Schwingt die volle Schale wie einen Morgenstern und stirbt auf den Knien. Besonderer Gegner."""
from ding import *
RAHMEN=(880,470,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16),('s',14)]
def baue():
    global A,V_,L_
    A,o,K=figur('waeger',3.2,{**BEINE,**HAENDE},relief=.6); A.o.rotation_euler=(0,0,math.radians(-26))
    V_=AnHand(A,karte('schale_voll',.56,dick=.012),'R',(0,.565),'voll',-.02,vor=.02); L_=AnHand(A,karte('schale_leer',.60,dick=.012),'L',(0,.60),'leer',-.02,vor=.02); return A
# Im Foto stehen die Arme waagrecht: ry senkt sie (rechts minus, links plus), rz führt sie nach vorn (rechts plus, links minus)
def steh(): return {'becken':(0,0,0,0,0,-.03),'kopf':(2,0,-4),'arm.R':(0,-20,8),'arm.L':(0,20,-4),'elle.R':(0,-6,10),'elle.L':(0,6,-8),'voll':(0,),'leer':(0,),**fuesse()}
STAND={'becken':(3,6,-6,.07,.02,-.08),'bauch':(3,-3,-2),'brust':(7,-9,-6),'hals':(6,6,0),'kopf':(-6,12,-8),'arm.R':(0,-10,4),'elle.R':(0,-8,14),'arm.L':(0,-22,6),'elle.L':(0,10,-16),'z_fuss.R':(0,0,-8,-.06,-.18,0),'z_fuss.L':(0,0,8,.06,.12,0)}   # die volle Schale zieht ihn herunter, die leere hält er hoch, der Kopf lauscht
def kippe(k):   # +1: die volle Schale sinkt, -1: die leere
    return {'becken':(0,2.5*k,0,.03*k,0,0),'brust':(0,-8*k,0),'kopf':(0,6*k,0),'arm.R':(0,-20*k,0),'arm.L':(0,-20*k,0),'elle.R':(0,-6*k,0),'elle.L':(0,-6*k,0)}
def haltung(z,u,f):
    Z=steh(); R=H_(Z,STAND)
    if z=='r':   # wägt langsam ab, die Schalen schwingen nach
        a=welle(u,2); s=welle(u); H=H_(R,lebt(u),kippe(.32*s),{'becken':(0,0,0,.02*s,0,-.008*a),'brust':(-1.4*a,0,1.2*welle(u,1,-.1)),'kopf':(2*welle(u,2,-.14),2*s,6*welle(u,1,-.2)),'hand.R':(0,5*welle(u,2,-.2),0),'hand.L':(0,5*welle(u,2,-.3),0),'voll':(4*welle(u,1,-.22),),'leer':(6*welle(u,1,-.18),)})
    elif z=='h':   # hebt die leere Schale ans Ohr, schüttelt sie und lässt beide Arme sinken
        ohr=lambda k:H_(R,{'becken':(0,-4,2,-.03,0,0),'brust':(-3,8,6),'kopf':(6,-10,14),'arm.L':(0,-22,-20),'elle.L':(0,-46,-20),'leer':(10*k,)}); sinkt=H_(R,{'becken':(4,0,0,0,0,-.05),'bauch':(6,0,0),'brust':(9,3,0),'kopf':(10,-6,0),'arm.R':(0,-10,0),'arm.L':(0,30,0)})
        H=lage(u,[(0,R),(.24,ohr(-1)),(.31,ohr(1)),(.38,ohr(-1)),(.45,ohr(.6)),(.64,H_(sinkt,{'leer':(-8,),'voll':(-4,)})),(.76,H_(sinkt,{'leer':(5,),'voll':(3,)})),(1,R)])
    elif z=='s':   # erste Hälfte: die volle Schale sinkt (für den Helden), zweite: die leere (für ihn)
        k=1 if u<.5 else -1; v=(u%.5)/.5; hebt=H_(Z,{'becken':(-3,0,0,0,.02,.02),'brust':(-6,0,2),'kopf':(-14,0,0),'arm.R':(0,34,0),'arm.L':(0,-34,0),'elle.R':(0,6,0),'elle.L':(0,-6,0)}); schlag=H_(Z,kippe(1.7*k),{'becken':(3,0,0,0,0,-.08),'arm.R':(0,18,6),'arm.L':(0,-18,-6),'kopf':(8,4*k,0),'voll':(-7*k,),'leer':(-9*k,)}); H=lage(v,[(0,R),(.24,hebt),(.50,schlag),(.64,H_(schlag,kippe(-.3*k),{'voll':(12*k,),'leer':(14*k,)})),(.80,H_(schlag,{'voll':(-2*k,),'leer':(-3*k,)})),(1,R)])
    elif z=='a':
        hol=H_(Z,{'becken':(-6,0,-18,.08,.14,-.08),'bauch':(-6,0,-10),'brust':(-8,-12,-22),'kopf':(4,0,24),'arm.R':(0,74,-24),'elle.R':(0,34,10),'arm.L':(0,-6,-40),'voll':(64,),'leer':(-10,),'z_fuss.L':(4,0,0,.02,.16,.01)})
        hieb=H_(Z,{'becken':(18,0,6,-.12,-.42,-.26),'bauch':(12,0,8),'brust':(12,0,22),'kopf':(-18,0,-12),'arm.R':(0,18,40),'elle.R':(0,8,4),'arm.L':(0,-16,30),'voll':(-62,),'leer':(30,),'z_fuss.R':(0,0,0,0,-.46,0),'z_fuss.L':(16,0,0,.03,.32,.06)})
        H=lage(u,[(0,R),(.20,H_(Z,{'becken':(4,0,-6,.02,0,-.08),'brust':(6,-4,-8),'arm.R':(0,-14,0),'voll':(-22,)})),(.41,hol),(.49,H_(hol,{'brust':(-4,0,-4),'voll':(26,)})),(.55,H_(hol,{'becken':(12,0,12,-.10,-.28,-.08),'brust':(12,8,26),'arm.R':(0,-14,40),'voll':(-110,),'leer':(20,)})),(.6,hieb),(.70,H_(hieb,{'becken':(3,0,3,0,0,-.03),'arm.R':(0,-22,6),'voll':(40,),'leer':(-20,)})),(.84,H_(Z,{'becken':(8,0,0,0,-.12,-.08),'brust':(8,0,4),'arm.R':(0,-8,10),'voll':(-16,),'leer':(10,)})),(1,R)])
    elif z=='t':   # die Schalen fliegen, der Kopf im Nacken
        H=lage(u,[(0,H_(Z,{'becken':(-9,2,8,.06,.18,-.05),'bauch':(-8,0,4),'brust':(-13,6,9),'kopf':(-22,6,12),'arm.R':(0,44,6),'elle.R':(0,16,10),'arm.L':(0,14,-10),'voll':(-34,),'leer':(-26,),'z_fuss.R':(-12,0,0,0,-.08,.18)})),(.42,H_(Z,{'becken':(6,0,0,0,.04,-.08),'bauch':(4,0,0),'brust':(7,0,-2),'kopf':(6,0,0),'voll':(16,),'leer':(14,)})),(1,R)])
    else:   # die Knie geben nach, beide Schalen schlagen auf
        wank=H_(Z,{'becken':(-8,2,4,.03,.12,-.10),'brust':(-8,0,4),'kopf':(-10,0,6),'arm.R':(0,18,0),'arm.L':(0,-14,0),'voll':(-14,),'leer':(-16,)})
        knie=H_(Z,{'becken':(12,0,-12,.10,.10,-1.02),'bauch':(16,0,0),'brust':(20,0,0),'hals':(12,0,0),'kopf':(22,0,2),'arm.R':(0,-34,-14),'arm.L':(0,34,14),'elle.R':(0,-16,4),'elle.L':(0,16,-4),'voll':(-16,),'leer':(24,),'z_fuss.L':(74,0,0,.06,.66,.16),'z_fuss.R':(74,0,0,-.04,.60,.16)})
        H=lage(u,[(0,H_(Z,{'brust':(-5,0,4)})),(.20,wank),(.48,knie),(.58,H_(knie,{'becken':(3,0,0,0,0,-.03),'brust':(5,0,0),'kopf':(6,0,0)})),(.72,knie),(1,knie)])
    H=frei(H); A.stelle(H,f); V_.stelle(H,f); L_.stelle(H,f)
