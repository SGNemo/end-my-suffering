"""Wachhund des schlafenden Schlosses: großer, struppiger Hund, von Rosenranken überwachsen, zerrissene Kette am Hals, knurrt im Schlaf."""
from vierbein import *
RAHMEN=(430,300,75); F=.60
def kette(A,kn,P,m,g=.085,d=.022):
    """Kettenglieder entlang der Punkte P, jedes zweite quer."""
    Q=[V3(p) for p in P]; L=[0]
    for a,b in zip(Q,Q[1:]): L.append(L[-1]+(b-a).length)
    n=int(L[-1]/(g*1.45))
    for i in range(n):
        s=(i+.5)/n*L[-1]; j=max(k for k in range(len(L)-1) if L[k]<=s); u=(s-L[j])/(L[j+1]-L[j]); p=Q[j].lerp(Q[j+1],u); r=rohr('glied',[(g*.62*math.cos(a),0,g*math.sin(a)) for a in [6.283*k/12 for k in range(13)]],d,m,2); r.matrix_world=Matrix.Translation(p)@(Q[j+1]-Q[j]).to_track_quat('Z','X').to_matrix().to_4x4()@Matrix.Rotation(math.pi/2*(i%2)+.3,4,'Z'); A.haenge(r,kn[i*len(kn)//n] if isinstance(kn,(list,tuple)) else kn)
def baue():
    global A
    A,o=hund('hund',F,(.040,.032,.026),(.10,.075,.050),.024,1900,32,auge=False,dick=.006); um_leib(A,o,.95,-.95,3.2,.045,2,rose=[(.12,.17),(.45,.20),(.80,.15)]); um_leib(A,o,-.9,-1.55,1.3,.035,5,('brust','hals'),1.9,z1=2.35)
    ei=stahl(.6,.8); kette(A,'hals',[(.44*math.cos(a),-1.28+.33*math.sin(a)*.8,2.12+.33*math.sin(a)*.75) for a in [6.283*k/20 for k in range(21)]],ei); kette(A,['k1','k2','k3'] if 'k1' in A.K else 'hals',[(.10,-1.55,1.90),(.10,-1.56,1.5),(.10,-1.56,1.1),(.10,-1.55,.75)],ei)
    for x in (-1,1):   # geschlossene Lider, darunter ein Spalt Glut
        l=rohr('lid',[(x*.13,-2.03,2.665),(x*.175,-1.985,2.65),(x*.205,-1.91,2.665)],[.014,.022,.012],glatt('lid',(.012,.009,.008),.5),3); A.haenge(l,'kopf')
    za=glatt('zahn',(.60,.52,.36),.3,mantel=.4)
    for x in (-1,1):
        for y,g in ((-2.27,.10),(-2.17,.05),(-2.08,.055),(-1.99,.05)): t=dreh('zahn',[(.026,0),(.020,-g*.5),(.001,-g)],za,8); t.location=(x*(.10+.045*(y+2.3)/.3),y,2.40); A.haenge(t,'kopf')
    A.o.scale=(F,)*3; A.o.rotation_euler=(0,0,math.radians(-64)); return A
Z={'becken':(4,0,0,0,0,-.10),'brust':(4,0,0),'hals':(26,0,4),'kopf':(4,0,4),'kiefer':(4,0,0),'s1':(-60,0,0),'s2':(-50,0,0),'ohr.L':(-20,0,0),'ohr.R':(-20,0,0),'z_hand.L':(0,0,0,.02,-.06,0),'z_zeh.R':(0,0,0,-.02,-.10,0)}
def haltung(z,u,f):
    if z=='r':   # atmet schwer, die Lefze zuckt, die Pfote rudert im Traum
        a=welle(u,2); s=welle(u); k=weich((u-.42)/.08)-weich((u-.72)/.10); t=k*welle(u,9); H=H_(Z,{'becken':(.8*a,.8*s,1*s,.02*s,0,-.018*a),'brust':(-1.6*a,0,-1.5*s,0,0,.02*a),'hals':(2.5*a-6*k,0,5*welle(u,1,-.1)),'kopf':(-2*a+1.5*t,3*k,5*welle(u,1,-.16)),'kiefer':(5*k+3*t,0,0),'ohr.L':(12*k+5*t,0,0),'ohr.R':(8*k-5*t,0,0),'s1':(3*a,0,9*s),'s2':(0,0,14*welle(u,1,-.14)),'z_hand.R':(24*k*abs(welle(u,4)),0,0,0,-.10*k*abs(welle(u,4)),.16*k*abs(welle(u,4))),'k1':(0,3*s,0)})
    elif z=='a':
        duck=H_(Z,{'becken':(10,0,0,0,.22,-.16),'brust':(8,0,0,0,0,-.10),'hals':(-14,0,0),'kopf':(-10,0,0),'ohr.L':(-20,0,0),'ohr.R':(-20,0,0),'s1':(30,0,0)}); flug=H_(Z,{'becken':(-22,0,0,0,-.40,.75),'brust':(-10,0,0),'hals':(-26,0,0),'kopf':(-10,0,0),'kiefer':(34,0,0),'arm.L':(-52,0,0),'arm.R':(-40,0,0),'elle.L':(-20,0,0),'elle.R':(-34,0,0),'schenkel.L':(44,0,0),'schenkel.R':(36,0,0),'bein.L':(16,0,0),'bein.R':(16,0,0),'s1':(60,0,0),'s2':(20,0,0),**LOSE}); biss=H_(Z,{'becken':(8,0,0,0,-.60,.10),'brust':(10,0,0),'hals':(-8,0,-10),'kopf':(10,16,0),'kiefer':(4,0,0),'arm.L':(-14,0,0),'arm.R':(-6,0,0),'schenkel.L':(40,0,0),'schenkel.R':(30,0,0),'s1':(20,0,0),**{**LOSE,'ik:elle.L':1,'ik:elle.R':1},'z_hand.L':(0,0,0,0,-.6,0),'z_hand.R':(0,0,0,0,-.5,0)})
        H=lage(u,[(0,Z),(.24,duck),(.30,duck),(.48,flug),(.6,biss),(.68,H_(biss,{'hals':(0,0,26),'kopf':(0,14,16)})),(.77,H_(biss,{'hals':(4,0,-24),'kopf':(0,-14,-16)})),(.87,H_(Z,{'becken':(0,0,0,0,0,-.06)})),(1,Z)])
    elif z=='t': H=lage(u,[(0,H_(Z,{'becken':(-6,-8,10,0,.18,-.08),'brust':(-6,0,8),'hals':(-34,0,20),'kopf':(-20,20,20),'kiefer':(28,0,0),'s1':(-20,0,0),'ohr.L':(-30,0,0),'ohr.R':(-30,0,0)})),(.4,H_(Z,{'becken':(4,3,0,0,.05,-.12),'hals':(8,0,-6),'kopf':(8,-6,0),'kiefer':(6,0,0)})),(1,Z)])
    else:   # knickt vorn ein und legt sich auf die Seite, wie zurück in den Schlaf
        knick=H_(Z,{'becken':(22,24,0,.05,-.05,-.40),'brust':(6,10,0),'hals':(10,0,0),'kopf':(0,0,0),**LOSE,'arm.L':(40,0,0),'arm.R':(50,0,0),'elle.L':(-90,0,0),'elle.R':(-100,0,0),'schenkel.L':(-20,0,0),'schenkel.R':(-20,0,0),'bein.L':(30,0,0),'bein.R':(30,0,0),'lauf.L':(-10,0,0)}); lieg=H_(Z,{'becken':(-4,86,0,.10,0,-1.30),'brust':(-4,0,0),'hals':(-20,0,0),'kopf':(10,0,0),'kiefer':(8,0,0),**LOSE,'arm.L':(-20,0,0),'arm.R':(-4,0,0),'elle.L':(-20,0,0),'elle.R':(-46,0,0),'schenkel.L':(-24,0,0),'schenkel.R':(4,0,0),'bein.L':(14,0,0),'bein.R':(24,0,0),'s1':(30,0,0),'s2':(30,0,0)})
        H=lage(u,[(0,Z),(.27,knick),(.5,lieg),(.60,H_(lieg,{'becken':(0,-4,0,0,0,.05),'arm.L':(-10,0,0),'hals':(-6,0,0)})),(.72,lieg),(1,H_(lieg,{'hals':(3,0,0),'arm.L':(5,0,0)}))])
    A.stelle(H,f)
