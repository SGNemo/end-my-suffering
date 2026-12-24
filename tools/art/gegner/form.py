"""Weiche Körper aus Formeln: Abstandsfeld (Kugeln, Kapseln) wird zu einem glatten Netz."""
from leute import *
def kugel(p,m,r): m,r=np.array(m),np.array(r) if hasattr(r,'__len__') else np.full(3,float(r)); q=(p-m)/r; l=np.linalg.norm(q,axis=-1); return (l-1)*r.min()
def kapsel(p,a,b,r0,r1=None):
    a,b=np.array(a,float),np.array(b,float); r1=r0 if r1 is None else r1; d=b-a; t=np.clip(((p-a)@d)/(d@d),0,1); return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(r0+(r1-r0)*t)
def eins(k,*D):
    """Weiche Vereinigung."""
    o=D[0]
    for d in D[1:]: h=np.clip(.5+.5*(d-o)/k,0,1); o=d*(1-h)+o*h-k*h*(1-h)
    return o
def koerper(name,f,lo,hi,zelle,m):
    from skimage import measure
    lo,hi=np.array(lo,float),np.array(hi,float); g=[np.arange(a,b+zelle,zelle) for a,b in zip(lo,hi)]; p=np.stack(np.meshgrid(*g,indexing='ij'),-1); V,F,_,_=measure.marching_cubes(f(p),0,spacing=(zelle,)*3); return netz(name,(V+lo).tolist(),[tuple(int(i) for i in q[::-1]) for q in F],m)
def stoff_teig(name,a,b,rau=.8,korn=14,beule=.6,sss=.02,weite=.05):
    """Gebackenes: zwei Farben in Flecken, Poren."""
    m=glatt(name,a,rau,sss=sss,radius=(1,.5,.25)); N=m.node_tree.nodes; L=m.node_tree.links; p=N['Principled BSDF']; t=N.new('ShaderNodeTexCoord'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=3; n.inputs['Detail'].default_value=8; n.inputs['Roughness'].default_value=.65; L.new(t.outputs['Object'],n.inputs[0]); r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.36; e[0].color=(*a,1); e[1].position=.66; e[1].color=(*b,1); L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],p.inputs['Base Color'])
    f=N.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value=korn; f.inputs['Detail'].default_value=9; f.inputs['Roughness'].default_value=.75; L.new(t.outputs['Object'],f.inputs[0]); q=N.new('ShaderNodeBump'); q.inputs['Strength'].default_value=beule; q.inputs['Distance'].default_value=weite; L.new(f.outputs[0],q.inputs['Height']); L.new(q.outputs[0],p.inputs['Normal']); return m
def gestreift(name,a,b,anzahl=5,schraeg=3.):
    """Zuckerstange: Streifen laufen schräg um die Z-Achse."""
    m=glatt(name,a,.16,sss=.03,mantel=.8); N=m.node_tree.nodes; L=m.node_tree.links; t=N.new('ShaderNodeTexCoord'); s=N.new('ShaderNodeSeparateXYZ'); L.new(t.outputs['Object'],s.inputs[0]); w=N.new('ShaderNodeMath'); w.operation='ARCTAN2'; L.new(s.outputs[1],w.inputs[0]); L.new(s.outputs[0],w.inputs[1]); z=N.new('ShaderNodeMath'); z.operation='MULTIPLY_ADD'; z.inputs[1].default_value=anzahl*6.283; L.new(s.outputs[2],z.inputs[0]); L.new(w.outputs[0],z.inputs[2]); c=N.new('ShaderNodeMath'); c.operation='SINE'; L.new(z.outputs[0],c.inputs[0]); r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.46; e[0].color=(*a,1); e[1].position=.54; e[1].color=(*b,1); k=N.new('ShaderNodeMapRange'); k.inputs[1].default_value=-1; L.new(c.outputs[0],k.inputs[0]); L.new(k.outputs[0],r.inputs[0]); L.new(r.outputs[0],N['Principled BSDF'].inputs['Base Color']); return m
