"""Figuren aus einem Foto des Auftraggebers: Form, Fotostellen, Gelenke und Gewichte kommen aus `aus_foto.py` (WERK/form/<name>.npz), hier werden Netz, Stoff und Skelett daraus."""
from leute import *
def figur(name,hoehe,ik,rau=.86,relief=.5,ton=(1,1,1),fleck=.35,metall=0.,boden=False):
    """boden: Was unter den Boden geriete (Mantelsaum im Sitzen), bleibt flach darauf liegen."""
    D=np.load(S+f'form/{name}.npz',allow_pickle=False); V=D['V'].astype(float); k=hoehe/np.percentile(V[:,2],99.95); K={n:(tuple(np.array(a)*k),tuple(np.array(b)*k),e) for n,(a,b,e) in json.loads(str(D['knochen'])).items()}
    A=Skelett(name,K,ik); m=stoff(name,S+f'form/{name}_farbe.jpg',rau,relief,ton,fleck,metall); o=netz(name,(V*k).tolist(),D['F'].tolist(),m); me=o.data
    u=me.uv_layers.new(name='UV'); li=np.empty(len(me.loops),int); me.loops.foreach_get('vertex_index',li); u.data.foreach_set('uv',D['uv'][li].ravel())
    a=me.attributes.new('sicht','FLOAT','POINT'); a.data.foreach_set('value',D['sicht']); a=me.attributes.new('farbe','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',D['farbe'].ravel())
    W=D['W']; W=np.where(W>=np.sort(W,1)[:,-5][:,None],W,0) if W.shape[1]>5 else W; W=W/W.sum(1,keepdims=True)
    for j,n in enumerate(D['namen']):
        g=o.vertex_groups.new(name=str(n))
        for i in np.nonzero(W[:,j]>.004)[0]: g.add([int(i)],float(W[i,j]),'REPLACE')
    o.parent=A.o; q=o.modifiers.new('knochen','ARMATURE'); q.object=A.o; q.use_deform_preserve_volume=True
    if boden:
        g=netz('boden',[(-9,-9,.015),(9,-9,.015),(9,9,.015),(-9,9,.015)],[(0,1,2,3)]); g.hide_render=True; w=o.modifiers.new('boden','SHRINKWRAP'); w.target=g; w.wrap_method='NEAREST_SURFACEPOINT'; w.wrap_mode='OUTSIDE'
    return A,o,K
import json,os
def stoff(name,datei,rau,relief,ton,fleck,metall):
    """Das Foto liegt auf allem, was man darauf sieht, sonst die Farbe der Umgebung mit Flecken und Fasern. Die Zeichnung gibt auch das Relief."""
    m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; neu=N.new
    uv=neu('ShaderNodeUVMap'); uv.uv_map='UV'; t=neu('ShaderNodeTexImage'); t.image=bild(datei); t.interpolation='Cubic'; t.extension='EXTEND'; L.new(uv.outputs[0],t.inputs[0])
    s=neu('ShaderNodeAttribute'); s.attribute_name='sicht'; f=neu('ShaderNodeAttribute'); f.attribute_name='farbe'; tc=neu('ShaderNodeTexCoord'); n=neu('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=5; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.72; L.new(tc.outputs['Object'],n.inputs['Vector'])
    ga=neu('ShaderNodeGamma'); ga.inputs[1].default_value=2.2; L.new(f.outputs['Color'],ga.inputs[0]); r=neu('ShaderNodeMapRange'); r.inputs[1].default_value=.3; r.inputs[2].default_value=.7; r.inputs[3].default_value=1-fleck*1.4; r.inputs[4].default_value=1+fleck; L.new(n.outputs[0],r.inputs[0])
    x=neu('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.clamp_result=False; x.inputs[0].default_value=1; L.new(ga.outputs[0],x.inputs[6]); L.new(r.outputs[0],x.inputs[7])
    g=neu('ShaderNodeMix'); g.data_type='RGBA'; L.new(s.outputs['Fac'],g.inputs[0]); L.new(x.outputs[2],g.inputs[6]); L.new(t.outputs[0],g.inputs[7]); y=neu('ShaderNodeMix'); y.data_type='RGBA'; y.blend_type='MULTIPLY'; y.inputs[0].default_value=1; L.new(g.outputs[2],y.inputs[6]); y.inputs[7].default_value=(*ton,1); L.new(y.outputs[2],p.inputs['Base Color'])
    bw=neu('ShaderNodeRGBToBW'); L.new(g.outputs[2],bw.inputs[0]); w=neu('ShaderNodeMath'); w.operation='POWER'; w.inputs[1].default_value=.5; L.new(bw.outputs[0],w.inputs[0]); b=neu('ShaderNodeBump'); b.inputs['Strength'].default_value=relief; b.inputs['Distance'].default_value=.05; L.new(w.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); p.inputs['Roughness'].default_value=rau; p.inputs['Metallic'].default_value=metall; p.inputs['Specular IOR Level'].default_value=.35
    if os.path.exists(datei.replace('_farbe.jpg','_glut.png')):   # glühende Risse, Anteil in Blau der Lage `l`
        h=neu('ShaderNodeTexImage'); h.image=bild(datei.replace('_farbe.jpg','_glut.png')); h.image.colorspace_settings.name='Non-Color'; L.new(uv.outputs[0],h.inputs[0]); e=neu('ShaderNodeMath'); e.operation='MULTIPLY'; L.new(h.outputs[0],e.inputs[0]); L.new(s.outputs['Fac'],e.inputs[1]); v=neu('ShaderNodeMath'); v.operation='MULTIPLY'; v.inputs[1].default_value=2.6; L.new(e.outputs[0],v.inputs[0]); L.new(v.outputs[0],p.inputs['Emission Strength']); p.inputs['Emission Color'].default_value=(1.,.26,.035,1)
    if os.path.exists(datei.replace('_farbe.jpg','_tinte.png')):   # flache Tusche: Ihre Flächen schauen alle zur Kamera, so bleibt sie eine Zeichnung, egal wie der Körper darunter gebogen ist
        h=neu('ShaderNodeTexImage'); h.image=bild(datei.replace('_farbe.jpg','_tinte.png')); h.image.colorspace_settings.name='Non-Color'; L.new(uv.outputs[0],h.inputs[0]); e=neu('ShaderNodeMath'); e.operation='MULTIPLY'; L.new(h.outputs[0],e.inputs[0]); L.new(s.outputs['Fac'],e.inputs[1]); v=neu('ShaderNodeMath'); v.operation='MULTIPLY'; v.inputs[1].default_value=.82; L.new(e.outputs[0],v.inputs[0])
        k=neu('ShaderNodeNewGeometry'); x=neu('ShaderNodeMix'); x.data_type='VECTOR'; L.new(v.outputs[0],x.inputs[0]); L.new(b.outputs[0],x.inputs[4]); L.new(k.outputs['Incoming'],x.inputs[5]); L.new(x.outputs[1],p.inputs['Normal'])
        z=neu('ShaderNodeMapRange'); z.inputs[3].default_value=.35; z.inputs[4].default_value=0; L.new(v.outputs[0],z.inputs[0]); L.new(z.outputs[0],p.inputs['Specular IOR Level'])
    return m
