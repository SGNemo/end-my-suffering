# rendert den Helden: python3 held.py k/n [frames] -> hr/{f}_{A,L,R,T}.png
import bpy,sys,os
from pose import *
from cloth import NU,NV
from mathutils import Vector
CP=np.load('hero/cape.npz')
STY=os.environ['STY'];AN_=STY=='anime';OUT=f'hq_{STY}';os.makedirs(OUT,exist_ok=True)
which=sys.argv[1];k,n=map(int,which.split('/'))
FR=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else list(range(30,38,2))+list(range(38,58))+list(range(58,135,2))+list(range(180,240,6))
FR=[f for f in FR if not os.path.exists(f'{OUT}/{f}_N.png') or len(sys.argv)>2][k::n]
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;R_=np.random.default_rng(4)

from mathutils import Color
def hx(h):return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in(0,2,4))
ANI=dict(cape='1fd0c0',lea='22305e',dl='171c34',lin='22305e',tro='e9e6f2',st='c9d6ea',br='f2c14a',edge='ffffff',skin='f6cdb0',beard='f6cdb0',wood='5a4030',eye='ffffff',hair='f2f4ff',hair2='c4cdf0',iris='ffb52e',ink='14101e',white='f4f3fa')
PIX=dict(cape='7a45d8',lea='d08a34',dl='3a2c4e',lin='3d62c4',tro='2c3a78',st='c4d4ee',br='ffd24a',edge='ffffff',skin='f4bc90',beard='8a4a24',wood='9a5c30',eye='ffffff')
GLA=dict(cape=['1b2f9c','3a1f9e','1560b8','5a2bb8'],lea=['c9781c','e0a02a','a8541a'],dl=['2b3f6e','3c2c62'],lin=['1c8c88','23b09a','146a7c'],tro=['2a5a9c','2f3f8a'],st=['bfe6f2','8fc7e8','e4f4f6'],br=['ffd45a'],edge=['ffffff'],skin=['ffdcae'],beard=['8a4a20','a86030'],wood=['7a4a22'],eye=['ffffff'])
def mat(name,*a,**k):
    m=bpy.data.materials.new(name);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;N.clear();e=N.new('ShaderNodeEmission');o=N.new('ShaderNodeOutputMaterial');L.new(e.outputs[0],o.inputs[0])
    if STY=='pixel':e.inputs[0].default_value=(*hx(PIX[name]),1);return m
    if STY=='anime':e.inputs[0].default_value=(*hx(ANI[name]),1);return m
    at=N.new('ShaderNodeAttribute');at.attribute_name='rest'
    mp=N.new('ShaderNodeMapping');L.new(at.outputs['Vector'],mp.inputs[0])
    if STY=='glas':
        sc=dict(cape=5,skin=9,st=6.5,edge=5,br=5,wood=2,dl=8).get(name,6.5);v=N.new('ShaderNodeTexVoronoi');v.inputs['Scale'].default_value=sc;L.new(mp.outputs[0],v.inputs['Vector']);w=N.new('ShaderNodeTexVoronoi');w.feature='DISTANCE_TO_EDGE';w.inputs['Scale'].default_value=sc;L.new(mp.outputs[0],w.inputs['Vector'])
        sp=N.new('ShaderNodeSeparateColor');L.new(v.outputs['Color'],sp.inputs[0]);cr=N.new('ShaderNodeValToRGB');cr.color_ramp.interpolation='CONSTANT';P=GLA[name];el=cr.color_ramp.elements;el[0].color=(*hx(P[0]),1);el[0].position=0
        if len(P)==1:el.remove(el[1])
        else:
            el[1].position=1/len(P);el[1].color=(*hx(P[1]),1)
            for i_,c_ in enumerate(P[2:],2):q=el.new(i_/len(P));q.color=(*hx(c_),1)
        L.new(sp.outputs[0],cr.inputs[0]);mr=N.new('ShaderNodeMapRange');t_=.062 if name not in('edge','br','wood') else .0;mr.inputs[1].default_value=t_*.75;mr.inputs[2].default_value=t_*1.05+.001;L.new(w.outputs['Distance'],mr.inputs[0])
        hl=N.new('ShaderNodeMapRange');hl.inputs[3].default_value=.72;hl.inputs[4].default_value=1.35;L.new(sp.outputs[1],hl.inputs[0]);mu=N.new('ShaderNodeMath');mu.operation='MULTIPLY';L.new(mr.outputs[0],mu.inputs[0]);L.new(hl.outputs[0],mu.inputs[1]);L.new(cr.outputs[0],e.inputs[0]);L.new(mu.outputs[0],e.inputs[1]);return m
    # glut
    if name in('edge','eye'):e.inputs[0].default_value=(1,.80,.42,1);return m
    nz_=N.new('ShaderNodeTexNoise');nz_.inputs['Scale'].default_value=5;nz_.inputs['Detail'].default_value=5;L.new(mp.outputs[0],nz_.inputs['Vector']);ad=N.new('ShaderNodeVectorMath');ad.operation='MULTIPLY_ADD';ad.inputs[1].default_value=(.16,.16,.16);L.new(nz_.outputs['Color'],ad.inputs[0]);L.new(mp.outputs[0],ad.inputs[2])
    w=N.new('ShaderNodeTexVoronoi');w.feature='DISTANCE_TO_EDGE';w.inputs['Scale'].default_value=dict(cape=3.6,skin=16,st=5.5,br=14,beard=18,wood=9).get(name,5.5);L.new(ad.outputs[0],w.inputs['Vector'])
    cr=N.new('ShaderNodeValToRGB');el=cr.color_ramp.elements;el[0].position=0;el[0].color=(1,.86,.50,1);el[1].position=.16;el[1].color=(.012,.010,.013,1);q=el.new(.030);q.color=(1,.50,.07,1);q=el.new(.075);q.color=(.28,.055,.008,1)
    if name=='beard' or name=='skin':el[3].color=(.10,.03,.01,1)
    n2=N.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=2.6;L.new(mp.outputs[0],n2.inputs['Vector']);mr=N.new('ShaderNodeMapRange');mr.inputs[1].default_value=.40;mr.inputs[2].default_value=.62;mr.inputs[3].default_value=.13;mr.inputs[4].default_value=-.004;L.new(n2.outputs[0],mr.inputs[0]);aa=N.new('ShaderNodeMath');L.new(w.outputs['Distance'],aa.inputs[0]);L.new(mr.outputs[0],aa.inputs[1]);L.new(aa.outputs[0],cr.inputs[0]);L.new(cr.outputs[0],e.inputs[0]);return m
