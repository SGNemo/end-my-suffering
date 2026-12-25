"""Nachtwächter der stillen Stadt: hagerer Alter, langer nasser Mantel, Schulterkragen, Schlapphut, Hellebarde und grüne Laterne."""
from leute import *
RAHMEN=(460,330,85)
def laterne(licht=(.10,.95,.42)):
    ei=stahl(.8,.45); T=[]; T.append(dreh('dach',[(.001,.36),(.05,.35),(.06,.31),(.15,.26),(.165,.24),(.12,.235)],ei,8)); T.append(dreh('boden',[(.001,-.02),(.14,-.02),(.15,.0),(.13,.03),(.001,.03)],ei,8))
    for j in range(8): a=6.283*j/8; T.append(rohr('steg',[(.12*math.cos(a),.12*math.sin(a),.02),(.12*math.cos(a),.12*math.sin(a),.25)],.010,ei,2))
    T.append(dreh('glas',[(.108,.03),(.112,.14),(.108,.24)],glatt('scheibe',(.25,.8,.5),.15,durch=1),8)); T.append(dreh('flamme',[(.001,.05),(.034,.07),(.040,.11),(.022,.16),(.001,.21)],leucht('gruen',licht,9),12)); T.append(rohr('buegel',[(-.10,0,.26),(-.09,0,.42),(0,0,.50),(.09,0,.42),(.10,0,.26)],.011,ei,2)); return T
def baue():
    global A,M
    M=Mensch({'head/head-age-incr':1,'nose/nose-hump-incr':.8,'nose/nose-volume-incr':.6,'chin/chin-prominent-incr':.5,'expression/units/caucasian/eyebrows-left-down':.8,'expression/units/caucasian/eyebrows-right-down':.8},{'male-old-averagemuscle-minweight':1.},hoehe=2.75,extra=lambda K:{'lampe':(tuple(V3(K['finger1.L'][0])),tuple(V3(K['finger1.L'][0])+V3((0,0,-.5))),'hand.L')},haut='old_caucasian_male',ton=(.72,.80,.76),hell=.62,sat=.45,rau=.5,schmutz=.6)
    M.zieh('outfits','male_elegantsuit01',(.55,.62,.6),.32,.5); M.zieh('shoes','shoes02',(.4,.38,.36),.4,rau=.5); M.koerper(1); A=M.sk; h=V3(M.K['becken'][0]).z; b=V3(M.K['hals'][0]).z
    woll=foto('rough_linen',.28,ton=(.30,.36,.36),hell=.42,sat=.2,relief=.5,rau=.9); m=M.rock('mantel',woll,b-.36,.30,.34,1.34,n=220,reihen=38,falten=.08,tief=.20,zahl=19,schlitz=.05,fetzen=5,knochen=('brust','becken','bauch','schenkel.L','schenkel.R','bein.L','bein.R'),flare=.42); k=M.rock('kragen',foto('rough_linen',.28,ton=(.26,.31,.31),hell=.36,sat=.2,relief=.5,rau=.9),b+.02,b-.62,.20,1.14,n=180,reihen=22,falten=.05,tief=.09,zahl=17,saat=5,knochen=('brust','hals','schulter.L','schulter.R'),flare=.5)
    M.zieh('hats','fedora_cocked',(.5,.5,.48),.22,.4); K=M.K
    M.rock('guertel',foto('brown_leather',.5,hell=.35),h+.24,h+.14,0,1.30,reihen=4,falten=.004,dick=.03,saat=3,knochen=('becken','bauch'))
    bart=haar('bart',(.32,.33,.32),.5,.3); g=[o for o in M.teile if o.name.startswith('koerper')][0]; z=V3(K['kiefer'][1]); gruppe(g,'bart',lambda c,n:weich(.16-(c-V3((0,z.y+.03,z.z-.01))).length,0,.07)*(c.y<z.y+.10)); fell(g,240,.04,bart,40,.0035,'bart',.02,.5,zug=(0,-.2,-.9))
    in_hand(M,'R',hellebarde(1.62,1.45)); Q=M.griff('L')
    for t in laterne(): t.matrix_world=Matrix.Translation(Q+V3((0,0,-.52)))@t.matrix_world; A.haenge(t,'lampe')
    A.o.rotation_euler=(0,0,math.radians(-54)); return A
