"""Grobe Farbskizzen, aus denen das Bildmodell die Orte der Ereignisse malt: im Arbeitsordner WERK `python3 skizzen.py [ort …]`, schreibt s_<ort>.png und jobs/<ort>.json für lauf.py.
Die Skizze legt Aufbau, Licht und Farbe fest (einfache Flächen, Verläufe, grobe Pinselstriche), das Rauschen (.6 bis .86), wie frei das Modell malt. Mehr Farbe in der Skizze heißt mehr Farbe im Bild."""
import json
from PIL import Image,ImageFilter
import numpy as np
N="photo, 3d render, anime, text, letters, frame, watermark, person, people, modern, blurry"
def j(n,p,saat=1,ref='ref_kalt',st=.4,neg='',noise=.96,init='schwarz.png',w=1344,h=768,sch=20,stil='gouache painting, thick angular brush strokes, dark ink outlines, stylized animated series background art, intricate detail, ',**k): json.dump(dict(p=p,n=(neg+', ' if neg else '')+N,w=w,h=h,schritte=sch,stil=stil,saat=saat,ref=ref,staerke=st,init=init,noise=noise,**k),open(f'jobs/{n}.json','w'))
import cv2,sys,os
W,H=1344,768; yy,xx=np.mgrid[:H,:W].astype('f4'); K=W/1920
rng=np.random.default_rng(3)
def grund(oben,unten): 
    v=(yy/H)[...,None]; return np.array(oben,'f4')*(1-v)+np.array(unten,'f4')*v
def gl(b,x,y,r,f,k=1,q=1): d=np.hypot(xx-x*K,(yy-y*K)*q)/(r*K); b+=np.exp(-d*d)[...,None]*np.array(f,'f4')*k; return b
def malen(b,n=2600,s=1.):
    o=np.ascontiguousarray(b.copy())
    for _ in range(n):
        x,y=rng.integers(W),rng.integers(H); w=rng.uniform(0,3.14); l=rng.uniform(12,40)*s; c=np.clip(b[y,x]*rng.uniform(.6,1.45),0,255); d=(np.cos(w)*l,np.sin(w)*l); cv2.line(o,(int(x-d[0]),int(y-d[1])),(int(x+d[0]),int(y+d[1])),[float(v) for v in c],int(rng.integers(5,20)*s),cv2.LINE_AA)
    return o
def pol(b,P,f): cv2.fillPoly(b,[np.round(np.array(P,'f4')*K).astype(int)],f,cv2.LINE_AA)
def ast(b,x,y,w,l,d,f,n=0):
    x2,y2=x+np.cos(w)*l,y+np.sin(w)*l; cv2.line(b,(int(x*K),int(y*K)),(int(x2*K),int(y2*K)),f,max(1,int(d*K)),cv2.LINE_AA)
    if d>4:
        for s in (-1,1): ast(b,x2,y2,w+s*rng.uniform(.2,.65),l*rng.uniform(.62,.9),d*.66,f)
def ab(b,n): Image.fromarray(np.clip(b,0,255).astype('u1')).save(n+'.png')
A=set(sys.argv[1:])
def an(n): return not A or n in A
J=lambda n,p,s,ref,st=.35,noise=.86,neg='': j(n,p,s,ref,st,neg,noise,'s_'+n+'.png',sch=18)
if an('karren'):
    b=grund((22,40,30),(8,16,12)); gl(b,690,400,620,(60,80,40)); cv2.circle(b,(int(690*K),int(400*K)),int(330*K),(205,200,130),-1); b=malen(b)
    for x0,w,h in((0,240,640),(200,200,520),(1180,210,560),(1370,250,700),(1600,330,820)):
        y=880-h; pol(b,[(x0,900),(x0,y+130),(x0+w*.5+rng.uniform(-30,30),y-60),(x0+w,y+130),(x0+w,900)],(14,22,18)); 
        for _ in range(4): X=x0+rng.uniform(.2,.75)*w; Y=y+rng.uniform(180,h*.7); pol(b,[(X,Y),(X+26,Y),(X+26,Y+44),(X,Y+44)],(200,140,50))
    pol(b,[(0,860),(1920,860),(1920,1080),(0,1080)],(22,34,26)); gl(b,700,980,500,(60,70,40),1,2.4); ast(b,1130,900,-1.7,210,26,(8,12,10)); ast(b,250,900,-1.4,190,24,(8,12,10)); ab(b,'s_karren')
    J('karren','crooked street of leaning gothic houses at night, gigantic pale yellow full moon behind, dead trees, hanging lanterns, iron cemetery gate, crows, green fog, wet cobblestones reflecting the moon',2,'ref_kalt')
