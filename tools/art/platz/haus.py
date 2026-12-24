from lib import *
def stoffe():
    global PUTZ,BALKEN,ZIEGEL,SOCKEL,STEIN,RAHMEN
    PUTZ=[stoff('plastered_stone_wall',4.5,c,h,sat=.4) for c,h in (((1,.95,.85),1.5),((.8,.90,.95),1.25),((1,.84,.68),1.3))]; BALKEN=stoff('dark_wood',2.2,(.9,.85,.8),.24,sat=.6); ZIEGEL=stoff('grey_roof_tiles_02',3.4,(.72,.78,.95),.6,.8,.05); SOCKEL=stoff('castle_wall_slates',3.4,(.8,.88,.95),.7,sat=.4); STEIN=SOCKEL; RAHMEN=stoff('dark_wood',1.2,(.8,.8,.8),.3)
    return PUTZ,BALKEN,ZIEGEL,SOCKEL
def giebel(x,y,b,h0,hg,t,R,fenster,putz=0,over=.35,dz=0):
    """Fachwerkhaus mit Giebel zur Kamera: Sockel, vorkragendes Obergeschoss, Balken, Fenster. fenster(name) liefert den Stoff der Scheibe."""
    P=PUTZ[putz]; s1=h0*.56; kiste(x,y+t/2,0,b,t,.8,SOCKEL,0,.05); kiste(x,y+t/2,.75,b-.12,t-.1,s1-.75,P); kiste(x,y+t/2-over/2,s1,b+.25,t+over,h0-s1,P)
    yf=y-over; B=b+.25
    V=[(x-B/2,yf,h0),(x+B/2,yf,h0),(x,yf,h0+hg),(x-B/2,y+t,h0),(x+B/2,y+t,h0),(x,y+t,h0+hg)]; netz('g',V,[(0,1,2),(3,5,4)],P)
    for sx in (-1,1): # Dachflächen mit Überstand, leicht durchhängend
        l=math.hypot(B/2,hg); u=.45; ex=sx*(B/2+u*B/2/l*1.2); ez=h0-u*hg/l*1.2; n=8; V=[]
        for i in range(n+1):
            k=i/n; sa=-.10*math.sin(k*math.pi)
            for yy in (yf-.4,y+t): V+=[(x+ex*(1-k),yy,ez+(h0+hg+.12-ez)*k+sa),(x+ex*(1-k),yy,ez+(h0+hg+.12-ez)*k+sa+.14)]
        F=[(4*i,4*i+4,4*i+6,4*i+2) for i in range(n)]+[(4*i+1,4*i+3,4*i+7,4*i+5) for i in range(n)]+[(4*i,4*i+1,4*i+5,4*i+4) for i in range(n)]+[(0,2,3,1)]; netz('d',V,F,ZIEGEL)
        a=math.atan2(hg,B/2); o=kiste(x+sx*B/4,yf-.36,h0+hg/2-.12,l+.6,.10,.2,BALKEN); o.rotation_euler=(0,sx*a,0); o.location.z=h0+hg/2-.08
    bk=lambda cx,cz,w,h,rot=0,yy=yf: setattr(kiste(cx,yy-.045,cz,w,.12,h,BALKEN,0,.015),'rotation_euler',(0,rot,0))
    for z in (s1,h0-.18,(s1+h0)/2-.1): bk(x,z,B+.06,.2)
    n=max(3,int(B/1.05)); X=[x-B/2+.1+(B-.2)*i/n for i in range(n+1)]
    for q in X: bk(q,s1,.16,h0-s1)
    for q in (X[0],X[-2]): w=X[1]-X[0]; o=kiste(q+w/2,yf-.04,s1+.1,.13,.10,math.hypot(w,(h0-s1)/2),BALKEN); o.rotation_euler=(0,math.atan2(w,(h0-s1)/2)*(1 if q==X[0] else -1),0); o.location.x=q if q==X[0] else q+w
    bk(x,h0,.16,hg-.1); 
    for k in (.36,.68): bk(x,h0+hg*k,B*(1-k),.15)
    for sx in (-1,1): bk(x+sx*B/4,h0,.13,hg*.48)
    def fen(cx,cz,w,h,yy,name):
        kiste(cx,yy-.02,cz,w,.06,h,fenster(name)); 
        for dx,ww in ((-w/2,.09),(w/2,.09),(0,.05)): kiste(cx+dx,yy-.07,cz-.04,ww,.11,h+.08,RAHMEN)
        for dz,hh in ((-.05,.1),(h*.5,.05),(h-.03,.1)): kiste(cx,yy-.07,cz+dz,w+.14,.11,hh,RAHMEN)
        kiste(cx,yy-.14,cz-.12,w+.3,.24,.08,RAHMEN)
        for sx in (-1,1):
            if R.random()<.75: kiste(cx+sx*(w/2+.02+w*.24),yy-.10,cz-.02,w*.48,.05,h+.02,BALKEN,sx*R.uniform(-.35,-.05))
    for i in range(n):
        if (i%2==0)==(n%2==1) or R.random()<.25: fen((X[i]+X[i+1])/2,(s1+h0)/2+.12,.55,(h0-s1)*.33,yf,'oben')
    fen(x,h0+hg*.40,.5,.62,yf-.02,'dach'); tx=x+R.choice([-1,1])*b*.24
    kiste(tx,y-.03,0,.95,.12,min(1.95,s1-.2),BALKEN); kiste(tx,y-.1,min(1.95,s1-.2),1.2,.25,.16,RAHMEN); fen(x-(tx-x)*1.0,1.1,.9,.8,y,'unten')
    return x,yf,h0+hg
