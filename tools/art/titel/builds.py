"""Bilder der neun Builds am Herdfeuer: python3 builds.py <ordner mit zuendung_<build>.jpg und zuendung_<build>_2.jpg> <assets>
Die Fotos sind vom Auftraggeber: das erste steht auf der Kachel, das zweite (`_gross`) groß vor dem Kamin. Sie werden nur verkleinert und bekommen den Namen des Builds im Code."""
import sys
from PIL import Image, ImageEnhance
quelle, ziel = sys.argv[1:3]
NAMEN = dict(gewitter='gewitter', donnerschlag='donner', henker='henker', blutpanzer='blutpanzer', gewitterruestung='ruestung', meute='meute', klingen='klingen', brand='brand', seuche='seuche', jagd='jagd')
HELLER = dict(meute=1.6, jagd=1.3)  # Spuren im Schlamm: im Original fast schwarz
for q, z in NAMEN.items():
    if len(sys.argv) > 3 and q not in sys.argv[3:]: continue
    Image.open(f'{quelle}/zuendung_{q}.jpg').convert('RGB').resize((1000, 563), Image.LANCZOS).save(f'{ziel}/p_build_{z}.webp', quality=82, method=6)
    g = Image.open(f'{quelle}/zuendung_{q}_2.jpg').convert('RGB').resize((1440, 810), Image.LANCZOS)
    ImageEnhance.Brightness(g).enhance(HELLER.get(q, 1)).save(f'{ziel}/p_build_{z}_gross.webp', quality=82, method=6)
