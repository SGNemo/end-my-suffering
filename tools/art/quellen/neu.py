import sys,json,math; import lib2 as lib; from lib2 import *
import numpy as np
which=sys.argv[1]; EL=math.radians(33); PPU=69
s=reset(); lib.STYLE='plain'; s.view_settings.view_transform='Standard'; s.view_settings.look='None'; s.cycles.pixel_filter_type='BOX'; s.cycles.filter_width=1.4
world('#8090c0',.45)
key=light('SUN',(-6,-7,9),3.2,'#ffffff',.02,(0,0,0))
grey=bpy.data.materials.new('grey'); grey.use_nodes=True; b=grey.node_tree.nodes.get('Principled BSDF')
if b: b.inputs['Base Color'].default_value=(.8,.8,.8,1); b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0
nm=bpy.data.materials.new('nm'); nm.use_nodes=True; _n=nm.node_tree.nodes; _n.clear(); _g=_n.new('ShaderNodeNewGeometry'); _v=_n.new('ShaderNodeVectorMath'); _v.operation='MULTIPLY_ADD'; _v.inputs[1].default_value=(.5,.5,.5); _v.inputs[2].default_value=(.5,.5,.5); _e=_n.new('ShaderNodeEmission'); _o=_n.new('ShaderNodeOutputMaterial'); nm.node_tree.links.new(_g.outputs['Normal'],_v.inputs[0]); nm.node_tree.links.new(_v.outputs[0],_e.inputs[0]); nm.node_tree.links.new(_e.outputs[0],_o.inputs[0])
def cam(w,cx=0,cz=0):
    d=40; t=Vector((cx,0,cz)); o=camera(t+Vector((0,-d*math.cos(EL),d*math.sin(EL))),t,50,w/PPU); bpy.data.cameras[-1].clip_end=200; return o
def two(name,w,h,spp=20,tr=True):
    vl=s.view_layers[0]; s.cycles.max_bounces=2
    vl.material_override=None; render(f'neu/{name}_a.png',w,h,12 if tr else 10,tr); vl.material_override=nm; s.view_settings.view_transform='Raw'; render(f'neu/{name}_n.png',w,h,8,tr); s.view_settings.view_transform='Standard'; vl.material_override=grey; render(f'neu/{name}_l.png',w,h,spp,tr); vl.material_override=None

import os; os.makedirs('neu',exist_ok=True)
EY=lib.EY if hasattr(lib,'EY') else '#b8ff4a'
def clear():
    for o in list(bpy.data.objects):
        if o!=key and o.type!='CAMERA': bpy.data.objects.remove(o,do_unlink=True)
def knecht(loc,rot,sc=1):
    p=fig(loc,rot,sc); sk=mat('#b98a6a',.7);ho=mat('#3a3550',.9);ap=mat('#cdb98a',.9);tr=mat('#4a4038',.9);bo=mat('#2a2420',.7);mt=mat('#aab4c4',.3,metal=.8);wd=mat('#7a5230')
    for y in(-.26,.26): limb((0,y,1.0),(.04,y,.35),.22,.17,tr,p); lathe([(.2,0),(.21,.12),(.17,.42)],bo,p,(.04,y,0)); sph((.18,y,.09),(.24,.17,.12),bo,p)
    lathe([(.42,.85),(.52,1.1),(.6,1.6),(.55,2.0),(.3,2.2)],sk,p)
    plate([(-.42,0),(.42,0),(.5,-.6),(.44,-1.25),(-.44,-1.25),(-.5,-.6)],.05,ap,p,(.5,0,1.95),(0,-6,90),.02); tube([(.45,-.35,1.9),(0,-.48,2.12),(-.4,-.3,1.9)],.04,ap,p)
    lathe([(.54,.98),(.56,1.06),(.55,1.12)],bo,p)
    lathe([(.42,2.02),(.36,2.12),(.33,2.4),(.3,2.62),(.18,2.85),(0,3.05)],ho,p,(.06,0,0),(0,4,0)); lathe([(.62,1.92),(.5,2.06),(.36,2.16)],ho,p)
    for y in(-.12,.12): sph((.37,y,2.45),(.05,.075,.05),mat('#f4ead0',.4,grain=0),p,seg=16); sph((.415,y,2.445),(.02,.03,.03),mat('#0a0808',.4,grain=0),p,seg=12)
    limb((.05,.56,1.95),(.3,.62,1.5),.2,.16,sk,p); limb((.3,.62,1.5),(.62,.2,1.55),.16,.13,sk,p)
    limb((.05,-.58,1.95),(.35,-.7,1.55),.2,.16,sk,p); limb((.35,-.7,1.55),(.95,-.55,1.35),.16,.14,sk,p)
    tube([(.75,-.55,1.05),(1.2,-.55,1.85)],.05,wd,p)
    plate([(-.12,0),(.5,.02),(.62,.35),(.6,1.15),(.42,1.28),(-.12,1.2)],.06,mt,p,(1.18,-.55,1.8),(0,30,0),.015)
    return p
