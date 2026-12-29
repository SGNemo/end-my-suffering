"""Aktenmotte (Foto des Auftraggebers): Motte groß wie ein Hund, Kopf, Fühler und ein Flügel sind Tuschezeichnung. Sie schwirrt heran, stößt mit dem Kopf zu und nagt; stirbt auf dem Rücken mit ausgebreiteten Flügeln. Die Flügel sind zwei gewölbte Flächen mit dem Foto (aus `dinge_frei3.py`), der Körper ist echte Form."""
from fotofigur import *
RAHMEN=(600,420,85); ZU=[('r',12),('h',16),('a',39),('t',10),('d',16)]; B=('1.L','1.R','2.R','2.L','3.L')
MM=.00132   # Meter je Bildpunkt
def baue():
    global A,FL
    A,o,K=figur('aktenmotte',.86,{'s'+b:(2,'f'+b) for b in B},relief=.7,rau=.9); FL=[]
    q=K['leib']; v,h=V3(q[1]),V3(q[0]); m=(v+h)/2; oben=V3((0,0,.10))
    for nm,seite,(wx,wy) in (('nah',1,(10,425)),('fern',-1,(0,0))):
        im=bild(S+f'form/aktenmotte_{nm}.png'); W,HH=im.size; wx,wy=(wx,wy) if seite==1 else (W-14,HH*.60); n,m_=28,20; V=[]; UV=[]
        for j in range(m_+1):
            for i in range(n+1): x,z=(i/n*W-wx)*MM*seite,(wy-j/m_*HH)*MM; r=math.hypot(x,z); V.append((0,x,z)); V[-1]=(-.10*r*r*seite,x,z); UV.append((i/n,1-j/m_))   # liegt in der Ebene des Leibs: +y nach hinten
        o=netz('fluegel_'+nm,V,[(j*(n+1)+i,(j+1)*(n+1)+i,(j+1)*(n+1)+i+1,j*(n+1)+i+1) for j in range(m_) for i in range(n)]); me=o.data; u=me.uv_layers.new(name='UV')
        for l in me.loops: u.data[l.index].uv=UV[l.vertex_index]
        t_=bpy.data.materials.new('fluegel_'+nm); t_.use_nodes=True; N=t_.node_tree.nodes; L=t_.node_tree.links; b=N['Principled BSDF']; t=N.new('ShaderNodeTexImage'); t.image=im; t.interpolation='Cubic'; t.extension='CLIP'; g=N.new('ShaderNodeMix'); g.data_type='RGBA'; g.blend_type='MULTIPLY'; g.inputs[0].default_value=1; g.inputs[7].default_value=(.32,.32,.32,1) if seite<0 else (.85,.8,.75,1); L.new(t.outputs[0],g.inputs[6]); L.new(g.outputs[2],b.inputs['Base Color']); L.new(t.outputs[1],b.inputs['Alpha']); b.inputs['Roughness'].default_value=.85; b.inputs['Specular IOR Level'].default_value=.15
        me.materials.clear(); me.materials.append(t_); e=bpy.data.objects.new('gelenk_'+nm,None); bpy.context.scene.collection.objects.link(e); o.parent=e; e.rotation_mode='QUATERNION'; e.location=m+oben+V3((.05*seite,0,0)); A.haenge(e,'leib'); FL.append((e,seite))
    A.o.rotation_euler=(0,0,math.radians(-66)); return A   # erst jetzt drehen: Die Flügel sind in der Ruhelage angehängt
def stelle(H,f):
    """`fluegel`: (Schlag, Anstellung, einzeln): Schlag 0 aufgestellt wie auf dem Foto, + weiter hoch, - nach außen unten."""
    H=dict(H); w,k,d=(tuple(H.pop('fluegel',()))+(0,0,0))[:3]; A.stelle(H,f)
    for e,s in FL: e.rotation_quaternion=(Matrix.Rotation(math.radians(-23),3,'Z')@Matrix.Rotation(math.radians(s*(-14+w+d*s)*-1),3,'Y')@Matrix.Rotation(math.radians(k),3,'X')).to_quaternion(); e.keyframe_insert('rotation_quaternion',frame=f)