def steh(): return H_({'becken':(2,0,-6,0,0,-.05),'bauch':(6,0,2),'brust':(8,0,2),'hals':(6,0,0),'kopf':(-4,0,6),'arm.R':(-4,8,0),'elle.R':(-92,0,0),'hand.R':(-10,0,0),'arm.L':(-34,-14,0),'elle.L':(-38,0,0),'hand.L':(0,0,0)},M.faust('R'),M.faust('L'),fuesse((0,0,14,.03,-.12,0),(0,0,-10,-.02,.12,0)))
def haltung(z,u,f):
    Z=steh(); sw=0; se=0
    if z=='r':
        a=welle(u,2); s=welle(u); H=H_(Z,{'becken':(0,.8*s,1.5*s,.03*s,0,-.008*a),'brust':(-1.6*a,0,2*s),'schulter.L':(0,-1.5*a,0),'schulter.R':(0,1.5*a,0),'hals':(0,0,5*welle(u,1,.1)),'kopf':(1.5*a+2*s,2*s,12*welle(u,1,.14)),'arm.L':(3*welle(u,1,-.1),2*s,3*s),'elle.L':(-3*welle(u,2,-.1),0,0),'arm.R':(1.2*a,0,0),'elle.R':(-1.2*a,0,0)}); sw=7*welle(u,2,-.22); se=5*welle(u,1,-.3)
    elif z=='a':
        hol=H_(Z,{'becken':(-6,0,22,0,.14,-.08),'bauch':(-6,0,8),'brust':(-12,0,12),'kopf':(6,0,-26),'arm.R':(-86,18,0),'elle.R':(6,0,0),'hand.R':(22,0,0),'arm.L':(16,-16,0)}); hieb=H_(Z,{'becken':(16,0,-22,0,-.22,-.24),'bauch':(12,0,-8),'brust':(14,0,-14),'hals':(-8,0,0),'kopf':(-16,0,20),'arm.R':(-52,0,0),'elle.R':(66,0,0),'hand.R':(24,0,0),'arm.L':(50,-26,0),'elle.L':(6,0,0),'z_fuss.L':(0,0,0,0,-.40,0),'z_fuss.R':(16,0,0,0,.18,.05)})
        H=rechts(Z,lage(u,[(0,Z),(.38,hol),(.46,H_(hol,{'brust':(-3,0,3)})),(.6,hieb),(.71,H_(hieb,{'becken':(4,0,0,0,-.02,-.05),'arm.R':(5,0,0)})),(1,Z)])); sw=lage(u,[(0,{'s':(0,)}),(.4,{'s':(24,)}),(.6,{'s':(-52,)}),(.74,{'s':(36,)}),(.88,{'s':(-16,)}),(1,{'s':(0,)})])['s'][0]
    elif z=='t':
        H=lage(u,[(0,H_(Z,{'becken':(-12,0,14,0,.12,-.08),'bauch':(-8,0,6),'brust':(-14,0,12),'hals':(-8,0,0),'kopf':(-18,8,16),'arm.L':(-36,-26,0),'elle.L':(10,0,0),'arm.R':(10,10,0),'z_fuss.R':(0,0,0,0,.16,0)})),(.4,H_(Z,{'becken':(5,0,0,0,.05,-.08),'brust':(8,0,0),'kopf':(10,0,0),'arm.L':(10,0,0)})),(1,Z)]); sw=lage(u,[(0,{'s':(40,)}),(.4,{'s':(-34,)}),(.7,{'s':(16,)}),(1,{'s':(0,)})])['s'][0]
    else:
        knie=H_(Z,{'becken':(4,0,10,0,.05,-.78),'bauch':(8,0,0),'brust':(10,0,0),'kopf':(22,0,0),'arm.R':(-20,10,0),'elle.R':(10,0,0),'arm.L':(26,-10,0),'elle.L':(20,0,0),'z_fuss.L':(0,0,0,0,-.12,0),'z_fuss.R':(55,0,0,0,.50,.10)}); lieg=H_(Z,{'becken':(80,24,16,0,-.22,-1.13),'bauch':(-4,0,0),'brust':(-6,0,0),'hals':(-10,0,18),'kopf':(-12,10,30),'arm.R':(-96,14,0),'elle.R':(78,0,0),'hand.R':(10,0,0),'arm.L':(-70,-26,0),'elle.L':(16,0,0),'schenkel.L':(-26,-4,0),'schenkel.R':(-34,8,0),'bein.L':(4,0,0),'bein.R':(16,0,0),'fuss.L':(50,0,0),'fuss.R':(46,0,0),**FREI}); lieg.update({k:knie[k] for k in ('z_fuss.L','z_fuss.R')})
        H=lage(u,[(0,H_(Z,{'kopf':(-22,0,12),'brust':(-12,0,6)})),(.28,knie),(.5,lieg),(.6,H_(lieg,{'becken':(-3,0,0,0,0,.05),'kopf':(-6,0,0)})),(.72,lieg),(1,lieg)]); sw=lage(u,[(0,{'s':(20,)}),(.3,{'s':(-30,)}),(.5,{'s':(70,)}),(.65,{'s':(84,)}),(1,{'s':(82,)})])['s'][0]
    A.stelle(haengt(H,'lampe','L',sw,se),f)