def kroete(loc,rot,sc=1):
    p=fig(loc,rot,sc); g=mat('#8d92a0',.9);b=mat('#c3c0b4',.9);d=mat('#565a68',.9);ms=mat('#6f9a5a',.9)
    sph((-.1,0,.62),(.86,.88,.66),g,p,(0,-10,0)); sph((.25,0,.45),(.55,.66,.45),b,p); sph((.32,0,.98),(.56,.66,.4),g,p)
    tube([(.62,-.55,.88),(.86,-.2,.84),(.88,.2,.84),(.62,.55,.88)],.025,d,p)
    for y in(-.36,.36): sph((.42,y,1.3),.21,g,p); eye(p,(.55,y*1.05,1.35),.13)
    for y in(-.68,.68):
        sph((-.25,y,.35),(.5,.27,.36),g,p); limb((.35,y*.9,.45),(.55,y,.1),.17,.12,g,p)
        for k in(-.12,0,.12): sph((.72,y+k,.05),(.14,.05,.05),d,p,seg=16)
    for x,y,z,s,r in((-.45,-.3,1.12,.42,-30),(-.75,.1,.95,.4,-50),(-.35,.35,1.18,.4,-28),(-.75,-.45,.7,.34,-60)):
        lathe([(s*.9,0),(s,.05),(s*.93,.2),(s*.6,.27)],d,p,(x,y,z-.1),(0,r,20*y),seg=6)
    for x,y,z in((-.4,-.3,1.36),(-.3,.3,1.42),(-.75,-.1,1.2)): sph((x,y,z),(.2,.17,.08),ms,p,seg=16)
    return p
