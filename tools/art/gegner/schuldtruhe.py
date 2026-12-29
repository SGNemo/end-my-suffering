"""Schuldtruhe (Foto des Auftraggebers): eisenbeschlagene Pfandtruhe auf vier Klauenfüßen, der Deckel ist Tuschezeichnung und hat Nägel als Zähne. Trabt wie ein fetter Hund, springt an und beißt mit dem Deckel zu; stirbt auf der Seite, das Maul offen."""
from fotofigur import *
RAHMEN=(620,420,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]; FU=('vbein.R','vbein.L','hbein.R','hbein.L')
def baue():
    global A
    A,o,K=figur('schuldtruhe',1.85,{b:(2,b.replace('bein','fuss')) for b in FU},relief=.6,rau=.75); A.o.rotation_euler=(0,0,math.radians(-34)); naegel(1.85/1.6155); return A
def naegel(k):   # Nägel als Zähne, unten im Rand der Truhe, oben im Deckel
    import random; r=random.Random(4); m=bpy.data.materials.new('nagel'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.075,.045,.03,1); b.inputs['Metallic'].default_value=.6; b.inputs['Roughness'].default_value=.55
    rand=[(-.52+.105*i,-.12+.012*i,0) for i in range(12)]+[(.79,.10+.12*i,1) for i in range(5)]
    for oben in (0,1):
        P=[]; F=[]
        for i,(x,y,s) in enumerate(rand):
            if r.random()<.12 or oben and i<2: continue
            l=(.13+.10*r.random())*(1 if not oben else .85); x+=.045*oben*(1-s)+r.uniform(-.015,.015); y+=.05*oben; z=1.08 if not oben else 1.21-.01*s; tx,ty=r.uniform(-.03,.03),r.uniform(-.03,.03); d=-1 if oben else 1; n=len(P); q=.024
            P+=[((x+q*math.cos(a))*k,(y+q*math.sin(a)+.02)*k,z*k-.02*d) for a in [j*math.pi/3 for j in range(6)]]+[((x+tx)*k,(y+ty+.02)*k,(z+l*d)*k)]; F+=[(n+j,n+(j+1)%6,n+6) for j in range(6)]
        o=netz('naegel%d'%oben,P,F); o.data.materials.clear(); o.data.materials.append(m); A.haenge(o,'deckel' if oben else 'becken')
Z={'becken':(0,0,0,0,0,-.05)}
def fuss(v=(0,0,0),h=(0,0,0),r=(0,0)):
    return {f'z_{q}fuss.{s}':(0,0,0,p[0]*k,p[1]+k*e,p[2]) for q,p,e in (('v',v,r[0]),('h',h,r[1])) for s,k in (('L',1),('R',-1))}
def maul(k): return {'deckel':(-k,0,0)}   # Grad offen, gemessen am Foto (dort steht er einen Spalt auf)
def gang(u,f):
    H={'becken':(4*welle(u,2,.1),3*welle(u),0,0,0,-.05+.05*abs(welle(u))),**maul(2+6*max(0,welle(u,2,.2)))}
    for b,p in (('v.L',0),('h.R',0),('v.R',.5),('h.L',.5)):
        q,s=b.split('.'); t=(u+p)%1; y,z=(.18*(4*t-1),0) if t<.5 else (.18*(1-2*weich((t-.5)*2)),.15*math.sin(math.pi*(t-.5)*2)); H[f'z_{q}fuss.{s}']=(30*z/.15 if z else 0,0,0,0,y,z)
    A.stelle(H_(Z,H),f)
