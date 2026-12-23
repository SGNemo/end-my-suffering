import numpy as np
from PIL import Image,ImageFilter,ImageDraw
from scipy.ndimage import gaussian_filter as G,zoom,map_coordinates
import os; Z=os.environ['WERK']+'/'; A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../assets/')
B,H=800,1140; R=np.random.default_rng(7)
def rausch(sk,okt=6,b=B,h=H,dehn=1):
    o=np.zeros((h,b));a=1;s=0
    for i in range(okt):
        n=max(2,int(sk*2**i)); g=R.random((int(n*h/b/dehn)+4,n+4)); z=zoom(g,(h/(g.shape[0]-3),b/(g.shape[1]-3)),order=3)[:h,:b]; o+=a*z;s+=a;a*=.55
    o/=s; return np.clip((o-.5)*2.2+.5,0,1)
yy,xx=np.mgrid[0:H,0:B]
def schein(x,y,r,p=2): return np.exp(-(((xx-x)**2+(yy-y)**2)/r**2)**(p/2))
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def grund(f,x=400,y=430,r=430,st=.5):
    n=rausch(2.2,7); n2=rausch(5,6); L=schein(x,y,r)*st*(.25+1.5*n**1.6*n2); im=np.stack([L*c for c in f],-1)+.012; return im
def buch(a,i):
    m=np.asarray(Image.open(A+f'natur_{a}.webp').convert('RGB')).astype(float)/255; h,w=m.shape[0]//8,m.shape[1]//8; return m[i//8*h:(i//8+1)*h,i%8*w:(i%8+1)*w]
def gross(m,x,y,b,h,ver=10,sp=False):
    n1=(rausch(7,5)-.5)*2; n2=(rausch(7,5)-.5)*2; n3=(rausch(26,4)-.5)*2;n4=(rausch(26,4)-.5)*2
    u=((xx+n1*ver+n3*ver*.35-x)/b+.5)*m.shape[1]; v=((yy+n2*ver+n4*ver*.35-y)/h+.5)*m.shape[0]
    if sp: u=m.shape[1]-u
    return np.stack([map_coordinates(m[...,k],[v,u],order=3,cval=0,mode='constant') for k in range(3)],-1)
def feuer(im,a,i,x,y,b,h,k=1,ver=10,sp=False,pal=((1,.93,.72),(1,.42,.06),(.55,.07,.01))):
    m=gross(buch(a,i),x,y,b,h,ver,sp); r=np.clip(m[...,0],0,1); d=rausch(14,5); e=r**2*1.7*(.72+.6*d)
    for f,(p,q,s,z) in zip(pal,((.62,1.4,1.5,1.6),(.14,.95,1.25,1.3),(.015,.42,.85,1))): im+=k*(sm(p,q,e)**z*s)[...,None]*np.array(f)
    return e
def rauch(im,a,i,x,y,b,h,f,k=1,sp=False):
    m=gross(buch(a,i),x,y,b,h,16,sp); d=np.clip(m[...,1],0,1); d=sm(.05,.6,d*(.6+.8*rausch(9,5)))*k; l=np.clip(m[...,2],0,1); im[:]=im*(1-d[...,None]*.85)+(d*(.12+l*.9))[...,None]*np.array(f)
def ding(n,g,w,x,y,key=(1,1,1),rim=(1,1,1),kk=1.5,kr=1.6,box=None,datei=None):
    def l(t):
        m=Image.open(Z+f'r/g_{n}_{t}.png').convert('RGBA') if datei is None else datei; m=m.crop(m.getbbox()); s=g/max(m.size); m=m.resize((int(m.width*s),int(m.height*s)),Image.LANCZOS).rotate(w,Image.BICUBIC,expand=True)
        o=Image.new('RGBA',(B,H)); o.paste(m,(int(x-m.width/2),int(y-m.height/2))); a=np.asarray(o).astype(float)/255; return a[...,:3]**1.0,a[...,3]
    k,a=l('k'); r,b=l('r') if datei is None else (k*0,a); return k*np.array(key)*kk+r*np.array(rim)*kr,a