MCAPE=mat('cape','hessian_230',2.2,(.17,.21,.29),.92,0,1.2,.35);MHOOD=MCAPE
MLEA=mat('lea','brown_leather',3.0,(.34,.27,.25),.5,0,1.2,.8);MDL=mat('dl','fabric_leather_02',3.0,(.16,.14,.14),.55,0,1,.4)
MLIN=mat('lin','rough_linen',4,(.24,.25,.29),.9,0,1.3,.4);MTRO=mat('tro','rough_linen',4,(.13,.13,.16),.9,0,1.3,.3)
MST=mat('st','metal_plate_02',1.5,(1.5,1.6,1.75),.38,.6,.8,.15);MBR=mat('br',None,1,(.75,.50,.22),.35,1);MEDGE=mat('edge',None,1,(.92,.94,1),.16,1)
MSK=mat('skin',None,1,(.55,.33,.24),.5)
MBE=mat('beard',None,1,(.10,.075,.06),.8);MWOOD=mat('wood','brown_leather',5,(.35,.25,.2),.6,0,1,.7);MEYE=mat('eye',None,1,(.8,.82,.85),.2)
OB=[]
if AN_:
    hc=JR['head']+np.array([0,.02,-.03]);hw=W[:,BN.index('head')][:,None];V[:]=V+hw*((V-hc)*np.array([1.20,1.16,1.14]))-hw*(V-hc)
def mk(X,fs,m,W=None,rig=None,smooth=True,sol=0,sub=0,rest=None):
    me=bpy.data.meshes.new('o');me.from_pydata(np.asarray(X).tolist(),[],fs)
    if smooth:me.shade_smooth()
    me.materials.append(m);a=me.attributes.new('rest','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',np.asarray(X if rest is None else rest,np.float32).ravel());o=bpy.data.objects.new('o',me);bpy.context.collection.objects.link(o)
    if sol:q=o.modifiers.new('s','SOLIDIFY');q.thickness=sol;q.offset=1
    if sub:q=o.modifiers.new('u','SUBSURF');q.levels=q.render_levels=sub
    OB.append((o,np.asarray(X,float),W,rig));return o
