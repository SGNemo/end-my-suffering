"""Hörproben: python3 proben.py <ordner> [maerchen|nachtbeat|klingensturm]. Alle drei nutzen dieselbe Melodie."""
import sys, os
from klangwerk import *
# Das Thema, einmal gerade und einmal als Walzer
THEMA4 = 'A4:1.5 D5:.5 F5:1 E5:1 | D5:2 C5:1 D5:1 | Bb4:1.5 D5:.5 G5:1 F5:1 | E5:2 C#5:1 A4:1 | A4:1.5 D5:.5 F5:1 A5:1 | G5:1 F5:1 C5:2 | Bb4:1 D5:1 E5:1 C#5:1 | D5:4'
THEMA3 = 'A4:1 D5:1 F5:1 | E5:.5 D5:1.5 Bb4:1 | Bb4:1 D5:1 G5:1 | E5:2 C#5:1 | A4:1 D5:1 A5:1 | G5:.5 F5:.5 C5:2 | Bb4:1 E5:1 C#5:1 | D5:3'

def maerchen():
    """Spieluhr, gezupfte Streicher, Fagott. Walzer."""
    bpm, T = 138, 24
    ch = ['D3 F3 A3', 'D3 F3 Bb3', 'D3 G3 Bb3', 'C#3 E3 A3', 'D3 F3 A3', 'C3 F3 A3', 'C#3 E3 G3', 'D3 F3 A3']; ba = ['D2', 'Bb1', 'G1', 'A1', 'D2', 'F1', 'A1', 'D2']
    ch2 = ['D3 G3 Bb3', 'D3 F3 A3', 'Eb3 G3 Bb3', 'D3 F3 A3', 'D3 G3 Bb3', 'D3 F3 A3', 'D3 G#3 B3', 'C#3 G3 A3']; ba2 = ['G1', 'D2', 'Eb2', 'D2', 'G1', 'F1', 'E1', 'A1']
    B = 'G3:.5 A3:.5 Bb3!:1 D4:1 | A3:1 F3:1 D3:1 | G3:.5 Bb3:.5 Eb4!:1 G4:1 | F4:1 D4:2 | Bb3:.5 C4:.5 D4!:1 G4:1 | F4:1 D4:1 A3:1 | G#3!:1 B3:1 D4:1 | C#4:1 E4:1 A3:1'
    zupf, bass, harfe, chor, tuba = [], [], [], [], []
    for k, (c, b, t0) in enumerate([(ch, ba, T), (ch2, ba2, 2 * T), (ch, ba, 3 * T)]):
        for i in range(8):
            t = t0 + i * 3; bass.append((t, .9, ton(b[i]), 92))
            for q in (1, 2): zupf += [(t + q, .5, p + 12, 66 + 6 * k) for p in akk(c[i])]
            if k == 2: chor += [(t, 2.95, p + 12, 62) for p in akk(c[i])]; tuba.append((t, .8, ton(b[i]), 80))
    for i in range(8):
        a = akk(ch[i]); harfe += [(i * 3 + j, 2.5, p, 50) for j, p in enumerate(a)] if i >= 2 else []
        a = akk(ch[i]); harfe += [(3 * T + i * 3 + j * .5, 1.5, p + 12, 58) for j, p in enumerate([a[0], a[1], a[2], a[0] + 12, a[2], a[1]])]
    E = 4 * T; bass.append((E, 2, ton('D2'), 90)); zupf += [(E, .6, p + 12, 80) for p in akk('D3 F3 A3')]
    holz = [(T + i * 3 + q, .2, p, v) for i in range(8, 16) for q, p, v in ((0, 76, 70), (1, 77, 48), (2, 77, 52), (2.5, 77, 40))]
    bes = [(T + i * 3 + q, .3, p, v) for i in range(24) for q, p, v in ((0, 36, 62), (1, 38, 42), (2, 38, 48))]
    S = [Spur('spieluhr', 0, 10, lied(THEMA3, 0, 88, 1) + lied(THEMA3, 3 * T, 84, 1) + [(E, 2, 98, 80), (E + 1, 2, 93, 60), (E + 2, 3, 86, 64)], 1.15, .12, .5, mensch=.012),
         Spur('harfe', 0, 46, harfe, .5, -.35, .45), Spur('klarinette', 0, 71, lied(THEMA3, T, 78, 0, .97), .8, .18, .3, regler={1: 18}),
         Spur('fagott', 0, 70, lied(B, 2 * T, 88, 0, .6), .95, -.12, .25), Spur('zupf', 0, 45, zupf, .62, .3, .3, hp=140), Spur('bass', 0, 32, bass, .95, -.1, .2),
         Spur('geigen', 20, 49, lied(THEMA3, 3 * T, 84, 0, 1.0), .62, -.3, .4, vor=.11), Spur('chor', 0, 52, chor, .34, 0, .5, hp=200, vor=.05), Spur('tuba', 0, 58, tuba, .34, .1, .25), Spur('holz', 128, 48, holz, .34, .4, .3), Spur('besen', 128, 40, bes, .42, 0, .2, lp=7000)]
    d = (E + 9) * 60 / bpm; m, st = mischen(S, bpm, d, 0, 2.0); return m, st, S, bpm, d

