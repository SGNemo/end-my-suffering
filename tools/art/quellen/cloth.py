from pose import *
NU,NV=36,34;LEN=1.22
def cape_rest():
    """Ansatz am Ruecken, Brustkorb-Koordinaten (Ruhelage)"""
    th=np.linspace(-1,1,NU);P=np.zeros((NV,NU,3));sh=JR['uarm.L'][0]
    for i in range(NV):
        v=i/(NV-1);w=.225+.235*v;a=th*1.78
        P[i,:,0]=np.sin(a)*w*1.05;P[i,:,1]=.03+np.cos(a)*(.135+.16*v)+.012*np.sin(th*17)*(.4+v);P[i,:,2]=1.485-.035*np.abs(th)**3-LEN*v
    return P
R0=cape_rest();ib=BN.index('chest')
cons=[]
def addc(di,dj,k):
    I=np.arange(NV*NU).reshape(NV,NU);a=I[max(0,-di):NV-max(0,di),max(0,-dj):NU-max(0,dj)];b=I[max(0,di):NV+min(0,di),max(0,dj):NU+min(0,dj)]
    # Farben: jeder Punkt nur einmal pro Gruppe
    for par in(0,1):
        rr,cc=np.meshgrid(np.arange(a.shape[0]),np.arange(a.shape[1]),indexing='ij');key=(rr//max(1,abs(di)) if di else cc//max(1,abs(dj)))%2;m=key==par
        cons.append((a[m],b[m],k))
addc(1,0,1);addc(0,1,1);addc(1,1,.6);addc(1,-1,.6);addc(2,0,.25);addc(0,2,.25)
X0=R0.reshape(-1,3);RL=[np.linalg.norm(X0[a]-X0[b],axis=1) for a,b,_ in cons]
def caps(M,R,o):
    g=lambda b,p:R@(M[b][0]@p+M[b][1])+o;C=[]
    C.append((g('pelvis',JR['pelvis']),g('spine',JR['chest']),.165));C.append((g('chest',JR['chest']),g('chest',JR['neck']+np.array([0,.03,-.12])),.165))
    C.append((g('chest',JR['uarm.L']),g('chest',JR['uarm.R']),.085));C.append((g('head',JR['head']),g('head',JR['head']+np.array([0,.0,.1])),.15))
    for s in'LR':
        C.append((g('uarm.'+s,JR['uarm.'+s]),g('uarm.'+s,JR['larm.'+s]),.075));C.append((g('uleg.'+s,JR['uleg.'+s]),g('uleg.'+s,JR['lleg.'+s]),.115));C.append((g('lleg.'+s,JR['lleg.'+s]),g('lleg.'+s,JR['foot.'+s]),.085))
    return C
def run():
    top=X0[:NU];X=None;out={};SUB=8;dt=1/60/SUB;w=np.ones(NV*NU);w[:NU]=0
    fr=np.arange(-120,int(8.05*60))
    def st(t):
        tt=t%2 if t<0 else t;M=pose(at(tt));o,R=world(tt if t>=0 else 0);return M,o,R
    prev=None
    for f in fr:
        t=f/60;M,o,R=st(t);A,b=M['chest'];pin=(top@A.T+b)@R.T+o;C=caps(M,R,o)
        if X is None:X=(X0@A.T+b)@R.T+o;VV=np.zeros_like(X);pin0=pin;C0=C
        ph=t*math.pi # 2 s Periode
        for s_ in range(SUB):
            q=(s_+1)/SUB;P=X.copy()
            yy=X[:,2];wind=np.zeros_like(X);wind[:,0]=-1.2-1.5*np.sin(ph*2+yy*4+X0[:,0]*5);wind[:,1]=.6+1.5*np.sin(ph*3+yy*5+X0[:,0]*7);
            ac=np.array([0,0,-9.8])+wind-VV*1.7
            VV=VV+ac*dt;sp=np.linalg.norm(VV,axis=1,keepdims=True);VV*=np.minimum(1,16/np.maximum(sp,1e-6));X=X+VV*dt;X[:NU]=pin0+(pin-pin0)*q
            for it in range(7):
                for (a,b_,k),L in zip(cons,RL):
                    d=X[b_]-X[a];l=np.linalg.norm(d,axis=1);wa,wb=w[a],w[b_];ws=np.maximum(wa+wb,1e-9);c=((l-L)/np.maximum(l,1e-9)*k/ws)[:,None]*d;X[a]+=c*wa[:,None];X[b_]-=c*wb[:,None]
            for (p0,p1,r),(q0,q1,_) in zip(C,C0):
                a=q0+(p0-q0)*q;bb=q1+(p1-q1)*q;ab=bb-a;u=np.clip((X-a)@ab/(ab@ab+1e-9),0,1)[:,None];d=X-(a+u*ab);l=np.linalg.norm(d,axis=1);m=(l<r)&(w>0);X[m]+=d[m]*((r-l[m])/np.maximum(l[m],1e-6))[:,None]
            g=X[:,2]<.02;X[g,2]=.02
            VV=(X-P)/dt;VV[g,:2]*=.8
        pin0,C0=pin,C
        if f>=0 and f%2==0 and (30<=f/2<=135 or 180<=f/2<240):out[f//2]=((X-o)).astype(np.float32)
    np.savez('hero/cape.npz',**{str(k):v for k,v in out.items()});print(len(out),np.abs(X).max())
if __name__=='__main__':run()
