"""Pfeifratte: rabenschwarze Straßenratte mit verbeultem Zylinder, grünem Halstuch und Knochenflöte, sticht im Sprung zu und peitscht mit dem Schwanz."""
import ratte as RT
from ratte import *
ZU=ZU[:4]+[('h',32)]
from leute import stahl
RAHMEN=(400,320,80)
def baue():
    global A
    A,o=RT.tier(); RT.A=A
    for m in {m for q in [o] for m in q.data.materials if m}:   # Fell fast schwarz
        N=m.node_tree.nodes; L=m.node_tree.links
        for p in [x for x in N if 'Base Color' in x.inputs or 'Color' in x.inputs and x.type in('BSDF_HAIR','BSDF_HAIR_PRINCIPLED','BSDF_DIFFUSE')]:
            i=p.inputs.get('Base Color') or p.inputs['Color']; h=N.new('ShaderNodeHueSaturation'); h.inputs['Value'].default_value=.30; h.inputs['Saturation'].default_value=.7
            if i.links: L.new(i.links[0].from_socket,h.inputs['Color'])
            else: h.inputs['Color'].default_value=i.default_value
            L.new(h.outputs[0],i)
    g=1000*F/1000; filz=glatt('filz',(.018,.020,.022),.55,beule=.5,korn=12); gr=foto('rough_linen',.3,ton=(.04,.26,.15),hell=.8,sat=.1,relief=.4)
    H=dreh('zylinder',[(.001,.44),(.20,.44),(.215,.42),(.195,.30),(.185,.14),(.19,.02),(.20,.0),(.30,.02),(.325,.045),(.33,.035),(.30,.0),(.19,-.02)],filz,48,.035,5); B=dreh('band',[(.193,.02),(.203,.03),(.200,.10),(.190,.11)],gr,48,.035,5)
    for t in (H,B):
        for v in t.data.vertices: v.co.y+=.06*weich(v.co.z,.1,.44); v.co.x-=.035*math.sin(v.co.z*9)
        t.scale=(.74,)*3; t.location=V3((.02,-.0225*1000*F,.0252*1000*F)); t.rotation_euler=(math.radians(10),math.radians(-12),0); A.haenge(t,'kopf')
    T=[]; n=40; V=[]
    for i in range(n):   # Halstuch
        a=6.283*i/n
        for k in range(5): r=(10.2+1.5*math.sin(k*1.4)+.6*math.sin(a*5+k))*F; V.append((r*math.sin(a),(-13.5-k*.9)*F-r*.30*math.cos(a)*.6,(17.5+.2*k)*F-r*.98*math.cos(a)))
    t=netz('tuch',V,[(i*5+k,((i+1)%n)*5+k,((i+1)%n)*5+k+1,i*5+k+1) for i in range(n) for k in range(4)],gr); mod(t,'SOLIDIFY',thickness=.012); mod(t,'SUBSURF',levels=1,render_levels=1); A.binde(t,{},lambda x:x in('brust','hals'),2) if False else A.haenge(t,'hals')
    kn=glatt('knochen',(.56,.47,.31),.42,sss=.01,beule=.2,korn=9); dl=glatt('loch',(.006,.005,.004),1); fl=[dreh('floete',[(.001,-.36),(.040,-.36),(.045,-.33),(.026,-.27),(.022,0),(.026,.25),(.040,.32),(.036,.36),(.001,.35)],kn,18,.06)]
    for i in range(4): e=dreh('loch',[(.001,.004),(.010,.0),(.001,-.004)],dl,10); e.location=(0,-.024,-.12+.09*i); e.rotation_euler=(math.pi/2,0,0); fl.append(e)
    M_=Matrix.Translation(V3((.0,-43*F,4.5*F)))@Matrix.Rotation(math.radians(-42),4,'X')
    for t in fl: bpy.context.view_layer.update(); t.matrix_world=M_@t.matrix_world; A.haenge(t,'kopf')
    for x in (-1,1): e=dreh('glut',[(.001,-.016),(.016,0),(.001,.016)],leucht('blick',(.12,1.,.42),4),12); e.location=(x*6.15*F,-26.3*F,17.3*F); A.haenge(e,'kopf')
    A.o.rotation_euler=(0,0,math.radians(-60)); return A