def _trommel(art, r):
    n = int(.5 * SR); t = np.arange(n) / SR
    if art == 'k': a = np.sin(2 * np.pi * (47 * t + 2.6 * (1 - np.exp(-t / .028)))) * np.exp(-t / .13) + filt(r.normal(size=n), None, 2500) * np.exp(-t / .004) * .3
    else: a = np.sin(2 * np.pi * 186 * t) * np.exp(-t / .05) * .5 + filt(r.normal(size=n), 700, 5200) * (np.exp(-t / .07) * .8 + np.exp(-((t - .012) / .004) ** 2) * .4)
    return np.tanh(a * 1.5) * .7
def nachtbeat():
    """Entspannter staubiger Beat, E-Piano, Kontrabass, Koto und Bambusflöte."""
    bpm, S0 = 82, 8; n8 = 14
    vo = ['F3 A3 C4', 'F3 A3 D4', 'F3 Bb3 D4', 'G3 Bb3 C#4', 'F3 A3 C4', 'G3 A3 C4', None, 'F3 A3 C4 E4']; ba = ['D2', 'Bb1', 'G1', 'A1', 'D2', 'F1', None, 'D2']
    folge = [(0, 'F3 A3 C4 E4', 'D2'), (4, 'F3 A3 D4', 'Bb1')] + [(S0 + i * 4, vo[i], ba[i]) for i in range(8)] + [(40, 'F3 Bb3 D4 A4', 'G1'), (44, 'E3 A3 C4 G4', 'A1'), (48, 'F3 A3 D4', 'Bb1'), (52, 'G3 Bb3 C#4', 'A1')]
    ep, bass = [], []
    def takt(t, v, b, lang=4):
        ep.extend((t + j * .012, 1.4, p, 68) for j, p in enumerate(akk(v))); ep.extend((t + 1.75, lang - 1.9, p, 52) for p in akk(v)[(0 if lang > 2 else 0):]) if lang > 2 else None
        p = ton(b); bass.append((t, 1.3, p, 96))
        if lang > 2: bass.extend([(t + 1.75, .6, p, 78), (t + 2.5, .9, p + 7, 84), (t + 3.5, .4, p + (12 if p < 40 else 0), 66)])
    for t, v, b in folge:
        if v: takt(t, v, b)
        else: takt(t, 'F3 Bb3 D4', 'G1', 2); takt(t + 2, 'G3 Bb3 C#4', 'A1', 2)
    E = 56; ep += [(E + j * .05, 5, p, 60) for j, p in enumerate(akk('F3 A3 C4 E4'))]; bass.append((E, 5, ton('D2'), 88))
    koto = lied(THEMA4, S0, 86, 0, 1.2)
    # Vorschläge und kleine Antworten in den langen Tönen
    koto += [(S0 + 3.92, .1, ton('E5'), 52), (S0 + 15.75, .2, ton('C#5'), 50), (S0 + 29, .5, ton('A4'), 58), (S0 + 29.5, .5, ton('F4'), 54), (S0 + 30, 1.5, ton('D4'), 60), (S0 + 23, .5, ton('A4'), 56), (S0 + 23.5, .4, ton('C5'), 50)]
    floete = lied('-:.5 D5:.5 F5:1 G5:.5 A5:1.5 | -:.5 G5:.5 E5:1 C5:2 | -:.5 D5:.5 F5:.5 G5:.5 F5:1 D5:1 | E5:1.5 D5:.5 C#5:2 | D5:5', 40, 76, 0, 1.0)
    uhr = lied('-:2 A5:.5 F5:.5 E5:1 | -:2 D5:1 A5:1', 0, 62) + lied('-:3 A5:.5 E5:.5', S0 + 12, 50) + [(E + 1, 3, 86, 54), (E + 2, 3, 93, 44)]
    kick, sn, hut = [], [], []
    for b in range(2, 14):
        t = b * 4; kick += [(t, 1), (t + 2.5, .85)] + ([(t + 1.75, .6)] if b % 2 else [(t + 3.75, .5)]); sn += [(t + 1, 1), (t + 3, .95)] + ([(t + 3.75, .25)] if b % 4 == 1 else [])
        if b % 4 == 3: kick.pop()
        hut += [(t + q * .5, .2, 42, 58 if q % 2 == 0 else 40) for q in range(8)] + [(t + 2.75, .1, 42, 28), (t + 3.5, .3, 46, 34)]
    d = (E + 6) * 60 / bpm; n = int(d * SR); sek = 60 / bpm; duck = ducken(n, [t * sek for t, _ in kick], .3)
    S = [Spur('epiano', 8, 4, ep, .85, -.08, .22, 130, 3200, .009), Spur('bass', 0, 32, bass, 1.0, 0, .04, None, 1500, .008), Spur('koto', 0, 107, koto, .95, .2, .35, 200, 7500, .010),
         Spur('floete', 0, 77, floete, .72, -.22, .5, 250, 6000, .012, {1: 25}), Spur('spieluhr', 0, 10, uhr, .42, -.4, .6, 400, 5000, .012), Spur('hut', 128, 8, hut, .22, .25, .08, 3500, 9000, .005)]
    m, st = mischen(S, bpm, d, .22, 1.5, 3800, lambda k, a: leiern(a) * duck if k in ('epiano', 'spieluhr') else a * duck if k == 'bass' else a)
    r = np.random.default_rng(1); tr = np.zeros((n, 2)); K, N = _trommel('k', r), _trommel('s', r)
    for L, a, g in ((kick, K, .5), (sn, N, .34)):
        for t, v in L:
            q = round(t * 4); i = int((t + (.055 if q % 2 else 0) + (.02 if a is N else 0)) * sek * SR); e = min(n, i + len(a)); tr[i:e] += (a[:e - i] * v * g)[:, None]
    st['trommeln'] = tr; m = m + tr + raum(tr * .07, .7) + knistern(n) * .055; return np.tanh(m * 1.15) / 1.15, st, S, bpm, d