bf=[F[f] for f in G['body']]
# Normalen der Ruhelage
Nn=np.zeros_like(V)
for f in bf:
    q=V[f];nn=np.cross(q[2]-q[0],q[3 if len(f)>3 else 1]-q[1]) if len(f)>3 else np.cross(q[1]-q[0],q[2]-q[0])
    Nn[f]+=nn
Nn/=np.maximum(np.linalg.norm(Nn,axis=1,keepdims=True),1e-9)
c0=V[body].mean(0)
if ((V[body]-c0)*Nn[body]).sum()<0:Nn=-Nn
ix=BN.index
def wsum(*b):return sum(W[:,ix(x)] for x in b)
def part(mask,off,m,noise=0,sol=.006,sub=1,sm=0):
    fs=[f for f in bf if all(mask[v] for v in f)];vs=sorted({v for f in fs for v in f});mp={v:i for i,v in enumerate(vs)};X=V[vs]+Nn[vs]*off;w=W[vs]
    if noise:X=X+Nn[vs]*(noise*(np.sin(X[:,2:3]*70+4*np.sin(X[:,:1]*22))+.6*np.sin(X[:,2:3]*41+X[:,1:2]*60)))
    if sm:
        nb=[set() for _ in vs]
        for f in fs:
            for a,b in zip(f,f[1:]+f[:1]):nb[mp[a]].add(mp[b]);nb[mp[b]].add(mp[a])
        for _ in range(sm):X=np.array([X[i]*.4+.6*X[list(q)].mean(0) if q else X[i] for i,q in enumerate(nb)])
    return mk(X,[[mp[v] for v in f] for f in fs],m,w,None,True,sol,sub)
z=V[:,2];arm=wsum('uarm.L','uarm.R','larm.L','larm.R');hand=wsum('hand.L','hand.R');head=wsum('head');leg=wsum('uleg.L','uleg.R','lleg.L','lleg.R');foot=wsum('foot.L','foot.R');tor=wsum('chest','spine','pelvis')
ll=wsum('lleg.L','lleg.R');la=wsum('larm.L','larm.R')
part((head+wsum('neck'))>.3,0,MSK,0,0,1)
part((tor+arm>.6)&(hand<.5)&(z<1.60),.010,MLIN,.0035)
part((leg+wsum('pelvis')>.5)&(z>.25)&(z<1.1),.014,MTRO,.004)
part((tor>.55)&(arm<.45)&(z>1.02)&(z<1.52),.022 if AN_ else .030,MLEA,0,.010,1,3)
part((ll+foot>.6)&(z<.47),.016,MDL,.002,.008,1,6);not AN_ and part((ll>.75)&(z<.47)&(z>.16),.030,MST,0,.01,1,2)
part(hand>.45,.005,MDL,0,.002,1);part((la>.75)&(hand<.35),.018,MST,0,.008,1,2)
# Augen
for g in('helper-l-eye','helper-r-eye'):
    fs=[F[f] for f in G.get(g,[])]
    if fs:
        vs=sorted({v for f in fs for v in f});mp={v:i for i,v in enumerate(vs)};wh=np.zeros((len(vs),len(BN)));wh[:,ix('head')]=1;mk(V[vs],[[mp[v] for v in f] for f in fs],MEYE,wh)
# Bart: Schale um den Kiefer
fc=(head>.8)&(V[:,1]<-.075)&(z<1.685)&(z>1.585);AN_ or part(fc,.012,MBE,.004,.012,1)
def rig(X,b):w=np.zeros((len(X),len(BN)));w[:,ix(b)]=1;return w
def grid(P,m,w,closeu=False,sol=.006,sub=1,mask=None,rest=None):
    a,b=P.shape[:2];fs=[(i*b+j,i*b+(j+1)%b,(i+1)*b+(j+1)%b,(i+1)*b+j) for i in range(a-1) for j in range(b if closeu else b-1) if mask is None or mask[i,j]];return mk(P.reshape(-1,3),fs,m,w,None,True,sol,sub,rest)
