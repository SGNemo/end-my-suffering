"""Setzt die fertigen Bilder der Geschichte ein: python3 einbau.py <ordner mit story_*.png> ../../../assets
Sie heißen wie im Bildpaket (story_1_welt_bricht.png …) und ersetzen den Platzhalter mit demselben Namen. Danach im Spiel ansehen und bei Bedarf
Lichter und Fahrt in src/game/geschichtstext.ts nachziehen: Dort stehen Orte im Bild (1920 × 1080), etwa die Glut der Feuerstelle."""
import re, sys
from pathlib import Path
from PIL import Image, ImageOps
SZENEN = {'szene_neue_bosse': '2_neue_bosse', 'szene_ende_lang': '5_ende_lang'}  # eigene Namen im Bildpaket
von, ziel = Path(sys.argv[1]), Path(sys.argv[2]); n = 0
for f in sorted(von.iterdir()):
    m = re.fullmatch(r'story_(\d_\w+?|titelbild)(_neu)?\.(png|jpe?g|webp)', f.name, re.I)
    if not m and f.stem not in SZENEN: continue
    name = SZENEN.get(f.stem) or m[1].lower(); titel = name == 'titelbild'  # steht hinter dem Hauptmenü (src/game/titelbild.ts) und lädt beim Start
    z = ziel / ('p_titelbild.webp' if titel else f'p_story_{name}.webp')
    if not titel and f.stem not in SZENEN and not z.exists(): print('kein Platz in der Geschichte:', f.name); continue
    b = Image.open(f).convert('RGB'); ImageOps.fit(b, (1920, 1080), Image.LANCZOS).save(z, quality=88, method=6); print(f.name, b.size, '->', z.name); n += 1
print(n, 'Bilder eingesetzt')
