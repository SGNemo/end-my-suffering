import sys
from r import *
n=sys.argv[-1]; s=leer(); s.cycles.samples=110; s.render.threads=2
def mat(f,**k):
    m=bpy.data.materials.new('x'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*f,1)
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def dreh(P,m,seg=64):
    me=bpy.data.meshes.new('d'); V=[];F=[]
    for r,z in P: V+=[(r*math.cos(2*math.pi*i/seg),r*math.sin(2*math.pi*i/seg),z) for i in range(seg)]
    for j in range(len(P)-1): F+=[(j*seg+i,j*seg+(i+1)%seg,(j+1)*seg+(i+1)%seg,(j+1)*seg+i) for i in range(seg)]
    me.from_pydata(V,[],F); o=bpy.data.objects.new('d',me); s.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth=True
    v=o.modifiers.new('s','SUBSURF'); v.levels=v.render_levels=2; return o
k,r=lichter()
if n=='phiole':
    dreh([(.001,0),(.2,0),(.29,.04),(.33,.18),(.31,.34),(.2,.47),(.105,.56),(.095,.74),(.13,.77),(.13,.8),(.10,.8),(.075,.74),(.085,.56),(.18,.45),(.285,.33),(.305,.18),(.27,.07),(.18,.03),(.001,.03)],mat((1,1,1),Transmission_Weight=1,Roughness=.03,IOR=1.45))
    dreh([(.001,.035),(.17,.036),(.262,.075),(.298,.18),(.279,.32),(.235,.385),(.001,.385)],mat((.6,.0,.12),Transmission_Weight=.75,Roughness=.05,IOR=1.33,Emission_Color=(1,.0,.16,1),Emission_Strength=.10))
    dreh([(.001,.70),(.074,.70),(.09,.80),(.105,.87),(.09,.9),(.001,.9)],mat((.16,.08,.04),Roughness=.9))
    dreh([(.108,.555),(.122,.56),(.122,.60),(.108,.605)],mat((.5,.3,.08),Metallic=1,Roughness=.35)); h=.9
else:
    e=lade('wooden_bowl_01'); passe(e,.95,(0,0,0)); 
    me=dreh([(.001,.17),(.2,.172),(.33,.165)],mat((.25,.02,.05),Roughness=.12,Emission_Color=(1,.05,.2,1),Emission_Strength=.03,Coat_Weight=1)); h=.4
    pass
for l in k: l.data.energy*=1.7
cam((0,-4,1.4),(0,0,h/2),1.12 if n!='phiole' else 1.15); zwei('g_'+n,700,700,k,r)
