"""Hohler Ritter: leere, verbeulte Plattenrüstung, in der nur kaltes Glimmen steht, zerfetzter roter Umhang, Helmbusch, Hellebarde."""
from leute import *
RAHMEN=(560,370,115)
def baue():
    global A,M
    M=Mensch({'torso/torso-vshape-incr':.8},{'male-young-maxmuscle-averageweight':1.},hoehe=2.75,ton=(.04,.04,.05),hell=.3,sat=0,spreiz=13,schmutz=0); M.koerper(1); A=M.sk; K=M.K; st=stahl(.12,.75); dk=stahl(.5,.35); T=baum(M,None); R=baum(M); b=V3(K['hals'][0]).z; h=V3(K['becken'][0]).z; hk=V3(K['kopf'][0])
    for o in list(M.teile):
        if o.name.startswith('koerper'):   # darunter Kettenhemd, wo kein Blech ist
            ke=foto('metal_plate_02',.10,ton=(.5,.5,.55),hell=.3,metall=.9,relief=2); o.data.materials[0]=ke; g_=[g.index for g in o.vertex_groups if g.name in ('kopf','kiefer')]; mk=o.vertex_groups.new(name='weg'); mk.add([v.index for v in o.data.vertices if sum(g.weight for g in v.groups if g.group in g_)>.5],1,'REPLACE'); q=mod(o,'MASK',vertex_group='weg',invert_vertex_group=True)
        elif not o.name.startswith('koerper'): o.hide_render=True
    for x in '.L','.R':
        huelse(M,'oberarm','arm'+x,[(.28,1.18),(.32,1.26),(.5,1.25),(.74,1.22),(.78,1.32)],st,T=T); huelse(M,'kachel','elle'+x,[(-.14,1.36),(-.04,1.62),(.04,1.62),(.14,1.36)],dk,T=T); huelse(M,'unterarm','elle'+x,[(.16,1.30),(.2,1.36),(.55,1.30),(.85,1.45),(.98,1.95),(1.0,2.0)],st,T=T)
        huelse(M,'hand','hand'+x,[(.02,1.35),(.3,1.3),(.7,1.28),(1.0,1.2)],st,T=T); huelse(M,'schenkel','schenkel'+x,[(.10,1.12),(.2,1.18),(.55,1.16),(.82,1.2),(.86,1.3)],st,T=T); huelse(M,'knie','bein'+x,[(-.15,1.18),(-.06,1.42),(.02,1.5),(.10,1.38),(.17,1.15)],dk,T=T); huelse(M,'schiene','bein'+x,[(.17,1.2),(.22,1.26),(.45,1.22),(.8,1.26),(.93,1.5)],st,T=T); huelse(M,'schuh','fuss'+x,[(-.25,1.5),(.1,1.5),(.6,1.35),(1.05,1.25)],st,T=T)
        for k,(w,z0) in enumerate(((.255,.05),(.235,-.04),(.21,-.12))):   # Schulterplatten übereinander
            p=dreh('schulter',[(.001,w*.62),(w*.45,w*.56),(w*.80,w*.34),(w,.02),(w*1.03,-.05)],st,32,.015,k); s=V3(K['arm'+x][0]); p.location=s+V3(((.07+.03*k)*(1 if x=='.L' else -1),0,z0-.04)); p.rotation_euler=(0,math.radians(34*(1 if x=='.L' else -1)),0); mod(p,'SOLIDIFY',thickness=.016); A.haenge(p,'schulter'+x if k==0 else 'arm'+x)
    huelse(M,'brust','brust',[(-1.02,1.10),(-.9,1.12),(-.45,1.17),(.0,1.24),(.35,1.18),(.62,1.0),(.74,.7)],st,n=40,rund=.10,T=R,dick=.03); huelse(M,'bauchreif','bauch',[(-.05,1.22),(.0,1.24),(.4,1.18),(.46,1.16)],dk,n=40,rund=.1,T=R)
    for i in range(3): r=M.rock('schurz',st if i%2==0 else dk,h+.16-.14*i,h-.04-.14*i,0,1.16+.07*i,reihen=6,falten=.0,dick=.02,saat=i,knochen=('becken',))
    # Helm mit Sehschlitz: leer, nur ein kaltes Glimmen
    B=dreh('helm',[(.17,-.20),(.215,-.17),(.225,-.02),(.22,.05)],st,48,.01); D=dreh('kuppel',[(.222,.083),(.225,.12),(.205,.24),(.15,.33),(.07,.375),(.001,.385)],st,48,.01); G=dreh('nacken',[(.215,.04),(.215,.09)],st,48)
    F=[f for f in G.data.polygons if V3(f.center).y<.02]; import bmesh; bm=bmesh.new(); bm.from_mesh(G.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.calc_center_median().y<.03],context='FACES'); bm.to_mesh(G.data); bm.free()
    gr=netz('grat',[(.0,-.262,-.18),(.03,-.215,-.18),(-.03,-.215,-.18),(0,-.29,.05),(.035,-.21,.05),(-.035,-.21,.05),(0,-.25,-.0),],[(0,3,4,1),(0,2,5,3)],st); kamm=rohr('kamm',[(0,-.20,.24),(0,-.10,.37),(0,.05,.405),(0,.18,.31),(0,.22,.18)],.018,dk,3); inn=dreh('dunkel',[(.19,-.15),(.19,.30),(.001,.33)],glatt('nichts',(.002,.002,.003),1),24)
    aug=[]
    for x in (-1,1): a=dreh('blick',[(.001,-.016),(.024,0),(.001,.016)],leucht('blick',(.35,.62,1.),14),12); a.location=(x*.075,-.196,.066); a.scale=(1.5,.4,.9); aug.append(a)
    bu=haar('busch',(.26,.010,.014),.55,.5); fu=dreh('fuss',[(.03,.36),(.035,.42),(.02,.44)],dk,16); fu.location=(0,.05,0); wu=netz('wurzel',[(x*.03,.05+y*.03,.42) for x in (-1,0,1) for y in (-1,0,1)],[(0,3,4,1),(1,4,5,2),(3,6,7,4),(4,7,8,5)],bu); 
    for t in (B,D,G,gr,kamm,inn,fu,wu,*aug): t.matrix_world=Matrix.Translation((0,hk.y-.02,hk.z+.10))@t.matrix_world
    for t in (B,D,G,gr): mod(t,'SOLIDIFY',thickness=.018)
    for t in (B,D,G,gr,kamm,inn,fu,*aug): A.haenge(t,'kopf')
    A.binde(wu,{},lambda x:x=='kopf',0); fell(wu,90,.075,bu,60,.006,None,.03,.5,zug=(0,.55,.35),normal=.5)
    um=foto('rough_linen',.4,ton=(.40,.030,.030),hell=.5,sat=.1,relief=.35); u=M.rock('umhang',um,b-.02,.42,.30,1.22,reihen=34,falten=.09,saat=8,fetzen=4,knochen=('brust','becken','bauch','bein.L','bein.R'),flare=.5)
    bm=bmesh.new(); bm.from_mesh(u.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.calc_center_median().y<V3(K['becken'][0]).y+.10],context='FACES'); bm.to_mesh(u.data); bm.free()
    in_hand(M,'R',hellebarde(1.62,1.35,.2)); A.o.rotation_euler=(0,0,math.radians(-54)); return A
