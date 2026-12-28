"""Schneidet die beiden offenen Flügel von Galgenrabe oder Hofgans aus ihrem Posenblatt: python -I fluegel.py <posenblatt.jpg> <werk>/form [galgenrabe|hofgans]"""
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
wer=sys.argv[3] if len(sys.argv)>3 else 'galgenrabe'; BR,AUS,MASS=dict(galgenrabe=(1300,(760,20,1260,340),1046),hofgans=(1600,(300,450,760,790),460))[wer]
B=Image.open(sys.argv[1]).convert('RGB'); s=B.width/BR; B=B.crop([int(v*s) for v in AUS]); F=B.width/MASS; a=np.asarray(B,np.float32)
def stueck(name,umriss,wurzel,weich):
    """umriss: grob um den Flügel, wurzel: Schultergelenk, weich: so weit läuft er dort in den Körper aus (Bildpunkte bei 1046 Breite)"""
    m=Image.new('L',B.size); ImageDraw.Draw(m).polygon([(x*F,y*F) for x,y in umriss],fill=255); m=np.asarray(m.filter(ImageFilter.GaussianBlur(2*F)),np.float32)/255
    grund=nd.gaussian_filter(np.where((np.abs(a-a[:8].mean((0,1))).max(-1)<16)[...,None],a,0),(40*F,40*F,0))/np.maximum(nd.gaussian_filter((np.abs(a-a[:8].mean((0,1))).max(-1)<16).astype(np.float32),40*F),1e-3)[...,None]
    if wer=='hofgans': grund=np.median(a[:20,:20],(0,1))   # weiße Federn, der Grund ist überall gleich grau
    d=np.abs(a-grund).max(-1); k=nd.binary_fill_holes(nd.binary_opening(d>17,iterations=1)); l,n=nd.label(k); k=l==1+np.argmax(nd.sum(k,l,range(1,n+1))); al=np.clip(nd.gaussian_filter(k.astype(np.float32),1.)*2-1,0,1)*m
    y,x=np.mgrid[:B.height,:B.width]/F; al*=np.clip(np.hypot(x-wurzel[0],y-wurzel[1])/weich,0,1)**.5 if weich else 1
    # unter dem Rand die Farbe der Feder weiterziehen, sonst bleibt ein grauer Saum
    i=nd.distance_transform_edt(al<.98,return_distances=False,return_indices=True); c=a[i[0],i[1]]; Image.fromarray(np.dstack([c,al*255]).clip(0,255).astype(np.uint8)).save(f'{sys.argv[2]}/{wer}_{name}.png')
if wer=='hofgans':   # Zahlen in Bildpunkten des 1600 breiten Blatts
    h=lambda *P:[(x-300,y-450) for x,y in P]
    stueck('nah',h((418,642),(434,624),(463,602),(483,577),(522,545),(600,507),(660,487),(712,472),(735,505),(730,552),(702,592),(655,628),(622,653),(582,683),(548,718),(517,748),(498,737),(487,702),(468,668),(440,658)),(125,192),8)
    stueck('fern',h((372,626),(375,570),(389,528),(418,496),(445,475),(482,498),(496,545),(490,566),(462,598),(432,628),(400,634)),(95,180),0)
else:
    stueck('nah',[(330,318),(368,272),(430,196),(540,138),(780,20),(935,5),(1015,120),(980,198),(890,232),(800,296),(730,352),(660,415),(606,442),(560,428),(500,388),(440,366),(385,352)],(350,320),22)
    stueck('fern',[(228,288),(184,205),(205,150),(238,78),(318,32),(390,52),(430,98),(452,150),(446,192),(395,240),(345,280)],(290,300),0)
