"""Schneidet die beiden offenen Flügel des Galgenraben aus seinem Posenblatt (zweite Haltung): python -I fluegel.py <galgenrabe_posen.jpg> <werk>/form"""
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
B=Image.open(sys.argv[1]).convert('RGB'); s=B.width/1300; B=B.crop([int(v*s) for v in (760,20,1260,340)]); F=B.width/1046; a=np.asarray(B,np.float32)
def stueck(name,umriss,wurzel,weich):
    """umriss: grob um den Flügel, wurzel: Schultergelenk, weich: so weit läuft er dort in den Körper aus (Bildpunkte bei 1046 Breite)"""
    m=Image.new('L',B.size); ImageDraw.Draw(m).polygon([(x*F,y*F) for x,y in umriss],fill=255); m=np.asarray(m.filter(ImageFilter.GaussianBlur(2*F)),np.float32)/255
    grund=nd.gaussian_filter(np.where((np.abs(a-a[:8].mean((0,1))).max(-1)<16)[...,None],a,0),(40*F,40*F,0))/np.maximum(nd.gaussian_filter((np.abs(a-a[:8].mean((0,1))).max(-1)<16).astype(np.float32),40*F),1e-3)[...,None]
    d=np.abs(a-grund).max(-1); k=nd.binary_fill_holes(nd.binary_opening(d>17,iterations=1)); l,n=nd.label(k); k=l==1+np.argmax(nd.sum(k,l,range(1,n+1))); al=np.clip(nd.gaussian_filter(k.astype(np.float32),1.)*2-1,0,1)*m
    y,x=np.mgrid[:B.height,:B.width]/F; al*=np.clip(np.hypot(x-wurzel[0],y-wurzel[1])/weich,0,1)**.5 if weich else 1
    # unter dem Rand die Farbe der Feder weiterziehen, sonst bleibt ein grauer Saum
    i=nd.distance_transform_edt(al<.98,return_distances=False,return_indices=True); c=a[i[0],i[1]]; Image.fromarray(np.dstack([c,al*255]).clip(0,255).astype(np.uint8)).save(f'{sys.argv[2]}/galgenrabe_{name}.png')
stueck('nah',[(330,318),(368,272),(430,196),(540,138),(780,20),(935,5),(1015,120),(980,198),(890,232),(800,296),(730,352),(660,415),(606,442),(560,428),(500,388),(440,366),(385,352)],(350,320),22)
stueck('fern',[(228,288),(184,205),(205,150),(238,78),(318,32),(390,52),(430,98),(452,150),(446,192),(395,240),(345,280)],(290,300),0)
