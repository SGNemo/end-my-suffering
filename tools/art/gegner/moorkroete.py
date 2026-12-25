"""Moorkröte: Körper nach dem Frosch von Quaternius (CC0), gemästet, mit Warzen, nasser Haut, Moos auf dem Rücken und Blechkrone."""
from basis import *
RAHMEN=(420,270,70); F=.74
K={'becken':((0,1.0,.7),(0,.3,.85),None),'brust':((0,.3,.85),(0,-.5,1.0),'becken'),'kopf':((0,-.5,1.0),(0,-1.55,1.0),'brust'),'kehle':((0,-.75,.62),(0,-1.0,.5),'kopf')}
for q,x in (('.L',1),('.R',-1)): K.update({'arm'+q:((.5*x,-.35,.95),(.98*x,.1,.34),'brust'),'elle'+q:((.98*x,.1,.34),(1.0*x,-.68,.09),'arm'+q),'hand'+q:((1.0*x,-.68,.09),(1.02*x,-1.15,.05),'elle'+q),'schenkel'+q:((.42*x,1.15,.5),(1.15*x,.3,.42),'becken'),'bein'+q:((1.15*x,.3,.42),(.93*x,1.42,.10),'schenkel'+q),'fuss'+q:((.93*x,1.42,.10),(1.4*x,.35,.05),'bein'+q)})
def haut(name,hell):
    m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; t=N.new('ShaderNodeTexCoord'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=3.2; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.7; r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.34; e[1].position=.70
    e[0].color=(.055,.045,.022,1) if not hell else (.20,.165,.10,1); e[1].color=(.115,.125,.050,1) if not hell else (.36,.31,.20,1); z=r.color_ramp.elements.new(.52); z.color=(.035,.048,.018,1) if not hell else (.13,.105,.06,1)
    v=N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=11; v.inputs['Randomness'].default_value=1; w=N.new('ShaderNodeMapRange'); w.inputs[1].default_value=.05; w.inputs[2].default_value=.42; w.inputs[3].default_value=1; w.inputs[4].default_value=0; w.interpolation_type='SMOOTHSTEP'; v2=N.new('ShaderNodeTexVoronoi'); v2.inputs['Scale'].default_value=34
    for q in (n,v,v2): L.new(t.outputs['Object'],q.inputs['Vector'])
    L.new(n.outputs[0],r.inputs[0]); L.new(v.outputs['Distance'],w.inputs[0]); x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs[7].default_value=(.21,.16,.075,1) if not hell else (.42,.36,.24,1); k=N.new('ShaderNodeMath'); k.operation='MULTIPLY'; k.inputs[1].default_value=.55; L.new(w.outputs[0],k.inputs[0]); L.new(k.outputs[0],x.inputs[0]); L.new(r.outputs[0],x.inputs[6]); L.new(x.outputs[2],p.inputs['Base Color'])
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=1 if not hell else .5; b.inputs['Distance'].default_value=.09; L.new(w.outputs[0],b.inputs['Height']); c=N.new('ShaderNodeBump'); c.inputs['Strength'].default_value=.6; c.inputs['Distance'].default_value=.02; L.new(v2.outputs['Distance'],c.inputs['Height']); L.new(b.outputs[0],c.inputs['Normal']); L.new(c.outputs[0],p.inputs['Normal'])
    p.inputs['Roughness'].default_value=.5; p.inputs['Coat Weight'].default_value=.22; p.inputs['Coat Roughness'].default_value=.3; p.inputs['Subsurface Weight'].default_value=.3; p.inputs['Subsurface Scale'].default_value=.05; return m
def schnauze(c):
    """Echte Kröte statt Kasten: von oben gesehen läuft das Maul in einem runden Bogen zu, die Stirn fällt nach vorn ab, breite Maulspalte, Wülste über den Augen, Ohrdrüsen."""
    c=c.copy(); t=max(0,min(1,(-c.y-.45)/.95)); x=abs(c.x); m=V3((0,-.55,.95))
    for q,r,h in (((.74,-1.02,1.40),.20,.05),((.66,-.45,1.38),.26,.13),((.80,-.20,1.22),.20,.09)):   # Augenwulst, Ohrdrüsen
        k=math.exp(-((V3((x,c.y,c.z))-V3(q)).length/r)**2); c+=(c-m).normalized()*h*k
    if t<=0: return c
    s=.86-.10*t+.05*math.sin(x*5); c-=(c-m).normalized()*.085*math.exp(-((c.z-s)/.045)**2)*weich(t,.12,.4)   # Maulspalte
    c.x*=1-.36*t**2.4; c.z-=.24*t**2.2*weich(c.z,.80,1.25); c.z+=.08*t**2*weich(.80-c.z,0,.3); c.y+=.30*t*weich(x,.25,.85)**1.5
    return c
def baue():
    global A
    o=tier('frog','Frog'); 
    for v in o.data.vertices:   # mästen: Rumpf breit und schwer, Kopf stumpf, Beine dick
        c=v.co; rumpf=weich(.62-abs(c.x)+.12*(c.z>.6),0,.25)*(1-weich(c.y,1.2,1.5)); w=1+.95*rumpf*weich(c.y,-1.7,-.6); c.x*=w; c.z=c.z*(1+.10*rumpf)-.20*rumpf*weich(.85-c.z,0,.5)*(1-weich(c.y,.6,1.2))
        if c.y<-1.1: c.y=-1.1+(c.y+1.1)*.72
        if rumpf<.2: c+=v.normal*.055
    sb=mod(o,'SUBSURF',levels=2,render_levels=2); o.data=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear()
    for v in o.data.vertices: v.co=schnauze(v.co)
    ma={m.name:i for i,m in enumerate(o.data.materials)}; HO=haut('lid',False)
    for n,m in (('Green',haut('oben',False)),('Yellow',haut('unten',True)),('Red',HO),('Black',HO)):
        for k,i in ma.items():
            if k.startswith(n): o.data.materials[i]=m
    A=Skelett('kroete',{n:(a,b,e) for n,(a,b,e) in K.items()},{'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R'),'elle.L':(2,'hand.L'),'elle.R':(2,'hand.R')}); A.binde(o,{'becken':1.0,'brust':1.05,'kopf':.95,'kehle':.5,'arm':.24,'elle':.2,'hand':.24,'schenkel':.28,'bein':.2,'fuss':.24},glaette=5); mod(o,'SUBSURF',levels=1,render_levels=1)
    t=bpy.data.textures.new('w','CLOUDS'); t.noise_scale=.16; t.noise_depth=2; mod(o,'DISPLACE',texture=t,strength=.10,mid_level=.55)
    gruppe(o,'moos',lambda c,n:weich(n.z,.45,.85)*weich(noise.noise(c*2.1)+.18,0,.35)*(c.y>-.35)*(abs(c.x)<.85)); fell(o,420,.022,haar('moos',(.07,.105,.018),.8,.6),60,.009,'moos',.05,.2,zug=(0,.2,.5),kringel=.012)
    iris=glatt('iris',(.30,.13,.018),.10,mantel=1,beule=.3,korn=30); pup=glatt('pupille',(.004,.004,.004),.05,mantel=1)
    for x in (1,-1):   # nasse Augen mit waagrechtem Schlitz, halb unter dem Lid
        c=V3((.60*x,-1.0,1.345)); d=V3((.80*x,-.60,.10)).normalized(); r=.155; M_=Matrix.Translation(c)@d.to_track_quat('Z','Y').to_matrix().to_4x4()
        e=dreh('auge',[(r*math.sin(k*math.pi/12)+.0005,-r*math.cos(k*math.pi/12)) for k in range(13)],iris,28); e.matrix_world=M_; A.haenge(e,'kopf')
        e=dreh('pupille',[(.001,-.02),(.060,-.012),(.066,0),(.050,.010),(.001,.014)],pup,20); e.matrix_world=M_@Matrix.Translation((0,0,r-.004))@Matrix.Diagonal((1.25,.50,1,1)); A.haenge(e,'kopf')
        for s,h,dk in ((1,.055,.060),(-1,-.10,.045)): P=[M_@V3((math.sin(a)*(r+.02),h+s*math.cos(a)*(r*.45),math.cos(a)*(r+.005))) for a in np.linspace(-1.45,1.45,9)]; A.haenge(rohr('lid',P,[dk*.6]+[dk]*7+[dk*.6],HO,3),'kopf')
    gold=glatt('gold',(.62,.40,.12),.36,1,beule=.35,korn=6); n=54; V=[]; R=random.Random(1)
    for j in range(n+1):
        a=2*math.pi*j/n; zc=.20+.16*(abs(((j/n*6)%1)-.5)*2)**1.4; 
        for z,r in ((0,.30),(.05,.315),(.10,.305),(zc,.345)): V.append((r*math.cos(a),r*math.sin(a),z))
    k=netz('krone',V,[(j*4+i,(j+1)*4+i,(j+1)*4+i+1,j*4+i+1) for j in range(n) for i in range(3)],gold); mod(k,'SOLIDIFY',thickness=.025); k.location=(.10,-.62,1.40); k.rotation_euler=(math.radians(10),math.radians(13),.3); A.haenge(k,'kopf')
    ru=glatt('rubin',(.35,.01,.02),.08,mantel=1)
    for j in range(6): a=2*math.pi*j/6; s=dreh('st',[(.0,-.035),(.03,-.02),(.036,0),(.03,.02),(0,.035)],ru,12); s.parent=k; s.location=(.33*math.cos(a),.33*math.sin(a),.085)
    A.o.scale=(F,)*3; A.o.rotation_euler=(0,0,math.radians(-52)); return A
