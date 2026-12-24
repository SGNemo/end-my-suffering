"""Malt den alten Läufer für Blaubarts Gang (Farbe, geknüpft, ausgeblichen, abgetreten): python3 teppich.py <ordner>/tex/teppich.jpg"""
import numpy as np,cv2,sys,math,random
P=180; W,H=int(29*P),int(5.6*P); R=random.Random(8); rng=np.random.default_rng(3)
def rausch(f,okt=4):
    a=np.zeros((H,W),np.float32); k=1
    for o in range(okt): s=f*2**o; g=rng.random((max(2,int(H/P*s))+2,max(2,int(W/P*s))+2)).astype(np.float32); a+=k*cv2.resize(g,(W,H),interpolation=cv2.INTER_CUBIC); k*=.5
    a-=a.min(); return a/a.max()
NACHT,BLAU,ROST,OCKER,CREME,GRUEN=[np.array(c,float)[::-1] for c in ((16,20,40),(34,46,84),(92,30,24),(138,98,48),(164,146,112),(44,58,44))]
B=np.zeros((H,W,3),np.uint8); B[:]=NACHT
def c(f): return tuple(int(v) for v in f)
def blume(x,y,r,n,farben,dr=0,sy=1.,au=.24):
    for i,f in enumerate(farben):
        q=r*(1-i/len(farben)); t=np.linspace(0,math.tau,120); s=q*(1-au+2*au*np.abs(np.cos(n*t/2))**.7)/(1+au); pts=np.stack([x+s*np.cos(t+dr),y+sy*s*np.sin(t+dr)],1); cv2.fillPoly(B,[np.int32(pts*16)],c(f),cv2.LINE_AA,4)
def blatt(x,y,w,l,f):
    t=np.linspace(0,1,14); b=.24*l*np.sin(t*math.pi)**.8; u=np.concatenate([t*l,t[::-1]*l]); v=np.concatenate([b,-b[::-1]]); pts=np.stack([x+u*math.cos(w)-v*math.sin(w),y+u*math.sin(w)+v*math.cos(w)],1); cv2.fillPoly(B,[np.int32(pts*16)],c(f),cv2.LINE_AA,4)
def ranke(pts,f,br):
    cv2.polylines(B,[np.int32(np.array(pts)*16)],False,c(f),br,cv2.LINE_AA,4)
# Feld: Medaillons, jedes anders, dazwischen Ranken mit Blüten
m=H/2; x=.2*P; k=0
for sgn in (1,-1):
    for ph in (0,1.3): 
        pts=[(x_,m+sgn*P*(.95*math.sin(x_/P*1.9+ph)*.8+.35*math.sin(x_/P*.7))) for x_ in range(0,W,12)]; ranke(pts,OCKER*.62,5)
        for i in range(3,len(pts)-3,5): a=math.atan2(pts[i+1][1]-pts[i][1],pts[i+1][0]-pts[i][0]); s=1 if i%2 else -1; blatt(*pts[i],a+s*.9,R.uniform(22,42),R.choice((GRUEN,OCKER*.8,BLAU*1.2,ROST)))
        for i in range(9,len(pts),23): blume(*pts[i],R.uniform(17,30),R.choice((5,6,8)),(CREME*.8,ROST,OCKER),R.random()*6)
for i in range(int(W/P*7)): x_,y_=R.random()*W,(1.0+R.random()*3.6)*P; blatt(x_,y_,R.random()*6,R.uniform(16,34),R.choice((BLAU*.9,GRUEN,ROST*.7,OCKER*.5))); R.random()<.4 and blume(x_,y_,R.uniform(9,15),5,(OCKER*.7,ROST*.8),R.random()*6)
while x<W+P:
    g=R.uniform(.98,1.18)*P; n=R.choice((8,8,12)); blume(x,m,g*1.35,n,(OCKER*.7,NACHT*1.2,NACHT*1.3,OCKER*.55,BLAU*.8,BLAU*.75,CREME*.5,ROST*.8,ROST*.75,NACHT,OCKER*.7),R.random()*.2,.96,.07)
    for i in range(n): a=math.tau*(i+.5)/n; blatt(x+g*.42*math.cos(a),m+g*.40*math.sin(a),a,.42*P,OCKER*.62 if i%2 else GRUEN)
    blume(x,m,g*.42,n,(OCKER*.6,NACHT,ROST*.85,CREME*.6,NACHT),0,.96,.14)
    for i in range(n): a=math.tau*i/n+.2; blume(x+g*.98*math.cos(a),m+g*.94*math.sin(a),.13*P,5,(CREME*.8,BLAU*.8,OCKER),a)
    for s in (1,-1): blatt(x+s*g*1.36,m,0 if s>0 else math.pi,.55*P,ROST); blume(x+s*g*2.0,m,.16*P,6,(OCKER,NACHT,CREME*.8))
    x+=R.uniform(3.4,3.8)*P; k+=1
# Bordüre: drei Streifen, breite Mitte mit Blüten
for s in (0,1):
    Y=lambda v:int((v if s==0 else 5.6-v)*P)
    for a,b_,f in ((0,.86,NACHT*.8),(.06,.12,OCKER*.8),(.16,.70,ROST*.85),(.74,.80,OCKER*.8)): cv2.rectangle(B,(0,Y(a)),(W,Y(b_)),c(f),-1)
    i=0; x=.3*P
    while x<W:
        y=Y(.43); (blume(x,y,.20*P,8,(CREME*.78,NACHT,OCKER,ROST),R.random()) if i%2==0 else blume(x,y,.15*P,4,(BLAU*1.1,CREME*.7,NACHT),.78)); 
        for w in (.5,-.5,math.pi-.5,math.pi+.5): blatt(x+.16*P*math.cos(w),y+.16*P*math.sin(w),w,.20*P,GRUEN*1.1 if i%3 else OCKER*.8)
        x+=R.uniform(.50,.56)*P; i+=1
I=B.astype(np.float32)
# Handgeknüpft: Muster zittert, Farbbäder wechseln in Streifen quer
dx=(rausch(1.5)-.5)*14; dy=(rausch(1.5)-.5)*14; gx,gy=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32)); I=cv2.remap(I,gx+dx,gy+dy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
I*=(.82+.36*np.interp(np.arange(W),np.linspace(0,W,90),rng.random(90)))[None,:,None]
I*=(.80+.40*rng.random((H//2+1,W//2+1)).repeat(2,0).repeat(2,1)[:H,:W])[...,None]
# Ausgeblichen, abgetreten in der Mitte, Kettfäden kommen durch, Flecken und Staub
g=I.mean(2,keepdims=True); I=I*.62+g*.38
ab=np.clip((rausch(.9,6)*1.0+.28*np.exp(-((gy/H-.52)/.22)**2)-.84)/.11,0,1)[...,None]; kette=np.array([62,76,88],np.float32)*(.72+.5*((np.arange(H)%5)<2))[:,None,None]; I=I*(1-.85*ab)+kette*.85*ab
I*=(.42+.85*rausch(.35,5))[...,None]; I*=(1-.55*np.clip((rausch(.8,4)-.66)/.1,0,1))[...,None]
cv2.imwrite(sys.argv[1],np.clip(I,0,255).astype(np.uint8),[1,92])