# Rock/Schoesse: vier Lederlappen + Stoffrock
def skirt(z0,z1,r0,r1,m,gap=None,nn=72,rag=0,fold=.012):
    P=np.zeros((16,nn,3));w=np.zeros((16,nn,len(BN)))
    for i in range(16):
        v=i/15;a=np.linspace(0,2*np.pi,nn,endpoint=False);r=r0+(r1-r0)*v
        P[i,:,0]=np.sin(a)*(r+.02)*(1.02)+0;P[i,:,1]=-np.cos(a)*r*.86+.01;P[i]+= (np.stack([np.sin(a),-np.cos(a),0*a],1)*(fold*v*np.sin(a*13+2*np.sin(a*3)))[:,None]);P[i,:,2]=z0+(z1-z0)*v-rag*v**3*np.abs(np.sin(a*7.3+np.sin(a*17)))
        lw=np.clip(v*1.1,0,.85)*np.clip(.5+np.sin(a)*2.0,0,1);rw=np.clip(v*1.1,0,.85)*np.clip(.5-np.sin(a)*2.0,0,1);w[i,:,ix('uleg.L')]=lw;w[i,:,ix('uleg.R')]=rw;w[i,:,ix('pelvis')]=1-lw-rw
    mask=None
    if gap:
        a=np.degrees(np.linspace(0,2*np.pi,nn,endpoint=False));mask=np.array([[any(abs((x-c+180)%360-180)<h for c,h in gap) for x in a] for _ in range(15)])
    return grid(P,m,w.reshape(-1,len(BN)),True,.008,1,mask)
skirt(1.06,.42,.155,.33,MLIN,[(180,142)],rag=.02,fold=.006) if AN_ else skirt(1.06,.60,.150,.235,MLIN,None,rag=.05)
AN_ or skirt(1.05,.70,.172,.255,MLEA,[(48,24),(-48,24),(105,24),(-105,24)],rag=.0,fold=.003)
def ring(zc,h,rx,ry,m,b,th=.012,dy=.01):
    a=np.linspace(0,2*np.pi,48,endpoint=False);P=np.stack([np.stack([np.sin(a)*rx,-np.cos(a)*ry+dy,0*a+zc+hh],1) for hh in(-h,-h*.5,h*.5,h)]);return grid(P,m,rig(P.reshape(-1,3),b),True,th)
ring(1.055,.026,.178,.150,MDL,'pelvis')
def box(c,h,m,b):
    X=np.array([[c[0]+h[0]*i,c[1]+h[1]*j,c[2]+h[2]*q] for i in(-1,1) for j in(-1,1) for q in(-1,1)]);return mk(X,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m,rig(X,b),None,False)
box((0,-.155,1.055),(.032,.008,.030),MBR,'pelvis')
# Schultergurt
a=np.linspace(0,2*np.pi,48,endpoint=False);u1=nz(np.array([.55,0,.83]));P=np.stack([np.stack([u1[0]*np.sin(a)*.27+hh*.83,-np.cos(a)*.155+.012,1.28+u1[2]*np.sin(a)*.20-hh*.55],1) for hh in(-.022,.022)])
# Schulterplatten: drei Lamellen
for sd,sg in((('R',-1),) if AN_ else (('L',1),('R',-1))):
    c=JR['uarm.'+sd]+np.array([sg*.015,.005,.012]);ax=nz(np.array([sg*.72,0,.69]))
    for l,(r,t0,t1) in enumerate(((.112,0,62),(.106,48,84),(.100,74,106))):
        ph=np.linspace(0,2*np.pi,40,endpoint=False);th=np.radians(np.linspace(t0+.5,t1,9));e1=nz(np.cross(ax,[0,1,0]));e2=np.cross(ax,e1);P=np.zeros((9,40,3))
        for i,t in enumerate(th):P[i]=c+ax*math.cos(t)*r*.92+(np.cos(ph)[:,None]*e1+np.sin(ph)[:,None]*e2*1.05)*math.sin(t)*r+(ax*(-.018*l))
        dn=np.array([[ (P[i,j]-c)@np.array([-sg*1,0,-.1])<.045 for j in range(40)] for i in range(8)]);w=np.zeros((360,len(BN)));w[:,ix('uarm.'+sd)]=.55+.15*l;w[:,ix('chest')]=.45-.15*l;grid(P,MST,w,True,.006,1,dn)
        rim=P[-1:];w=w[:80]*0;w[:,ix('uarm.'+sd)]=.55+.15*l;w[:,ix('chest')]=.45-.15*l;grid(np.concatenate([P[-1:]+(P[-1:]-c)*.05,P[-1:]+(P[-1:]-c)*.05-ax*.012]),MBR,w,True,.004,0,dn[-1:])
