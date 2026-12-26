"""Streifen für den großen Moment der Gefährten (src/game/ruf.ts): nur zugeschnitten aus den Nahbildern des Auftraggebers, nichts gezeichnet.
python3 -I ruf.py <ordner mit gefaehrten/ und neue-figuren/> <assets> [id,…]   schreibt p_ruf_<id>.webp (960 x 400)"""
import sys, cv2
AUS = dict(egel=('gefaehrten/egel_nah_neu', .285), priesterin=('gefaehrten/priesterin_nah_neu', .37), knecht=('gefaehrten/knecht_nah_neu', .33), kroete=('gefaehrten/kroete_nah_neu', .34), wolf=('gefaehrten/wolfswelpe_nah_neu', .37), irrlicht=('gefaehrten/moorfunke_nah_neu', .55),
  kraehe=('neue-figuren/kraehenhexe_nah', .33), knochen=('neue-figuren/knochenritter_nah', .31), ranke=('neue-figuren/dornenranke_nah', .31),
  schwan=('../ideen-wip/schwan_nah', .265), reh=('../ideen-wip/reh_nah', .46), falada=('../ideen-wip/falada_nah_2', .33), zinn=('../neue-figuren-25-12/zinnsoldat_nah', .43), maeher=('../neue-figuren-25-12/scheuche_nah', .41))  # Bild und Höhe der Augen
for n, (b, y) in AUS.items():
    if len(sys.argv) > 3 and n not in sys.argv[3].split(','): continue
    a = cv2.imread(f'{sys.argv[1]}/{b}.jpg'); H, W = a.shape[:2]; h = round(W / 2.4); o = max(0, min(H - h, round(H * y - h * .5))); a = cv2.resize(a[o:o + h], (960, 400), interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{sys.argv[2]}/p_ruf_{n}.webp', a, [cv2.IMWRITE_WEBP_QUALITY, 84])
