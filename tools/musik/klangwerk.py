"""Kleines Tonstudio: Noten -> Instrumente (fluidsynth + MuseScore_General, MIT/CC0/gemeinfrei) -> Mischung.
Braucht: apt install fluidsynth musescore-general-soundfont; pip install numpy scipy pyloudnorm"""
import os, re, struct, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100
SF = '/usr/share/sounds/sf3/MuseScore_General_Full.sf3'
STUFE = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)

def ton(s):
    m = re.fullmatch(r'([A-G])([#b]?)(-?\d)', s); return 12 * (int(m[3]) + 1) + STUFE[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]]
def akk(s): return [ton(x) for x in s.split()]
def lied(s, t=0, v=80, okt=0, kurz=.95):
    """'A4:1.5 D5:.5 -:1' -> [(Schlag, Länge, Höhe, Anschlag)], '!' betont."""
    aus = []
    for x in s.replace('|', ' ').split():
        n, d = x.split(':'); d = float(d)
        if n != '-': laut = n.endswith('!'); aus.append((t, d * kurz, ton(n.rstrip('!')) + 12 * okt, v + (14 if laut else 0)))
        t += d
    return aus

class Spur:
    """bank 128 = Schlagzeug. hall = Anteil Raum, hp/lp = Grenzfrequenzen, vor = früher spielen (träge Streicher)."""
    def __init__(s, name, bank, prog, noten, g=1., pan=0., hall=.15, hp=None, lp=None, mensch=.006, regler=None, vor=0.):
        s.name, s.bank, s.prog, s.noten, s.g, s.pan, s.hall, s.hp, s.lp, s.mensch, s.regler, s.vor = name, bank, prog, noten, g, pan, hall, hp, lp, mensch, regler or {}, vor

def _vlq(n):
    b = [n & 127]; n >>= 7
    while n: b.append(n & 127 | 128); n >>= 7
    return bytes(reversed(b))
def spielen(sp, bpm, dauer, swing=0., saat=0):
    """Eine Spur trocken berechnen. swing verschiebt jede zweite Sechzehntel."""
    r = np.random.default_rng(saat + sum(map(ord, sp.name))); k = 9 if sp.bank == 128 else 0; ev = []
    if k == 0: ev.append((0, -3, bytes([0xB0, 0, sp.bank])))
    ev.append((0, -2, bytes([0xC0 | k, sp.prog])))
    for c, w in sp.regler.items(): ev.append((0, -1, bytes([0xB0 | k, c, w])))
    for t, d, p, v in sp.noten:
        q = t * 4; off = swing if abs(q - round(q)) < .01 and round(q) % 2 else 0
        a = max(0, (t + off * .25) * 60 / bpm + r.normal(0, sp.mensch) - sp.vor); e = a + max(.03, d * 60 / bpm); v = int(np.clip(v + r.normal(0, 4), 8, 127))
        ev += [(int(a * 960), 1, bytes([0x90 | k, p, v])), (int(e * 960), 0, bytes([0x80 | k, p, 0]))]
    ev.append((int(dauer * 960), 2, bytes([0xB0 | k, 64, 0]))); ev.sort(key=lambda x: (x[0], x[1])); b, l = b'', 0
    for t, _, m in ev: b += _vlq(t - l) + m; l = t
    b += b'\0\xff\x2f\0'
    with tempfile.TemporaryDirectory() as o:
        with open(f'{o}/a.mid', 'wb') as f: f.write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, 480) + b'MTrk' + struct.pack('>I', len(b)) + b)
        subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '.7', '-r', str(SR), '-o', 'synth.dynamic-sample-loading=1', '-O', 'float', '-T', 'raw', '-F', f'{o}/a.raw', SF, f'{o}/a.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        a = np.fromfile(f'{o}/a.raw', '<f4').reshape(-1, 2)
    n = int(dauer * SR); aus = np.zeros((n, 2)); a = a[:n]; aus[:len(a)] = a; return aus

def filt(a, hp=None, lp=None, ord=2):
    if hp: a = sosfilt(butter(ord, hp, 'high', fs=SR, output='sos'), a, axis=0)
    if lp: a = sosfilt(butter(ord, lp, 'low', fs=SR, output='sos'), a, axis=0)
    return a
def raum(a, lang=1.8, hell=5000, saat=3):
    r = np.random.default_rng(saat); n = int(lang * 1.3 * SR); t = np.arange(n) / SR; h = r.normal(size=(n, 2)) * np.exp(-6.9 * t / lang)[:, None]
    d = filt(h, 180, 1400, 1) * 1.3 + filt(h, 180, hell, 1) * np.exp(-4 * t / lang)[:, None]; d[:int(.012 * SR)] *= .1; d /= np.sqrt((d ** 2).sum(0)); return fftconvolve(a, d, axes=0)[:len(a)]
def leiern(a, tiefe=.0009, hz=.7):
    """Bandmaschine: Tonhöhe schwankt leicht."""
    n = np.arange(len(a)); w = tiefe * SR * (np.sin(2 * np.pi * hz * n / SR) + .35 * np.sin(2 * np.pi * 5.3 * n / SR) * .15); x = np.clip(n + w, 0, len(a) - 1); return np.stack([np.interp(x, n, a[:, c]) for c in (0, 1)], 1)
