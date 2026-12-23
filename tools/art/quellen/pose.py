# Held: Koerper laden, Posen, Umhang-Simulation -> hero/f_XXX.npz
import numpy as np,json,math
B='mh/mh1/makehuman/data/'
V=[];G={};g=None;F=[]
for l in open(B+'3dobjs/base.obj'):
    p=l.split()
    if not p:continue
    if p[0]=='v':V.append([float(x) for x in p[1:4]])
    elif p[0]=='g':g=p[1]
    elif p[0]=='f':F.append([int(x.split('/')[0])-1 for x in p[1:]]);G.setdefault(g,[]).append(len(F)-1)
V=np.array(V)
def tgt(n,w):
    for l in open(B+'targets/macrodetails/'+n+'.target'):
        if l[0]=='#':continue
        a=l.split()
        if len(a)==4:V[int(a[0])]+=w*np.array([float(x) for x in a[1:]])
tgt('caucasian-male-young',1);tgt('universal-male-young-maxmuscle-averageweight',.65);tgt('universal-male-young-averagemuscle-averageweight',.35)
sk=json.load(open(B+'rigs/default.mhskel'));W0=json.load(open(B+'rigs/default_weights.mhw'))['weights']
body=sorted({v for f in G['body'] for v in F[f]});lo=V[body,1].min();S=1.84/(V[body,1].max()-lo)
V=np.stack([V[:,0]*S,-V[:,2]*S,(V[:,1]-lo)*S],1) # x=links, -y=vorn, z=oben
J={k:V[v].mean(0) for k,v in sk['joints'].items()}
jt=lambda b,e='head':J[sk['bones'][b][e]]
BN=['pelvis','spine','chest','neck','head']+[f'{p}.{s}' for s in'LR' for p in('uarm','larm','hand','uleg','lleg','foot')]
def grp(b):
    s=b[-2:] if b[-2:] in('.L','.R') else ''
    n=b[:-2] if s else b
    if n in('root','pelvis','spine05'):return'pelvis'
    if n in('spine04','spine03'):return'spine'
    if n in('spine02','spine01','breast','clavicle'):return'chest'
    if n.startswith('neck'):return'neck'
    if n in('shoulder01','upperarm01','upperarm02'):return'uarm'+s
    if n.startswith('lowerarm'):return'larm'+s
    if n.startswith(('wrist','finger','metacarpal')):return'hand'+s
    if n.startswith('upperleg'):return'uleg'+s
    if n.startswith('lowerleg'):return'lleg'+s
    if n.startswith(('foot','toe')):return'foot'+s
    return'head'
W=np.zeros((len(V),len(BN)))
for b,l in W0.items():
    if l: a=np.array(l);W[a[:,0].astype(int),BN.index(grp(b))]+=a[:,1]
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
def rod(ax,a):
    ax=np.asarray(ax,float);ax=ax/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
nz=lambda v:v/np.linalg.norm(v)
# Finger zur Faust
P0={}
for s,sg in(('L',1),('R',-1)):
    wr=jt('wrist.'+s);mid=jt('finger3-1.'+s);fd=nz(mid-wr);lat=nz(jt('finger2-1.'+s)-jt('finger5-1.'+s));lat=nz(lat-fd*(lat@fd));pal=np.cross(lat,fd)
    if (pal@np.array([-sg,0,-.6]))<0: pal=-pal
    P0[s]=(fd,lat,pal);ax=np.cross(fd,pal)
    for i in(2,3,4,5):
        for k,an in((3,55),(2,85),(1,70)):
            bs=[f'finger{i}-{q}.{s}' for q in range(k,4)];w=np.zeros(len(V))
            for b in bs:
                a=np.array(W0[b]);w[a[:,0].astype(int)]+=a[:,1]
            w=np.clip(w,0,1);o=jt(f'finger{i}-{k}.{s}');R=rod(ax,math.radians(an));V+=w[:,None]*((V-o)@R.T+o-V)
    w=np.zeros(len(V))
    for q in(2,3):
        a=np.array(W0[f'finger1-{q}.{s}']);w[a[:,0].astype(int)]+=a[:,1]
    o=jt(f'finger1-2.{s}');R=rod(ax,math.radians(45));V+=np.clip(w,0,1)[:,None]*((V-o)@R.T+o-V)
