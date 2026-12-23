"""Die Musik im Spiel: python3 stuecke.py <ordner> [walzer|nachtbeat|kampf|boss]. Schreibt nahtlose Schleifen als mp3 und wav.
Alle Stücke nutzen dasselbe Thema. Danach mp3 nach assets/ kopieren, Längen und Einstiege (Ausgabe) nach src/game/musik.ts."""
import sys, os, subprocess
from klangwerk import *
THEMA4 = 'A4:1.5 D5:.5 F5:1 E5:1 | D5:2 C5:1 D5:1 | Bb4:1.5 D5:.5 G5:1 F5:1 | E5:2 C#5:1 A4:1 | A4:1.5 D5:.5 F5:1 A5:1 | G5:1 F5:1 C5:2 | Bb4:1 D5:1 E5:1 C#5:1 | D5:4'
THEMA3 = 'A4:1 D5:1 F5:1 | E5:.5 D5:1.5 Bb4:1 | Bb4:1 D5:1 G5:1 | E5:2 C#5:1 | A4:1 D5:1 A5:1 | G5:.5 F5:.5 C5:2 | Bb4:1 E5:1 C#5:1 | D5:3'
OBEN = 'D5:1.5 E5:.5 F5:2 | D5:1.5 F5:.5 Bb5:2 | A5:3 G5:.5 F5:.5 | G5:2 E5:2 | D5:1.5 G5:.5 Bb5:2 | A5:2 F5:2 | E5:2 C#5:2 | A5:4'
# Zweite Stimme zu OBEN, meist Terzen und Sexten darunter
UNTEN = 'A4:1.5 C5:.5 D5:2 | Bb4:1.5 D5:.5 F5:2 | F5:3 E5:.5 C5:.5 | E5:2 C5:2 | Bb4:1.5 D5:.5 G5:2 | F5:2 D5:2 | C#5:2 A4:2 | C#5:4'
# Gitarrensolo über MOLL
SOLO = 'D5:.5 F5:.5 A5:.5 D6!:1 C6:.5 A5:.5 F5:.5 | Bb5!:1 A5:.5 F5:.5 D5:.5 F5:.5 Bb4:1 | G4:.25 Bb4:.25 D5:.25 G5:.25 Bb5!:1 A5:.5 G5:.5 F5:.5 D5:.5 | E5!:1.5 C#5:.5 A4:.5 C#5:.5 E5:.5 G5:.5 | A5:.25 F5:.25 D5:.25 F5:.25 A5:.25 F5:.25 D5:.25 F5:.25 A5:.25 D6:.25 A5:.25 F5:.25 D6!:1 | C6!:1 A5:.5 F5:.5 C6:.25 A5:.25 F5:.25 A5:.25 C6:1 | Bb5:.5 G5:.5 D5:.5 G5:.5 A5:.5 E5:.5 C#5:.5 E5:.5 | D5:.5 F5:.5 A5:.5 D6!:2.5'
# Kurze Rufe der Sologitarre über dem Riff
RUFE = 'D5!:1.5 F5:.5 -:2 | -:2 G5:.5 F5:.5 D5:1 | A5!:1.5 G5:.5 -:2 | -:1 F5:.25 G5:.25 A5:.5 C6:.5 A5:1.5'
NACH = 4.  # Sekunden Ausklang

