"""Messen statt hören: Stimmung und Ansatz der Instrumente, Mischverhältnis, Klangbalance, Nahtstelle. PRUEFEN=1 python3 stuecke.py …"""
import numpy as np, pyloudnorm as pl
from concurrent.futures import ThreadPoolExecutor
from klangwerk import *
def f0(a, f):
    x = a[int(.08 * SR):int(.55 * SR)].mean(1); X = np.abs(np.fft.rfft(x * np.hanning(len(x)), 1 << 18)); b = SR / (1 << 18); W = {}
    for ok in (.5, 1, 2):
        for c in np.arange(-60, 61, 4): g = f * ok * 2 ** (c / 1200); W[(ok, c)] = sum(X[int(round(g * h / b))] / h ** .5 for h in range(1, 7) if g * h < 9000) - .5 * sum(X[int(round(g * (h + .5) / b))] for h in range(1, 5))
    return max(W, key=W.get)
def test(s):
    if s.bank == 128 or s.prog == 116: return None
    p = int(np.median([n[2] for n in s.noten])); a = spielen(Spur('t', s.bank, s.prog, [(0, 1.2, p, 90)], mensch=0), 60, 1.5); return p, f0(a, 440 * 2 ** ((p - 69) / 12))
def pruefe(name, m, z, S, bpm):
    with ThreadPoolExecutor(4) as P: T = list(P.map(test, S))
    db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
    print(f'  {pl.Meter(SR).integrated_loudness(m):.1f} LUFS, Spitze {np.abs(m).max():.2f}, L/R {db(m[:, 0]) - db(m[:, 1]):+.1f} dB, Mono {db(m.mean(1)) - db(m):.1f} dB')
    summe = sum(z.values())
    for s, t in zip(S, T):
        a = z[s.name]; e = np.sqrt((a ** 2).mean(1)); akt = e > e.max() * .03; print(f'  {s.name:11} {db(a[akt]) - db(summe[akt]):6.1f} dB, aktiv {akt.mean() * 100:3.0f}%', f'| Ton {t[0]} x{t[1][0]} {t[1][1]:+d} Cent' if t else '')
    X = np.abs(np.fft.rfft(m.mean(1))) ** 2; f = np.fft.rfftfreq(len(m), 1 / SR); B = [32, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]; E = [10 * np.log10(X[(f >= a) & (f < b)].sum()) for a, b in zip(B, B[1:])]; print('  Bänder', ' '.join(f'{a}:{x - max(E):.0f}' for a, x in zip(B, E)))
    print('  Lautheit je 5 s', ' '.join(f'{db(m[i:i + 5 * SR]):.0f}' for i in range(0, len(m) - SR, 5 * SR)))
    k = int(RAND * SR); print(f'  Nahtstelle: Abweichung {np.abs(m[:2 * k] - m[-2 * k:]).max():.4f}')
