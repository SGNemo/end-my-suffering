"""Galgenrabe (Foto des Auftraggebers): Rabe so groß wie ein Hund, ein Flügel ist Tuschezeichnung, am Fuß hängt noch der Strick. Hüpft flatternd heran, bäumt sich mit beiden Flügeln auf und hackt zu."""
from fotofigur import *
RAHMEN=(460,320,85)
IK={'bein.L':(2,'fuss.L'),'bein.R':(2,'fuss.R')}
def baue():
    global A,FL
    A,o,K=figur('galgenrabe',1.45,IK,relief=.6,fleck=.4); FL=offene_fluegel(A,'galgenrabe',1046,.0031,(('nah','L',(352,318),(-.42,-.02,1.10)),('fern','R',(290,290),(-.74,.22,1.06)))); A.o.rotation_euler=(0,0,math.radians(-70)); A.o.location=(.15,0,0); return A
# Die offenen Flügel sind die Zeichnung aus dem Posenblatt (`fluegel.py`) auf zwei gewölbten Flächen. Angelegt gilt der Flügel des Körpers, beim Öffnen (`offen` 0 bis 1) schrumpft er in die Schulter und der offene wächst heraus.
RE,HO,AU=(.342,.94,0),(0,0,1),(.94,-.342,0)   # rechts, oben und zur Kamera hin, in Achsen der Figur
def offene_fluegel(A,name,mass,mm,teile):   # auch für die Hofgans
    FL=[]
    for nm,seite,(wx,wy),ort in teile:
        p=S+f'form/{name}_{nm}.png'; im=bild(p); W,HH=im.size; k=mass/W; n,m_=24,14; R,O,C=(V3(q) for q in (RE,HO,AU)); V=[]; UV=[]
        for j in range(m_+1):
            for i in range(n+1):
                x,y=(i/n*W*k-wx)*mm,(wy-j/m_*HH*k)*mm; r=math.hypot(x,y); V.append(tuple(R*x+O*y-C*(.09*r*r*(1 if seite=='L' else -1)))); UV.append((i/n,1-j/m_))
        o=netz('fluegel_'+nm,V,[(j*(n+1)+i,(j+1)*(n+1)+i,(j+1)*(n+1)+i+1,j*(n+1)+i+1) for j in range(m_) for i in range(n)]); me=o.data; u=me.uv_layers.new(name='UV')
        for l in me.loops: u.data[l.index].uv=UV[l.vertex_index]
        m=bpy.data.materials.new('fluegel_'+nm); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']; t=N.new('ShaderNodeTexImage'); t.image=im; t.interpolation='Cubic'; t.extension='CLIP'; L.new(t.outputs[0],b.inputs['Base Color']); L.new(t.outputs[1],b.inputs['Alpha']); b.inputs['Roughness'].default_value=.8; b.inputs['Specular IOR Level'].default_value=.3
        me.materials.clear(); me.materials.append(m); e=bpy.data.objects.new('gelenk_'+nm,None); bpy.context.scene.collection.objects.link(e); o.parent=e; o.rotation_mode='QUATERNION'; e.location=V3(ort); A.haenge(e,'brust'); FL.append((o,seite))
    return FL
def stelle(H,f):
    H=dict(H); o,w=(tuple(H.pop('offen',(0,0,0)))+(0,0))[:2]; o=max(0,min(1,o))
    for k in ('fl1.L','fl2.L','fl1.R','fl2.R'): H[k]=tuple(v*(1-o) for v in H.get(k,(0,0,0))[:3])
    A.stelle(H,f)
    for s in 'LR': b=A.o.pose.bones['fl1.'+s]; b.scale=(1-.72*o,)*3; b.keyframe_insert('scale',frame=f)
    schlage(FL,o,w,f)
def schlage(FL,o,w,f):
    for g,s in FL:   # w 1: hoch wie auf dem Blatt, 0 und darunter: nach hinten unten geschlagen, nie ganz von der Kante zu sehen
        z=1 if s=='L' else -1; q=Matrix.Rotation(math.radians(-24*(1-o)+z*14-34*(1-w)),3,V3(AU))@Matrix.Rotation(math.radians(z*(14+38*(1-w))),3,V3(RE)); g.rotation_quaternion=q.to_quaternion(); g.scale=(max(.001,o),)*3; g.keyframe_insert('rotation_quaternion',frame=f); g.keyframe_insert('scale',frame=f)
Z={'becken':(0,0,0,0,0,-.03),'fl1.L':(0,0,0),**fuesse()}
def fluegel(w,spreiz=1.,offen=0.):   # w: 0 angelegt, 1 hoch über dem Rücken, unter 0 nach unten geschlagen. Der gezeichnete Flügel hängt schräg am Körper, er hebt sich um zwei Achsen
    l=(54,-54,0) if w>0 else (10,-10,0); return {'offen':(offen,w,0),'fl1.L':tuple(v*w for v in l),'fl2.L':(20*w,-16*w,0),'fl1.R':(-66*w,0,18*spreiz*max(0,w)),'fl2.R':(-30*w,0,0)}