if an('kerze'):
    b=grund((16,8,30),(46,26,62)); gl(b,960,640,620,(150,80,30)); 
    for x in(120,470,1450,1800): pol(b,[(x-50,0),(x+50,0),(x+36,760),(x-36,760)],(10,5,18))
    for i in range(420):
        y=560+(i/420)**1.5*560; k=.25+(y-560)/520*1.1; x=rng.uniform(0,1920); h=rng.uniform(60,190)*k; w=rng.uniform(16,34)*k; c=np.array((120,96,120))*(.35+.75*np.exp(-((x-960)/620)**2))*(.5+.5*k)+np.array((60,26,0))*np.exp(-((x-960)/420)**2); pol(b,[(x-w,y),(x-w*.9,y-h),(x+w*.9,y-h),(x+w,y)],[float(v) for v in c]); cv2.line(b,(int(x*K),int((y-h)*K)),(int(x*K),int((y-h-14*k)*K)),(5,3,8),2)
    ab(b,'s_kerze'); J('kerze','endless hall flooded with thousands of extinguished half melted candles, hills of dripping wax, violet darkness, thin smoke rising, huge gothic pillars, warm glow in the center',3,'ref_kalt')
if an('ritter'):
    b=grund((16,26,52),(26,44,74)); gl(b,1430,330,620,(70,110,170)); gl(b,700,240,380,(30,50,90)); b=malen(b)
    pol(b,[(980,620),(1040,330),(1080,330),(1090,210),(1130,150),(1170,210),(1180,360),(1290,360),(1300,110),(1350,20),(1400,110),(1410,420),(1600,420),(1620,230),(1660,170),(1700,230),(1710,500),(1920,560),(1920,760),(980,760)],(14,22,40))
    pol(b,[(0,800),(700,720),(1920,740),(1920,1080),(0,1080)],(32,44,66))
    for i in range(70):
        x=rng.uniform(0,1920); y=rng.uniform(760,1060); k=.3+(y-740)/300; h=230*k; a=rng.uniform(-.25,.25)*h; w=7*k; f=(120,150,190); pol(b,[(x-w,y),(x-w+a,y-h),(x+w+a,y-h),(x+w,y)],f); pol(b,[(x+a*.8-40*k,y-h*.78-5*k),(x+a*.8+40*k,y-h*.78-5*k),(x+a*.8+40*k,y-h*.78+5*k),(x+a*.8-40*k,y-h*.78+5*k)],f)
    ab(b,'s_ritter'); J('ritter','battlefield bridge at night, hundreds of old swords stuck in the ground like a graveyard, torn banners in the wind, ruined castle on a cliff behind, storm clouds with blue lightning, cold blue moonlight',4,'ref_kalt')
