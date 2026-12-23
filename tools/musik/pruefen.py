"""Messen statt hören: Stimmung und Ansatz der Instrumente, Mischverhältnis, Reibungen. python3 pruefen.py <ordner> <stück>"""
import sys, numpy as np, pyloudnorm as pl
from concurrent.futures import ThreadPoolExecutor
import proben
from klangwerk import *
o, name = sys.argv[1:3]; spuren = {}
def fang(S, bpm, dauer, *a, **k): spuren['S'] = S; spuren['bpm'] = bpm; return np.zeros((int(dauer * SR), 2)), {}
proben.mischen = fang; proben.ALLE[name](); S = spuren['S']; bpm = spuren['bpm']
z = np.load(f'{o}/{name}.npz'); from scipy.io import wavfile; m = wavfile.read(f'{o}/{name}.wav')[1] / 32768
def f0(a, f):
    x = a[int(.08 * SR):int(.55 * SR)].mean(1); X = np.abs(np.fft.rfft(x * np.hanning(len(x)), 1 << 18)); b = SR / (1 << 18)
    # Harmonische Summe um Halb-, Grund- und Doppelton
    W = {}
    for ok in (.5, 1, 2):
        for c in np.arange(-60, 61, 4): g = f * ok * 2 ** (c / 1200); W[(ok, c)] = sum(X[int(round(g * h / b))] / h ** .5 for h in range(1, 7) if g * h < 9000) - .5 * sum(X[int(round(g * (h + .5) / b))] for h in range(1, 5))
    return max(W, key=W.get)
def test(s):
    if s.bank == 128 or s.prog == 116: return None
    p = int(np.median([n[2] for n in s.noten])); a = spielen(Spur('t', s.bank, s.prog, [(0, 1.2, p, 90)], mensch=0), 60, 1.5); e = np.convolve(np.abs(a).max(1), np.ones(200) / 200, 'same'); return p, f0(a, 440 * 2 ** ((p - 69) / 12)), np.argmax(e > e.max() * .5) / SR * 1000
with ThreadPoolExecutor(4) as P: T = list(P.map(test, S))
print(f'== {name}: {pl.Meter(SR).integrated_loudness(m):.1f} LUFS, Spitze {np.abs(m).max():.2f}, Links/Rechts {20*np.log10(np.sqrt((m[:,0]**2).mean()/(m[:,1]**2).mean())):+.1f} dB, Mono-Verlust {20*np.log10(np.sqrt((m.mean(1)**2).mean()/((m**2).mean()))):.1f} dB')
summe = sum(z[k] for k in z.files if k not in ('bpm', 'd')); ref = np.sqrt((summe ** 2).mean())
for s, t in zip(S, T):
    a = z[s.name]; e = np.sqrt((a ** 2).mean(1)); akt = e > e.max() * .03; rel = 20 * np.log10(np.sqrt((a[akt] ** 2).mean() / (summe[akt] ** 2).mean()))
    print(f'  {s.name:11} {rel:6.1f} dB zur Summe, aktiv {akt.mean()*100:3.0f}%', f'| Ton {t[0]} Oktave x{t[1][0]} {t[1][1]:+d} Cent, Ansatz {t[2]:.0f} ms' if t else '')
X = np.abs(np.fft.rfft(m.mean(1))) ** 2; f = np.fft.rfftfreq(len(m), 1 / SR); B = [32, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]; E = [10 * np.log10(X[(f >= a) & (f < b)].sum()) for a, b in zip(B, B[1:])]; print('  Bänder', ' '.join(f'{a}:{x-max(E):.0f}' for a, x in zip(B, E)))
print('  Lautheit je 4 s', ' '.join(f'{20*np.log10(np.sqrt((m[i:i+4*SR]**2).mean())+1e-9):.0f}' for i in range(0, len(m), 4 * SR)))
N = [(t, t + d, p, s.name) for s in S if s.bank != 128 and s.prog != 116 for t, d, p, _ in s.noten]; R = set()
for i, a in enumerate(N):
    for b in N[i + 1:]:
        u = min(a[1], b[1]) - max(a[0], b[0])
        if u * 60 / bpm > .3 and abs(a[2] - b[2]) % 12 in (1, 11) and abs(a[2] - b[2]) < 30: R.add((round(max(a[0], b[0]), 2), a[3], a[2], b[3], b[2], round(u, 1)))
print('  Reibungen', len(R)); [print('   ', r) for r in sorted(R)[:14]]
