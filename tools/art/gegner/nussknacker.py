"""Nussknacker: ein großer Soldat aus altem Holz im zerrissenen Paraderock, mit Klotzkiefer, echtem Bart aus Fell, Bärenfellmütze und Zuckerstangensäbel."""
from leute import *
from form import gestreift
RAHMEN=(480,350,85)
def lack(name,f,rau=.30,ab=.62,holz=(.15,.115,.08)):
    """Lack über Holz, an Kanten und in Flecken ab, mit Schmutz."""
    m=glatt(name,f,rau,mantel=.05); N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; p.inputs['Coat Roughness'].default_value=.25; t=N.new('ShaderNodeTexCoord'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=6; n.inputs['Detail'].default_value=10; n.inputs['Roughness'].default_value=.72; L.new(t.outputs['Object'],n.inputs[0]); r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=.70-ab*.42; r.inputs[2].default_value=.72-ab*.42; L.new(n.outputs[0],r.inputs[0]); d=N.new('ShaderNodeTexNoise'); d.inputs['Scale'].default_value=2.4; d.inputs['Detail'].default_value=7; L.new(t.outputs['Object'],d.inputs[0]); q=N.new('ShaderNodeMapRange'); q.inputs[1].default_value=.35; q.inputs[2].default_value=.7; q.inputs[3].default_value=1; q.inputs[4].default_value=.35; L.new(d.outputs[0],q.inputs[0])
    x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs[6].default_value=(*f,1); x.inputs[7].default_value=(*holz,1); L.new(r.outputs[0],x.inputs[0]); y=N.new('ShaderNodeMix'); y.data_type='RGBA'; y.blend_type='MULTIPLY'; y.inputs[0].default_value=1; L.new(x.outputs[2],y.inputs[6]); L.new(q.outputs[0],y.inputs[7]); L.new(y.outputs[2],p.inputs['Base Color']); w=N.new('ShaderNodeMapRange'); w.inputs[3].default_value=rau; w.inputs[4].default_value=.75; L.new(r.outputs[0],w.inputs[0]); L.new(w.outputs[0],p.inputs['Roughness']); b=N.new('ShaderNodeBump'); b.invert=True; b.inputs['Strength'].default_value=.6; b.inputs['Distance'].default_value=.02; L.new(r.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); return m
def dreck(m,hoch,dunkel=(.16,.12,.08)):
    """Alter Schmutz: dunkle Flecken überall, nach unten (unter `hoch`) dicht."""
    N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; von=p.inputs['Base Color'].links[0].from_socket; g=N.new('ShaderNodeNewGeometry'); s=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],s.inputs[0]); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=4.5; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.72; c=N.new('ShaderNodeTexCoord'); L.new(c.outputs['Object'],n.inputs[0]); a=N.new('ShaderNodeMapRange'); a.inputs[1].default_value=hoch; a.inputs[2].default_value=.1; a.inputs[3].default_value=0; a.inputs[4].default_value=.34; L.new(s.outputs[2],a.inputs[0]); b=N.new('ShaderNodeMath'); b.operation='ADD'; L.new(n.outputs[0],b.inputs[0]); L.new(a.outputs[0],b.inputs[1]); r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=.46; r.inputs[2].default_value=.80; L.new(b.outputs[0],r.inputs[0]); x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[7].default_value=(*dunkel,1); L.new(r.outputs[0],x.inputs[0]); L.new(von,x.inputs[6]); L.new(x.outputs[2],p.inputs['Base Color']); return m
def schaedel(V,W,J):
    """Holzkopf: Kantiger Schädel, der Unterkiefer ist ein vorstehender Klotz zum Nüsseknacken."""
    V=V.copy(); c=J['head____head'].copy(); g=np.clip(W['kopf']+W['kiefer'],0,1)[:,None]; V+=(V-c)*g*np.array([.12,.10,.10]); q=W['kiefer'][:,None]; m=J['jaw____tail']; V+=q*((V-m)*np.array([.42,.12,.20])+np.array([0,-.10,-.10]))
    for k in ('jaw____head','jaw____tail','head____tail'): J[k]=c+(J[k]-c)*np.array([1.12,1.10,1.10])
    return V