if an('galgen'):
    b=grund((52,66,104),(236,172,140)); b[int(690*K):]=grund((150,160,196),(84,96,140))[int(690*K):]; gl(b,900,660,500,(60,30,6),1,2.2); b=malen(b)
    pol(b,[(0,760),(500,660),(1000,720),(1920,690),(1920,1080),(0,1080)],(120,132,172))
    for i in range(16): x=760+i*64+rng.uniform(-16,16); h=rng.uniform(50,120); y=720; pol(b,[(x,y),(x,y-h),(x+26,y-h-44),(x+54,y-h),(x+54,y)],(40,40,62)); pol(b,[(x+20,y-h+20),(x+32,y-h+20),(x+32,y-h+38),(x+20,y-h+38)],(255,200,110))
    pol(b,[(300,800),(380,560),(360,300),(300,120),(420,60),(520,180),(500,420),(540,620),(640,810)],(22,18,28)); 
    for a,x,y,l in((-2.6,330,200,230),(-.5,470,180,300),(-.25,500,260,330),(-3.0,340,320,220),(-1.2,420,90,160),(-.75,460,110,300)): ast(b,x,y,a,l,40,(22,18,28))
    ab(b,'s_galgen'); J('galgen','one gigantic gnarled dead gallows tree on a snowy hill at winter dawn, hundreds of ravens on the branches, ropes and small lanterns hanging, crooked snowy village below, peach and blue sky, falling snow',5,'ref_kalt',.3)
if an('hochzeit'):
    b=grund((40,6,14),(90,16,26)); gl(b,1180,420,520,(150,50,24)); 
    for x in(60,420,900,1500,1860): pol(b,[(x-70,0),(x+70,0),(x+30,620),(x-30,620)],(60,8,16))
    for x,y,r in((1180,170,150),(560,110,120),(1720,120,120)): 
        for i in range(9): gl(b,x+(i-4)*r*.25,y+abs(i-4)*-6,16,(255,190,90))
    pol(b,[(840,560),(1360,560),(1920,1080),(300,1080)],(130,26,36))
    for i in range(7):
        k=.5+i*.22; y=600+i*62
        for s in(-1,1): x=1100+s*(300+i*95); pol(b,[(x-60*k,y+160*k),(x-50*k,y-60*k),(x-24*k,y-130*k),(x-s*70*k,y-100*k),(x+24*k,y-70*k),(x+60*k,y+160*k)],(12,8,14))
    ab(b,'s_hochzeit'); J('hochzeit','opulent gothic banquet hall, long table with crimson cloth in perspective, rows of black crow guests in suits sitting on both sides, chandeliers with many candles, red curtains, roses, silver plates, goblets',6,'ref_warm')
if an('hinterhalt'):
    b=grund((60,8,10),(150,30,18)); gl(b,1050,620,600,(120,40,10)); b=malen(b)
    for i in range(26):
        x=rng.uniform(0,1920); d=rng.uniform(14,70); pol(b,[(x-d,1080),(x-d*.4,0),(x+d*.4,0),(x+d,1080)],[float(v) for v in np.array((34,8,12))*(1.6-d/60)]); 
        for _ in range(3): ast(b,x,rng.uniform(100,600),rng.choice([-.6,-2.5])+rng.uniform(-.3,.3),110,12,(20,5,8))
    ab(b,'s_hinterhalt'); J('hinterhalt','haunted forest at night in red fog, twisted black trees like claws, many glowing eyes between the trunks, abandoned small child shoe and toy on the path, thorns, crimson light',7,'ref_warm')
if an('schuster'):
    b=grund((44,20,12),(26,12,8)); gl(b,1150,300,420,(150,70,20)); b=malen(b)
    for y in(150,420,700,950): pol(b,[(0,y),(1920,y+10),(1920,y+30),(0,y+20)],(58,30,16))
    for i in range(150):
        y=[150,420,700,950][i%4]; x=rng.uniform(0,1920); k=rng.uniform(.8,1.3); f=[float(v) for v in np.array([(90,44,22),(60,26,18),(120,64,30),(50,30,26)][rng.integers(4)])*rng.uniform(.6,1.3)]; pol(b,[(x,y),(x,y-90*k),(x+34*k,y-90*k),(x+38*k,y-34*k),(x+80*k,y-18*k),(x+84*k,y)],f)
    pol(b,[(110,60),(300,24),(560,50),(860,20),(1040,70),(1010,300),(1060,560),(1000,820),(1050,1030),(760,1000),(520,1050),(280,1010),(90,1040),(130,760),(70,520),(120,280)],(70,34,20)); ab(b,'s_schuster')
    J('schuster','cellar workshop of a cobbler, crooked shelves full of old boots and shoes, shoes hanging from the ceiling, big empty stretched leather hide in the center left, red thread spools, hammers, one oil lamp, warm brown light',10,'ref_warm')