R=H_(Z,{'becken':(5,3,0,.02,0,-.05)},maul(-3),{'z_vfuss.R':(0,0,0,-.03,-.12,0),'z_vfuss.L':(0,0,0,.02,.05,0)})
def haltung(z,u,f):
    if z=='r':   # kaut langsam auf ihren Schulden, der Deckel klappt, sie tritt von Fuß zu Fuß
        a=welle(u,2); s=welle(u); k=max(0,welle(u,2,.1)); t=max(0,welle(u,1,-.1))**2; H=H_(R,maul(9*k),{'becken':(1.8*a,2.6*s,1.6*s,.03*s,0,-.022*a),'z_vfuss.R':(16*t,0,0,0,-.03*t,.09*t),'z_hfuss.L':(12*max(0,-s)**2,0,0,0,0,.05*max(0,-s)**2)})
    elif z=='h':   # reißt das Maul weit auf, gähnt und klappt es zu, dass die Nägel schlagen
        gaehnt=lambda k:H_(R,maul(30*k),{'becken':(-7*k,0,0,0,.05*k,.02)}); H=lage(u,[(0,R),(.26,gaehnt(1)),(.40,gaehnt(1.2)),(.47,H_(R,maul(-8),{'becken':(6,0,0,0,-.03,-.05)})),(.53,H_(R,maul(5),{'becken':(-2,0,0,0,0,.02)})),(.59,H_(R,maul(-8))),(.72,H_(R,{'becken':(0,-6,-4)})),(.80,H_(R,maul(4),{'becken':(0,6,4)})),(.88,H_(R,{'becken':(0,-3,-2)})),(1,R)])
    elif z=='a':   # duckt sich, bäumt sich mit offenem Deckel auf und beißt
        duck=H_(Z,maul(4),{'becken':(-4,0,0,0,.06,-.18)}); hol=H_(Z,maul(44),{'becken':(-26,0,0,0,.18,.22)},fuss(v=(.02,-.10,.50),h=(.03,.06,0))); biss=H_(Z,maul(-9),{'becken':(16,0,0,0,-.34,-.08)},fuss(v=(.04,-.42,0),h=(0,-.05,0))); reisst=lambda k:H_(biss,{'becken':(-3,7*k,6*k),**maul(3)})
        H=lage(u,[(0,R),(.18,duck),(.41,hol),(.49,H_(hol,maul(6),{'becken':(-3,0,0,0,.02,.03)})),(.56,H_(hol,maul(2),{'becken':(26,0,0,0,-.36,-.04)},fuss(v=(0,-.22,-.24)))),(.6,biss),(.67,reisst(1)),(.74,reisst(-.8)),(.86,H_(Z,maul(8),{'becken':(4,0,0,0,-.08,-.06)})),(1,R)])
    elif z=='t':   # der Deckel springt auf
        H=lage(u,[(0,H_(Z,maul(26),{'becken':(-15,-7,8,.03,.20,.02),'z_vfuss.R':(-20,0,0,-.03,.02,.28)})),(.24,H_(Z,maul(-3),{'becken':(-4,0,2,0,.10,-.05)})),(.42,H_(Z,maul(8),{'becken':(6,2,0,0,.04,-.12)})),(1,R)])
    else:   # kippt auf die Seite, das Maul klappt auf und bleibt offen
        frei_={'ik:'+b:0 for b in FU}
        kipp={**frei_,'becken':(-12,-34,0,.10,.10,.04),**maul(20)}
        lieg={**frei_,'becken':(0,-88,0,.10,.05,TIEF),**maul(38),'vschenkel.R':(-16,0,0),'hschenkel.R':(14,0,0),'vschenkel.L':(-30,10,0),'hschenkel.L':(24,10,0),'vbein.L':(20,0,0),'hbein.L':(-16,0,0)}
        H=lage(u,[(0,H_(Z,{**{'ik:'+b:1 for b in FU}},maul(18),{'becken':(-10,-6,0,0,.06,.02)})),(.24,kipp),(.44,lieg),(.52,H_(lieg,{'becken':(0,5,0,0,0,.05)},maul(12))),(.62,lieg),(.70,H_(lieg,maul(4))),(1,lieg)])
    A.stelle(H,f)
TIEF=-.10
