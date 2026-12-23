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
    vl.material_override=None; render(f'hd/{name}_a.png',w,h,12 if tr else 10,tr); vl.material_override=nm; s.view_settings.view_transform='Raw'; render(f'hd/{name}_n.png',w,h,8,tr); s.view_settings.view_transform='Standard'; vl.material_override=grey; render(f'hd/{name}_l.png',w,h,spp,tr); vl.material_override=None
if which=='env':
    R=random.Random(11)
    plate([(-40,-40),(40,-40),(40,40),(-40,40)],.02,mat('#2f6152'),None,(0,0,-.05),(-90,0,0))
    def blob(cx,cy,rx,ry,col,z,n=60,j=.05): plate([(cx+rx*(1+R.uniform(-j,j))*math.cos(2*math.pi*i/n),cy+ry*(1+R.uniform(-j,j))*math.sin(2*math.pi*i/n)) for i in range(n)],.01,mat(col),None,(0,0,z),(-90,0,0),bev=0)
    blob(0,-.4,12.5,5.0,'#3c7359',-.03); blob(0,-.5,11.3,4.1,'#6a5f6e',-.02); blob(0,-.55,10.4,3.3,'#7b6d78',-.01)
    for i in range(60):
        a=R.uniform(0,6.28);r=R.uniform(.86,1.0); sph((10.8*r*math.cos(a),-.5+3.8*r*math.sin(a),-.02),(R.uniform(.12,.3),R.uniform(.1,.22),.1),mat(R.choice(['#8f8394','#5a5162'])),seg=10)
    for i in range(420):
        x=R.uniform(-18,18);y=R.uniform(-9,12)
        if (x/12.2)**2+((y+.5)/4.8)**2<1: continue
        for k in(-.1,.02,.12): lathe([(.05,0),(0,R.uniform(.25,.5))],mat(R.choice(['#46876a','#3a7560','#58996f'])),None,(x+k,y,-.03),(0,k*160,0),seg=4)
    for i in range(26):
        x=R.uniform(-17,17);y=R.choice([R.uniform(5,8),R.uniform(-9,-6)]); sph((x,y,.22),.09,mat(R.choice(['#e8c86a','#d88aa8','#cfe0ea'])),seg=8)
    c=['#2b6a66','#24595c','#347a6c','#1f4d55']
    for row,(y0,n,hh) in enumerate(((13.5,17,5.2),(11,16,4.8),(8.6,14,4.2))):
        for i in range(n):
            x=-18+36*(i+.5*(row%2))/(n-1)+R.uniform(-.6,.6)
            if row==2 and abs(x)<7.5: continue
            fir((x,y0+R.uniform(-.5,.5),0),hh*R.uniform(.85,1.15),c[(i+row)%4],3)
    for x,y in((-14.2,3.6),(-13.6,-5.6),(-12,-7.6),(13.9,3.4),(13.4,-5.4),(11.8,-7.4),(-14.4,-2),(14.4,-1.4)): fir((x,y,0),R.uniform(3.6,4.6),R.choice(c),3)
    # Karren mit Plane, Lagerfeuer
    q=fig((-10.9,5.2,0),0,1.15); tube([(-1.3,0,.75),(1.3,0,.75)],.35,mat('#8a5a34'),q)
    lathe([(1.0,-1.25),(1.05,0),(1.0,1.25)],mat('#e0cfa0'),q,(0,0,1.35),(0,90,0)); 
    for x in(-.8,.8): lathe([(.5,-.07),(.5,.07)],mat('#5a3820'),q,(x,-.95,.5),(90,0,0)); lathe([(.14,-.12),(.14,.12)],mat('#c08a4a'),q,(x,-.98,.5),(90,0,0))
    for a in range(5): t=a*1.26; tube([(-10.2+.45*math.cos(t),2.6+.45*math.sin(t),.05),(-10.2,2.6,.3)],.1,mat('#6a4428'))
    for a in range(9): t=a*.7; sph((-10.2+.7*math.cos(t),2.6+.7*math.sin(t),.05),.16,mat('#8f8394'),seg=8)
    gnarl((12.2,5.0,0),4.0,-1,'#4a3f58'); 
    for x,y,r in((8.3,5.6,8),(9.6,6.1,-6),(6.9,6.2,4)): plate([(-.35,0),(.35,0),(.35,.8),(.22,1.05),(0,1.15),(-.22,1.05),(-.35,.8)],.2,mat('#7f86a0'),None,(x,y,0),(0,r,0))
    for x,y,k in((-3.6,-5.8,1.1),(-2.9,-6.1,.7),(4.6,-5.9,1.0),(3.2,6.1,1.0),(-5.4,6.2,1.1)): shroom((x,y,0),k,False,'#d0506a')
    cam(1920,0,1.3); two('env',1920,1080,24,False)