def walzer():
    """Menü und Karte."""
    bpm, T = 138, 24; W = 8
    ch = ['D3 F3 A3', 'D3 F3 Bb3', 'D3 G3 Bb3', 'C#3 E3 A3', 'D3 F3 A3', 'C3 F3 A3', 'C#3 E3 G3', 'D3 F3 A3']; ba = ['D2', 'Bb1', 'G1', 'A1', 'D2', 'F1', 'A1', 'D2']
    ch2 = ['D3 G3 Bb3', 'D3 F3 A3', 'Eb3 G3 Bb3', 'D3 F3 A3', 'D3 G3 Bb3', 'D3 F3 A3', 'D3 G#3 B3', 'C#3 G3 A3']; ba2 = ['G1', 'D2', 'Eb2', 'D2', 'G1', 'F1', 'E1', 'A1']
    B = 'G3:.5 A3:.5 Bb3!:1 D4:1 | A3:1 F3:1 D3:1 | G3:.5 Bb3:.5 Eb4!:1 G4:1 | F4:1 D4:2 | Bb3:.5 C4:.5 D4!:1 G4:1 | F4:1 D4:1 A3:1 | G#3!:1 B3:1 D4:1 | C#4:1 E4:1 A3:1'
    zupf, bass, harfe, chor, tuba = [], [], [], [], []
    #        Harmonie, Zupfen, Chor und Tuba, Harfe
    plan = [(0, 0, 0, 1), (0, 1, 0, 0), (1, 1, 0, 0), (0, 1, 1, 2), (1, 0, 0, 2), (0, .7, 0, 1), (1, 1, 0, 0), (0, 1, 1, 2)]
    for k, (h, z, c, ha) in enumerate(plan):
        C, Q = (ch2, ba2) if h else (ch, ba)
        for i in range(8):
            t = k * T + i * 3; a = akk(C[i])
            if z: bass.append((t, .9, ton(Q[i]), 92 * z)); zupf += [(t + q, .5, p + 12, 70 * z) for q in (1, 2) for p in a]
            elif k: bass.append((t, 2.5, ton(Q[i]), 62))
            if c: chor += [(t, 2.95, p + 12, 62) for p in a]; tuba.append((t, .8, ton(Q[i]), 80))
            if ha == 1 and (i >= 2 or k): harfe += [(t + j, 2.5, p, 50) for j, p in enumerate(a)]
            if ha == 2: harfe += [(t + j * .5, 1.5, p + 12, 58) for j, p in enumerate([a[0], a[1], a[2], a[0] + 12, a[2], a[1]])]
    voll = [1, 2, 3, 6, 7]
    holz = [(k * T + i * 3 + q, .2, p, v) for k in (2, 6) for i in range(8) for q, p, v in ((0, 76, 70), (1, 77, 48), (2, 77, 52), (2.5, 77, 40))]
    bes = [(k * T + i * 3 + q, .3, p, v) for k in voll for i in range(8) for q, p, v in ((0, 36, 62), (1, 38, 42), (2, 38, 48))]
    S = [Spur('spieluhr', 0, 10, lied(THEMA3, 0, 88, 1) + lied(THEMA3, 3 * T, 84, 1) + lied(B, 4 * T, 78, 2) + lied(THEMA3, 7 * T, 84, 1), 1.1, .12, .5, mensch=.012), Spur('harfe', 0, 46, harfe, .5, -.35, .45),
         Spur('klarinette', 0, 71, lied(THEMA3, T, 78, 0, .97) + lied(B, 6 * T, 66, 1, .8), .8, .18, .3, regler={1: 18}), Spur('fagott', 0, 70, lied(B, 2 * T, 88, 0, .6) + lied(B, 6 * T, 84, 0, .6), .9, -.12, .25),
         Spur('cello', 0, 42, lied(THEMA3, 5 * T, 84, -1, 1.0), .85, .1, .35, regler={1: 20}, vor=.05), Spur('zupf', 0, 45, zupf, .62, .3, .3, hp=140), Spur('bass', 0, 32, bass, .95, -.1, .2),
         Spur('geigen', 20, 49, lied(THEMA3, 3 * T, 84, 0, 1.0) + lied(THEMA3, 7 * T, 84, 0, 1.0), .62, -.3, .4, vor=.11), Spur('chor', 0, 52, chor, .34, 0, .5, hp=200, vor=.05), Spur('tuba', 0, 58, tuba, .34, .1, .25),
         Spur('holz', 128, 48, holz, .34, .4, .3), Spur('besen', 128, 40, bes, .42, 0, .2, lp=7000)]
    lang = W * T * 60 / bpm; m, st = mischen(S, bpm, lang + NACH, 0, 2.0); return m, st, S, bpm, lang, [0]