def baue():
    global A,M
    M=Mensch({'torso/torso-vshape-incr':.7,'torso/torso-scale-horiz-incr':.4,'head/head-square':1,'head/head-age-incr':1,'nose/nose-hump-incr':1,'nose/nose-volume-incr':1.2,'nose/nose-scale-horiz-incr':.6,'chin/chin-width-incr':1.5,'chin/chin-height-incr':1,'chin/chin-prominent-incr':1,'mouth/mouth-scale-horiz-incr':1.6,'expression/units/caucasian/eyebrows-left-down':1,'expression/units/caucasian/eyebrows-right-down':1,'expression/units/caucasian/mouth-open':.55},{'male-old-averagemuscle-averageweight':1.},hoehe=2.75,ton=(.58,.40,.25),hell=.62,sat=.55,spreiz=12,schmutz=.6,form=schaedel)
    an=M.zieh('outfits','male_elegantsuit01',(1.,.028,.022),4.,.25); ko=M.koerper(1); A=M.sk; K=M.K; h=V3(K['becken'][0]).z; b=V3(K['hals'][0]).z; rot=foto('rough_linen',.30,ton=(.42,.009,.007),hell=.50,sat=.3,relief=.4); gold=stahl(.35,.6); gold.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.42,.27,.08,1); leder=foto('brown_leather',.5,ton=(.4,.36,.34),hell=.35); weiss=foto('rough_linen',.3,ton=(.8,.76,.66),hell=.7,sat=.2,relief=.3)
    for l in list(gold.node_tree.nodes['Principled BSDF'].inputs['Base Color'].links): gold.node_tree.links.remove(l)
    an.data.materials.append(foto('rough_linen',.30,ton=(.16,.19,.30),hell=.30,relief=.4)); an.data.materials.append(leder)
    for m in (rot,an.data.materials[0],weiss,an.data.materials[1]): dreck(m,h+.1)
    for f in an.data.polygons: f.material_index=0 if f.center.z>h+.18 or abs(f.center.x)>.42 else 1 if f.center.z>V3(K['bein.L'][0]).z-.16 else 2   # Rock rot, Hose dunkelblau
    M.rock('schoesse',rot,h+.20,h-.62,.18,1.16,n=170,reihen=28,falten=.06,fetzen=5,tief=.11,zahl=13,flare=.35,saat=4,schlitz=.16,auf=an,luft=.03)   # Rockschöße, vorn offen
    M.rock('guertel',leder,h+.25,h+.13,0,1.12,reihen=4,falten=.004,dick=.03,saat=3,knochen=('becken','bauch'),auf=an,luft=.05,eng=True); T=baum(M)
    def vorn(x,z,d=.02):   # Punkt auf der Brust
        t=T.ray_cast(V3((x,-3,z)),V3((0,1,0))); return V3((x,(t[0].y if t[0] else -.2)-d,z))
    s=dreh('schnalle',[(.001,-.02),(.075,-.02),(.08,0),(.075,.02),(.001,.02)],gold,4); s.location=vorn(0,h+.19,.05); s.rotation_euler=(math.radians(90),math.radians(45),0); A.haenge(s,'bauch')
    for i,z in enumerate(np.linspace(h+.36,b-.10,6)):   # Verschnürung quer über die Brust
        w=.12+.11*i/5
        A.haenge(rohr('borte',[vorn(-w+2*w*q/10,z-.03*math.cos((q/10-.5)*math.pi)+.03,.012) for q in range(11)],.015,gold,3),'brust' if i>1 else 'bauch')
        for x in (-1,0,1): kn=dreh('knopf',[(.001,-.02),(.024,-.01),(.026,.008),(.015,.022),(.001,.026)],gold,14); kn.location=vorn(x*w,z,.02); kn.rotation_euler=(math.radians(90),0,0); A.haenge(kn,'brust' if i>1 else 'bauch')
    M.rock('band_r',weiss,b-.02,b-.03,0,1.,reihen=2,n=8,dick=.001) if False else None
    A.haenge(rohr('riemen',[vorn(-.27+.52*q/12,b-.06-(b-h-.30)*q/12,.022) for q in range(13)],.034,weiss,3),'brust')
    kr=dreh('kragen',[(.130,0),(.142,.015),(.135,.085),(.120,.09)],gold,36,.004); kr.location=V3((0,V3(K['hals'][0]).y-.02,b-.03)); kr.scale=(1,1.1,1); A.haenge(kr,'hals')
    for q,x in (('.L',1),('.R',-1)):   # Schulterstücke mit Fransen, goldene Stulpen, weiße Streifen
        o=V3(K['arm'+q][0]); p=dreh('schulter',[(.001,.055),(.10,.045),(.155,.01),(.16,-.015),(.001,-.02)],gold,36); p.location=o+V3((.04*x,0,.10)); p.rotation_euler=(0,math.radians(24*x),0); A.haenge(p,'arm'+q)
        g=dreh('fransen',[(.150,0),(.155,.02)],gold,30); g.location=o+V3((.05*x,0,.085)); g.rotation_euler=(0,math.radians(24*x),0); A.binde(g,{},lambda y:y=='arm'+q,0); fell(g,90,.030,bpy.data.materials.get('goldfaden') or haar('goldfaden',(.26,.17,.05),.5,.3),14,.009,None,.01,.7,zug=(0,0,-1),normal=.15)
        huelse(M,'stulpe','elle'+q,[(.66,1.5),(.70,1.75),(.94,1.55),(.98,1.4)],gold)
        huelse(M,'stiefel','bein'+q,[(.14,1.42),(.20,1.52),(.24,1.42),(.55,1.34),(.86,1.36),(1.04,1.62)],leder)
    M.zieh('shoes','shoes04',(.4,.36,.34),.25)
    kf=V3(K['kopf'][0]); ki=V3(K['kiefer'][1]); top=max(v.co.z for v in ko.data.vertices); na=min((v.co for v in ko.data.vertices if abs(v.co.x)<.02 and v.co.z>ki.z+.02),key=lambda c:c.y).copy(); pelz=haar('pelz',(.34,.32,.28),.5,.35); hu=haar('huf',(.018,.016,.018),.5,.4)
    gruppe(ko,'bart',lambda c,n:weich(.15-(c-V3((0,ki.y+.03,ki.z-.03))).length,0,.05)*(c.y<ki.y+.13)*(c.z<ki.z+.01)); fell(ko,260,.060,pelz,46,.004,'bart',.02,.5,zug=(0,-.25,-.9),normal=.3)
    gruppe(ko,'schnurr',lambda c,n:weich(.018-abs(c.z-(na.z-.045)),0,.01)*(abs(c.x)<.09)*(c.y<na.y+.12)); fell(ko,120,.022,pelz,30,.004,'schnurr',.01,.3,zug=(0,-.1,-.8),normal=.2)
    gruppe(ko,'haar',lambda c,n:float(c.z>ki.z+.10)*float(c.y>kf.y+.0)*(c.z>kf.z)); fell(ko,240,.05,pelz,36,.004,'haar',.02,.4,zug=(0,.15,-.8),normal=.3)
    m=dreh('muetze',[(.165,.0),(.195,.04),(.215,.16),(.222,.28),(.20,.38),(.14,.44),(.001,.45)],lack('grund',(.02,.018,.02)),44); m.location=(0,kf.y+.03,top-.065); m.scale=(1,1.12,1); m.rotation_euler=(math.radians(-7),0,0); A.binde(m,{},lambda x:x=='kopf',0); fell(m,900,.024,hu,34,.006,None,.03,.3,zug=(0,0,-.35),normal=.7)
    ba=dreh('band',[(.17,-.015),(.200,-.01),(.206,.035),(.18,.045)],gold,48); ba.location=(0,kf.y+.03,top-.06); ba.scale=(1,1.12,1); A.haenge(ba,'kopf')
    for x in (-1,1): a=dreh('glut',[(.001,-.008),(.010,0),(.001,.008)],leucht('blick',(1.,.38,.10),9),12); a.location=(x*.050,na.y+.072,na.z+.075); A.haenge(a,'kopf')
    st=dreh('saebel',[(.001,-.12),(.030,-.11),(.036,0),(.038,.5),(.034,.95),(.024,1.15),(.001,1.32)],gestreift('stange',(.32,.28,.21),(.17,.013,.014),1.7),24)
    for v in st.data.vertices: v.co.y+=.16*max(0,v.co.z/1.4)**2
    in_hand(M,'R',[st,dreh('korb',[(.05,.05),(.12,.07),(.125,.09),(.05,.10)],gold,28)])
    A.o.rotation_euler=(0,0,math.radians(-54)); return A
