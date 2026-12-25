"""Packt die Lagen eines Orts: python3 packen.py <ordner> <ort> <assets> [nebel 0..1]"""
import cv2,numpy as np,sys,os,OpenEXR
D,n,Z=sys.argv[1:4]; neb=float(sys.argv[4]) if len(sys.argv)>4 else 0; eigen=float(sys.argv[5]) if len(sys.argv)>5 else 1; W,H=1920,1080
def kan(p):
    o={}
    for q in OpenEXR.File(p).parts:
        c=q.channels; v=[np.nan_to_num(np.float32(x.pixels)) for x in c.values()]; o[q.name() or 'rgb']=v[0] if len(v)==1 else np.dstack(v)
    return o
def rgb(k): c=kan(f'{D}/aus/{n}_{k}.exr'); return next(iter(c.values()))[...,:3]
gr=lambda b,w=W,h=H: b if b.shape[1]==w else cv2.resize(b,(w,h),interpolation=cv2.INTER_CUBIC if b.shape[1]<w else cv2.INTER_AREA)
G=kan(f'{D}/aus/{n}_G.exr'); f=lambda s:next(v for k,v in G.items() if s in k); lum=np.float32([.3,.59,.11])
alb=gr(f('Diffuse Color')[...,:3]); glo=gr(f('Glossy Color')[...,:3]); N=gr(f('Normal')); P=gr(f('Position')); ob=gr(f('Object Index')); ob=ob if ob.ndim==2 else ob[...,0]; rau=gr(rgb('R'))[...,0]
e=np.radians(33); r_=N[...,0]; u_=N[...,1]*np.sin(e)+N[...,2]*np.cos(e); w_=N[...,2]*np.sin(e)-N[...,1]*np.cos(e) # Normale im Bild: rechts, oben, zum Betrachter
y,z=P[...,1],P[...,2]; rng=np.random.default_rng(3); wol=sum(k*cv2.resize(rng.random((a,int(a*1.8))).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC) for a,k in ((5,.5),(11,.3),(24,.2)))
m=np.clip((y-5.5)/13,0,1)*np.exp(-np.maximum(z,0)/5.)*(.45+1.1*wol)*neb; m=(np.clip(m,0,.85)*np.where(y>30,.25,1)).astype(np.float32)[...,None]
kante=1-.55*np.clip((np.abs(np.linspace(-1,1,W))[None]-.72)/.28,0,1)**1.5; unten=1-.45*np.clip((np.linspace(0,1,H)[:,None]-.74)/.26,0,1); v=(kante*unten).astype(np.float32)[...,None]
def sch(k,b,q=88): cv2.imwrite(f'{Z}/platz_{n}_{k}.webp',np.uint8(np.clip(b,0,1)*255+.5)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,q])
M=gr(rgb('M')); mw=M.mean((0,1)); M=M*(1-m)+m*np.float32([.020,.028,.046])*(neb>0); sch('m',np.sqrt(np.maximum(M*v,0)*2),90)
F=gr(rgb('F'))*eigen
if n in ('stadt','dach'): # Blanke Punkte im Pflaster unter den Laternen ebenso
    l=F@lum; me=gr(cv2.blur(cv2.medianBlur(cv2.resize(l,(W//8,H//8),interpolation=cv2.INTER_AREA),5),(5,5))); F=F*np.where(z<.12,np.minimum(1,(me*2.2+.03)/np.maximum(l,1e-4)),1).astype(np.float32)[...,None]
sch('f',np.sqrt(np.maximum(F,0)/2*(1-.6*m)),86)
S=gr(rgb('S'))
if n=='schloss': # Blanke Fugenkanten blitzen im Fensterlicht als weiße Striche: auf die Helligkeit ringsum begrenzen
    l=S@lum; me=gr(cv2.medianBlur(cv2.resize(l,(W//4,H//4),interpolation=cv2.INTER_AREA),5)); S=S*np.where(z<.08,np.minimum(1,(me*1.3+.015)/np.maximum(l,1e-4)),1).astype(np.float32)[...,None]
S=S*(1-m)+m*np.float32([.30,.36,.48])*(neb>0); sch('h',np.sqrt(np.maximum(S*v,0)/2),84)
a2=alb*(1-m)+m*.35; sch('c',np.sqrt(np.clip(a2,0,1)),84)
Q=[]; w,h=1280,720; ag=gr(alb@lum,w,h); mg=gr(m[...,0],w,h)
for i in range(6): p=gr(rgb(f'P{i}'),w,h)@lum; q=p/(ag+.035); q=q*(1-.5*mg)+mg*.12; Q.append(np.sqrt(np.clip(q,0,4)/4))
sch('p',np.dstack(Q[:3]),82); sch('q',np.dstack(Q[3:]),82)
glanz=np.clip((.42-rau)/.36,0,1); sch('n',np.dstack([r_*.5+.5,u_*.5+.5,glanz]),84)
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from tiefe import schreibe; schreibe(P[...,:3],ob,f'{Z}/platz_{n}_w.webp')
print({k:os.path.getsize(f'{Z}/platz_{n}_{k}.webp')//1000 for k in 'cmfhpqnw'})
g=lambda c:np.uint8(np.clip(c/(1+.25*c),0,1)**(1/2.2)*255)[...,::-1]
up=lambda i:(Q[i]**2*4)[...,None]
t1=M*v+F; t2=t1+gr(np.dstack([Q[3]**2*4]*3))*a2*np.float32([1,.8,.4])+S*.3
cv2.imwrite(f'{D}/{n}.jpg',cv2.resize(np.vstack([np.hstack([g(t1),g(t2)]),np.hstack([g(S),g(a2)])]),(1920,1080)))