def _trommel(art, r):
    n = int(.5 * SR); t = np.arange(n) / SR
    if art == 'k': a = np.sin(2 * np.pi * (47 * t + 2.6 * (1 - np.exp(-t / .028)))) * np.exp(-t / .13) + filt(r.normal(size=n), None, 2500) * np.exp(-t / .004) * .3
    else: a = np.sin(2 * np.pi * 186 * t) * np.exp(-t / .05) * .5 + filt(r.normal(size=n), 700, 5200) * (np.exp(-t / .07) * .8 + np.exp(-((t - .012) / .004) ** 2) * .4)
    return np.tanh(a * 1.5) * .7
def nachtbeat():
    """Shop und ruhige Ereignisse."""
    bpm = 82
    vo = [('F3 A3 C4', 'D2'), ('F3 A3 D4', 'Bb1'), ('F3 Bb3 D4', 'G1'), ('G3 Bb3 C#4', 'A1'), ('F3 A3 C4', 'D2'), ('G3 A3 C4', 'F1'), None, ('F3 A3 C4 E4', 'D2')]
    fl = [('F3 Bb3 D4 A4', 'G1'), ('E3 A3 C4 G4', 'A1'), ('F3 A3 D4', 'Bb1'), ('G3 Bb3 C#4', 'A1')]; ruhe = [('F3 A3 C4 E4', 'D2'), ('F3 A3 D4', 'Bb1'), ('F3 Bb3 D4 A4', 'G1'), ('G3 Bb3 C#4', 'A1')]
    folge = vo + fl + vo + ruhe; ep, bass = [], []
    def takt(t, v, b, lang=4):
        a = akk(v); p = ton(b); ep.extend((t + j * .012, 1.4, x, 68) for j, x in enumerate(a)); bass.append((t, 1.3, p, 96))
        if lang > 2: ep.extend((t + 1.75, lang - 1.9, x, 52) for x in a); bass.extend([(t + 1.75, .6, p, 78), (t + 2.5, .9, p + 7, 84), (t + 3.5, .4, p + 12, 66)])
    for i, x in enumerate(folge):
        if x: takt(i * 4, *x)
        else: takt(i * 4, 'F3 Bb3 D4', 'G1', 2); takt(i * 4 + 2, 'G3 Bb3 C#4', 'A1', 2)
    koto = lied(THEMA4, 0, 86, 0, 1.2) + [(3.92, .1, ton('E5'), 52), (15.75, .2, ton('C#5'), 50), (29, .5, ton('A4'), 58), (29.5, .5, ton('F4'), 54), (30, 1.5, ton('D4'), 60), (23, .5, ton('A4'), 56), (23.5, .4, ton('C5'), 50)]
    koto += lied('-:2.5 A4:.5 D5:1 | -:4 | -:2.5 G4:.5 D5:1 | -:4 | -:2.5 A4:.5 F5:1 | -:4 | -:4 | -:1 A4:.5 F4:.5 D4:2', 48, 56, 0, 1.2)
    floete = lied('-:.5 D5:.5 F5:1 G5:.5 A5:1.5 | -:.5 G5:.5 E5:1 C5:2 | -:.5 D5:.5 F5:.5 G5:.5 F5:1 D5:1 | E5:1.5 D5:.5 C#5:2 ', 32, 76, 0, 1.0)
    vib = lied(THEMA4, 48, 74, 0, 1.1); uhr = lied('-:3 A5:.5 E5:.5', 12, 50) + lied('-:2 A5:.5 F5:.5 E5:1 | -:2 D5:1 A5:1 | -:2 Bb5:.5 A5:.5 F5:1 | -:2 E5:1 C#5:1', 80, 60)
    kick, sn, hut = [], [], []
    for b in range(24):
        t = b * 4; still = b >= 20
        if not still:
            kick += [(t, 1), (t + 2.5, .85)] + ([(t + 1.75, .6)] if b % 2 else [(t + 3.75, .5)]); sn += [(t + 1, 1), (t + 3, .95)] + ([(t + 3.75, .25)] if b % 4 == 1 else [])
            hut += [(t + q * .5, .2, 42, 58 if q % 2 == 0 else 40) for q in range(8)] + [(t + 2.75, .1, 42, 28), (t + 3.5, .3, 46, 34)]
        else: hut += [(t + q, .2, 42, 40) for q in range(4)]
    lang = 96 * 60 / bpm; d = lang + NACH; n = int(d * SR); sek = 60 / bpm; duck = ducken(n, [t * sek for t, _ in kick], .3)
    S = [Spur('epiano', 8, 4, ep, .85, -.08, .22, 130, 3200, .009), Spur('bass', 0, 32, bass, 1.0, 0, .04, None, 1500, .008), Spur('koto', 0, 107, koto, .9, .2, .35, 200, 7500, .010), Spur('vibraphon', 0, 11, vib, .7, -.2, .4, 200, 5000, .012),
         Spur('floete', 0, 77, floete, .72, -.22, .5, 250, 6000, .012, {1: 25}, vor=.03), Spur('spieluhr', 0, 10, uhr, .42, -.4, .6, 400, 5000, .012), Spur('hut', 128, 8, hut, .22, .25, .08, 3500, 9000, .005)]
    m, st = mischen(S, bpm, d, .22, 1.5, 3800, lambda k, a: leiern(a) * duck if k in ('epiano', 'spieluhr', 'vibraphon') else a * duck if k == 'bass' else a)
    r = np.random.default_rng(1); tr = np.zeros((n, 2)); K, N = _trommel('k', r), _trommel('s', r)
    for L, a, g in ((kick, K, .5), (sn, N, .34)):
        for t, v in L: i = int((t + (.055 if round(t * 4) % 2 else 0) + (.02 if a is N else 0)) * sek * SR); e = min(n, i + len(a)); tr[i:e] += (a[:e - i] * v * g)[:, None]
    st['trommeln'] = tr; m = m + tr + raum(tr * .07, .7); k = int(lang * SR); m[:k] += knistern(k) * .055; return np.tanh(m * 1.15) / 1.15, st, S, bpm, lang, [0]

