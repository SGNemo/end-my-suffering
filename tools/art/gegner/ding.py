"""Was die Gegner aus Akt 2 in Händen halten: Gegenstände aus `dinge_frei.py` als flache, leicht gewölbte Karten (sie sind gezeichnet, also dürfen sie flach sein), dazu zwei Hände, die ihnen über Zielpunkte folgen."""
from fotofigur import *
import cv2
HAENDE={'elle.R':(2,'hand.R'),'elle.L':(2,'hand.L')}
def karte(name,breit,tinte=True,dick=.02,n=70,papier=.42,rau=.8,metall=0.,ton=(1,1,1),glut=None):
    """Bild form/ding_<name>.png als Netz: x nach rechts, z nach oben, Mitte 0, Blick nach -y. breit: Meter. Gezeichnetes bleibt flach (Flächen zur Kamera) und sein Weiß gedämpft. glut: (r,g,b,Stärke), leuchtet, wo ding_<name>_glut.png hell ist."""
    p=S+f'form/ding_{name}.png'; im=bild(p); W,H=im.size; h=breit*H/W; m=max(4,round(n*H/W)); a=(cv2.imread(p,-1)[...,3]>90).astype('u1'); d=cv2.distanceTransform(cv2.copyMakeBorder(a,1,1,1,1,cv2.BORDER_CONSTANT),cv2.DIST_L2,5)[1:-1,1:-1]*breit/W; V=[]; UV=[]; F=[]; T=[]
    for j in range(m+1):
        for i in range(n+1): V.append(((i/n-.5)*breit,(.5-j/m)*h)); UV.append((i/n,1-j/m)); T.append(math.sqrt(max(0,min(1,d[min(H-1,int(j/m*H)),min(W-1,int(i/n*W))]/(2*dick))))*dick)
    N=len(V); P=[(x,-t-.001,z) for (x,z),t in zip(V,T)]+[(x,t+.001,z) for (x,z),t in zip(V,T)]; q=lambda i,j:j*(n+1)+i
    for j in range(m):
        for i in range(n):
            if a[int(j/m*H):int((j+1)/m*H)+1,int(i/n*W):int((i+1)/n*W)+1].any(): f=(q(i,j),q(i,j+1),q(i+1,j+1),q(i+1,j)); F+= [f,tuple(N+k for k in f[::-1])]
    o=netz('ding_'+name,P,F); me=o.data; u=me.uv_layers.new(name='UV')
    for l in me.loops: u.data[l.index].uv=UV[l.vertex_index%N]
    m_=bpy.data.materials.new('ding_'+name); m_.use_nodes=True; K=m_.node_tree.nodes; L=m_.node_tree.links; b=K['Principled BSDF']; t=K.new('ShaderNodeTexImage'); t.image=im; t.interpolation='Cubic'; t.extension='CLIP'; g=K.new('ShaderNodeMix'); g.data_type='RGBA'; g.blend_type='MULTIPLY'; g.inputs[0].default_value=1; L.new(t.outputs[0],g.inputs[6]); g.inputs[7].default_value=(papier,)*3+(1,) if tinte else (*ton,1); L.new(g.outputs[2],b.inputs['Base Color']); L.new(t.outputs[1],b.inputs['Alpha']); b.inputs['Roughness'].default_value=rau; b.inputs['Metallic'].default_value=metall; b.inputs['Specular IOR Level'].default_value=0 if tinte else .4
    if glut: h_=K.new('ShaderNodeTexImage'); h_.image=bild(S+f'form/ding_{name}_glut.png'); h_.image.colorspace_settings.name='Non-Color'; e=K.new('ShaderNodeMath'); e.operation='MULTIPLY'; e.inputs[1].default_value=glut[3]; L.new(h_.outputs[0],e.inputs[0]); L.new(e.outputs[0],b.inputs['Emission Strength']); b.inputs['Emission Color'].default_value=(*glut[:3],1)
    if tinte: k=K.new('ShaderNodeNewGeometry'); L.new(k.outputs['Incoming'],b.inputs['Normal'])
    me.materials.clear(); me.materials.append(m_); return o
