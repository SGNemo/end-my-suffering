"""Kleinere Fassung großer Bilder, nur für den Demo-Link (`node tools/build.mjs --demo`), Repo und Windows-Programm behalten die volle Qualität.
python3 tools/demobilder.py <ablage>: legt je Bild `<name>` in die Ablage, sobald es damit mindestens 5 % kleiner wird. Unveränderte Bilder rechnet es nicht noch einmal.
Nur gemalte und fotografierte Farben. Bilder, in denen Zahlen stecken (Tiefe, Relief, Bewegung, Licht der Gegner), bleiben unberührt."""
import glob, hashlib, io, os, re, sys
from multiprocessing import Pool
from PIL import Image

GUETE, AB = 80, 60_000
NUR = re.compile(r'^(p_intro_|p_story_|p_ereignis_|p_ruf_|p_nah_|p_build_|karte_|geg_\w+_c$|platz_\w+_[cmfhpq]$|weg_\w+_[cm]$|p_blatt_(?!\w+_[zfh]$)|p_pose_(?!\w+_[zlh]$)|lager_)')
ablage = sys.argv[1]


def eins(f):
    name = os.path.basename(f); roh = open(f, 'rb').read(); marke = f'{ablage}/{name}.{hashlib.sha256(roh).hexdigest()[:12]}-{GUETE}'
    if os.path.exists(marke): return
    for alt in glob.glob(f'{ablage}/{name}*'): os.remove(alt)
    b = io.BytesIO(); Image.open(f).save(b, 'WEBP', quality=GUETE, method=6, alpha_quality=90, exact=True)
    if b.tell() < len(roh) * .95: open(f'{ablage}/{name}', 'wb').write(b.getvalue())
    open(marke, 'w').close()


if __name__ == '__main__':
    os.makedirs(ablage, exist_ok=True); assets = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets')
    with Pool() as p: p.map(eins, [f for f in sorted(glob.glob(assets + '/*.webp')) if NUR.match(os.path.basename(f)[:-5]) and os.path.getsize(f) >= AB])