# Kapuze und Kragen
ph=np.radians(np.linspace(-180,180,61));rows=[];ws=[]
prof=[(1.900,.0005,.0005,.09),(1.902,.02,.026,.078),(1.895,.05,.065,.06),(1.865,.092,.115,.04),(1.82,.118,.145,.02),(1.77,.130,.158,.005),(1.72,.134,.158,0),(1.67,.132,.150,0),(1.62,.132,.142,0),(1.575,.150,.142,.0),(1.54,.205,.155,.005),(1.505,.258,.175,.01),(1.46,.292,.195,.012),(1.41,.312,.212,.014),(1.36,.325,.225,.015)]
for zc,rx,ry,dy in prof:
    fo=.010*np.sin(ph*9+zc*13)*np.clip((1.62-zc)*6,0,1.4)+.004*np.sin(ph*5+zc*50);p=np.stack([np.sin(ph)*(rx+fo),np.cos(ph)*(ry+fo)+dy-.025,0*ph+zc-(.05*np.abs(np.sin(ph*6.5))*(zc<1.37))],1)
    fr=np.clip(-np.cos(ph),0,1)
    if zc>1.6:p[:,1]-=.085*fr**2 # Schirm nach vorn
    rows.append(p);w=np.zeros((61,len(BN)));h=np.clip((zc-1.58)/.09,0,1);w[:,ix('head')]=h;cc=1-h;w[:,ix('neck')]=cc*np.clip((zc-1.52)/.05,0,1)*.6;w[:,ix('chest')]=1-w.sum(1);sh=np.clip((1.53-zc)/.12,0,1)*.35*np.clip(np.abs(np.sin(ph))*2-1,0,1);w[:,ix('chest')]-=sh;w[:,ix('uarm.L')]=sh*(np.sin(ph)>0);w[:,ix('uarm.R')]=sh*(np.sin(ph)<=0);ws.append(w)
P=np.stack(rows);dg=np.degrees(ph);msk=np.ones((14,60),bool)
for i in range(14):
    zc=(prof[i][0]+prof[i+1][0])/2;op=0 if zc>1.835 else min(52,(1.85-zc)*900) if zc>1.62 else max(0,40-(1.62-zc)*520)
    op=op if op>8 else 0;msk[i]=np.abs(np.abs(dg[:-1]+3)-180)>=op