# ---------- Rock ----------
MOLL = [('D3 A3 D4 F4', 'D2'), ('D3 Bb3 D4 F4', 'Bb1'), ('D3 G3 Bb3 D4', 'G1'), ('C#3 A3 C#4 E4', 'A1'), ('D3 A3 D4 F4', 'D2'), ('C3 A3 C4 F4', 'F1'), None, ('D3 A3 D4 F4', 'D2')]   # None: halber Takt Gm, halber A
HELD = [('D3 A3 D4 F4', 'D2'), ('D3 Bb3 D4 F4', 'Bb1'), ('C3 A3 C4 F4', 'F1'), ('C3 G3 C4 E4', 'C2'), ('D3 G3 Bb3 D4', 'G1'), ('D3 A3 D4 F4', 'D2'), ('C#3 A3 C#4 E4', 'A1'), ('C#3 A3 C#4 E4', 'A1')]
def tiefgit(b): p = ton(b); return p + 12 if p < 38 else p   # auf D heruntergestimmte Gitarre
class Band:
    """Sammelt die Noten einer Rockbesetzung, Abschnitt für Abschnitt."""
    def __init__(s): s.pm, s.offen, s.bass, s.kit, s.ost, s.gei, s.chor, s.tai = ([] for _ in range(8))
    def griff(s, t, d, p, v=110): s.offen += [(t, d, p + k, v - 6 * (k > 0)) for k in (0, 7, 12)]; s.bass.append((t, d, p - 12 if p > 40 else p, 112))
    def stopp(s, t, p, v=84, d=.2): s.pm += [(t, d, p, v), (t, d, p + 7, v - 12)]; s.bass.append((t, d, p - 12 if p > 40 else p, 90))
    def riff(s, t0, folge):
        """Galopp auf dem Grundton, dazwischen offene Griffe. folge: je Takt Liste (Schlag, Länge, Ton)."""
        for i, akz in enumerate(folge):
            t = t0 + i * 4; belegt = [(a, a + d) for a, d, _ in akz]
            for a, d, p in akz: s.griff(t + a, d * .92, ton(p))
            for q in (0, .5, .75, 1, 1.5, 1.75, 2, 2.5, 2.75, 3, 3.5, 3.75):
                if not any(a <= q < e for a, e in belegt): s.stopp(t + q, 38, 96 if q == int(q) else 78)
    def akkorde(s, t0, H, art):
        """art 'treib': Achtel mit Akzenten, 'weit': stehende Griffe."""
        for i, h in enumerate(H):
            for t, l, b in ([(t0 + i * 4, 4, h[1])] if h else [(t0 + i * 4, 2, 'G1'), (t0 + i * 4 + 2, 2, 'A1')]):
                p = tiefgit(b)
                if art == 'weit':
                    for a, d in (((0, 1.5), (1.5, 1.5), (3, 1)) if l == 4 else ((0, 1), (1, 1))): s.griff(t + a, d * .95, p)
                elif art == 'galopp':
                    for q in range(int(l * 2)):
                        if q in (0, 3, 6): s.griff(t + q / 2, .46, p, 108)
                        else: s.stopp(t + q / 2, p); s.stopp(t + q / 2 + .25, p, 72, .15)
                else:
                    for q in range(int(l * 2)):
                        if q in (0, 3, 6): s.griff(t + q / 2, .46, p, 104)
                        else: s.stopp(t + q / 2, p)
    def streicher(s, t0, H, chor=0, hoch=1):
        for i, h in enumerate(H):
            for t, l, (c, b) in ([(t0 + i * 4, 4, h)] if h else [(t0 + i * 4, 2, ('D3 G3 Bb3 D4', 'G1')), (t0 + i * 4 + 2, 2, ('C#3 A3 C#4 E4', 'A1'))]):
                a = akk(c); w = ton(b) + 12
                for q in range(int(l * 2)):
                    s.ost.append((t + q / 2, .34, [w, w, w + 12, w, a[1], w, a[2], a[1]][q], 96 if q in (0, 3, 6) else 74))
                    if hoch: s.gei += [(t + q / 2 + j * .25, .22, a[[3, 2, 1, 2][(q * 2 + j) % 4]] + 12, 78 if j == 0 else 62) for j in (0, 1)]
                if chor: s.chor += [(t, l * .98, x + 12, chor) for x in a[1:]]
    def schlagzeug(s, t0, n, art, wirbel=True, becken=True):
        for i in range(n):
            t = t0 + i * 4; ende = wirbel and i == n - 1; K, N, B = {'rock': ([0, 1.5, 2, 2.75], [1, 3], 42), 'voll': ([0, .5, 1.5, 2, 2.5, 3.5], [1, 3], 51), 'halb': ([0, 2.75, 3.5], [2], 51), 'doppel': ([q / 4 for q in range(16)], [1, 3], 51), 'schnell': ([0, 1, 1.5, 2, 3, 3.5], [.5, 1.5, 2.5, 3.5], 51), 'wut': ([q / 2 for q in range(8)], [q / 2 + .25 for q in range(8)], 57)}[art]
            s.kit += [(t + q, .3, 36, 118 if q == int(q) else 98) for q in K if not (ende and q >= 2)] + [(t + q, .3, 38, 122) for q in N if not (ende and q >= 2)]
            s.kit += [(t + q / 2, .3, B, 92 if q % 2 == 0 else 70) for q in range(8 if not ende else 4)]
            if art in ('voll', 'schnell') and not ende: s.kit += [(t + q, .5, 57, 70) for q in (0, 2)]
            if becken and i % 4 == 0: s.kit.append((t, 2, 49, 112))
            if ende: s.kit += [(t + 2 + q / 4, .2, [38, 38, 48, 48, 45, 45, 41, 41][q], 100 + 3 * q) for q in range(8)] + [(t + 2, .3, 36, 110), (t + 3, .3, 36, 110)]
    def spuren(s, solo, solo2, horn, oben, extra=(), chor=.38, orch=1.):
        L = [Spur('git_l', 0, 28, s.pm, .95, -.8, .05, mensch=.004), Spur('git_r', 0, 28, [(t, d, p, v - 3) for t, d, p, v in s.pm], .95, .8, .05, mensch=.007), Spur('akk_l', 0, 27, s.offen, 1.35, -.8, .08, mensch=.004), Spur('akk_r', 0, 25, s.offen, 1.35, .8, .08, mensch=.007),
             Spur('bass', 0, 34, s.bass, .95, 0, 0, 35, 2600, .004), Spur('kit', 128, 16, s.kit, 1.45, 0, .10, 34, mensch=.003), Spur('celli', 40, 48, s.ost, .30 * orch, .25, .22, 90, vor=.05), Spur('cellizupf', 40, 45, s.ost, .22 * orch, .25, .2, 90, vor=.015),
             Spur('geigenzupf', 20, 45, s.gei, .20 * orch, -.4, .3, 250, vor=.01), Spur('geigen', 20, 48, [(t, .45, p, v) for t, _, p, v in s.gei if t * 2 % 1 == 0], .20 * orch, -.38, .3, 250, vor=.06), Spur('chor', 0, 52, s.chor, chor, 0, .45, 220, vor=.07), Spur('taiko', 0, 116, s.tai, .6, 0, .3, 38),
             Spur('solo', 0, 29, solo, 1.35, .1, .22, regler={1: 30}), Spur('solo2', 0, 29, solo2, .95, -.3, .22, regler={1: 26}, mensch=.009), Spur('hoerner', 0, 60, horn, .60 * orch, -.12, .3, vor=.02), Spur('posaunen', 0, 57, horn, .32 * orch, .18, .28), Spur('oben', 20, 49, oben, .55 * orch, -.2, .35, vor=.10)] + list(extra)
        return [x for x in L if x.noten]