class Ding:
    """Ein Gegenstand, der frei geführt wird. Lage `(x,y,z, winkel, gier, nick)` in Achsen der Kamera (x im Bild nach rechts, y weg vom Betrachter, z nach oben, 0 unter dem Becken); der Ort geht mit der Brust mit. winkel dreht im Bild (Grad, plus = gegen den Uhrzeiger), gier 180 zeigt die Rückseite, nick kippt aus dem Bild.
    `<name>.frei` 0 bis 1: Ort steht fest im Raum statt mit der Brust zu gehen. griff: {'R': (x,z), 'L': (x,z)} auf der Karte, dort fassen die Hände zu, vor: so weit liegen die Hände hinter der Karte (Krug und Becher bringen gezeichnete Finger mit), solange `griff.R`, `griff.L` in der Haltung über 0 stehen (zweite und dritte Zahl verschieben den Griff)."""
    def __init__(s,A,o,griff={},an='brust',name='ding',hand=.09,vor=0.):
        s.A,s.o,s.g,s.an,s.k,s.hand,s.vor=A,o,griff,an,name,hand,vor; o.parent=A.o; o.rotation_mode='QUATERNION'; s.q=None
        for h in 'RL':   # Hände folgen dem Unterarm statt dem Ziel
            for c in A.o.pose.bones['hand.'+h].constraints:
                if c.type=='COPY_ROTATION': c.mute=True
    def stelle(s,H,f):
        """Nach `A.stelle` aufrufen: liest die fertige Haltung, legt den Gegenstand hin und zieht die Hände nach."""
        bpy.context.scene.frame_set(f); po=s.A.o.pose.bones; b=po[s.an]; h=(tuple(H.get(s.k,()))+(0,)*6)[:6]; D=Matrix.Rotation(-s.A.o.rotation_euler.z,3,'Z'); O=D@V3(h[:3])+(b.tail-b.bone.tail_local)*(1-max(0,min(1,H.get(s.k+'.frei',(0,))[0])))
        R=D@Matrix.Rotation(math.radians(h[4]),3,'Z')@Matrix.Rotation(math.radians(h[5]),3,'X')@Matrix.Rotation(math.radians(-h[3]),3,'Y'); q=R.to_quaternion()
        if s.q and s.q.dot(q)<0: q.negate()
        s.q=q.copy(); s.R,s.O,s.D=R,O,D; s.o.location=O; s.o.rotation_quaternion=q; s.o.keyframe_insert('location',frame=f); s.o.keyframe_insert('rotation_quaternion',frame=f)
        for k,(x,z) in s.g.items():
            v=(tuple(H.get('griff.'+k,(0,)))+(0,0))[:3]; w=max(0,min(1,v[0])); x+=v[1]; z+=v[2]; c=po['elle.'+k].constraints['ik']; c.influence=w; c.keyframe_insert('influence',frame=f)
            if w<=0: continue
            Z=O+R@V3((x,s.vor,z)); Z=Z-(Z-po['arm.'+k].head).normalized()*s.hand; b=po['z_hand.'+k]; b.location=s.A.B[b.name].inverted()@(Z-b.bone.head_local); b.keyframe_insert('location',frame=f)
BEINE={'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R')}
def frei(H): return {'ik:elle.R':0,'ik:elle.L':0,**H}   # Arme gehorchen den Winkeln, bis `Ding.stelle` zugreift
def lebt(u,k=1.):
    """Ruhe eines Lebenden: Das Gewicht wandert von einem Bein aufs andere, Hüfte und Schultern gegeneinander, der Atem hebt die Brust. Liegt über der eigenen Ruhe jeder Figur."""
    s=welle(u); a=welle(u,2); return H_({'becken':(.6*a*k,2.0*s*k,1.6*s*k,.045*s*k,0,-.016*abs(s)*k-.008*a*k),'bauch':(-1*a*k,-1.2*welle(u,1,-.05)*k,0),'brust':(-2*welle(u,2,-.05)*k,-1.8*welle(u,1,-.08)*k,1.8*welle(u,1,-.12)*k),'hals':(1.2*welle(u,2,-.12)*k,1*welle(u,1,-.16)*k,0),'kopf':(1.4*welle(u,2,-.16)*k,1.6*welle(u,1,-.2)*k,-1.4*s*k),'schulter.L':(0,-2*welle(u,2,-.1)*k,0),'schulter.R':(0,2*welle(u,2,-.1)*k,0)})