AN_ or grid(P,MHOOD,np.concatenate(ws),False,.012,1,msk)
box((.0,-.205,1.50),(.018,.008,.018),MBR,'chest')
if AN_:
    MH,MH2,MIR,MIN_,MWH=mat('hair'),mat('hair2'),mat('iris'),mat('ink'),mat('white')
    # Kopfmitte nach Skalierung
    hv=V[body][W[body][:,ix('head')]>.9];top=hv[:,2].max();cx_=0;fr_=hv[:,1].min();bk=hv[:,1].max();cy_=(fr_+bk)/2+.01;hz=top-.125
    def tuft(o,d,l,r,cv,m):
        d=nz(np.array(d,float));cv=np.array(cv,float);n=9;a=np.linspace(0,2*np.pi,8,endpoint=False);P=[]
        s1=nz(np.cross(d,[.13,.31,.9]));s2=np.cross(d,s1)
        for i in range(n):
            t=i/(n-1);rr=r*(1-t)**.75*(1+.5*t)+.0008;P.append(np.array(o)+d*l*t+cv*l*t*t+(np.cos(a)[:,None]*s1+np.sin(a)[:,None]*s2*.55)*rr)
        P=np.stack(P);grid(P,m,rig(P.reshape(-1,3),'head'),True,0,1)
    # Haarkappe
    ph_=np.linspace(0,2*np.pi,30,endpoint=False);P=[]
    for t in np.linspace(.02,1.75,12):P.append(np.stack([np.sin(ph_)*np.sin(t)*.108,cy_+.012-np.cos(ph_)*np.sin(t)*.128,hz+.012+np.cos(t)*.135+0*ph_],1))
    P=np.stack(P);mk_=np.array([[not(i>5 and abs((np.degrees(ph_[j])+6+180)%360-180)<66) for j in range(30)] for i in range(11)]);grid(P,MH,rig(P.reshape(-1,3),'head'),True,.004,1,mk_)
    rg=np.random.default_rng(3)
    for i in range(30): # Straehnen nach hinten oben
        a=rg.uniform(-2.0,2.0);el_=rg.uniform(-.35,1.25);n_=np.array([math.sin(a)*math.cos(el_),math.cos(a)*math.cos(el_),math.sin(el_)]);o=np.array([0,cy_+.012,hz+.012])+n_*np.array([.098,.118,.125]);d=n_*np.array([.9,1,.7])+np.array([0,.55,.30]);tuft(o,d,rg.uniform(.13,.25),rg.uniform(.030,.046),(0,.10,-.22),MH if i%3 else MH2)
    for x,l,dx in((-.085,.15,-.10),(-.055,.13,.12),(-.022,.12,-.05),(.012,.135,.22),(.045,.12,.05),(.078,.15,.12)): # Pony
        tuft((x,fr_+.020+abs(x)*.35,hz+.100),(dx*1.6,-.50,-.70),l*.60,.030,(0,.20,-.05),MH)
    for x in(-.105,.105):tuft((x,cy_-.035,hz+.05),(x*.6,-.12,-1),.20,.026,(0,.03,0),MH)
    # Augen gross und flach
    ez=hz-.012
    def disc(x,zc,rx,rz,m,off,top_=1):
        a=np.linspace(0,2*np.pi,20,endpoint=False);X=np.stack([x+np.cos(a)*rx,0*a,zc+np.sin(a)*rz*np.where(np.sin(a)>0,top_,1)],1);X[:,1]=fr_+.026+ (X[:,0]/.105)**2*.055-off;X=np.concatenate([X,[[x,fr_+.026+(x/.105)**2*.055-off,zc]]]);mk(X,[(i,(i+1)%20,20) for i in range(20)],m,rig(X,'head'),None,False)
    for x in(-.043,.043):
        disc(x,ez,.034,.036,MIN_,.004,.95);disc(x,ez-.006,.030,.029,MWH,.008,.75);disc(x*.97,ez-.004,.020,.029,MIR,.012,.85);disc(x*.97,ez-.002,.009,.015,MIN_,.016);disc(x*.97-.008,ez+.009,.007,.008,MWH,.020)
        box((x,fr_+.028+(x/.105)**2*.055-.006,ez+.050),(.026,.003,.005),MIN_,'head')
    box((.004,fr_+.018,ez-.075),(.012,.003,.0022),MIN_,'head')
    # Stehkragen, Schal um den Hals, weisser Saum
    ring(1.580,.050,.115,.112,MCAPE,'neck',.024,-.014);ring(1.540,.030,.135,.120,MCAPE,'chest',.024,-.008)
    ring(1.46,.007,.0,.0,MWH,'chest') if 0 else None
    box((0,-.150,1.30),(.010,.012,.20),MWH,'chest');ring(1.055,.012,.190,.162,MBR,'pelvis',.004)
# Axt
def axe():
    a=np.linspace(0,2*np.pi,10,endpoint=False);zz=np.linspace(0,1.30,26);P=np.stack([np.stack([np.cos(a)*(.0165+.002*math.sin(q*60)*(q<.6)),np.sin(a)*(.014+.002*math.sin(q*60)*(q<.6)),0*a+q],1) for q in zz]);grid(P,MWOOD,None,True,0,1);OB[-1]=(OB[-1][0],OB[-1][1],None,'axe')
    def g(P,m,**k):grid(P,m,None,**k);OB[-1]=(OB[-1][0],OB[-1][1],None,'axe')
    U=np.linspace(0,1,15);Vv=np.linspace(-1,1,21)
    def blade(sd,u0,u1):
        Q=np.zeros((15,21,3))
        for i,u in enumerate(u0+(u1-u0)*U):
            up_=.05+.19*u**2.2;dn_=.055+.31*u**1.7
            for j,v in enumerate(Vv):Q[i,j]=(.012+.30*u*(1-.10*v*v)-.02*v*v*u,sd*(.020*(1-u)**.7+.006*(1-u)+(0 if u>.84 else .0045)*(1-u)**.2),1.17+(up_ if v>0 else dn_)*v)
        return Q
    for sd in(1,-1):g(blade(sd,0,.84),MST,sol=0);g(blade(sd,.84,1),MEDGE,sol=0)
    Q=np.stack([np.stack([-.0+np.cos(a)*.030*(1-q)-.17*q,np.sin(a)*.024*(1-q),1.17+np.sin(a+.8)*.032*(1-q)-.03*q*q],1) for q in np.linspace(0,.98,8)]);g(Q,MST,closeu=True,sol=0)
    for zc in(1.09,1.25):Q=np.stack([np.stack([np.cos(a)*.026,np.sin(a)*.026,0*a+zc+h],1) for h in(-.014,.014)]);g(Q,MBR,closeu=True,sol=.004)
    Q=np.stack([np.stack([np.cos(a)*r,np.sin(a)*r,0*a+h],1) for h,r in((-.045,.004),(-.035,.02),(-.01,.024),(.01,.018))]);g(Q,MST,closeu=True,sol=0)