def _ton(bpm):
    def f(k, a):
        if k[:3] in ('git', 'akk'): a = verstaerker(a, 13 if k[0] == 'g' else 10, 4300 if k[-1] == 'l' else 4600)
        elif k[:4] == 'solo': a = echo(verstaerker(a, 6, 5200), 60 / bpm * .75, .26)
        elif k == 'bass': e = np.sqrt((a ** 2).mean()); a = a + np.tanh(a / e * 2.5) * e * .8
        elif k == 'kit': e = np.abs(a).max(); a = np.tanh(a / e * 3) * e / 2 + .25 * filt(a, 3000)
        return a
    return f
RIFF = [[(2, .5, 'F2'), (3, .5, 'G2'), (3.5, .5, 'F2')], [(2, 1, 'C3'), (3, 1, 'Bb2')], [(2, .5, 'F2'), (3, .5, 'G2'), (3.5, .5, 'G#2')], [(2, 1, 'G2'), (3, 1, 'F2')]]
RIFF_AUS = RIFF[:3] + [[(0, 1.5, 'Bb2'), (1.5, 1.5, 'C3'), (3, 1, 'A2')]]
def kampf():
    """Kämpfe: schneller Rock über dem Thema. Immer Melodie, keine leise Stelle, Orchester nur dahinter."""
    bpm, T = 176, 32; b = Band(); s, s2, h, o = [], [], [], []
    def refrain(U, art, v): b.akkorde(U, HELD, 'weit'); b.streicher(U, HELD, v); b.schlagzeug(U, 8, art); s.extend(lied(OBEN, U, 110)); s2.extend(lied(UNTEN, U, 102)); o.extend(lied(OBEN, U, 100))
    b.akkorde(0, MOLL, 'treib'); b.streicher(0, MOLL); b.schlagzeug(0, 8, 'rock'); h += lied(THEMA4, 0, 108, -1, 1); s += lied(THEMA4, 0, 100, -1)
    refrain(T, 'voll', 84)
    b.riff(2 * T, RIFF); b.schlagzeug(2 * T, 4, 'rock'); s += lied(RUFE, 2 * T, 108)
    U = 2 * T + 16; b.akkorde(U, MOLL, 'galopp'); b.schlagzeug(U, 8, 'voll'); s += lied(SOLO, U, 112)
    U += T; b.akkorde(U, MOLL, 'galopp'); b.streicher(U, MOLL); b.schlagzeug(U, 8, 'schnell'); s += lied(THEMA4, U, 110); s2 += lied(THEMA4, U, 100, -1); h += lied(THEMA4, U, 90, -1, 1)
    U += T; refrain(U, 'schnell', 90); h += lied(OBEN, U, 100, -1)
    U += T; b.riff(U, RIFF_AUS); b.schlagzeug(U, 4, 'voll'); s += lied(RUFE, U, 110); s2 += lied(RUFE, U, 96, -1); U += 16
    S = b.spuren(s, s2, h, o, orch=1.4); lang = U * 60 / bpm; m, st = mischen(S, bpm, lang + NACH, 0, 1.4, 5500, _ton(bpm)); return np.tanh(m * 1.25) / 1.25, st, S, bpm, lang, [i * 60 / bpm for i in (0, T, 3.5 * T)]