AS=os.path.dirname(os.path.abspath(__file__))+'/../../../assets/p_ereignis_'
def alt(n,hinter=(0,0,0)):
    im=cv2.imread(AS+n+'.webp',-1).astype('f4'); a=im[...,3:]/255 if im.shape[2]==4 else 1; b=im[...,:3][...,::-1]*a+np.array(hinter,'f4')*(1-a); return cv2.resize(b,(W,H),interpolation=cv2.INTER_AREA)
def bogen(cx,w,y0,y1):  # gotischer Spitzbogen
    r=w*1.05; P=[(cx-w/2,y1)]; h=np.sqrt(r*r-(r-w/2)**2)
    for t in np.linspace(0,1,24): x=cx-w/2+t*w/2; P.append((x,y0+h-np.sqrt(max(0,r*r-(cx-w/2+r-x)**2))))
    return P+[(2*cx-x,y) for x,y in P[::-1]]
# Beichtstuhl: geschnitzte Wand mit drei Spitzbögen
b=grund((92,40,20),(60,22,14)); b=malen(b,1800,.8); m=np.zeros((H,W),'u1')
for x in range(20,1920,46): cv2.line(b,(int(x*K),0),(int(x*K),H),(50,18,10),2)
for cx in(260,960,1660):
    pol(b,bogen(cx,560,70,900),(140,66,30)); pol(b,bogen(cx,520,100,890),(70,26,14)); pol(b,bogen(cx,470,140,880),(8,3,5)); pol(m,bogen(cx,470,140,880),255)
for cx in(610,1310):
    for y,r in((190,70),): 
        for q in range(4): c=(int((cx+np.cos(q*1.571)*r*.55)*K),int((y+np.sin(q*1.571)*r*.55)*K)); cv2.circle(b,c,int(r*.62*K),(8,3,5),-1); cv2.circle(m,c,int(r*.62*K),255,-1)
    cv2.circle(b,(int(cx*K),int(430*K)),int(66*K),(168,92,52),-1); pol(b,[(cx-86,520),(cx+86,520),(cx+60,860),(cx-60,860)],(150,72,36)); 
pol(b,[(0,890),(1920,890),(1920,926),(0,926)],(160,80,38)); pol(b,[(560,936),(1360,936),(1360,1060),(560,1060)],(26,9,7)); ab(b,'s_beichte'); cv2.imwrite('m_beichte.png',m)
J('beichte','ornate gothic confessional screen carved from dark red wood, three pointed arch windows opening into pure black darkness, carved praying saints and thorn vines on the columns, wax candles, rich woodcarving, front view',21,'ref_warm',.35,.72,'faces in the dark')
# Grab: Rahmen aus Relief
b=alt('grab'); 
for k in range(60):
    t=k/59; w=3.1416*(1+t); x=960+np.cos(w)*700; y=(330 if k%1==0 else 0)+np.sin(w)*270; c=(int(x*K),int(y*K)); cv2.circle(b,c,int(34*K),(150,168,190) if k%2 else (90,104,124),-1); cv2.circle(b,c,int(16*K),(60,70,86),-1)
for s in(-1,1):
    for i in range(9): x=960+s*(690-10*np.sin(i)); y=380+i*66; cv2.circle(b,(int(x*K),int(y*K)),int(36*K),(140,156,178) if i%2 else (84,98,118),-1); cv2.circle(b,(int((x+8)*K),int((y-6)*K)),int(14*K),(50,60,76),-1)
