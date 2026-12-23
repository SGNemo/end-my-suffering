import sys
from r import *
n=sys.argv[-1]; s=leer(); s.cycles.samples=90; k,r=lichter(); D={'laterne':('wooden_lantern_01',1.15,(0,0,30)),'truhe':('treasure_chest',1.15,(0,0,24)),'kanne':('small_oil_can_01',1.0,(0,0,-30)),'hammer':('ornate_war_hammer',1.15,(0,0,0))}
if n in D:
    m,g,ro=D[n]; e=lade(m); passe(e,g,ro); a,b=box(e); h=b.z
else:
    src=open(os.path.dirname(os.path.abspath(__file__))+'/glas.py').read(); a=src.index('def mat'); b=src.index('k,r=lichter'); exec(src[a:b])
    dreh([(.001,0),(.27,0),(.31,.03),(.32,.1),(.32,.66),(.30,.74),(.25,.79),(.25,.85),(.235,.85),(.235,.78),(.285,.72),(.303,.65),(.303,.1),(.28,.04),(.001,.03)],mat((1,1,1),Transmission_Weight=1,Roughness=.02,IOR=1.45))
    dreh([(.001,.035),(.27,.045),(.299,.1),(.299,.62),(.001,.62)],mat((.95,.80,.45),Transmission_Weight=1,Roughness=.0,IOR=1.06))
    dreh([(.001,.80),(.27,.80),(.275,.90),(.26,.92),(.001,.93)],mat((.25,.22,.2),Metallic=1,Roughness=.45))
    mb=bpy.data.metaballs.new('h'); o=bpy.data.objects.new('h',mb); s.collection.objects.link(o); mb.resolution=.012; mb.render_resolution=.012
    for x,y,z,q in((-.06,0,.36,.17),(.07,0,.37,.16),(.02,-.02,.27,.16),(.03,-.02,.19,.11),(.04,-.03,.14,.07),(-.05,0,.47,.07),(-.07,0,.53,.055),(.03,.0,.50,.08),(.04,0,.56,.06),(.10,0,.50,.06),(.14,0,.54,.05)):
        e=mb.elements.new(); e.co=(x,y,z); e.radius=q
    ma=mat((.30,.012,.015),Roughness=.22,Coat_Weight=.8,Subsurface_Weight=.15); t=ma.node_tree; nn=t.nodes.new('ShaderNodeTexNoise'); nn.inputs['Scale'].default_value=11; nn.inputs['Detail'].default_value=8; nn.inputs['Distortion'].default_value=1.5; bb=t.nodes.new('ShaderNodeBump'); bb.inputs['Strength'].default_value=.9; bb.inputs['Distance'].default_value=.03; t.links.new(nn.outputs[0],bb.inputs['Height']); t.links.new(bb.outputs[0],t.nodes['Principled BSDF'].inputs['Normal'])
    cr=t.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.10,.004,.02,1); cr.color_ramp.elements[1].color=(.55,.05,.035,1); t.links.new(nn.outputs[0],cr.inputs[0]); t.links.new(cr.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color']); mb.materials.append(ma); h=.93
    flaeche((0,-2,.4),(0,0,.3),.5,7); r.append(flaeche((0,1.6,.5),(0,0,.3),.8,60))
for l in k: l.data.energy*=1.7
cam((0,-4,1.4),(0,0,h/2),1.35); zwei('g_'+n,800,800,k,r)