def boss():
    """Bosse: Orgel, Glocke, Chor, Doppelbass. Steigert sich bis zum Refrain, der am Ende einen Ganzton höher wiederkommt."""
    bpm, T = 196, 32; b = Band(); s, s2, h, o, org, stoss = [], [], [], [], [], []
    R = [[(0, 1, 'D2'), (2, .5, 'Eb2'), (3, 1, 'D2')], [(2, .5, 'F2'), (2.5, .5, 'Eb2'), (3, 1, 'D2')], [(0, 1, 'D2'), (2, .5, 'Eb2'), (3, 1, 'G2')], [(1, 1, 'G#2'), (2, 1, 'G2'), (3, 1, 'Eb2')]]; R2 = R[:3] + [[(0, 1.5, 'Bb2'), (1.5, 1.5, 'A2'), (3, 1, 'C#3')]]
    ORG = [('D3 A3 D4 F4', 'D2'), ('Eb3 G3 Bb3 Eb4', 'Eb2'), ('D3 A3 D4 F4', 'D2'), ('C#3 G3 Bb3 E4', 'A1')] * 2
    def orgel(t0, H, v=80):
        for i, x in enumerate(H):
            for t, l, c in ([(t0 + i * 4, 4, x)] if x else [(t0 + i * 4, 2, ('D3 G3 Bb3 D4', 'G1')), (t0 + i * 4 + 2, 2, ('C#3 A3 C#4 E4', 'A1'))]): org.extend((t, l * .97, p, v) for p in akk(c[0]) + [ton(c[1])])
    def blech(t0, F): stoss.extend((t0 + i * 4 + a, d * .8, ton(p) + k, 116) for i, x in enumerate(F) for a, d, p in x for k in (12, 19, 24))
    def refrain(U, art): orgel(U, HELD, 80); b.akkorde(U, HELD, 'weit'); b.streicher(U, HELD, 98); b.schlagzeug(U, 8, art); s.extend(lied(OBEN, U, 112)); s2.extend(lied(UNTEN, U, 104)); h.extend(lied(OBEN, U, 110, -1)); o.extend(lied(OBEN, U, 110))
    b.riff(0, R + R2); b.schlagzeug(0, 8, 'rock'); blech(16, R2)
    orgel(T, ORG); b.akkorde(T, ORG, 'galopp'); b.streicher(T, ORG, 90); b.schlagzeug(T, 8, 'doppel')
    b.akkorde(2 * T, MOLL, 'galopp'); b.streicher(2 * T, MOLL, 84); b.schlagzeug(2 * T, 8, 'schnell'); h += lied(THEMA4, 2 * T, 112, -1, 1); s += lied(THEMA4, 2 * T, 108); s2 += lied(THEMA4, 2 * T, 100, -1)
    U = 3 * T; orgel(U, MOLL, 92); b.akkorde(U, MOLL, 'weit'); b.chor += [(t, d, p, 96) for t, d, p, _ in lied(THEMA4, U, 90, 0, 1)]; b.schlagzeug(U, 8, 'halb'); b.tai += [(U + i * 4 + q, .8, 45, v) for i in range(8) for q, v in ((0, 118), (1.5, 90), (3, 104))]
    b.riff(4 * T, R + R2); b.schlagzeug(4 * T, 8, 'wut'); blech(4 * T, R + R2)
    b.akkorde(5 * T, MOLL, 'galopp'); b.streicher(5 * T, MOLL, 84); b.schlagzeug(5 * T, 8, 'doppel'); s += lied(SOLO, 5 * T, 114); s2 += lied(SOLO, 5 * T, 98, -1)
    refrain(6 * T, 'doppel'); refrain(7 * T, 'wut'); b.tai += [(7 * T + i * 4 + q, .8, 45, v) for i in range(8) for q, v in ((0, 118), (1, 90), (2, 110), (3, 90), (3.5, 100))]
    for L in (b.pm, b.offen, b.bass, b.ost, b.gei, b.chor, s, s2, h, o, org): L[:] = [(t, d, p + 2 * (t >= 7 * T - .01), v) for t, d, p, v in L]
    glo = [(i * 16, 8, ton('D4') + 2 * (i >= 14), 112) for i in range(16)]
    S = b.spuren(s, s2, h, o, [Spur('orgel', 0, 19, org, .55, 0, .4, 45), Spur('glocke', 0, 14, glo, .55, .2, .6), Spur('blech', 0, 61, stoss, .7, 0, .25, 90, vor=.03)], .62, 1.3); lang = 8 * T * 60 / bpm
    m, st = mischen(S, bpm, lang + NACH, 0, 2.0, 5000, _ton(bpm)); return np.tanh(m * 1.25) / 1.25, st, S, bpm, lang, [0]

ALLE = dict(walzer=walzer, nachtbeat=nachtbeat, kampf=kampf, boss=boss)
if __name__ == '__main__':
    ordner = sys.argv[1]; os.makedirs(ordner, exist_ok=True)
    for n in sys.argv[2:] or ALLE:
        m, st, S, bpm, lang, ein = ALLE[n](); a = schleife(m, lang); schreiben(a, f'{ordner}/{n}.wav'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{ordner}/{n}.wav', '-c:a', 'libmp3lame', '-b:a', '160k', f'{ordner}/musik_{n}.mp3'], check=True)
        print(f"{n}: lang: {round(lang * SR) / SR:.6f}, ein: {[round(x, 3) for x in ein]}, {os.path.getsize(f'{ordner}/musik_{n}.mp3') / 1e6:.2f} MB")
        if os.environ.get('PRUEFEN'): import pruefen; pruefen.pruefe(n, a, st, S, bpm)