def steh(): return H_({'becken':(0,0,-8,0,0,-.06),'brust':(3,0,4),'kopf':(4,0,6),'arm.R':(-2,14,0),'elle.R':(-91,0,0),'arm.L':(6,-14,0),'elle.L':(-34,0,20),'hand.L':(0,0,0)},M.faust('R'),M.faust('L',.8),fuesse((0,0,18,.05,-.18,0),(0,0,-18,-.05,.16,0)))
def haltung(z,u,f):
    Z=steh()
    if z=='r':   # steht still wie auf Wache, dann ruckt der Helm: das Blech setzt sich
        a=welle(u,1); k=weich((u-.55)/.08)-weich((u-.86)/.10); H=H_(Z,{'becken':(0,.6*a,.8*a,.012*a,0,-.006*a),'brust':(-.8*a,0,1.5*a),'schulter.L':(0,-1.2*a,0),'kopf':(1.5*a-3*k,3*k,-22*k),'hals':(0,0,-6*k),'arm.L':(2*welle(u,1,-.1),0,0),'elle.L':(-3*welle(u,1,-.15),0,0),'finger1.L':(0,-10*k,0),'finger2.L':(0,-14*k,0),'arm.R':(.5*a,0,0),'elle.R':(-.5*a,0,0)})
    elif z=='a':   # Stich: Schaft senken, ganzer Körper hinterher
        senk=H_(Z,{'becken':(4,0,34,0,.20,-.16),'bauch':(2,0,8),'brust':(4,0,16),'kopf':(0,0,-44),'arm.R':(66,16,0),'elle.R':(22,0,0),'hand.R':(-6,0,0),'arm.L':(-60,0,0),'elle.L':(-20,0,0),'z_fuss.R':(0,0,0,0,.16,0)}); stich=H_(Z,{'becken':(16,0,-30,0,-.34,-.32),'bauch':(8,0,-8),'brust':(8,0,-20),'kopf':(-22,0,38),'arm.R':(-62,0,0),'elle.R':(76,0,0),'hand.R':(44,0,0),'arm.L':(52,-22,0),'z_fuss.L':(0,0,0,0,-.52,0),'z_fuss.R':(24,0,0,0,.20,.07)})
        H=rechts(Z,lage(u,[(0,Z),(.36,senk),(.47,H_(senk,{'becken':(0,0,3,0,.02,-.02)})),(.6,stich),(.72,H_(stich,{'becken':(2,0,0,0,.05,0),'arm.R':(4,0,0)})),(1,Z)]))
    elif z=='t': H=lage(u,[(0,H_(Z,{'becken':(-10,0,18,0,.14,-.04),'brust':(-10,0,16),'kopf':(-10,14,40),'arm.L':(-20,-34,0),'arm.R':(6,10,0)})),(.3,H_(Z,{'becken':(4,0,0,0,.03,-.07),'brust':(5,0,0),'kopf':(4,-6,-18),'arm.L':(6,8,0)})),(.55,H_(Z,{'kopf':(-3,3,9),'brust':(-2,0,0)})),(.8,H_(Z,{'kopf':(0,-1,-4)})),(1,Z)])
    else:   # sackt gerade in sich zusammen, der Helm rollt zur Seite
        sack=H_(Z,{'becken':(2,0,4,0,.10,-.86),'bauch':(10,0,0),'brust':(16,0,0),'kopf':(28,0,0),'arm.R':(-6,16,0),'elle.R':(12,0,0),'arm.L':(0,-10,0),'elle.L':(24,0,0),'z_fuss.L':(40,0,0,.1,.30,.10),'z_fuss.R':(52,0,0,-.1,.40,.10)}); lieg=H_(Z,{'becken':(74,-26,10,0,-.10,-1.12),'bauch':(8,0,0),'brust':(4,0,0),'hals':(4,20,20),'kopf':(10,40,40,.10,-.06,0),'arm.R':(-88,20,0),'elle.R':(90,0,0),'arm.L':(-40,-40,0),'elle.L':(10,0,0),'schenkel.L':(-34,-10,0),'schenkel.R':(-22,14,0),'bein.L':(24,0,0),'bein.R':(8,0,0),'fuss.L':(40,0,0),'fuss.R':(44,0,0),**FREI}); lieg.update({k:sack[k] for k in ('z_fuss.L','z_fuss.R')})
        H=lage(u,[(0,H_(Z,{'kopf':(-14,0,20)})),(.28,sack),(.5,lieg),(.58,H_(lieg,{'becken':(-2,0,0,0,0,.04),'kopf':(0,-14,0,0,0,.05)})),(.7,lieg),(1,H_(lieg,{'kopf':(0,10,6)}))])
    A.stelle(H,f)