for i in range(46): x=rng.uniform(150,1780); y=rng.uniform(940,1070); cv2.circle(b,(int(x*K),int(y*K)),int(rng.uniform(16,34)*K),(220,226,236),-1); cv2.line(b,(int(x*K),int(y*K)),(int(x*K),H),(40,66,56),3)
ab(b,'s_grab'); J('grab','huge ornate tombstone filling the view, smooth empty stone in the center, carved relief border of skulls, roses, angel wings and thorns, white lilies and grave candles in front, rainy cemetery at night, silver blue moonlight',22,'ref_kalt',.35,.66)
# Wiege
b=alt('wand'); 
for i in range(46): x=rng.uniform(260,1690); y=rng.uniform(170,900); f=(120,134,140); cv2.ellipse(b,(int(x*K),int(y*K)),(int(26*K),int(12*K)),rng.uniform(-40,40),0,360,f,-1); cv2.circle(b,(int((x+24)*K),int((y-12)*K)),int(8*K),f,-1); ast(b,x,y+20,rng.uniform(0,6),70,3,f)
for x,y,r in((180,980,60),(330,1010,40),(560,1000,54),(1160,1010,46),(1300,990,64)): cv2.circle(b,(int(x*K),int(y*K)),int(r*K),(90,96,104),-1); cv2.circle(b,(int(x*K),int((y-r*1.3)*K)),int(r*.62*K),(130,136,144),-1)
ab(b,'s_wiege'); J('wiege','abandoned nursery at night, three tall fields of moonlight on old wallpaper with painted birds, rabbits and thorn vines, broken dolls, teddy bear, wooden horse and toy blocks on the floor, shelves, pale mint silver light',23,'ref_kalt',.35,.66)
# Fuchs
b=alt('fuchs'); b=cv2.GaussianBlur(b,(0,0),6); b[int(560*K):]*=.6; 
for i in range(170): x=rng.uniform(260,1660); y=rng.choice([130,270,410,545])+rng.uniform(-60,0); 
for y in(140,285,430): pol(b,[(300,y),(1620,y),(1620,y+16),(300,y+16)],(110,60,24))
for i in range(130): y=[140,285,430][i%3]; x=rng.uniform(320,1600); h=rng.uniform(20,96); w=rng.uniform(10,34); pol(b,[(x-w,y),(x-w*.5,y-h),(x+w*.5,y-h),(x+w,y)],[float(v) for v in np.array([(210,150,50),(150,40,30),(90,60,40),(70,90,80)][i%4])*rng.uniform(.5,1.1)])
ab(b,'s_fuchs'); J('fuchs','secret gambling den of a thief, shelves overflowing with stolen treasure, golden goblets, clocks, masks, jewels, music boxes, candlesticks with lit candles, playing cards pinned to the wall, heavy red velvet curtains on both sides',24,'ref_warm',.35,.78,'fox, animal')
# Riesenkind: Land als Flickendecke
b=grund((14,16,50),(70,66,120)); 
for i in range(500): x=rng.uniform(0,1920); y=rng.normal(260-.25*(x-960),110); gl(b,x,y,rng.uniform(20,70),(16,14,26)) if i<90 else cv2.circle(b,(int(x*K),int(max(0,y)*K)),int(rng.integers(1,3)),(230,230,255),-1)
cv2.circle(b,(int(1330*K),int(210*K)),int(96*K),(246,240,210),-1)
def hue(x,n): return [(0,980),(300,700+30*n),(700,640),(1100,700),(1500,520),(1920,360+40*n)]
X=np.arange(0,1921,12); 
for n,base in((0,(74,66,120)),(1,(60,62,104)),(2,(44,50,86))):
    Y=[(620,560,640,600,430,330),(820,700,760,760,640,560),(960,900,900,940,860,800)][n]; Z=np.interp(X,(0,380,760,1150,1560,1920),Y); Z=cv2.GaussianBlur(Z.astype('f4').reshape(-1,1),(1,41),0).ravel()
    P=[(0,1080)]+list(zip(X,Z))+[(1920,1080)]; mm=np.zeros((H,W),'u1'); pol(mm,P,255); L=b.copy()
    for gy in range(-2,16):
        for gx in range(-1,18): 
            u=lambda i,k:(i*118+k*20,np.interp(i*118+k*20,X,Z)+k*84+gx*0); c=np.array(base,'f4')*rng.uniform(.6,1.5)+rng.uniform(-22,30,3)*np.array((1.3,.6,.9)); q=[u(gx,gy),u(gx+1,gy),u(gx+1,gy+1),u(gx,gy+1)]; pol(L,q,[float(v) for v in np.clip(c,0,255)]); cv2.polylines(L,[np.round(np.array(q)*K).astype(int)],True,(190,180,210),1,cv2.LINE_AA)
    b=np.where(mm[...,None]>0,L,b)