def riese(loc,rot,sc=1):
    p=fig(loc,rot,sc); sk=mat('#93a08e',.8);pa=mat('#6b4a3a',.9);bt=mat('#c9a24a',.4,metal=.6);wd=mat('#6a4a2e',.9);d=mat('#59665a',.8)
    for y in(-.5,.5): limb((0,y,1.2),(.08,y,.35),.42,.33,pa,p); sph((.22,y,.16),(.5,.32,.2),sk,p); [sph((.66,y+k,.12),(.1,.09,.09),sk,p,seg=12) for k in(-.18,0,.18)]
    sph((0,0,2.1),(1.05,1.1,1.05),sk,p); sph((.25,0,1.85),(.98,.98,.85),mat('#aab79f',.8),p); lathe([(1.0,1.25),(1.08,1.38),(1.06,1.55)],bt,p); sph((1.2,0,1.75),(.05,.07,.07),d,p,seg=10)
    lathe([(.9,1.0),(1.03,1.3),(1.0,1.45)],pa,p)
    sph((.1,0,3.05),(.85,1.15,.5),sk,p); sph((.45,0,3.55),(.5,.5,.52),sk,p); sph((.62,0,3.3),(.42,.46,.28),sk,p); sph((.98,0,3.52),(.15,.13,.14),d,p,seg=20)
    tube([(.85,-.3,3.26),(1.03,0,3.2),(.85,.3,3.26)],.035,mat('#1a120c'),p)
    for y in(-.16,.16): lathe([(.06,0),(0,.17)],mat('#efe3c0',.4,grain=0),p,(.97,y,3.22),seg=8)
    for y in(-.22,.22): eye(p,(.87,y,3.7),.075,EY); tube([(.86,y*1.7,3.84),(.95,y*.5,3.79)],.06,d,p)
    for y in(-.52,.52): sph((.35,y,3.55),(.1,.14,.2),sk,p)
    for i in range(7): a=-1.2+.4*i; tube([(.35+.1*math.cos(a),.25*math.sin(a),4.0),(.3+.2*math.cos(a),.45*math.sin(a),4.3)],[.06,.012],mat('#2a2622'),p)
    limb((.1,1.0,3.0),(.45,1.25,2.2),.4,.3,sk,p); limb((.45,1.25,2.2),(.95,1.0,1.7),.3,.24,sk,p); sph((1.0,1.0,1.6),.27,sk,p)
    limb((.1,-1.05,3.0),(.4,-1.4,2.3),.4,.3,sk,p); limb((.4,-1.4,2.3),(1.0,-1.25,2.4),.3,.24,sk,p); sph((1.05,-1.25,2.42),.27,sk,p)
    tube([(1.05,-1.25,1.8),(1.1,-1.25,2.6),(.85,-1.3,3.7),(.7,-1.3,4.4)],[.12,.14,.3,.36],wd,p)
    for i in range(6): a=i*1.05; lathe([(.07,0),(0,.24)],bt,p,(.76+.3*math.cos(a),-1.3+.3*math.sin(a),4.0+.08*(i%3)),(0,90,math.degrees(a)),seg=8)
    return p
def irrlicht(loc,rot,sc=1,E=False):
    p=fig(loc,rot,sc); f=mat('#bdf6e6' if not E else '#c9f59a',.5,grain=0,bump=0);c=mat('#5b6cc0',.9) if not E else mat('#8a3f5a',.9);k=mat('#0c1010',.3,grain=0)
    lathe([(.0,.55),(.14,.62),(.36,.85),(.46,1.15),(.42,1.45),(.3,1.75),(.2,1.95)],f,p); tube([(-.05,0,.65),(-.3,0,.4),(-.2,0,.15),(-.42,0,-.05)],[.2,.13,.08,.01],f,p)
    for y in(-.17,.17): sph((.41,y,1.32),(.05,.085,.13),k,p,seg=16); sph((.455,y-.03,1.38),(.015,.028,.035),mat('#ffffff',.3,grain=0),p,seg=10)
    tube([(.42,-.08,1.1),(.46,0,1.07),(.42,.08,1.1)],.018,k,p)
    for y in(-.46,.46): tube([(.05,y*.9,1.15),(.25,y*1.3,1.05),(.4,y*1.35,1.25)],[.1,.075,.05],f,p)
    lathe([(.44,1.58),(.46,1.66),(.38,1.78)],mat('#e9e2cf',.9),p,(0,0,0),(0,-4,0)); tube([(-.02,0,1.7),(-.1,0,2.1),(-.4,0,2.25),(-.68,0,2.0)],[.36,.24,.13,.05],c,p); sph((-.7,0,1.94),.11,mat('#e9e2cf',.9),p,seg=16)
    return p
