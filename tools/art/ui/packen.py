"""WERK=<arbeitsordner> python3 tools/art/ui/packen.py assets   legt die gerechneten Teile (eisen.py) und die Gesichter für die Medaillons nach assets/.
Gesichter: Ausschnitt aus dem Nahbild des Auftraggebers, Mitte x, y und halbe Breite, gemessen bei 200 Bildpunkten Höhe. Neuer Held oder Boss: eine Zeile in GESICHT."""
import json, os, sys
from PIL import Image
A = sys.argv[1] + '/'; W = os.environ.get('WERK', '.') + '/r/'; F, SP = 176, 8
GESICHT = dict(prinz=(60, 58, 46), grab=(62, 60, 45), russ=(60, 53, 52), schneid=(60, 60, 38), rot=(75, 70, 44), tromm=(60, 60, 44), blaubart=(74, 48, 46), einhorn=(62, 75, 42), faenger=(62, 50, 50), fee=(57, 60, 45), froschkoenig=(62, 64, 48), frost=(60, 56, 46), geist=(55, 56, 40), gloeckner=(90, 80, 75), hans=(60, 75, 45), heinrich=(55, 42, 38), hexe=(62, 55, 40), ilsebill=(62, 58, 42), irrlicht=(55, 60, 54), kater=(55, 55, 45), koenigin=(92, 100, 75), machandel=(60, 56, 50), marionette=(62, 58, 46), maus=(60, 46, 44), menschenfresser=(60, 82, 42), nixe=(62, 84, 34), rumpel=(65, 65, 46), sandmann=(60, 48, 42), schwestern=(68, 68, 48), taenzerin=(52, 60, 40), teufel=(54, 56, 42), tod=(55, 54, 42), wolf=(60, 80, 58), zahnfee=(62, 62, 40))
if os.path.isdir(W):
    for n in ('ring', 'fassung', 'balken', 'glied', 'kette', 'schild', 'klinge'):
        if os.path.exists(f'{W}ui_{n}.png'): Image.open(f'{W}ui_{n}.png').save(f'{A}ui_{n}.webp', quality=82, method=6, alpha_quality=90); print(n, os.path.getsize(f'{A}ui_{n}.webp'))
n = len(GESICHT); Z = (n + SP - 1) // SP; S = Image.new('RGB', (SP * F, Z * F))
for i, (k, (x, y, h)) in enumerate(GESICHT.items()):
    im = Image.open(f'{A}p_intro_{k}_nah.webp').convert('RGB'); m = im.height / 200; S.paste(im.resize((F, F), 1, tuple(q * m for q in (x - h, y - h, x + h, y + h))), (i % SP * F, i // SP * F))
S.save(f'{A}ui_gesichter.webp', quality=80, method=6); json.dump({'spalten': SP, 'zeilen': Z, 'namen': list(GESICHT)}, open(A + '../src/game/gesichter.json', 'w')); print('gesichter', os.path.getsize(f'{A}ui_gesichter.webp'))