JR=dict(pelvis=(jt('upperleg01.L')+jt('upperleg01.R'))/2,spine=jt('spine04'),chest=jt('spine02'),neck=jt('neck01'),head=jt('head'))
for s in'LR':
    for a,b in(('uarm','upperarm01'),('larm','lowerarm01'),('hand','wrist'),('uleg','upperleg01'),('lleg','lowerleg01'),('foot','foot')):JR[f'{a}.{s}']=jt(f'{b}.{s}')
PAR={'spine':'pelvis','chest':'spine','neck':'chest','head':'neck'}
def frame(d,h): d=nz(d);h=nz(h-d*(h@d));return np.stack([d,h,np.cross(d,h)],1)
def ik(a,t,l1,l2,pole):
    d=t-a;L=min(np.linalg.norm(d),(l1+l2)*.995);d=nz(d);x=(l1*l1-l2*l2+L*L)/(2*L);h=math.sqrt(max(0,l1*l1-x*x));p=nz(pole-d*(pole@d));return a+d*x+p*h,a+d*L
import os
HY=float(os.environ.get('HY','0'))
ex,fw,up=np.eye(3)[0],-np.eye(3)[1],np.eye(3)[2]
def pose(q):
    """q: dict. lokale Achsen f(vorn) l(links) u(oben) -> Matrizen je Knochen"""
    A=lambda v:np.array([v[1],-v[0],v[2]],float) # (f,l,u)->Welt lokal
    M={}
    def setb(n,R,o):M[n]=(R,o-R@JR[n])
    Rp=rod(up,math.radians(q['yaw']))@rod(ex,math.radians(q['pit']))
    o=JR['pelvis']+A(q['pel']);setb('pelvis',Rp,o)
    def ch(n,par,ax):
        R=M[par][0]@ax;o=M[par][0]@JR[n]+M[par][1];setb(n,R,o);return R
    b=math.radians(q['ben']);tw=math.radians(q['tw'])
    Rs=ch('spine','pelvis',rod(ex,b*.5)@rod(up,tw*.4));Rc=ch('chest','spine',rod(ex,b*.5)@rod(up,tw*.6))
    look=rod(up,math.radians(q['yaw']*.3+HY))@rod(ex,math.radians(q['nod']))
    from_=Rc
    Rn=.5*Rc+.5*look;u_,_,v_=np.linalg.svd(Rn);Rn=u_@v_
    o=M['chest'][0]@JR['neck']+M['chest'][1];setb('neck',Rn,o);o=Rn@JR['head']+M['neck'][1];setb('head',look,o)
    Bt=A(q['B']);D=nz(A(q['D']));bl=A(q['E']);bl=nz(bl-D*(bl@D));M['axe']=(np.stack([bl,np.cross(D,bl),D],1),Bt)
    for s,gr in(('R',q['g'][0]),('L',q['g'][1])):
        sg=1 if s=='L' else -1
        a=M['chest'][0]@JR['uarm.'+s]+M['chest'][1];g=Bt+D*gr;fd0,lat0,pal0=P0[s]
        l1=np.linalg.norm(JR['larm.'+s]-JR['uarm.'+s]);l2=np.linalg.norm(JR['hand.'+s]-JR['larm.'+s])
        v=g-a;fd=nz(v-D*(v@D)*.75);lat=D if (D@up)>-.3 or q.get('grip',0) else D
        lat=nz(lat-fd*(lat@fd));
        if q.get('flip',0) : lat=-lat
        pal=np.cross(lat,fd)*np.sign(np.cross(lat0,fd0)@pal0)
        tw_=g-fd*.085-pal*.028
        pole=Rc@np.array([sg*.75,.35,-.9]);e,h=ik(a,tw_,l1,l2,pole)
        hinge0=np.cross(JR['larm.'+s]-JR['uarm.'+s],fw);n=np.cross(e-a,h-e);
        if np.linalg.norm(n)<1e-4:n=np.cross(e-a,pole)
        n0=np.cross(JR['larm.'+s]-JR['uarm.'+s],JR['hand.'+s]-JR['larm.'+s])
        setb('uarm.'+s,frame(e-a,n)@frame(JR['larm.'+s]-JR['uarm.'+s],n0).T,a);setb('larm.'+s,frame(h-e,n)@frame(JR['hand.'+s]-JR['larm.'+s],n0).T,e)
        setb('hand.'+s,frame(fd,lat)@frame(fd0,lat0).T,h)
        a=M['pelvis'][0]@JR['uleg.'+s]+M['pelvis'][1];t=A(q['F'+s]);l1=np.linalg.norm(JR['lleg.'+s]-JR['uleg.'+s]);l2=np.linalg.norm(JR['foot.'+s]-JR['lleg.'+s])
        yw=rod(up,math.radians(q['yaw']*.6+sg*14));pole=yw@fw+up*.1;k,h=ik(a,t,l1,l2,pole);n=np.cross(k-a,pole)
        u0=JR['lleg.'+s]-JR['uleg.'+s];n0=np.cross(u0,fw)
        setb('uleg.'+s,frame(k-a,n)@frame(u0,n0).T,a);setb('lleg.'+s,frame(h-k,n)@frame(JR['foot.'+s]-JR['lleg.'+s],n0).T,k)
        setb('foot.'+s,yw@rod(ex,math.radians(q['ft'+s])),h)
    return M