SP=plus(SITZ,{'arm.L':(-46,0,6),'arm.R':(-50,0,-6),'elle.L':(-30,0,0),'elle.R':(-36,0,0),'kopf':(6,0,0)})
def spielt(u): a=welle(u,2); s=welle(u); t=abs(welle(u,2,.1)); return {'becken':(2*a,3*s,6*s,0,0,.3*a),'brust':(-2*a,0,4*s),'hals':(3*a,0,-4*s),'kopf':(4*a,8*welle(u,1,-.1),-6*s),'ohr.L':(0,6*a,0),'ohr.R':(0,-6*a,0),'arm.L':(2*a,0,3*s),'arm.R':(2*a,0,3*s),'hand.L':(16*welle(u,7),0,0),'hand.R':(16*welle(u,6,.2),0,0),'s2':(0,0,10*s),'s3':(-6*t,0,16*welle(u,1,-.1)),'s4':(-16*t,0,20*welle(u,1,-.2)),'s5':(-24*t,0,24*welle(u,1,-.3))}
def wittert(u):
    """Zweite Ruhe: Sie setzt die Flöte ab, reckt sich, wittert nach dir und spielt dann weiter."""
    e=weich(u,0,.16)*(1-weich(u,.82,1)); n=welle(u,6)*weich(u,.24,.32)*(1-weich(u,.70,.78)); ab={'arm.L':(-16,0,10),'arm.R':(-14,0,-10),'hand.L':(-10,0,0),'hand.R':(-10,0,0)}
    H=lage(u,[(0,SP),(.16,plus(SP,{**ab,'kopf':(8,0,0),'hals':(4,0,0)})),(.32,plus(SP,{**ab,'becken':(-6,0,6),'hals':(-16,0,10),'kopf':(-14,6,16),'s2':(0,0,10)})),(.50,plus(SP,{**ab,'becken':(-4,0,-4),'hals':(-12,0,-10),'kopf':(-10,-6,-16),'s2':(0,0,-10)})),(.68,plus(SP,{**ab,'becken':(6,0,0),'brust':(6,0,0),'hals':(8,0,0),'kopf':(-4,0,-4)})),(.84,plus(SP,{'kopf':(5,0,0)})),(1,SP)])
    return plus(H,{'kopf':(3*n,0,0),'kiefer':(2*abs(n),0,0),'ohr.L':(0,8*n,8*welle(u,1)),'ohr.R':(0,-6*n,0),'s4':(0,0,12*e*welle(u,2)),'s5':(0,0,18*e*welle(u,2,-.12))},mal(spielt(0),1-e))   # beginnt und endet genau in der ersten Ruhe, auch der Schwanz
def haltung(z,u,f):
    if z=='r':   # spielt: wiegt sich, die Finger laufen, der Schwanz schlägt den Takt
        H=plus(SP,spielt(u))
    elif z=='h': H=wittert(u)
    elif z=='a':   # Satz nach vorn, die Knochenflöte sticht zu, der Schwanz peitscht hinterher
        st=plus(BISS,{'becken':(6,0,-10),'hals':(6,0,-6),'kopf':(-12,0,-8),'s1':(-26,0,14),'s2':(-18,0,18),'s3':(-12,0,20)})
        H=lage(u,[(0,SP),(.2,plus(DUCK,{'hals':(10,0,10),'kopf':(14,8,12),'s2':(0,0,-22),'s3':(0,0,-24)})),(.28,plus(DUCK,{'hals':(12,0,12),'kopf':(16,8,14),'s2':(0,0,-28),'s3':(0,0,-30)})),(.47,plus(FLUG,{'kopf':(-10,0,4),'s2':(-14,0,-10),'s3':(-16,0,-14)})),(.6,st),(.7,plus(st,{'kopf':(8,12,20),'s1':(20,0,-24),'s2':(10,0,-34),'s3':(0,0,-36)})),(.82,plus(SP,{'becken':(4,0,6),'kopf':(6,-8,-10),'s2':(0,0,16)})),(1,SP)])
    elif z=='t': H=lage(u,[(0,plus(SP,{'becken':(-24,0,12,0,4,2),'hals':(-18,0,0),'kopf':(-26,14,26),'arm.L':(-10,0,24),'arm.R':(-20,0,-24),'s1':(22,0,10)})),(.45,plus(SP,{'becken':(8,0,-4,0,0,-2),'kopf':(12,0,-8)})),(1,SP)])
    else: return RT.haltung('d',u,f)
    A.stelle(H,f)