def gloeckner(loc,rot,sc=1):
    p=fig(loc,rot,sc); sk=mat('#a89a86',.8);co=mat('#3f4a66',.9);c2=mat('#2c3348',.9);go=mat('#d08f35',.3,metal=.9,grain=.3);dg=mat('#8a5a22',.4,metal=.8);wd=mat('#5a3e28',.9);bo=mat('#231d1c',.7)
    for y in(-.42,.42): limb((-.05,y,1.05),(.1,y,.35),.32,.24,c2,p); sph((.24,y,.14),(.4,.25,.19),bo,p)
    lathe([(.95,.75),(.85,1.1),(.8,1.6),(.72,2.0)],co,p,(0,0,0),(0,12,0)); sph((.05,0,2.0),(.8,.98,.66),co,p,(0,25,0))
    # Kopf tief vor der Brust
    sph((.95,0,2.15),(.4,.4,.42),sk,p); sph((1.15,0,1.98),(.3,.32,.24),sk,p); sph((1.38,0,2.12),(.13,.1,.12),sk,p,seg=20)
    for y,r in((-.17,.095),(.18,.065)): eye(p,(1.27,y,2.27),r,EY)
    lathe([(.43,0),(.45,.06),(.36,.22),(.0,.34)],c2,p,(.93,0,2.36),(0,-10,0)); [sph((.9,y,2.2),(.1,.09,.17),sk,p,seg=16) for y in(-.42,.42)]; tube([(1.2,-.28,1.86),(1.4,0,1.82),(1.2,.28,1.86)],.03,mat('#1a120c'),p)
    # Glocke auf dem Buckel
    lathe([(1.08,0),(1.12,.08),(.98,.22),(.8,.6),(.7,1.05),(.55,1.38),(.2,1.52),(.0,1.55)],go,p,(-.62,0,2.15),(0,-24,0)); lathe([(1.0,.0),(1.02,.05)],dg,p,(-.62,0,2.12),(0,-24,0))
    lathe([(.80,.62),(.82,.68),(.79,.74)],dg,p,(-.62,0,2.15),(0,-24,0)); tube([(-1.35,-.18,3.6),(-1.45,0,3.88),(-1.35,.18,3.6)],.07,dg,p); sph((-.45,-.35,2.05),.2,dg,p)
    for y in(-.7,.7): tube([(-.8,y,2.4),(0,y*1.1,2.6),(.5,y*.85,2.1),(.2,y,1.4)],.05,wd,p)
    limb((.35,.8,2.2),(.85,1.0,1.6),.3,.23,co,p); limb((.85,1.0,1.6),(1.25,.75,1.35),.22,.18,sk,p); sph((1.3,.72,1.3),.2,sk,p)
    limb((.35,-.85,2.2),(.8,-1.15,1.75),.3,.23,co,p); limb((.8,-1.15,1.75),(1.25,-1.0,2.0),.22,.18,sk,p); sph((1.3,-1.0,2.03),.2,sk,p)
    tube([(1.33,-1.0,1.3),(1.28,-1.0,3.25)],.06,wd,p); lathe([(.28,-.42),(.32,-.36),(.32,.36),(.28,.42)],dg,p,(1.27,-1.0,3.3),(90,0,64)); 
    return p
def go_(name,f,W=468,H=488,AYpx=40):
    clear(); bpy.context.scene.camera and None; cam(max(W,H),0,(H/2-204-AYpx)/PPU/math.cos(EL)+ (0)); f(); two(name,W,H,20)
# Anker wie bei den alten Figuren: Fusspunkt 204 px + 40 unter ... Mitte -> hier fest: 288 px unter Bildmitte/2
which_=dict(
 knecht=lambda:knecht((0,0,0),-48,.92), kroete=lambda:kroete((0,0,0),-28,.92), irrlicht=lambda:irrlicht((0,0,.55),-52,.95), irrlichtG=lambda:irrlicht((0,0,.6),232,1.25,True),
 riese=lambda:riese((0,0,0),208,.98), gloeckner=lambda:gloeckner((0,0,0),222,1.12))
for n,f in which_.items():
    if which!="all" and n not in which.split(","): continue
    clear(); W,H=(468,488) if n not in('riese','gloeckner') else (620,620)
    off=H/2-(488-204-72)*0-0
    cam(max(W,H),0,(H*.33)/PPU/math.cos(EL)); f(); two(n,W,H,20)