def skin(M,X=None,w=None):
    X=V if X is None else X;w=W if w is None else w;R=np.stack([M[b][0] for b in BN]);T=np.stack([M[b][1] for b in BN]);return np.einsum('vb,bij,vj->vi',w,R,X)+w@T
AN=JR['foot.L'][2]
b0=dict(yaw=0,pit=2,ben=4,tw=0,nod=6,pel=(0,0,-.02),FL=(.06,.17,AN),FR=(-.10,-.17,AN),ftL=0,ftR=0,B=(.30,0,1.16),D=(.06,0,-1),E=(1,.25,0),g=(.03,.14))
K=lambda **k:{**b0,**k}
KEYS=[(0,K()),(1.0,K()),
(1.13,K(yaw=-18,pit=8,ben=10,tw=-15,pel=(0,-.02,-.10),B=(.30,-.05,1.06),D=(.10,-.55,-.65),g=(.42,.12),FR=(-.2,-.2,AN),nod=2)),
(1.29,K(yaw=-35,pit=18,ben=16,tw=-30,pel=(-.04,-.02,-.27),B=(.16,-.12,.98),D=(-.75,-.55,.12),E=(-.3,-.2,1),g=(.50,.10),FL=(.24,.17,AN),FR=(-.30,-.22,AN),nod=-4)),
(1.38,K(yaw=-22,pit=10,ben=-6,tw=-18,pel=(.02,0,.02),B=(.22,-.08,1.35),D=(-.62,-.42,.66),E=(-.3,0,1),g=(.55,.10),FL=(.22,.13,.32),FR=(-.42,-.13,.18),ftL=20,ftR=55,nod=2)),
(1.50,K(yaw=-10,pit=4,ben=-20,tw=-8,pel=(0,0,.05),B=(.16,0,1.80),D=(-.62,-.08,.78),E=(-.8,0,-.6),g=(.45,.10),FL=(.28,.14,.45),FR=(-.38,-.13,.42),ftL=15,ftR=60,nod=10)),
(1.62,K(yaw=4,pit=10,ben=4,tw=4,pel=(.02,0,-.02),B=(.36,0,1.80),D=(.12,0,1),E=(1,0,0),g=(.38,.10),FL=(.36,.16,.16),FR=(-.36,-.15,.2),ftL=-10,ftR=45,nod=16)),
(1.70,K(yaw=10,pit=20,ben=16,tw=10,pel=(.04,0,-.18),B=(.62,.02,1.36),D=(.86,-.05,.45),E=(.4,0,-1),g=(.34,.10),FL=(.44,.18,AN),FR=(-.44,-.17,AN+.03),ftR=25,nod=18)),
(1.76,K(yaw=14,pit=26,ben=24,tw=14,pel=(.05,0,-.28),B=(.60,.02,.94),D=(.92,-.06,-.32),E=(-.3,0,-1),g=(.34,.10),FL=(.48,.18,AN),FR=(-.48,-.17,AN+.05),ftR=30,nod=20)),
(1.86,K(yaw=16,pit=30,ben=28,tw=16,pel=(.05,0,-.33),B=(.50,.02,.72),D=(.84,-.10,-.52),E=(-.5,0,-.9),g=(.34,.10),FL=(.48,.18,AN),FR=(-.48,-.17,AN+.05),ftR=30,nod=16)),
(2.28,K(yaw=14,pit=26,ben=24,tw=12,pel=(.04,0,-.29),B=(.48,.02,.78),D=(.82,-.12,-.54),E=(-.5,0,-.9),g=(.34,.10),FL=(.48,.18,AN),FR=(-.48,-.17,AN+.05),ftR=30,nod=8)),
(2.44,K(yaw=-4,pit=14,ben=12,tw=-6,pel=(-.02,0,-.24),B=(.34,-.02,.92),D=(.62,-.45,-.35),E=(-.2,0,-1),g=(.42,.10),FL=(.36,.17,AN),FR=(-.36,-.18,AN),nod=4)),
(2.62,K(yaw=-10,pit=2,ben=6,tw=-10,pel=(0,0,.02),B=(.30,-.04,1.08),D=(.45,-.60,-.15),E=(0,0,-1),g=(.44,.10),FL=(.26,.14,.32),FR=(-.1,-.14,.24),ftL=25,ftR=30,nod=6)),
(2.87,K(yaw=-10,pit=14,ben=14,tw=-6,pel=(-.02,0,-.22),B=(.32,-.03,1.0),D=(.40,-.45,-.55),E=(.3,0,-1),g=(.36,.10),FL=(.2,.18,AN),FR=(-.24,-.2,AN),nod=6)),
(3.15,K()),(20,K())]
from scipy.interpolate import PchipInterpolator as Pch
ts=[k for k,_ in KEYS];flds={f:Pch(ts,np.array([np.atleast_1d(np.array(k[f],float)) for _,k in KEYS])) for f in b0}
def at(t):
    o={f:p(t) for f,p in flds.items()};o={f:(float(v[0]) if len(v)==1 else v) for f,v in o.items()}
    br=math.sin(t*2*math.pi/2.0);o['ben']+=.9*br;o['pel']=o['pel']+np.array([0,0,.004*br]);return o
MU=2.95/1.84 # Meter -> Szenen-Einheiten
def world(t):
    x=z=0;D=6.85/MU
    if 1.3<=t<1.64:p=(t-1.3)/.34;x=D*p;z=2.2/MU*4*p*(1-p)
    elif 1.64<=t<2.45:x=D
    elif 2.45<=t<2.87:p=(t-2.45)/.42;x=D*(1-p*p*(3-2*p));z=1.3/MU*4*p*(1-p)
    yaw=52+16*min(1,max(0,(t-1.0)/.4))*(1-min(1,max(0,(t-2.45)/.5)))
    return np.array([x,0,z]),rod(up,math.radians(yaw))
if __name__=='__main__':
    q=at(0);M=pose(q);print(V.shape,{k:v.round(2) for k,v in JR.items()})
