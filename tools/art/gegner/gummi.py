"""Gummibär: schweres, trübes Fruchtgummi, in dem Kram steckt; Licht scheint durch ihn durch, der Bauch schwappt nach."""
from form import *
RAHMEN=(360,300,70)
K={'becken':((0,.02,.50),(0,0,.85),None),'brust':((0,0,.85),(0,-.02,1.30),'becken'),'kopf':((0,-.04,1.36),(0,-.06,1.95),'brust'),'schnauze':((0,-.28,1.60),(0,-.50,1.56),'kopf'),'bauch':((0,-.25,.78),(0,-.52,.72),'becken')}
for q,x in (('.L',1),('.R',-1)): K.update({'ohr'+q:((.26*x,.0,1.88),(.38*x,.02,2.08),'kopf'),'arm'+q:((.40*x,-.08,1.18),(.56*x,-.36,.98),'brust'),'tatze'+q:((.56*x,-.36,.98),(.50*x,-.58,.95),'arm'+q),'schenkel'+q:((.26*x,-.02,.48),(.38*x,-.10,.26),'becken'),'bein'+q:((.38*x,-.10,.26),(.40*x,-.08,.12),'schenkel'+q),'fuss'+q:((.40*x,-.08,.12),(.44*x,-.42,.14),'bein'+q)})
def f(p):
    T=[kugel(p,(0,.02,.78),(.50,.44,.52)),kugel(p,(0,0,1.15),(.40,.34,.34)),kugel(p,(0,-.04,1.66),(.38,.34,.34)),kugel(p,(0,-.34,1.57),(.19,.18,.15))]
    for x in (1,-1): T+=[kugel(p,(.29*x,.0,1.95),(.14,.10,.14)),kapsel(p,(.40*x,-.06,1.18),(.54*x,-.42,.97),.155,.175),kapsel(p,(.27*x,0,.46),(.40*x,-.10,.24),.22,.21),kapsel(p,(.40*x,-.06,.18),(.43*x,-.36,.19),.18,.19)]
    d=eins(.10,*T); T2=[kugel(p,(.15*x,-.385,1.73),(.085,.075,.062)) for x in (1,-1)]+[kugel(p,(0,-.50,1.47),(.17,.13,.055))]; d=np.maximum(d,-eins(.02,*T2)); return np.maximum(d,-(p[...,2]-.0)+0)-0+.012*np.sin(p[...,0]*9+1)*np.sin(p[...,2]*8)*np.sin(p[...,1]*9)