def klingensturm():
    """Orchester, Taiko, Chor, Gitarre. Schnell und groß."""
    bpm, T = 146, 32
    ch = ['D3 A3 D4 F4', 'D3 Bb3 D4 F4', 'D3 G3 Bb3 D4', 'C#3 A3 C#4 E4', 'D3 A3 D4 F4', 'C3 A3 C4 F4', 'D3 G3 Bb3 D4', 'D3 A3 D4 F4']; ba = ['D2', 'Bb1', 'G1', 'A1', 'D2', 'F1', 'G1', 'D2']
    c2 = ['D3 A3 D4 F4', 'D3 Bb3 D4 F4', 'C3 A3 C4 F4', 'C3 G3 C4 E4', 'D3 G3 Bb3 D4', 'D3 A3 D4 F4', 'C#3 A3 C#4 E4', 'C#3 A3 C#4 E4']; b2 = ['D2', 'Bb1', 'F1', 'C2', 'G1', 'D2', 'A1', 'A1']
    oben = 'D5:1.5 E5:.5 F5:2 | D5:1.5 F5:.5 Bb5:2 | A5:3 G5:.5 F5:.5 | G5:2 E5:2 | D5:1.5 G5:.5 Bb5:2 | A5:2 F5:2 | E5:2 C#5:2 | A5:4'
    ost, gei, chor, sub, git, tai, kit, bl = [], [], [], [], [], [], [], []
    for k, (c, b) in enumerate([(ch, ba), (ch, ba), (c2, b2)]):
        for i in range(8):
            t = k * T + i * 4; a = akk(c[i]); p = ton(b[i]); halb = k < 2 and i == 6
            for q in range(8):
                z = halb and q >= 4; w = ton('A1') if z else p; aa = akk('C#3 A3 C#4 E4') if z else a
                ost.append((t + q / 2, .34, [w + 12, w + 12, w + 24, w + 12, aa[1], w + 12, aa[2], aa[1]][q], 96 if q in (0, 3, 6) else 74))
                if k: git.append((t + q / 2, .3, w, 100 if q in (0, 3, 6) else 78)); git.append((t + q / 2, .3, w + 7, 84 if q in (0, 3, 6) else 60))
                if k: gei += [(t + q / 2 + j * .25, .22, aa[[3, 2, 1, 2][(q * 2 + j) % 4]] + 12, 78 if j == 0 else 62) for j in (0, 1)]
            if k:
                for t0, l, aa, w in ([(t, 1.95, a, p), (t + 2, 1.95, akk('C#3 A3 C#4 E4'), ton('A1'))] if halb else [(t, 3.95, a, p)]):
                    chor += [(t0, l, x + 12, 86) for x in aa[1:]]; sub.append((t0, l, w, 100))
            elif i >= 4: chor += [(t, 3.95, x, 40 + i * 5) for x in a[1:]]
            muster = [(0, 118), (1.5, 92), (3, 104)] if k else ([(0, 100)] if i < 4 else [(0, 104), (1.5, 74), (3, 88)])
            tai += [(t + q, .8, 45, v) for q, v in muster] + ([(t + q, .4, 52, v) for q, v in ((2, 70), (2.5, 62), (3.5, 84), (3.75, 74))] if k or i >= 6 else [])
            if k: kit += [(t, .5, 36, 118), (t + 2, .5, 38, 118), (t + 1.5, .5, 36, 96), (t + 3, .3, 36, 88)] + [(t + q, .3, 51, 62) for q in range(4)] + ([(t, 1, 49, 96)] if i % 4 == 0 else [])
            elif i == 7: kit += [(t + q / 4, .2, 38, 45 + q * 4) for q in range(16)]
    E = 3 * T; ende = akk('D2 D3 A3 D4'); 
    for L, v in ((ost, 110), (chor, 96), (bl, 112)): L += [(E, 1.6, p, v) for p in ende]
    tai += [(E, 2, 41, 125), (E, 2, 45, 120)]; kit += [(E, 3, 49, 110), (E, 1, 36, 120)]; sub.append((E, 2, ton('D2'), 105)); git += [(E, 1.6, ton('D2'), 105), (E, 1.6, ton('A2'), 95)]
    uhr = lied('A4:1.5 D5:.5 F5:1 E5:1 | D5:4 | Bb4:1.5 D5:.5 G5:1 F5:1 | E5:2 C#5:2', 0, 82, 1) + [(E + 3, 2, 81, 70), (E + 3.5, 2, 86, 66), (E + 4, .5, 89, 62), (E + 4.5, 4, 88, 56)]
    S = [Spur('celli', 40, 48, ost, .8, .22, .22, 60, vor=.05), Spur('cellizupf', 40, 45, ost, .5, .22, .2, 60, vor=.015), Spur('geigen', 20, 48, [(t, .45, p, v) for t, _, p, v in gei if t * 2 % 1 == 0], .4, -.38, .3, 220, vor=.06), Spur('geigenzupf', 20, 45, gei, .36, -.38, .3, 220, vor=.01), Spur('hoerner', 0, 60, lied(THEMA4, T, 108, -1, 1), 1.05, -.15, .32), Spur('posaunen', 0, 57, lied(THEMA4, T, 100, -1, .98), .55, .18, .28),
         Spur('oben', 20, 49, lied(oben, 2 * T, 108, 0, 1.0), .95, -.2, .35, vor=.10), Spur('hornoben', 0, 60, lied(oben, 2 * T, 104, -1, 1.0), .8, .1, .32), Spur('blech', 0, 61, bl, .8, 0, .3), Spur('chor', 0, 52, chor, .62, 0, .45, 180, vor=.07),
         Spur('sub', 0, 38, sub, .42, 0, 0, None, 260), Spur('gitarre', 0, 30, git, .3, .45, .06, 110, 4200, .004), Spur('gitarre2', 0, 28, git, .3, -.45, .06, 110, 4500, .009), Spur('taiko', 0, 116, tai, .95, 0, .3, 38), Spur('kit', 128, 16, kit, .62, 0, .14), Spur('spieluhr', 0, 10, uhr, .9, .1, .6)]
    d = (E + 9) * 60 / bpm; m, st = mischen(S, bpm, d, 0, 2.2); return np.tanh(m * 1.2) / 1.2, st, S, bpm, d

ALLE = dict(maerchen=maerchen, nachtbeat=nachtbeat, klingensturm=klingensturm)
if __name__ == '__main__':
    ordner = sys.argv[1]; os.makedirs(ordner, exist_ok=True)
    for n in sys.argv[2:] or ALLE:
        m, st, S, bpm, d = ALLE[n](); m = meister(m); aus = int(1.5 * SR); m[-aus:] *= np.linspace(1, 0, aus)[:, None] ** 1.5; schreiben(m, f'{ordner}/{n}.wav')
        np.savez(f'{ordner}/{n}.npz', bpm=bpm, d=d, **{k: v.astype('f4') for k, v in st.items()}); print(n, f'{d:.1f} s')