def lege(im,d): c,a=d; im[:]=im*(1-a[...,None])+c*a[...,None]
def blitz(im,P,f,w=3,k=1,tiefe=0,kern=(1,1,1)):
    P=np.array(P,float)
    for i in range(7):
        q=[P[0]]
        for a,b in zip(P[:-1],P[1:]):
            d=b-a; l=np.hypot(*d); n=np.array([-d[1],d[0]])/max(l,1e-6); q+= [(a+b)/2+n*R.normal()*l*.115,b]
        P=np.array(q)
    SS=2; o=Image.new('L',(B*SS,H*SS)); D=ImageDraw.Draw(o); N=len(P)
    for i in range(N-1):
        ww=w*(1-.45*i/N)*(.75+.5*abs(np.sin(i*.05+w))); D.line([tuple(P[i]*SS),tuple(P[i+1]*SS)],fill=255,width=max(1,int(ww*SS)))
    c=np.asarray(o.resize((B,H),Image.LANCZOS)).astype(float)/255*k; F=np.array(f)
    im+=c[...,None]*np.array(kern)*1.3+G(c,3)[...,None]*F*1.5+G(c,14)[...,None]*F*2.2+G(c,60)[...,None]*F*3.2
    if tiefe<3:
        for _ in range(4 if tiefe==0 else 2):
            j=int(R.uniform(.12,.8)*N); r=P[min(j+6,N-1)]-P[j]; an=np.arctan2(r[1],r[0])+R.choice([-1,1])*R.uniform(.35,.9); l=np.hypot(*(P[-1]-P[0]))*R.uniform(.18,.42); blitz(im,[P[j],P[j]+l*np.array([np.cos(an),np.sin(an)])],f,w*.42,k*.7,tiefe+1,kern)
def funken(im,n,x,y,r,f,s=2.0,auf=0):
    o=np.zeros((H,B))
    for _ in range(n):
        a=R.uniform(0,6.28);d=r*R.random()**.6;px,py=x+np.cos(a)*d,y+np.sin(a)*d-auf*R.random()
        l=R.uniform(2,16);
        for t in np.linspace(0,1,int(l)+1):
            i,j=int(py+np.sin(a)*l*t),int(px+np.cos(a)*l*t)
            if 0<=i<H and 0<=j<B:o[i,j]=max(o[i,j],R.uniform(.5,1))
    c=G(o,.9)*s*2.2; im+=c[...,None]*np.array([1,.9,.75])*.8+(G(o,5)*s*9)[...,None]*np.array(f)
def fertig(im,n,vig=.8):
    im=np.clip(im,0,None); im=im+G(np.clip(im-.75,0,2),(18,18,0))*.8; im=1-np.exp(-im*1.35); im=im**1.05
    v=1-vig*np.clip(np.hypot((xx-400)/560,(yy-480)/760)-.35,0,1); im*=v[...,None]; im+=R.normal(0,.008,(H,B,1)); Image.fromarray((np.clip(im,0,1)*255).astype('uint8')).save(Z+f'r/kunst_{n}.png')
def tropfen(im,n,x,y,rich,str_,f=(.55,.01,.02)):
    for _ in range(n):
        a=np.radians(rich+R.normal()*24); d=str_*R.random()**.7; px,py=x+np.cos(a)*d,y+np.sin(a)*d+ .0006*d*d; g=R.uniform(1.5,9)*(1.15-d/str_*.6); l=g*R.uniform(1,3.2)
        dx,dy=xx-px,yy-py; u=dx*np.cos(a)+dy*np.sin(a); v=-dx*np.sin(a)+dy*np.cos(a); q=(u/l)**2+(v/g)**2; m=1-sm(.75,1.05,q); h=np.exp(-(((u+l*.25)/(l*.3))**2+((v+g*.35)/(g*.25))**2)); c=m[...,None]*np.array(f)*(.45+.75*np.clip(1-q,0,1))[...,None]+(h*m)[...,None]*np.array([1,.65,.6])*.8; im[:]=im*(1-m[...,None])+c
def klinge():
    im=grund((1,.05,.04),470,330,330,.75); rauch(im,'explosion',44,420,350,900,900,(.32,.02,.02),.35); lege(im,ding('dolch1',860,-38,400,360,(1,.82,.74),(1,.10,.07),1.9,1.9)); 
    tropfen(im,60,250,590,105,330); tropfen(im,24,620,130,-20,170); funken(im,22,400,360,380,(1,.2,.1),.8); fertig(im,'klinge')