def baue():
    global A
    g=glatt('gummi',(.105,.008,.012),.46,sss=.22,mantel=.12,radius=(1.,.16,.22),beule=.18,korn=2.6); N=g.node_tree.nodes['Principled BSDF']; N.inputs['Coat Roughness'].default_value=.12; N.inputs['Transmission Weight'].default_value=.0; N.inputs['Subsurface Anisotropy'].default_value=.4
    o=koerper('koerper',f,(-.9,-.85,-.03),(.9,.7,2.2),.030,g); A=Skelett('gummi',K,{'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R')}); A.binde(o,{'becken':.55,'brust':.45,'kopf':.42,'schnauze':.16,'bauch':.30,'ohr':.14,'arm':.22,'tatze':.20,'schenkel':.26,'bein':.24,'fuss':.22},None,9,4); mod(o,'SUBSURF',levels=1,render_levels=1)
    au=glatt('auge',(.012,.004,.006),.06,mantel=1); gl=leucht('blick',(1.,.55,.30),6)
    for x in (-1,1):
        for r,z,m,d in ((.040,1.725,au,-.03),(.015,1.73,gl,.012)): e=dreh('auge',[(.001,-r),(r*.7,-r*.7),(r,0),(r*.7,r*.7),(.001,r)],m,16); e.location=(x*.15,-.345-d,z); A.haenge(e,'kopf')
    e=dreh('nase',[(.001,-.05),(.055,-.02),(.06,.02),(.001,.05)],au,16); e.location=(0,-.505,1.60); A.haenge(e,'schnauze')
    zn=glatt('zahn',(.42,.34,.20),.45,sss=.01); r_=random.Random(3)   # Maul und Krallen aus den Knochen derer, die er verschluckt hat
    def dorn(o_,z_,d,k): w=(V3(z_)-V3(o_)); e=rohr('zahn',[V3(o_)-w*.3,V3(o_)+w*.35+V3((0,0,.006)),V3(z_)],[d,d*.8,d*.08],zn,3); A.haenge(e,k)
    for i in range(7): x=-.12+.04*i; y=-.475+2.2*x*x; dorn((x,y,1.512),(x+r_.uniform(-.01,.01),y-.012,1.512-r_.uniform(.045,.075)),.015,'schnauze'); dorn((x+.02,y+.012,1.425),(x+.02+r_.uniform(-.01,.01),y,1.425+r_.uniform(.03,.055)),.013,'schnauze')
    for x in (1,-1):
        for i in range(4): u=(i-1.5)*.075; dorn((.53*x+u,-.575,1.0),(.53*x+u*1.25,-.70,.93),.022,'tatze.L' if x>0 else 'tatze.R'); dorn((.43*x+u,-.53,.16),(.43*x+u*1.2,-.66,.06),.024,'fuss.L' if x>0 else 'fuss.R')
    # was im Gummi klebt: Knöchelchen und Münzen
    kn=glatt('knochen',(.62,.52,.36),.5,sss=.01); mu=glatt('muenze',(.60,.40,.13),.32,1)
    for a,b,k in (((.20,-.46,.98),(.36,-.38,.80),'bauch'),((-.34,-.36,.66),(-.18,-.50,.60),'bauch'),((-.28,.40,1.05),(-.05,.45,1.10),'brust')): a,b=V3(a),V3(b); e=rohr('knochen',[a+(a-b)*.12+V3((0,0,.02)),a,a.lerp(b,.5),b,b+(b-a)*.12-V3((0,0,.02))],[.040,.028,.018,.028,.040],kn,3); A.haenge(e,k)
    for p,rx,k in (((.02,-.53,.86),80,'bauch'),((-.42,-.20,1.02),60,'brust')): e=dreh('muenze',[(.001,-.012),(.075,-.012),(.08,0),(.075,.012),(.001,.012)],mu,28); e.location=p; e.rotation_euler=(math.radians(rx),.3,.2); A.haenge(e,k)
    A.o.rotation_euler=(0,0,math.radians(-50)); return A