def knistern(n, saat=5):
    r = np.random.default_rng(saat); a = np.zeros((n, 2)); m = int(n / SR * 9); i = r.integers(0, n, m); a[i] = (r.normal(size=(m, 1)) ** 3) * r.uniform(.4, 1, (m, 2)); return filt(a, 900, 6500, 1) * .5 + filt(r.normal(size=(n, 2)), 400, 5000, 1) * .012
def ducken(n, zeiten, tiefe=.35, d=.16):
    e = np.ones(n)
    for t in zeiten:
        i = int(t * SR); m = min(n - i, int(d * 5 * SR))
        if m > 0: e[i:i + m] = np.minimum(e[i:i + m], 1 - tiefe * np.exp(-np.arange(m) / SR / d))
    return e[:, None]
def presse(a, schwelle=-16., ratio=2.2, an=.012, ab=.18):
    """Sanfter Kompressor, blockweise."""
    B = 64; m = np.sqrt((a ** 2).mean(1)); m = m[:len(m) // B * B].reshape(-1, B).max(1); y, e = 0., np.empty(len(m)); ka, kb = np.exp(-B / SR / an), np.exp(-B / SR / ab)
    for i, x in enumerate(m): k = ka if x > y else kb; y = k * y + (1 - k) * x; e[i] = y
    g = -np.maximum(0, 20 * np.log10(e + 1e-9) - schwelle) * (1 - 1 / ratio); return a * np.interp(np.arange(len(a)), np.arange(len(g)) * B, 10 ** (g / 20))[:, None]
def meister(a, lufs=-16.):
    import pyloudnorm as pl
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    m = pl.Meter(SR); a = filt(a, 32)
    a = presse(a * 10 ** ((-16 - m.integrated_loudness(a)) / 20)); a *= 10 ** ((lufs - m.integrated_loudness(a)) / 20)
    g = np.minimum(1, .8 / (np.abs(a).max(1) + 1e-9)); w = int(.006 * SR); g = uniform_filter1d(minimum_filter1d(g, w * 2 + 1), w); return a * g[:, None]
def mischen(spuren, bpm, dauer, swing=0., lang=1.8, hell=5000, extra=None, sicht=True):
    """extra(name, a) darf eine Spur nachbearbeiten."""
    with ThreadPoolExecutor(os.cpu_count()) as p: roh = list(p.map(lambda s: spielen(s, bpm, dauer, swing), spuren))
    ges = np.zeros((int(dauer * SR), 2)); nass = ges.copy(); stems = {}
    for s, a in zip(spuren, roh):
        a = filt(a, s.hp, s.lp)
        if extra: a = extra(s.name, a)
        # Alle Spuren auf gleiche Grundlautheit, g ist dann der echte Mischwert
        e = np.sqrt((a ** 2).mean(1)); laut = np.sqrt((e[e > e.max() * .05] ** 2).mean()) if e.max() > 0 else 1; a = a / laut * .1 * s.g
        w = (s.pan + 1) * np.pi / 4; a = a * np.array([np.cos(w), np.sin(w)]) * 1.414; stems[s.name] = a; ges += a; nass += a * s.hall
    return ges + raum(nass, lang, hell) * 1., stems
def schreiben(a, datei):
    from scipy.io import wavfile
    wavfile.write(datei, SR, (np.clip(a, -1, 1) * 32767).astype('<i2'))

# ---------- Schleifen ----------
RAND = .25  # Vor- und Nachlauf in Sekunden: mp3 fügt am Anfang Stille ein, deshalb springt das Spiel mitten im Material (musik.ts)
def schleife(m, lang):
    """Ausklang hinter dem Ende auf den Anfang legen, meistern, mit periodischem Rand zurückgeben."""
    n = int(round(lang * SR)); a = m[:n].copy(); r = m[n:]; a[:len(r)] += r; k = 3 * SR; b = meister(np.concatenate([a[-k:], a, a[:k]])); z = int(RAND * SR); return b[k - z:k + n + z]
def verstaerker(a, zerre=9., hell=4300):
    """Gitarrenverstärker: ganze Akkorde gemeinsam übersteuern, danach Lautsprecherbox."""
    from scipy.signal import resample_poly
    x = filt(a.mean(1)[:, None], 130)[:, 0]; e = np.abs(x); x = x / (np.sqrt((x[e > e.max() * .05] ** 2).mean()) + 1e-9); y = resample_poly(x, 4, 1); y = np.tanh(y * zerre * .5 + .15); y = np.tanh(y * 1.8); x = resample_poly(y, 1, 4)[:len(x)]
    # Stille bleibt still, sonst rauscht das Ausklingen
    h = sosfilt(butter(1, 18, 'low', fs=SR, output='sos'), np.abs(a).max(1)); x = x * np.clip(h / (h.max() * .035), 0, 1)
    x = filt(x[:, None], 85, hell, 4); return np.repeat(x + .55 * filt(x, 700, 2600, 1), 2, 1)
def echo(a, zeit, g=.3, n=4):
    d = int(zeit * SR); o = a.copy()
    for i in range(1, n + 1):
        if i * d < len(a): o[i * d:] += (a[:-i * d] if i % 2 else a[:-i * d, ::-1]) * g ** i
    return o