def sturmauge():
    im=grund((.9,.58,.22),400,380,400,.42); rauch(im,'explosion',40,400,250,1100,800,(.20,.17,.15),.6); blitz(im,[(600,-20),(470,250)],(1,.66,.16),7); blitz(im,[(90,20),(300,300)],(1,.66,.16),4)
    lege(im,ding('kompass1',640,0,400,390,(1,.86,.66),(1,.72,.25),2.4,2.2)); im+=(schein(420,450,110)*.28)[...,None]*np.array([1,.75,.3]); blitz(im,[(470,250),(420,460)],(1,.66,.16),5); blitz(im,[(420,460),(720,700)],(1,.66,.16),3); blitz(im,[(420,460),(90,680)],(1,.66,.16),3); funken(im,50,420,460,320,(1,.65,.2),1); fertig(im,'sturmauge')
def phoenix():
    im=grund((1,.26,.04),400,330,420,.45); hinten=np.zeros_like(im); feuer(hinten,'flamme',20,400,180,800,820,.7,14); im+=hinten*sm(620,430,yy)[...,None]; lege(im,ding('kelch1',500,0,400,540,(1,.75,.5),(1,.45,.12),1.8,2.4)); f=np.zeros_like(im); feuer(f,'flamme',26,400,150,420,560,1.0,8); feuer(f,'flamme',44,360,190,260,440,.5,8,True); im+=f*sm(352,318,yy)[...,None]; funken(im,130,400,270,430,(1,.4,.08),1.2,120); fertig(im,'phoenix')
def bollwerk():
    im=grund((.08,.75,.72),440,380,380,.55); lege(im,ding('schild1',760,-9,400,400,(.8,.95,1),(.15,1,.95),.95,2.4)); 
    r=np.hypot((xx-400)/1.0,(yy-400)/1.2); im+=((np.exp(-((r-335)/5)**2)*.45+np.exp(-((r-335)/30)**2)*.22)*sm(.25,.8,rausch(4)))[...,None]*np.array([.2,1,.93]); funken(im,70,400,400,400,(.2,1,.9),.8); fertig(im,'bollwerk')
def zweites():
    im=grund((1,.55,.2),400,200,380,.5); lege(im,ding('kerze1',820,0,400,440,(1,.82,.6),(1,.66,.3),1.2,1.5)); im+=(schein(400,130,230)*.4)[...,None]*np.array([1,.55,.18]); [feuer(im,'flamme',i,x,y-34,96,130,1.1,3) for i,x,y in ((26,400,46),(30,232,112),(34,314,78),(28,316,140),(22,486,78),(38,484,140),(32,566,112))]; funken(im,60,400,260,380,(1,.6,.2),.8,200); fertig(im,'zweites')
def gewitter():
    im=grund((.9,.58,.2),440,360,400,.5); rauch(im,'explosion',36,400,120,1300,640,(.20,.17,.14),.7); blitz(im,[(520,-20),(400,780)],(1,.66,.14),10); blitz(im,[(200,-20),(250,520)],(1,.55,.1),3,.7); im+=(schein(400,780,150)*.8)[...,None]*np.array([1,.6,.2]); funken(im,130,400,760,260,(1,.6,.15),1.3,90); fertig(im,'gewitter')
def glocke():
    im=grund((1,.12,.08),400,360,380,.5); g=Image.open(A+'p_glocke.webp').convert('RGBA').crop((1280,1160,1920,1740))
    for rr in(270,350,440): r=np.hypot(xx-400,(yy-390)*1.0); im+=(np.exp(-((r-rr)/7)**2)*.22*sm(.3,.8,rausch(5)))[...,None]*np.array([1,.25,.15])
    lege(im,ding('x',560,0,400,370,(1,.74,.6),(1,.2,.1),1.15,0,datei=g)); funken(im,40,400,400,360,(1,.3,.1),.8); fertig(im,'glocke')
if __name__=='__main__':
    import sys
    for n in sys.argv[1:]: R=np.random.default_rng(11); globals()[n]()