Z={'leib':(0,0,0,0,0,-.03),'fluegel':(0,0,0)}
def luft(h,y=0.): k=min(1,h*4); return {'leib':(0,0,0,0,y,h),**{'z_f'+b:(26*k,0,0,0,y+(.06+.05*(b[0]=='3'))*k,h*.92) for b in B}}
def schwirr(u,n,k=1.): return {'fluegel':(-38*k+42*k*math.sin(2*math.pi*n*u),8*k*math.cos(2*math.pi*n*u),0)}
def gang(u,f): stelle(H_(Z,luft(.30+.05*welle(u)),schwirr(u,3),{'leib':(8+3*welle(u,1,.2),3*welle(u),0),'kopf':(-6,0,0),'bauch':(8*welle(u,1,.3),0,0)}),f)
R=H_(Z,{'leib':(-3,2,4),'kopf':(4,0,0),'z_f1.L':(0,0,0,0,-.07,0)})
def fuehler(u,k=1.): return {'fuehler.L':(9*k*welle(u,3),0,7*k*welle(u,2,.1)),'fuehler.R':(9*k*welle(u,3,.3),0,7*k*welle(u,2,.4))}
def haltung(z,u,f):
    if z=='r':   # zittert mit den Flügeln, die Fühler tasten, der Hinterleib pumpt
        a=welle(u,2); zit=max(0,welle(u,1,-.1))**2; H=H_(R,fuehler(u),{'leib':(1.6*a,1.4*welle(u),2*welle(u,1,-.1),0,0,-.012*a),'bauch':(3*welle(u,2,-.15),0,2*welle(u,1,-.2)),'kopf':(4*welle(u,2,-.1),0,7*welle(u,1,-.15)),'fluegel':(-4*a-9*zit*math.sin(2*math.pi*6*u),2*a,0),'z_f1.L':(-14*zit,0,0,0,-.03*zit,.07*zit)})
    elif z=='h':   # breitet die Flügel langsam aus, putzt einen Fühler, hebt kurz ab und setzt sich
        breit=lambda k:H_(R,{'fluegel':(-62*k,6*k,0),'leib':(-3*k,0,0)}); putzt=lambda k:H_(R,{'kopf':(16,0,10+3*k),'fuehler.L':(-30+14*k,0,-16),'z_f1.L':(-60,0,0,.05,-.12,.30+.05*k),'fluegel':(-10,0,0)}); hopp=lambda w:H_(Z,luft(.16),{'fluegel':(w,0,0),'leib':(-8,0,0)})
        H=lage(u,[(0,R),(.18,breit(1)),(.26,breit(.9)),(.38,putzt(-1)),(.44,putzt(1)),(.50,putzt(-1)),(.56,putzt(.6)),(.68,R),(.73,hopp(-66)),(.79,hopp(6)),(.85,H_(hopp(-50),{'leib':(0,0,0,0,0,-.08)})),(1,R)])
    elif z=='a':
        fl=lambda h,w,x,y=0.,**k: H_(Z,luft(h,y),{'fluegel':(w,0,0),'leib':(x,0,0),**k})
        hol=fl(.52,8,-28,.08,bauch=(14,0,0),kopf=(-14,0,0)); stoss=fl(.14,-74,20,-.26,bauch=(-10,0,0),kopf=(12,0,0))
        H=lage(u,[(0,R),(.06,fl(.03,8,6)),(.13,fl(.20,-60,-4)),(.20,fl(.28,8,-6)),(.27,fl(.38,-64,-12)),(.34,fl(.44,6,-18)),(.40,fl(.50,-60,-26,.06)),(.47,hol),(.6,stoss),(.66,H_(stoss,{'kopf':(-14,0,8),'fluegel':(40,0,0)})),(.72,H_(stoss,{'kopf':(6,0,-8),'fluegel':(-6,0,0)})),(.80,fl(.20,4,-8,-.10)),(.87,fl(.14,-56,-2)),(.93,fl(.05,4,0)),(1,R)])
    elif z=='t':
        H=lage(u,[(0,H_(Z,luft(.22,.16),{'leib':(-30,-12,10),'bauch':(26,0,0),'kopf':(-18,0,14),'fluegel':(12,-14,0)})),(.20,H_(Z,luft(.18,.14),{'leib':(-12,4,4),'fluegel':(-60,0,0)})),(.45,H_(Z,{'leib':(6,0,0,0,.05,-.07),'kopf':(8,0,-4),'fluegel':(4,0,0)})),(1,R)])
    else:   # taumelt hoch, kippt auf den Rücken, die Flügel liegen ausgebreitet, die Beine rollen sich ein
        frei_={'ik:s'+b:0 for b in B}; ein=lambda k:{**frei_,**{'k'+b:(0,(-22 if b[-1]=='L' else 22)*k,0) for b in B},**{'s'+b:((-34 if b[0]=='1' else 26)*k,0,0) for b in B}}
        lieg=lambda k:{**ein(k),'leib':(-6,172,0,.05,.05,LIEGT),'bauch':(-8*k,0,0),'kopf':(-14,0,8),'fluegel':(-78,0,0)}
        H=lage(u,[(0,H_(Z,luft(.20,.08),{**{'ik:s'+b:1 for b in B}},{'leib':(-26,-10,0),'fluegel':(10,0,0)})),(.16,{**ein(.2),'leib':(-20,70,0,.05,.10,.34),'fluegel':(-50,0,0)}),(.38,lieg(.4)),(.46,H_(lieg(.5),{'fluegel':(22,0,0),'leib':(0,0,0,0,0,.05)})),(.54,lieg(.8)),(.62,H_(lieg(.9),{'fluegel':(10,0,0)})),(.72,lieg(1)),(1,lieg(1.1))])
    stelle(H,f)
LIEGT=-.05
