"""Kleinere Fassung großer Bilder, nur für den Demo-Link (`node tools/build.mjs --demo`), Repo und Windows-Programm behalten die volle Qualität.
python3 tools/demobilder.py <ablage>: legt je Bild `<name>` in die Ablage, sobald es damit mindestens 5 % kleiner wird. Unveränderte Bilder rechnet es nicht noch einmal.
Farben, dazu Relief der Orte und Wege und das Licht der Gegner. Tiefe und Bewegung (`_z`, `_v`, `_w`) bleiben unberührt, dort sieht man jeden Fehler als verzogene Figur."""
import glob, hashlib, io, os, re, sys
from multiprocessing import Pool
from PIL import Image

AB = 60_000
GUETE = lambda name: 80 if re.match(r'p_blatt_|p_pose_', name) else 62 if re.match(r'geg_\w+_l\.', name) else 68 if re.match(r'geg_\w+_c\.|platz_\w+_n\.|weg_\w+_n\.', name) else 72  # Helden, Gefährten und Bosse sieht man groß und hell, Gegner, Orte und Szenenbilder vertragen mehr
NUR = re.compile(r'^(p_intro_|p_story_|p_ereignis_|p_ruf_|p_nah_|p_build_|karte_|geg_\w+_[cl]$|platz_\w+_[cmfhpqn]$|weg_\w+_[cmn]$|p_blatt_(?!\w+_[zfh]$)|p_pose_(?!\w+_[zlh]$)|lager_)')
GROSS = re.compile(r'geg_\w+_[cl]\.|platz_\w+_n\.')  # große Bögen der Gegner: im Link zusätzlich auf drei Viertel verkleinert, die allergrößten auf 4,4 Millionen Punkte, dazu ihr Licht und das Relief der Orte auf 80 %
ablage = sys.argv[1]


def eins(f):
    name = os.path.basename(f); guete = GUETE(name); roh = open(f, 'rb').read(); marke = f'{ablage}/{name}.{hashlib.sha256(roh).hexdigest()[:12]}-{guete}{"-klein45" if GROSS.match(name) else ""}'
    if os.path.exists(marke): return
    for alt in glob.glob(f'{ablage}/{name}*'): os.remove(alt)
    b = io.BytesIO(); bild = Image.open(f)
    fest = not name.endswith('_c.webp')
    if GROSS.match(name) and (fest or bild.width * bild.height > 4e6): k = .8 if fest else min(.75, (4.4e6 / (bild.width * bild.height)) ** .5); bild = bild.resize((round(bild.width * k), round(bild.height * k)), Image.LANCZOS)  # der Zeichner rechnet in Anteilen des Bilds, die Maße im Atlas bleiben
    bild.save(b, 'WEBP', quality=guete, method=6, alpha_quality=90, exact=True)
    if b.tell() < len(roh) * .95: open(f'{ablage}/{name}', 'wb').write(b.getvalue())
    open(marke, 'w').close()


if __name__ == '__main__':
    os.makedirs(ablage, exist_ok=True); assets = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets')
    with Pool() as p: p.map(eins, [f for f in sorted(glob.glob(assets + '/*.webp')) if NUR.match(os.path.basename(f)[:-5]) and os.path.getsize(f) >= AB])
