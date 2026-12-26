"""Bilder der neun Builds am Herdfeuer: python3 builds.py <ordner mit zuendung_*.jpg> <assets>
Die Fotos sind vom Auftraggeber. Sie werden nur verkleinert und bekommen den Namen des Builds im Code."""
import sys
from PIL import Image
quelle, ziel = sys.argv[1:3]
NAMEN = dict(gewitter='gewitter', donnerschlag='donner', henker='henker', blutpanzer='blutpanzer', gewitterruestung='ruestung', meute='meute', klingen='klingen', brand='brand', seuche='seuche')
for q, z in NAMEN.items():
    Image.open(f'{quelle}/zuendung_{q}.jpg').convert('RGB').resize((1440, 810), Image.LANCZOS).save(f'{ziel}/p_build_{z}.webp', quality=82, method=6)