Z={'becken':(0,0,-4,0,0,-.02),'brust':(4,0,0),'kopf':(4,0,4),'arm.L':(0,-6,0),'arm.R':(0,6,0),'z_fuss.L':(0,0,8,.02,-.05,0),'z_fuss.R':(0,0,-8,-.02,.05,0)}
def haltung(z,u,f):
    if z=='r':   # Gummi steht nie ganz still: alles wippt versetzt nach
        a=welle(u,2); s=welle(u); H=H_(Z,{'becken':(0,3*s,2*s,.04*s,0,-.03*a,1+.018*a),'bauch':(8*welle(u,2,-.12),0,6*welle(u,1,-.1),0,0,-.03*welle(u,2,-.12),1),'brust':(-2.5*a,-3*welle(u,1,-.06),0,0,0,0,1-.012*a),'kopf':(3*welle(u,2,-.10),-5*welle(u,1,-.14),6*s),'ohr.L':(0,10*welle(u,2,-.22),0),'ohr.R':(0,-10*welle(u,2,-.22),0),'arm.L':(6*welle(u,2,-.16),0,0),'arm.R':(6*welle(u,2,-.2),0,0),'tatze.L':(9*welle(u,2,-.26),0,0),'tatze.R':(9*welle(u,2,-.3),0,0)})
    elif z=='a':   # duckt sich breit, federt hoch und lässt sich mit dem Bauch fallen
        duck=H_(Z,{'becken':(8,0,0,0,.06,-.22,1.0),'brust':(14,0,0,0,0,-.05,1.08),'kopf':(-10,0,0,0,0,-.04),'arm.L':(20,-26,0),'arm.R':(20,26,0),'ohr.L':(0,20,0),'ohr.R':(0,-20,0),'bauch':(0,0,0,0,-.04,-.04,1.1)}); hoch=H_(Z,{'becken':(-14,0,0,0,0,.36,1.),'brust':(-12,0,0,0,0,.08,.95),'kopf':(-12,0,0,0,0,.05),'arm.L':(-96,-20,0),'arm.R':(-96,20,0),'schenkel.L':(16,0,0),'schenkel.R':(24,0,0),'fuss.L':(40,0,0),'fuss.R':(40,0,0),**FREI,'bauch':(0,0,0,0,0,.06,1.)}); platt=H_(Z,{'becken':(44,0,0,0,-.24,-.12,1.04),'brust':(16,0,0,0,0,-.05,1.08),'kopf':(-34,0,0),'arm.L':(-26,-36,0),'arm.R':(-26,36,0),'tatze.L':(20,0,0),'tatze.R':(20,0,0),'bauch':(0,0,0,0,0,-.06,1.16),'z_fuss.L':(20,0,0,0,.10,.05),'z_fuss.R':(20,0,0,0,.14,.05)})
        H=lage(u,[(0,Z),(.24,duck),(.32,duck),(.47,hoch),(.6,platt),(.68,H_(platt,{'becken':(0,0,0,0,0,.07,0),'bauch':(0,0,0,0,-.05,.05)})),(.77,H_(platt,{'becken':(-20,0,0,0,.10,-.03),'bauch':(0,0,0,0,.02,-.03)})),(1,Z)])
    elif z=='t': H=lage(u,[(0,H_(Z,{'becken':(-12,-5,12,0,.12,-.06),'bauch':(-14,0,0,0,.12,.05,.80),'brust':(-16,0,8),'kopf':(-22,14,12),'arm.L':(-30,-26,0),'arm.R':(-20,30,0),'ohr.L':(0,-34,0),'ohr.R':(0,34,0)})),(.3,H_(Z,{'becken':(8,3,0,0,-.02,-.08),'bauch':(10,0,0,0,-.10,-.05,1.22),'brust':(10,0,0),'kopf':(16,-8,0),'ohr.L':(0,24,0),'ohr.R':(0,-24,0)})),(.55,H_(Z,{'bauch':(-6,0,0,0,.05,.03,.92),'brust':(-4,0,0),'kopf':(-6,4,0)})),(.78,H_(Z,{'bauch':(3,0,0,0,-.02,0,1.06),'kopf':(3,0,0)})),(1,Z)])
    else:   # klatscht auf den Rücken und wackelt aus
        kipp=H_(Z,{'becken':(-46,0,12,0,.24,.10),'kopf':(-14,0,0),'arm.L':(-60,-30,0),'arm.R':(-60,30,0),**FREI,'schenkel.L':(-40,0,0),'schenkel.R':(-30,0,0)}); lieg=H_(Z,{'becken':(-88,0,14,0,.20,-.05),'bauch':(0,0,0,0,.0,-.02,1.05),'brust':(-6,0,0),'kopf':(-8,10,10),'arm.L':(-30,-34,0),'arm.R':(-20,36,0),'schenkel.L':(-28,-10,0),'schenkel.R':(-14,14,0),**FREI})
        H=lage(u,[(0,Z),(.25,kipp),(.5,H_(lieg,{'bauch':(0,0,0,0,.14,0,0),'becken':(0,0,0,0,0,-.05)})),(.60,H_(lieg,{'bauch':(0,0,0,0,-.10,0,.12),'becken':(0,0,0,0,0,.05),'kopf':(8,0,0)})),(.70,H_(lieg,{'bauch':(0,0,0,0,.05,0,0)})),(.82,H_(lieg,{'bauch':(0,0,0,0,-.03,0,.04)})),(1,lieg)])
    for k in ('becken','brust','bauch'):
        if len(H.get(k,()))==7: H[k]=(*H[k][:6],max(.7,H[k][6] if H[k][6]<1.5 else H[k][6]-1))
    A.stelle(H,f)
