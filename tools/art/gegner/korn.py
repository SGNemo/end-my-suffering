"""Oberfläche ohne Bildmodell: malt Poren, Krümel und Flecken auf das Ruhebild (WERK/haut/<name>_vor.png -> _foto.png).
Für Figuren, bei denen foto_ki.py die Form umdeutet (Lebkuchen wurde zum Overall, der Apfel zum Kürbis).  python3 -I korn.py lebmann|apfel|moorkroete"""
import sys,os,numpy as np
from PIL import Image
from scipy import ndimage as nd
H=os.environ['WERK']+'/haut/'
ART=dict(lebmann=dict(korn=.20,poren=.95,fleck=.30,hell=.55),moorkroete=dict(korn=.16,poren=.5,fleck=.34,hell=.35),apfel=dict(korn=.07,poren=.35,fleck=.26,hell=.30))
for n in sys.argv[1:]:
    a=ART[n]; v=(np.asarray(Image.open(H+n+'_vor.png').convert('RGB'),np.float32)/255)**2.2; h,w=v.shape[:2]; r=np.random.default_rng(7)
    def rau(t): x=nd.gaussian_filter(r.normal(size=(h,w)),t); return x/x.std()
    p=np.clip(rau(2.1)-1.45,0,1.4)*np.clip(.6+.5*rau(26),0,1.5); k=np.clip(rau(1.7)-1.6,0,1.2)*np.clip(.5+.6*rau(30),0,1.5)   # Poren in Nestern, helle Krümel dazwischen
    m=np.exp(a['korn']*(.6*rau(.9)+.6*rau(2.2)+.4*rau(6))-a['poren']*p+a['hell']*k+a['fleck']*np.minimum(0,rau(18)+.35*rau(7)))
    satt=v.max(-1); m=np.where(satt>.62,m**.35,m)[...,None]   # Zähne, Augen und Zucker bleiben sauberer
    grund=np.abs(v-np.median(v[:12].reshape(-1,3),0)).max(-1)<.012; m=np.where(nd.binary_opening(grund,iterations=2)[...,None],1,m)   # der Grund bleibt glatt, daran erkennt haut.py den Umriss
    Image.fromarray((np.clip(v*m,0,1)**(1/2.2)*255).astype('uint8')).save(H+n+'_foto.png'); print('KORN',n)
