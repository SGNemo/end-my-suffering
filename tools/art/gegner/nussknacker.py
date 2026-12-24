"""Nussknacker: gedrechseltes, lackiertes Holz mit abgeplatzter Farbe, echtem Bart aus Fell, klappendem Kiefer und Zuckerstangensäbel. Bewegt sich in Gelenken, mit dem Gewicht von Massivholz."""
from form import *
RAHMEN=(480,350,85)
def lack(name,f,rau=.30,ab=.30,holz=(.34,.19,.085)):
    """Lack über Holz, an Kanten und in Flecken ab, mit Schmutz."""
    m=glatt(name,f,rau,mantel=.35); N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; p.inputs['Coat Roughness'].default_value=.25; t=N.new('ShaderNodeTexCoord'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=6; n.inputs['Detail'].default_value=10; n.inputs['Roughness'].default_value=.72; L.new(t.outputs['Object'],n.inputs[0]); r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=.70-ab*.42; r.inputs[2].default_value=.72-ab*.42; L.new(n.outputs[0],r.inputs[0]); d=N.new('ShaderNodeTexNoise'); d.inputs['Scale'].default_value=2.4; d.inputs['Detail'].default_value=7; L.new(t.outputs['Object'],d.inputs[0]); q=N.new('ShaderNodeMapRange'); q.inputs[1].default_value=.35; q.inputs[2].default_value=.7; q.inputs[3].default_value=1; q.inputs[4].default_value=.35; L.new(d.outputs[0],q.inputs[0])
    x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs[6].default_value=(*f,1); x.inputs[7].default_value=(*holz,1); L.new(r.outputs[0],x.inputs[0]); y=N.new('ShaderNodeMix'); y.data_type='RGBA'; y.blend_type='MULTIPLY'; y.inputs[0].default_value=1; L.new(x.outputs[2],y.inputs[6]); L.new(q.outputs[0],y.inputs[7]); L.new(y.outputs[2],p.inputs['Base Color']); w=N.new('ShaderNodeMapRange'); w.inputs[3].default_value=rau; w.inputs[4].default_value=.75; L.new(r.outputs[0],w.inputs[0]); L.new(w.outputs[0],p.inputs['Roughness']); b=N.new('ShaderNodeBump'); b.invert=True; b.inputs['Strength'].default_value=.6; b.inputs['Distance'].default_value=.02; L.new(r.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); return m
K={'becken':((0,0,1.02),(0,0,1.18),None),'brust':((0,0,1.18),(0,0,1.86),'becken'),'kopf':((0,0,1.92),(0,0,2.45),'brust'),'kiefer':((0,.05,2.10),(0,-.26,2.04),'kopf')}
for q,x in (('.L',1),('.R',-1)): K.update({'arm'+q:((.44*x,0,1.74),(.47*x,0,1.36),'brust'),'elle'+q:((.47*x,0,1.36),(.47*x,0,1.00),'arm'+q),'hand'+q:((.47*x,0,1.00),(.47*x,0,.86),'elle'+q),'schenkel'+q:((.17*x,0,1.02),(.18*x,0,.58),'becken'),'bein'+q:((.18*x,0,.58),(.18*x,0,.14),'schenkel'+q),'fuss'+q:((.18*x,0,.14),(.18*x,-.24,.08),'bein'+q)})
def baue():
    global A
    A=Skelett('nuss',K,{'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R')}); rot=lack('rot',(.34,.012,.014)); blau=lack('blau',(.018,.028,.10)); sw=lack('schwarz',(.012,.012,.014),.22,.18); gold=lack('gold',(.50,.31,.07),.30,.22); haut=lack('haut',(.55,.34,.20),.38,.18); weiss=lack('weiss',(.62,.57,.47),.35,.25); fe=haar('pelz',(.42,.39,.34),.6,.3); hu=haar('huf',(.018,.016,.018),.5,.4)
    def an(o,kn,ort=None,rot_=None,s=None):
        if ort: o.location=ort
        if rot_: o.rotation_euler=[math.radians(x) for x in rot_]
        if s: o.scale=s
        A.haenge(o,kn); return o
    an(dreh('rumpf',[(.001,0),(.30,0),(.33,.03),(.30,.08),(.27,.12),(.285,.22),(.34,.42),(.36,.55),(.33,.66),(.24,.73),(.14,.76),(.14,.82),(.001,.82)],rot,56),'brust',(0,0,1.12)); an(dreh('guertel',[(.28,0),(.305,.01),(.305,.09),(.28,.10)],sw,48),'brust',(0,0,1.22)); an(dreh('schnalle',[(.001,-.02),(.07,-.02),(.075,0),(.07,.02),(.001,.02)],gold,4),'brust',(0,-.30,1.27),(90,45,0))
    for z in (1.42,1.54,1.66):
        an(dreh('knopf',[(.001,-.03),(.032,-.01),(.035,.01),(.02,.03),(.001,.035)],gold,16),'brust',(0,-.345+.02*(z>1.6),z),(90,0,0))
        for x in (-1,1): an(rohr('borte',[(.02*x,-.35+.025*(z>1.6),z),(.13*x,-.335+.03*(z>1.6),z+.01),(.22*x,-.275+.03*(z>1.6),z-.015)],.014,gold,2),'brust')
    an(dreh('huefte',[(.001,-.10),(.20,-.10),(.29,-.03),(.31,.05),(.30,.12),(.001,.12)],rot,48),'becken',(0,0,1.03))
    # Kopf mit Maul, das als Block aufklappt
    an(dreh('kopf',[(.13,.0),(.20,.02),(.245,.10),(.262,.24),(.255,.38),(.235,.46),(.001,.47)],haut,48),'kopf',(0,.01,1.92)); f=an(netz('schlund',[(x*.13,-.27,z) for z in (2.0,2.135) for x in (-1,1)]+[(x*.13,-.15,z) for z in (2.0,2.135) for x in (-1,1)],[(0,1,3,2),(4,5,7,6)],glatt('tief',(.015,.004,.004),.9)),'kopf')
    k=netz('kiefer',[(x*.125,y,z) for z in (1.93,2.07) for y in (-.31,-.02) for x in (-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(1,5,7,3),(3,7,6,2),(2,6,4,0)],haut,False); mod(k,'BEVEL',width=.03,segments=3); an(k,'kiefer')
    for i in range(5):
        for kn,z in (('kopf',2.125),('kiefer',2.085)): q=netz('zahn',[(x*.021+(i-2)*.046,y,z+h) for h in (-.026,.026) for y in (-.300-.012*(kn=='kiefer'),-.25) for x in (-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(1,5,7,3),(3,7,6,2),(2,6,4,0)],weiss,False); mod(q,'BEVEL',width=.007,segments=2); an(q,kn)
    an(rohr('nase',[(0,-.24,2.27),(0,-.33,2.22),(0,-.31,2.17)],[.035,.055,.035],haut,4),'kopf')
    for x in (-1,1):
        an(dreh('auge',[(.001,-.02),(.052,-.008),(.052,.004),(.001,.03)],weiss,20),'kopf',(x*.10,-.232,2.29),(90,0,x*22)); an(dreh('iris',[(.001,-.01),(.028,-.002),(.028,.004),(.001,.012)],sw,16),'kopf',(x*.105,-.262,2.285),(90,0,x*22)); an(dreh('glut',[(.001,-.008),(.011,0),(.001,.008)],leucht('blick',(1.,.38,.10),7),10),'kopf',(x*.105-.004,-.278,2.29)); an(rohr('braue',[(x*.04,-.262,2.345),(x*.10,-.262,2.385),(x*.17,-.21,2.36)],[.014,.022,.010],sw,3),'kopf'); an(rohr('schnurr',[(x*.01,-.30,2.165),(x*.09,-.315,2.15),(x*.17,-.26,2.17),(x*.20,-.23,2.215)],[.026,.028,.018,.006],sw,3),'kopf')
    b=dreh('bartgrund',[(.10,0),(.12,.05),(.10,.09)],weiss,24); b.location=(0,-.20,1.90); b.scale=(1,.55,1); A.binde(b,{},lambda x:x=='kiefer',0); fell(b,200,.075,fe,40,.006,None,.03,.5,zug=(0,-.25,-.9),normal=.4)
    h=dreh('haargrund',[(.255,.0),(.262,.12),(.25,.2)],weiss,40); h.location=(0,.015,2.02); 
    A.binde(h,{},lambda x:x=='kopf',0); gruppe(h,'hinten',lambda c,n:float(c.y>-.02)); fell(h,220,.045,fe,40,.006,'hinten',.03,.4,zug=(0,.1,-.7),normal=.4)
    m=dreh('muetze',[(.25,.0),(.29,.06),(.315,.22),(.32,.40),(.29,.52),(.20,.59),(.001,.60)],lack('grund',(.02,.018,.02)),44); m.location=(0,.01,2.36); A.binde(m,{},lambda x:x=='kopf',0); fell(m,900,.022,hu,34,.007,None,.03,.3,zug=(0,0,-.35),normal=.7); an(dreh('band',[(.25,-.02),(.285,-.01),(.292,.05),(.26,.06)],gold,48),'kopf',(0,.01,2.37)); an(dreh('emblem',[(.001,-.02),(.075,-.015),(.06,.02),(.001,.03)],gold,6),'kopf',(0,-.315,2.58),(90,0,0)); sc=dreh('schirm',[(.26,.02),(.36,-.02),(.37,-.03),(.26,.0)],sw,40)
    import bmesh; bm=bmesh.new(); bm.from_mesh(sc.data); bmesh.ops.delete(bm,geom=[v for v in bm.faces if v.calc_center_median().y>-.12],context='FACES'); bm.to_mesh(sc.data); bm.free(); an(sc,'kopf',(0,.0,2.38))
    for q,x in (('.L',1),('.R',-1)):
        an(dreh('schulter',[(.001,.13),(.10,.10),(.155,.03),(.16,-.02),(.11,-.05),(.001,-.05)],gold,36),'arm'+q,(.43*x,0,1.77),(0,x*12,0))
        g=dreh('fransen',[(.150,0),(.155,.02)],gold,30); g.location=(.43*x,0,1.735); A.binde(g,{},lambda y:y=='arm'+q,0); fell(g,70,.022,haar('goldfaden',(.45,.27,.06),.35,.3) if not bpy.data.materials.get('goldfaden') else bpy.data.materials['goldfaden'],14,.008,None,.01,.7,zug=(0,0,-1),normal=.15)
        an(dreh('oberarm',[(.001,.04),(.09,.03),(.115,-.08),(.11,-.26),(.09,-.38),(.001,-.40)],rot,36),'arm'+q,(.455*x,0,1.74),(0,-x*4,0)); an(dreh('unterarm',[(.001,.05),(.085,.03),(.10,-.05),(.095,-.22),(.001,-.22)],rot,36),'elle'+q,(.47*x,0,1.35)); an(dreh('stulpe',[(.095,0),(.125,-.01),(.13,-.12),(.10,-.13),(.001,-.13)],gold,36),'elle'+q,(.47*x,0,1.15)); an(dreh('hand',[(.001,.04),(.06,.02),(.085,-.05),(.075,-.12),(.001,-.15)],haut,28),'hand'+q,(.47*x,0,.99))
        an(dreh('schenkel',[(.001,.06),(.12,.04),(.15,-.04),(.145,-.28),(.12,-.42),(.001,-.45)],blau,36),'schenkel'+q,(.17*x,0,1.02)); an(rohr('streifen',[(.17*x+.148*x,0,.98),(.17*x+.146*x,0,.76),(.17*x+.13*x,0,.62)],.014,gold,2),'schenkel'+q); an(dreh('stiefel',[(.001,.05),(.13,.04),(.155,.01),(.15,-.05),(.13,-.25),(.135,-.44),(.001,-.45)],sw,36),'bein'+q,(.18*x,0,.60)); fu=an(dreh('fuss',[(.001,-.14),(.15,-.14),(.155,-.08),(.12,.02),(.001,.05)],sw,32),'fuss'+q,(.18*x,-.10,.14),None,(.95,1.7,1))
        an(dreh('gelenk',[(.001,-.09),(.07,-.05),(.09,0),(.07,.05),(.001,.09)],lack('gel',(.30,.17,.08),.5,.1),20),'elle'+q,(.47*x,0,1.36))
    st=dreh('saebel',[(.001,-.12),(.035,-.11),(.042,0),(.045,.5),(.04,1.0),(.028,1.22),(.001,1.42)],gestreift('stange',(.74,.70,.63),(.46,.010,.018),1.7),24)
    for v in st.data.vertices: v.co.y+=.16*max(0,v.co.z/1.4)**2
    ko=dreh('korb',[(.05,.05),(.12,.07),(.125,.09),(.05,.10)],gold,28); ausrichten([st,ko],V3((-.47,-.05,.90)),(0,-1,0)); A.haenge(st,'hand.R'); A.haenge(ko,'hand.R'); A.o.rotation_euler=(0,0,math.radians(-52)); return A
def steh(): return {'becken':(0,0,-4,0,0,-.02),'brust':(2,0,0),'kopf':(2,0,4),'arm.R':(-12,10,0),'elle.R':(-86,0,0),'hand.R':(4,0,0),'arm.L':(6,-10,0),'elle.L':(-20,0,0),'kiefer':(0,0,0),'z_fuss.L':(0,0,8,.02,-.06,0),'z_fuss.R':(0,0,-8,-.02,.06,0)}
def haltung(z,u,f):
    Z=steh()
    if z=='r':   # Exerzierstand: wippt auf den Absätzen, knackt zweimal mit dem Kiefer
        s=welle(u); a=welle(u,2); k=max(0,math.sin((u-.62)/.05*math.pi)) if .62<u<.72 else 0; H=H_(Z,{'becken':(0,2.4*s,0,.035*s,0,0),'brust':(-1.2*a,-1.4*welle(u,1,-.05),2*s),'kopf':(-4*k+1.5*a,-1.5*welle(u,1,-.08),16*weich((u-.28)/.09)-16*weich((u-.80)/.10)),'kiefer':(26*k,0,0),'arm.L':(4*welle(u,1,-.12),0,0),'elle.L':(-5*welle(u,1,-.18),0,0),'arm.R':(1.5*welle(u,1,-.1),0,0),'elle.R':(-1.5*welle(u,1,-.16),0,0)})
    elif z=='a':   # Stechschritt, Ausfall, Kiefer beißt mit
        hol=H_(Z,{'becken':(-4,0,16,0,.10,.02),'brust':(-10,0,14),'kopf':(4,0,-20),'kiefer':(30,0,0),'arm.R':(-70,20,0),'elle.R':(-20,0,0),'hand.R':(10,0,0),'arm.L':(-36,-10,0),'z_fuss.L':(-24,0,0,0,-.32,.34)}); hieb=H_(Z,{'becken':(14,0,-14,0,-.30,-.20),'brust':(16,0,-14),'kopf':(-14,0,18),'kiefer':(0,0,0),'arm.R':(-52,0,0),'elle.R':(74,0,0),'hand.R':(18,0,0),'arm.L':(44,-16,0),'z_fuss.L':(0,0,0,0,-.44,0),'z_fuss.R':(26,0,0,0,.16,.07)})
        H=rechts(Z,lage(u,[(0,Z),(.36,hol),(.46,H_(hol,{'arm.R':(-6,0,0)})),(.6,hieb),(.70,H_(hieb,{'becken':(2,0,0,0,.02,-.02)})),(1,Z)]))
    elif z=='t': H=lage(u,[(0,H_(Z,{'becken':(-10,4,10,0,.12,.02),'brust':(-8,0,8),'kopf':(-14,10,20),'kiefer':(34,0,0),'arm.L':(-30,-30,0),'arm.R':(14,12,0),'z_fuss.L':(-16,0,0,0,0,.08)})),(.34,H_(Z,{'becken':(6,-3,0,0,.03,-.03),'brust':(5,0,0),'kopf':(8,-6,0),'kiefer':(0,0,0),'arm.L':(10,0,0)})),(.6,H_(Z,{'becken':(-2,2,0),'kopf':(-3,3,0),'kiefer':(10,0,0)})),(1,Z)])
    else:   # kippt steif wie ein Brett, schlägt auf und springt
        kipp=H_(Z,{'becken':(-34,-4,8,0,.30,.02),'kopf':(-6,0,0),'kiefer':(24,0,0),'arm.L':(-26,-14,0),'arm.R':(-14,14,0),**FREI,'schenkel.L':(-8,0,0)}); lieg=H_(Z,{'becken':(-90,0,18,0,.62,-.74),'brust':(-2,0,0),'kopf':(-3,0,16),'kiefer':(20,0,0),'arm.R':(30,30,0),'elle.R':(40,0,0),'arm.L':(8,-24,0),'elle.L':(16,0,0),'schenkel.L':(-8,-6,0),'schenkel.R':(0,6,0),'bein.L':(10,0,0),**FREI})
        H=lage(u,[(0,H_(Z,{'kiefer':(20,0,0)})),(.28,kipp),(.5,lieg),(.59,H_(lieg,{'becken':(4,3,0,0,0,.09),'arm.L':(-20,0,0),'kiefer':(16,0,0)})),(.68,lieg),(.75,H_(lieg,{'becken':(1,0,0,0,0,.025),'kiefer':(6,0,0)})),(.82,lieg),(1,lieg)])
    A.stelle(H,f)
