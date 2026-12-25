"""Macht aus dem Ruhebild jeder Figur ein Foto (SDXL, siehe ../bildki/LIES.md). haut.py legt es danach als Oberfläche auf die 3D-Figur.
WERK=<arbeitsordner> KI=<ordner mit modell/> python foto_ki.py name[:rauschen[:saat]] …   liest WERK/haut/<name>_vor.png, schreibt WERK/haut/<name>_foto.png"""
import os,sys
W=os.environ['WERK']+'/haut/'; os.environ['WERK']=os.environ['KI']; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../bildki'))
from modell import *
NEIN='painting, drawing, illustration, cartoon, 3d render, cgi, plastic, toy, figurine, miniature, action figure, doll, statue, glossy, smooth, clean, blurry, noise, text, watermark, extra limbs, deformed hands'
STIL='photograph, film still from a grim dark fairy tale movie, real life-size person or creature in a real place, weathered, dirty, worn, muted colors, extremely detailed texture, sharp focus, soft light, plain grey background, '
P=dict(
 riese='full body of a huge fat ogre, pale old human skin with pores, wrinkles, veins, warts, body hair and mud, greasy leather loincloth, heavy wooden club with rusty nails',
 koch='full body of a fat old sleeping medieval cook, wrinkled face with stubble, eyes closed, heavy stained linen apron, limp linen chef hat, grey wool shirt, one open empty hand, thorny green vines around the arm',
 ritter='full body of an empty haunted medieval plate armor, blackened steel, scratches, dents, rust, leather straps, rivets, torn red wool cape, halberd',
 waechter='full body of a gaunt old medieval night watchman, wrinkled face, long grey beard, heavy grey felted wool coat and cape with deep folds, frayed stitched hem, stains and mud, leather boots, halberd, lantern',
 kerze='full body of a servant whose head is a melting wax candle, dripping wax, worn black velvet tailcoat and trousers, purple velvet cape, brass candle snuffer',
 scheuche='full body of a scarecrow, burlap sack head with stitches, old felt hat, straw, faded torn blue linen coat, wooden pole, rusty sickle',
 kuechenjunge='full body of a medieval kitchen boy servant, brown wool cap, stained linen smock, wrinkled cloth, copper frying pan, thorny vines, leather shoes',
 nussknacker='full body of a tall haunted soldier carved from old driftwood, cracked weathered grey wood, almost all red paint peeled off, faded torn uniform cloth, tarnished brass, matted white beard, moth-eaten black bearskin hat',
 lebmann='full body of a man-shaped creature of burnt stale gingerbread, porous cracked crumbling crust, mold, broken dirty icing, deep cracks bleeding dark red jam, torn jagged mouth',
 gummi='monstrous bear made of dark cloudy red jelly, wet slime, dirt and leaves stuck to it, bubbles and swallowed bones inside, translucent flesh',
 apfel='rotten red apple with a jagged mouth, shrivelled wrinkled bruised skin, brown rot, grey mold, sunken eye sockets, rotting wet flesh, maggot, gnarled tree roots as legs, withered leaf',
 moorkroete='giant toad made of wet stone and moss, warty wet amphibian skin, lichen, green moss on the back, golden crown, amber eye',
 ratte='large brown rat, wet matted dirty fur, whiskers, pink feet, wearing a brass bell as a hat',
 pfeifratte='large brown rat, wet matted dirty fur, whiskers, wearing a small worn grey felt top hat, bone flute',
 musikanten='old grey donkey with shaggy fur and a worn teal wool blanket, a scruffy brown dog on its back, a grey cat on the dog, a rooster on top',
 wachhund='huge dark grey wolfhound, long shaggy matted dirty fur, wrapped in thorny rose vines, red roses')

p=lade(); p.vae.enable_tiling()
for a in sys.argv[1:]:
    n,k,s=(a.split(':')+['','',''])[:3]; I=Image.open(f'{W}{n}_vor.png').convert('RGB'); W0=I.size; g=float(os.environ.get('GROESSE',1)); w,h=(round(x*g/64)*64 for x in W0); I=I.resize((w,h),Image.LANCZOS)   # GROESSE=.7 auf Rechnern ohne AMX, dort dauert ein Schritt sonst Minuten
    bild(p,STIL+P[n],NEIN,w,h,int(s or 1),int(os.environ.get('SCHRITTE',24)),5.5,init=kodiere(p,I),noise=float(k or .5)).resize(W0,Image.LANCZOS).save(f'{W}{n}_foto{"_"+k+"_"+s if s else ""}.png'); print('FOTO',a,flush=True)