def in_der_luft(h,y=0.): return {'becken':(0,0,0,0,y,h),'z_fuss.L':(34*min(1,h*4),0,0,0,y+.10*min(1,h*4),h*.94),'z_fuss.R':(34*min(1,h*4),0,0,0,y+.06*min(1,h*4),h*.90)}
def gang(u,f):   # ein flatternder Hüpfer je Runde
    p=math.sin(math.pi*max(0,min(1,(u-.18)/.64))); k=weich(u/.18)*(1-weich((u-.18)/.14))+.7*weich((u-.78)/.10)*(1-weich((u-.90)/.10)); w=.75*math.sin(2*math.pi*(u*2-.12))*max(p,.0)+.12*k
    stelle(H_(Z,in_der_luft(.34*p),fluegel(w,offen=weich(p/.35)),{'becken':(8*k-7*p,0,0,0,0,-.10*k),'brust':(-3*p,0,0),'hals':(5*p-4*k,0,0),'kopf':(6*k,0,0),'schwanz':(-10*w,0,0)}),f)
def haltung(z,u,f):
    if z=='r':   # Rabenkopf: ruckt von Blick zu Blick, dazwischen steht er; einmal lüftet er die Flügel
        a=welle(u,2); ruck=lambda P:[sum((b-c)*weich((u-t)/.035) for t,b,c in zip((.12,.34,.52,.80),P,(P[-1],)+P[:-1]))+P[-1]][0]; k=weich((u-.56)/.07)-weich((u-.70)/.08)
        H=H_(Z,fluegel(.16*k+.012*a),{'becken':(.8*a+2*k,1*welle(u),0,0,0,-.008*a),'brust':(-1*a,0,0),'hals':(ruck((-4,6,-8,0)),0,ruck((10,-6,4,0))),'kopf':(ruck((6,-4,8,0)),ruck((14,-10,6,0)),ruck((16,-12,8,0))),'schwanz':(3*a-8*k,0,4*welle(u))})
    elif z=='a':
        hopp=lambda h,w,x,y=0.,**k: H_(Z,in_der_luft(h,y),fluegel(w,offen=min(1,h/.12)),{'becken':(x,0,0),**k})
        hol=hopp(.34,1.05,-26,.04,brust=(-8,0,0),hals=(-20,0,0),kopf=(-10,0,0),schwanz=(16,0,0))
        hack=hopp(.10,-.10,24,-.20,brust=(12,0,0),hals=(26,0,0),kopf=(12,0,0),schwanz=(-14,0,0))
        H=lage(u,[(0,Z),(.07,hopp(0,.1,8)),(.16,hopp(.26,.7,-6)),(.25,hopp(.22,-.35,4)),(.33,hopp(.28,.6,-12)),(.45,hol),(.6,hack),(.67,H_(hack,{'hals':(-22,0,6),'kopf':(-8,8,6)})),(.74,H_(hack,{'hals':(-4,0,-5),'kopf':(0,-8,-6)})),(.86,hopp(.12,.55,-8)),(1,Z)])
    elif z=='t':
        H=lage(u,[(0,H_(Z,in_der_luft(.14,.10),fluegel(.95,offen=1),{'becken':(-20,-8,8),'hals':(-20,0,10),'kopf':(-16,14,12),'schwanz':(14,0,0)})),(.4,H_(Z,fluegel(-.12),{'becken':(8,0,0,0,.03,-.07),'hals':(8,0,-4),'kopf':(6,-6,0)})),(1,Z)])
    else:   # ein letzter Flügelschlag, dann liegt er mit offenem Flügel da
        lieg=H_(Z,{'becken':(12,-8,8,.02,-.06,-.48),'brust':(8,0,0),'hals':(24,0,-10),'kopf':(6,-14,-8),'schwanz':(-14,0,0),'fl1.L':(6,-4,0),'fl1.R':(-8,0,0),'z_fuss.L':(40,0,0,0,.22,.02),'z_fuss.R':(46,0,0,0,.26,.02)})
        H=lage(u,[(0,H_(Z,in_der_luft(.10),fluegel(.8,offen=1),{'becken':(-16,0,0),'hals':(-14,0,8)})),(.22,H_(Z,in_der_luft(.16),fluegel(1.,offen=1),{'becken':(-24,-16,0),'kopf':(-16,0,0)})),(.5,lieg),(.62,H_(lieg,{'fl1.L':(16,-14,0),'fl1.R':(-16,0,0),'becken':(0,3,0,0,0,.03)})),(.76,lieg),(1,lieg)])
    stelle(H,f)