axe()
# Umhang, unten zerfetzt
rng=np.random.default_rng(7);from cloth import R0
cut=NV-2-np.abs(np.interp(np.arange(NU-1),np.arange(0,NU,3),rng.uniform(0,9,len(range(0,NU,3))))*rng.uniform(.5,1,NU-1));cm=np.arange(NV-1)[:,None]<cut[None]
if AN_:cj=np.arange(NU-1);cm=((cj>=9)&(cj<15))[None]&(np.arange(NV-1)<NV-2)[:,None]|((cj>=21)&(cj<27))[None]&(np.arange(NV-1)<NV-6)[:,None]
CAPE=grid(R0.copy(),MCAPE,None,sol=.007,sub=1,mask=cm);OB.pop()
# Kamera, Licht
cz=0;PPM=69*MU;c=bpy.data.cameras.new('c');c.type='ORTHO';RW,RH=598,667;PPM*=1.15;c.ortho_scale=RH/PPM;co=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(co);s.camera=co;e=EL=math.radians(33)
# Anker: Fusspunkt bei (260,300)
tz=(374-RH/2)/PPM/math.cos(e);t_=Vector((0,0,tz));co.location=t_+Vector((0,-20*math.cos(e),20*math.sin(e)));co.rotation_euler=(math.pi/2-e,0,0)
w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(1,1,1,1)
def sun(d,en,ang=.15):
    l=bpy.data.lights.new('l','SUN');l.energy=en;l.angle=ang;o=bpy.data.objects.new('l',l);o.rotation_euler=Vector(d).to_track_quat('Z','Y').to_euler();bpy.context.collection.objects.link(o);return o
s.render.engine='CYCLES';s.cycles.samples=10;s.render.use_persistent_data=True;s.cycles.use_denoising=False;s.cycles.max_bounces=0;s.render.film_transparent=True;s.render.resolution_x=RW;s.render.resolution_y=RH;s.view_settings.view_transform='Standard';s.render.image_settings.color_mode='RGBA';s.render.threads_mode='FIXED';s.render.threads=int(os.environ.get('TH','1'))
NM=bpy.data.materials.new('nm');NM.use_nodes=True;_n=NM.node_tree.nodes;_n.clear();_g=_n.new('ShaderNodeNewGeometry');_v=_n.new('ShaderNodeVectorMath');_v.operation='MULTIPLY_ADD';_v.inputs[1].default_value=(.5,.5,.5);_v.inputs[2].default_value=(.5,.5,.5);_e=_n.new('ShaderNodeEmission');_o=_n.new('ShaderNodeOutputMaterial');_l=NM.node_tree.links;_l.new(_g.outputs['Normal'],_v.inputs[0]);_l.new(_v.outputs[0],_e.inputs[0]);_l.new(_e.outputs[0],_o.inputs[0])
for f in FR:
    t=f/30;M=pose(at(t if t<3.2 else t));_,R=world(t)
    for o,X,wt,rg in OB:
        if rg=='axe':A,b=M['axe'];Y=X@A.T+b
        else:Y=skin(M,X,wt)
        o.data.vertices.foreach_set('co',(Y@R.T).astype(np.float32).ravel());o.data.update()
    CAPE.data.vertices.foreach_set('co',CP[str(f)].ravel());CAPE.data.update()
    for ps in 'AN':
        s.view_layers[0].material_override=NM if ps=='N' else None;s.view_settings.view_transform='Raw' if ps=='N' else 'Standard'
        s.render.filepath=f'{OUT}/{f}_{ps}.png';bpy.ops.render.render(write_still=True)