b=b.astype('f4'); b=np.ascontiguousarray(b)
for x,y in((1500,520),(1580,470),(1650,440),(1740,430),(1820,380),(1700,560),(1600,600),(1800,540),(1880,470),(1450,640),(1540,690)): h=rng.uniform(50,90); pol(b,[(x,y),(x,y-h),(x+26,y-h-46),(x+52,y-h),(x+52,y)],(34,30,56)); pol(b,[(x+16,y-h+18),(x+34,y-h+18),(x+34,y-h+42),(x+16,y-h+42)],(255,190,90))
ab(b,'s_riesenkind'); J('riesenkind','rolling hills made of a giant patchwork quilt blanket with stitched seams and embroidered flowers, tiny crooked village with glowing windows on the hill, huge moon, milky way night sky full of stars, lavender and indigo dream landscape',25,'ref_kalt',.25,.72)
# Schwerter des Ritters: drei übereinander
b=np.zeros((H,W,3),'f4'); b[:]=(6,8,14); m=np.zeros((H,W),'u1')
for i in range(3):
    y=128+i*256; S=lambda P:[(x/K,(y+v)/K) for x,v in P]
    kl=[[(250,-84),(1120,-76),(1324,0),(1120,76),(250,84)],[(250,-80),(1000,-88),(1180,-92),(1326,20),(1150,84),(250,78)],[(250,-74),(700,-84),(1190,-66),(1330,0),(1190,66),(700,84),(250,74)]][i]; pol(b,S(kl),(98,116,146)); pol(b,S([(250,-14),(1100,-8),(1240,0),(1100,8),(250,14)]),(60,74,100)); pol(m,S(kl),255)
    gr=[(196,-112),(262,-116),(268,116),(196,112)]; pol(b,S(gr),(150,110,60)); pol(m,S(gr),255); pol(b,S([(30,-30),(200,-34),(200,34),(30,30)]),(54,34,28)); pol(m,S([(30,-30),(200,-34),(200,34),(30,30)]),255); c=(36,y); cv2.circle(b,c,40,(160,120,66),-1); cv2.circle(m,c,40,255,-1); cv2.circle(b,(230,y),24,[(190,20,30),(30,90,200),(200,210,230)][i],-1)
ab(b,'s_klinge'); cv2.imwrite('m_klinge.png',m); J('klinge','three ornate ancient broadswords lying horizontally one above the other, engraved steel blades with scratches and frost, golden crossguards with gemstones, leather grips, black background',26,'ref_kalt',.35,.6)
# Brunnen
b=alt('schacht'); b=np.ascontiguousarray(b)
for i in range(170): w=rng.uniform(0,6.28); r=rng.uniform(.62,1.25); x=960+np.cos(w)*620*r; y=540+np.sin(w)*620*r; cv2.circle(b,(int(x*K),int(y*K)),int(rng.uniform(5,13)),(220,170,60) if i%3 else (90,230,200),-1)
ab(b,'s_brunnen'); J('brunnen','looking down into an ancient round wishing well, rings of carved stones with runes and little stone faces, moss, ferns, glowing teal mushrooms, countless gold coins on the ledges, tree roots, dark teal water in the center',27,'ref_kalt',.3,.62,'photo of a tunnel')
b=alt('kessel'); ab(b,'s_suppe'); J('suppe','top view into a huge black iron cauldron with bubbling swirling green soup, thick brush swirls, foam and herbs, carved runes on the rim, wooden kitchen floor with mushrooms, bones, candles and an open spell book',28,'ref_warm',.3,.6)