def hock(z): return {'becken':(0,0,0,0,0,z)}
def ruhe(u):
    a=welle(u,2); p=max(0,welle(u,1,-.05))**2; s=welle(u); kl=max(0,welle(u,5))*(u>.55)
    return {'becken':(-1.2*a,1.2*s,0,0,0,.02*a),'brust':(-1.6*a,0,2*s),'kopf':(1.8*a-3*p,2*s,6*welle(u,1,.15)),'kehle':(0,0,0,0,-.05*p,-.07*p-.03*kl,1+.34*p+.16*kl),'hand.L':(0,0,0)}
DUCK={'becken':(5,0,0,0,.10,-.20),'brust':(7,0,0),'kopf':(-13,0,0),'kehle':(0,0,0,0,0,0,1.15)}
FREI={'ik:bein.L':0,'ik:bein.R':0,'ik:elle.L':0,'ik:elle.R':0}
FLUG={'becken':(-24,0,0,0,-.3,.35),'brust':(-8,0,0),'kopf':(6,0,0),'schenkel.L':(26,0,-62),'schenkel.R':(26,0,62),'bein.L':(8,0,92),'bein.R':(8,0,-92),'fuss.L':(30,0,-100),'fuss.R':(30,0,100),'arm.L':(-38,0,-16),'arm.R':(-38,0,16),'elle.L':(12,0,18),'elle.R':(12,0,-18),**FREI,'kehle':(0,0,0,0,0,0,1.1)}
AUF={'becken':(15,0,0,0,-.22,-.02),'brust':(9,0,0),'kopf':(6,0,-6),'kehle':(0,0,0,0,-.05,-.05,1.4),'schenkel.L':(18,0,-34),'schenkel.R':(18,0,34),'bein.L':(4,0,56),'bein.R':(4,0,-56),'fuss.L':(18,0,-60),'fuss.R':(18,0,60),'arm.L':(-14,0,-8),'arm.R':(-14,0,8),**FREI}
RUH={**hock(0),'kehle':(0,0,0,0,0,0,1.),**{k:1 for k in FREI}}
def haltung(z,u,f):
    if z=='r': H={**RUH,**plus(ruhe(u))}
    elif z=='a': H=lage(u,[(0,RUH),(.24,{**RUH,**DUCK}),(.30,{**RUH,**DUCK}),(.47,FLUG),(.6,AUF),(.70,{**RUH,'becken':(6,0,0,0,0,-.26),'kopf':(4,0,-4),'kehle':(0,0,0,0,-.05,-.05,1.35)}),(.84,{**RUH,'becken':(-3,0,0,0,0,.06),'kehle':(0,0,0,0,0,0,1.05)}),(1,RUH)])
    elif z=='t': H=lage(u,[(0,{**RUH,'becken':(-9,0,6,0,.16,-.12),'brust':(-7,0,4),'kopf':(-14,8,14),'kehle':(0,0,0,0,-.05,-.03,1.25)}),(.4,{**RUH,'becken':(4,0,0,0,-.03,-.05),'kopf':(6,-3,-4),'kehle':(0,0,0,0,0,0,.95)}),(1,RUH)])
    else:
        KIPP={**FLUG,'becken':(-70,-30,12,0,.2,.45),'kopf':(-16,0,14)}; LIEG={**FLUG,'becken':(-176,14,10,0,.05,.36),'brust':(8,0,0),'kopf':(12,0,8),'schenkel.L':(30,0,-28),'schenkel.R':(20,0,30),'bein.L':(-26,0,40),'bein.R':(-16,0,-36),'fuss.L':(-20,0,-40),'fuss.R':(-10,0,36),'arm.L':(-14,20,-16),'arm.R':(-10,-26,18),'elle.L':(-26,0,0),'elle.R':(-30,0,0),'kehle':(0,0,0,0,0,0,1.0)}
        H=lage(u,[(0,{**RUH,'kopf':(-16,0,12),**FREI}),(.25,KIPP),(.5,plus(LIEG,{'becken':(0,-10,0,0,0,-.06),'schenkel.L':(14,0,0),'arm.L':(-16,0,0)})),(.64,plus(LIEG,{'becken':(0,8,0,0,0,.05),'schenkel.R':(-16,0,0),'bein.L':(18,0,0)})),(.8,LIEG),(1,plus(LIEG,{'schenkel.L':(6,0,0),'bein.R':(8,0,0),'fuss.L':(9,0,0)}))])
    A.stelle(H,f)
from mathutils import noise