def steh(): return H_({'becken':(0,0,-4,0,0,-.03),'bauch':(-2,0,0),'brust':(2,0,0),'hals':(2,0,0),'kopf':(2,0,4),'arm.R':(-10,10,0),'elle.R':(-84,0,0),'hand.R':(4,0,0),'arm.L':(4,4,0),'elle.L':(-16,0,0),'kiefer':(0,0,0)},M.faust('R'),M.faust('L',.8),fuesse((0,0,10,.02,-.08,0),(0,0,-12,-.03,.08,0)))
def haltung(z,u,f):
    Z=steh()
    if z=='r':   # Exerzierstand: wippt auf den Absätzen, knackt zweimal mit dem Kiefer
        s=welle(u); a=welle(u,2); k=max(0,math.sin((u-.62)/.05*math.pi)) if .62<u<.72 else 0; H=H_(Z,{'becken':(0,2.4*s,0,.035*s,0,0),'brust':(-1.2*a,-1.4*welle(u,1,-.05),2*s),'kopf':(-4*k+1.5*a,-1.5*welle(u,1,-.08),16*weich((u-.28)/.09)-16*weich((u-.80)/.10)),'kiefer':(26*k,0,0),'arm.L':(4*welle(u,1,-.12),0,0),'elle.L':(-5*welle(u,1,-.18),0,0),'arm.R':(1.5*welle(u,1,-.1),0,0),'elle.R':(-1.5*welle(u,1,-.16),0,0)})
    elif z=='a':   # Stechschritt, Ausfall, Kiefer beißt mit
        hol=H_(Z,{'becken':(-4,0,16,0,.10,.02),'brust':(-10,0,14),'kopf':(4,0,-20),'kiefer':(30,0,0),'arm.R':(-70,20,0),'elle.R':(-20,0,0),'hand.R':(10,0,0),'arm.L':(-36,-10,0),'z_fuss.L':(-24,0,0,0,-.32,.34)}); hieb=H_(Z,{'becken':(14,0,-14,0,-.30,-.20),'brust':(16,0,-14),'kopf':(-14,0,18),'kiefer':(0,0,0),'arm.R':(-52,0,0),'elle.R':(74,0,0),'hand.R':(18,0,0),'arm.L':(44,-16,0),'z_fuss.L':(0,0,0,0,-.44,0),'z_fuss.R':(26,0,0,0,.16,.07)})
        H=rechts(Z,lage(u,[(0,Z),(.36,hol),(.46,H_(hol,{'arm.R':(-6,0,0)})),(.6,hieb),(.70,H_(hieb,{'becken':(2,0,0,0,.02,-.02)})),(1,Z)]))
    elif z=='t': H=lage(u,[(0,H_(Z,{'becken':(-10,4,10,0,.12,.02),'brust':(-8,0,8),'kopf':(-14,10,20),'kiefer':(34,0,0),'arm.L':(-30,-30,0),'arm.R':(14,12,0),'z_fuss.L':(-16,0,0,0,0,.08)})),(.34,H_(Z,{'becken':(6,-3,0,0,.03,-.03),'brust':(5,0,0),'kopf':(8,-6,0),'kiefer':(0,0,0),'arm.L':(10,0,0)})),(.6,H_(Z,{'becken':(-2,2,0),'kopf':(-3,3,0),'kiefer':(10,0,0)})),(1,Z)])
    else:   # kippt steif wie ein Brett, schlägt auf und springt
        kipp=H_(Z,{'becken':(-34,-4,8,0,.30,.02),'kopf':(-6,0,0),'kiefer':(24,0,0),'arm.L':(-26,-14,0),'arm.R':(-14,14,0),**FREI,'schenkel.L':(-8,0,0)}); lieg=H_(Z,{'becken':(-90,0,18,0,.62,-.74),'brust':(-2,0,0),'kopf':(-3,0,16),'kiefer':(20,0,0),'arm.R':(14,34,0),'elle.R':(66,0,0),'hand.R':(82,0,0),'arm.L':(8,-24,0),'elle.L':(16,0,0),'schenkel.L':(-8,-6,0),'schenkel.R':(0,6,0),'bein.L':(10,0,0),**FREI})
        H=lage(u,[(0,H_(Z,{'kiefer':(20,0,0)})),(.28,kipp),(.5,lieg),(.59,H_(lieg,{'becken':(4,3,0,0,0,.09),'arm.L':(-20,0,0),'kiefer':(16,0,0)})),(.68,lieg),(.75,H_(lieg,{'becken':(1,0,0,0,0,.025),'kiefer':(6,0,0)})),(.82,lieg),(1,lieg)])
    A.stelle(H,f)