class AnHand(Ding):
    """Ein Gegenstand, den eine Hand führt: Er folgt dem Arm, die Haltung sagt nur, wohin er zeigt: `<name>`: (winkel, gier, nick, dx, dy, dz) in Achsen der Kamera. `<name>.liegt`: (x, y, z, anteil) legt ihn an einen festen Ort (fallen gelassen). mit: Der Winkel zählt ab der Richtung der Finger, 0 heißt, das Unterteil der Karte setzt sie fort. teil: Stelle an der Hand, 0 Handgelenk bis 1 Fingerspitzen."""
    def __init__(s,A,o,h,griff,name,teil=.55,vor=0.,mit=False): Ding.__init__(s,A,o,{},name=name,vor=vor); s.h,s.p,s.teil,s.mit=h,griff,teil,mit
    def stelle(s,H,f):
        bpy.context.scene.frame_set(f); b=s.A.o.pose.bones['hand.'+s.h]; w=(tuple(H.get(s.k,()))+(0,)*6)[:6]; l=(tuple(H.get(s.k+'.liegt',()))+(0,)*4)[:4]; D=Matrix.Rotation(-s.A.o.rotation_euler.z,3,'Z')
        d=D.inverted()@(b.tail-b.head); e=math.degrees(math.atan2(d.z,d.x))+90 if s.mit else 0
        R=D@Matrix.Rotation(math.radians(w[1]),3,'Z')@Matrix.Rotation(math.radians(w[2]),3,'X')@Matrix.Rotation(math.radians(-w[0]-e),3,'Y'); q=R.to_quaternion(); q=-q if s.q and s.q.dot(q)<0 else q; s.q=q.copy()
        O=b.head+(b.tail-b.head)*s.teil+D@V3(w[3:])-R@V3((s.p[0],s.vor,s.p[1])); O=O+(D@V3(l[:3])-O)*max(0,min(1,l[3])); s.R,s.O,s.D=R,O,D; s.o.location=O; s.o.rotation_quaternion=q; s.o.keyframe_insert('location',frame=f); s.o.keyframe_insert('rotation_quaternion',frame=f)
class Fahne:
    """Tuch, das mit seiner Oberkante an einem `Ding` hängt: Die Kante folgt dem Ding, das Tuch fällt immer nach unten und schwingt nach (`<ding>.weht`)."""
    def __init__(s,d,o,x,z=0.): s.d,s.o,s.x,s.z=d,o,x,z; o.parent=d.A.o; o.rotation_mode='QUATERNION'; P=[v.co.copy() for v in o.data.vertices]; h=max(p.z for p in P); s.K=[]; o.shape_key_add(name='B',from_mix=False)
    def keys(s):
        o=s.o; P=[v.co.copy() for v in o.data.vertices]; h=max(p.z for p in P); l=h-min(p.z for p in P)
        for n,g in (('schraeg',lambda p:V3((p.x,p.y,p.z-h+p.x))),('weht',lambda p:V3((p.x+.5*((h-p.z)/l)**1.6*l,p.y,p.z-h+.12*((h-p.z)/l)**2*l)))):
            k=o.shape_key_add(name=n,from_mix=False); k.slider_min=-2; k.slider_max=2
            for v,p in zip(k.data,P): v.co=g(p)
        for v,p in zip(o.data.shape_keys.key_blocks['B'].data,P): v.co=V3((p.x,p.y,p.z-h))
        for v,p in zip(o.data.vertices,P): v.co=V3((p.x,p.y,p.z-h))
        return s
    def stelle(s,H,f):
        d=s.d; w=math.radians((tuple(H.get(d.k,()))+(0,)*6)[3]); c,z=math.cos(w),math.sin(w); s.o.location=d.O+d.R@V3((s.x,-.01,s.z)); s.o.rotation_quaternion=d.D.to_quaternion(); c=c if abs(c)>.1 else math.copysign(.1,c); s.o.scale=(c,1,min(1,.15+abs(c)*1.2)); k=s.o.data.shape_keys.key_blocks; k['schraeg'].value=z; k['weht'].value=H.get(d.k+'.weht',(0,))[0]/c*min(1,abs(c)*2)
        s.o.keyframe_insert('location',frame=f); s.o.keyframe_insert('rotation_quaternion',frame=f); s.o.keyframe_insert('scale',frame=f); [k[n].keyframe_insert('value',frame=f) for n in ('schraeg','weht')]
