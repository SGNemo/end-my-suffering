"""Gemalter Prospekt für das verlassene Theater: Wald bei Mond, in breiten Pinselstrichen auf rissiger Leinwand. python3 kulisse.py <ziel.png>"""
import numpy as np,cv2,sys
W,H=2400,1100; R=np.random.default_rng(5); cv2.setRNGSeed(5)
def rausch(f,o=4):
    a=np.zeros((H,W),np.float32); k=1.
    for i in range(o): a+=k*cv2.resize(R.random((max(2,int(H/f*2**i)),max(2,int(W/f*2**i)))).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC); k*=.5
    return (a-a.min())/(a.max()-a.min())
y,x=np.mgrid[0:H,0:W].astype(np.float32); d=np.hypot(x-1560,y-330); h=np.clip(1.15-d/1500,0,1)[...,None]
b=np.float32([.05,.13,.15])*(1-h)+np.float32([.26,.42,.40])*h; b*=.75+.5*rausch(420)[...,None]
b=np.where(d[...,None]<118,np.float32([.80,.76,.56])*(.82+.3*rausch(90)[...,None]),b); b+=(np.exp(-np.maximum(d-118,0)/90)*.18)[...,None]*np.float32([1,.95,.7])
def strich(b,P,f,dick): cv2.polylines(b,[np.int32(P)],False,[float(v) for v in f],dick,cv2.LINE_AA)
# Wolkenbänder
for _ in range(60):
    cx,cy=R.uniform(0,W),R.uniform(60,520); l=R.uniform(160,520); n=18; t=np.linspace(0,1,n); f=np.float32([.16,.28,.29])*R.uniform(.7,1.5); strich(b,np.c_[cx+l*t,cy+14*np.sin(t*4+R.random()*6)],f,int(R.uniform(4,16)))
# Drei Reihen Tannen, hinten blass, vorn fast schwarz, jede aus Pinselhieben
for reihe,(y0,gr,far,zahl) in enumerate(((760,300,(.15,.27,.27),34),(900,470,(.075,.155,.155),22),(1080,700,(.025,.06,.065),13))):
    for i in range(zahl):
        cx=(i+R.uniform(-.3,.6))*W/zahl; g=gr*R.uniform(.7,1.15)
        if reihe>0 and abs(cx-1330)<270: g*=.42
        for k in range(26):
            t=k/25; yy=y0-g+g*t; w=g*.27*(t**.85)*R.uniform(.75,1.1)
            for s in (-1,1): f=np.float32(far)*R.uniform(.65,1.45); strich(b,[(cx,yy-6),(cx+s*w*.55,yy+g*.03),(cx+s*w,yy+g*.075+R.uniform(0,10))],f,int(max(3,g*.024)))
        cv2.line(b,(int(cx),int(y0-g*.2)),(int(cx),H),[float(v*.7) for v in far],int(g*.03))
# Kleines Schloss auf dem Hügel, ein Fenster leuchtet
for dx,w,hh in ((-120,60,190),(-40,90,130),(60,54,250),(130,44,160)):
    X=1330+dx; cv2.rectangle(b,(X,640-hh),(X+w,690),[.055,.115,.12],-1); cv2.fillPoly(b,[np.int32([(X-10,640-hh),(X+w/2,640-hh-w*1.5),(X+w+10,640-hh)])],[.04,.085,.09],cv2.LINE_AA)
for X,Y in ((1404,430),(1300,560),(1475,520)): cv2.rectangle(b,(X,Y),(X+12,Y+22),[.80,.62,.25],-1)
b[690:]=b[690:]*(1-.0)+0
# Leinwand: Gewebe, Knicke, Wasserflecken, abgeblätterte Farbe
b*=(.86+.14*np.sin(x*1.6)*np.sin(y*1.6)+.22*(rausch(6,2)-.5))[...,None]
for X in (590,1210,1815): b*=(1-.45*np.exp(-((x-X-6*np.sin(y/90))/5)**2)+.18*np.exp(-((x-X-14)/9)**2))[...,None]
f=rausch(260,5); b=np.where((np.abs(f-.60)<.006)[...,None],b*1.5+.03,np.where((f>.60)[...,None],b*np.float32([1.06,.94,.78]),b))
ab=(rausch(46,5)>.80)[...,None]; b=np.where(ab,np.float32([.40,.36,.27])*(.7+.5*rausch(20)[...,None]),b)
cv2.imwrite(sys.argv[1],np.uint8(np.clip(b,0,1)*255)[...,::-1])