elif which!='none':
    def clear():
        for o in list(bpy.data.objects):
            if o!=key and o.type!='CAMERA': bpy.data.objects.remove(o,do_unlink=True)
    W,H=468,488; cam(H,0,1.45-40/PPU/math.cos(EL))   # Anker: Fusspunkt
    M=-38
    I=((.5,-.62,.66),(.6,.3,.72),(.55,-.66,.55),(-.95,-.75,2.25),0,1)
    WI=((-.25,-.55,1.75),(.0,.35,1.85),(-.1,-.2,1.8),(-1.5,-.35,2.6),-13,.9)
    AI=((.35,-.45,2.0),(.45,.3,2.05),(.3,-.1,1.9),(-.75,-.25,3.55),-6,1.05)
    S1=((.75,-.4,1.8),(.75,.25,1.8),(.6,-.1,1.75),(2.0,-.3,3.0),6,1.02)
    S2=((.95,-.4,1.35),(.9,.25,1.35),(.7,-.1,1.35),(2.65,-.35,1.0),16,.97)
    S3=((.8,-.4,.85),(.75,.25,.85),(.6,-.1,1.0),(1.95,-.35,-.25),20,.93)
    def lp(A,B,q):
        r=[tuple(x+(y-x)*q for x,y in zip(a,b)) if isinstance(a,tuple) else a+(b-a)*q for a,b in zip(A,B)]
        a,b=Vector(r[2]),Vector(r[3]); r[3]=tuple(a+(b-a).normalized()*2.02); return r
    seqs=[('w',I,WI,5),('a',WI,AI,4),('s',AI,S1,2),('t',S1,S2,3),('u',S2,S3,3),('r',S3,I,6)]
    jobs=[('main_i',lambda r=lp(I,I,0):main((0,0,0),M,1.0,tuple(r[:4])),dict(sq=1,tilt=0))]
    for n_,A,B,c in seqs:
        for q in range(1,c+1):
            r=lp(A,B,(q/c)); jobs.append((f'main_{n_}{q}',lambda r=r:main((0,0,0),M,1.0,tuple(r[:4])),dict(sq=r[5],tilt=r[4])))
    def pr(up):
        p,u=priestess((0,0,0),-34,.98); u.location.z+=.12+.33*up;u.location.x+=-.2+.35*up;u.rotation_euler=(0,math.radians(-34+58*up),0); return p
    for q in range(6): jobs.append((f'priest_{q}',lambda q=q:pr((lambda v:v*v*(3-2*v))(q/5)),{}))
    jobs+=[('wolf',lambda:wolf((0,0,0),-20,.86),{}),('leech',lambda:leech((0,0,0),-28,.86),{}),('scare',lambda:scarecrow((0,0,0),206,.86),{}),('toad',lambda:toad((0,0,0),208,.95),{})]
    for v in(0,1,2): jobs.append((f'rat{v}',lambda v=v:rat((0,0,0),210,.98,v!=1,v),{}))
    k,n=map(int,which.split('/'))
    for j,(name,f,o) in enumerate(jobs):
        if j%n!=k: continue
        if __import__('os').path.exists(f'hd/{name}_l.png'): continue
        clear(); p=f(); root=bpy.data.objects.new('r',None); bpy.context.collection.objects.link(root); p.parent=root
        sq=o.get('sq',1); root.scale=(1/sq**.5,1/sq**.5,sq); root.rotation_euler=(0,math.radians(o.get('tilt',0)),0)
        two(name,W,H,20)
json.dump(sorted(lib.PAL),open(f'hd/pal_{which.replace("/","_")}.json','w'))
