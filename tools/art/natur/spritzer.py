"""Flüssigkeit, die aufspritzt: Aus einem Riss schießen für einen Augenblick Fäden, zwischen denen erst noch Häute hängen. Sie strecken sich, werden dünn und schnüren sich zu Tropfen ab.
Gerechnet mit rund 200 000 Teilchen, mit Bewegungsunschärfe. Gibt je Bild Neigung (R, G) und Dicke (B). python3 spritzer.py <ausgabe.npz> [kantenlänge]"""
import sys, numpy as np
from scipy.ndimage import gaussian_filter as G, zoom
def lauf(P=384, bilder=64):
    r = np.random.default_rng(11); X0, Y0, g, dt, S = .24, .66, 1.35, .95/bilder, 3; Q = P*S; fluss = lambda n, m, k: np.stack([np.interp(np.linspace(0, m-1, n), np.arange(m), r.normal(0, k, m)) for _ in range(2)], 1)
    F, X, V, T, M, C, U = 74, [], [], [], [], [], []; w = np.sort(np.r_[r.normal(-.55, .30, F*2//3), r.normal(-.7, .75, F-F*2//3)]); v = (.9+2.3*r.random(F)**1.5)*np.exp(-((w+.58)/.95)**2); dick = .22+1.3*r.random(F)**3.2; em = .02+.06*r.random(F); zahl = 0
    def dazu(w0, v0, n, em, ver, masse, stuecke, wackel):  # ein Faden: erst schnell, dann schwächer, deshalb wird er lang
        nonlocal zahl
        u = np.sort(r.random(n)); d = fluss(n, max(3, int(4+stuecke*.8)), wackel); idx = np.argsort(np.argsort(u)); d = d[idx]; a = w0+d[:, 0]; s = v0*(1-.62*u**.9)*(1+d[:, 1]*1.4)
        kante = np.sort(r.random(stuecke)); c = np.searchsorted(kante, u); vel = np.stack([np.cos(a)*s, np.sin(a)*s], 1); t0 = u*em
        vc = np.zeros_like(vel); tc = np.zeros(n)
        for k in range(stuecke+1):
            q = c == k
            if q.any(): vc[q] = vel[q].mean(0); tc[q] = t0[q].mean()
        l = r.normal(0, 1)*.035; X.append(np.tile([l*.55, -l*.85], (n, 1))+r.normal(0, .0015, (n, 2))); V.append(np.concatenate([vel, vc], 1)); T.append(np.stack([t0, tc, np.full(n, ver)], 1)); M.append(np.full(n, masse)*(1.1-.8*u)); C.append(c+zahl); U.append(u); zahl += stuecke+1
    for i in range(F): dazu(w[i], v[i], int(900*dick[i]+260), em[i], .10+.28*r.random(), 1., int(9+26*r.random()), .035)
    for i in range(F-1):  # Haut zwischen Nachbarn, reißt früh
        if w[i+1]-w[i] < .16:
            for h in np.linspace(.1, .9, 7): dazu(w[i]*(1-h)+w[i+1]*h, (v[i]*(1-h)+v[i+1]*h)*.86, 420, .06, .05+.06*r.random(), .42, int(16+20*r.random()), .02)
    X, V, T, M, C = [np.concatenate(a) for a in (X, V, T, M, C)]; streu = r.normal(0, 1, (len(X), 2)); gross = np.bincount(C, M)[C]**(1/2)
    k = 6500; wi = r.normal(-.62, .62, k); vv = (.25+2.3*r.random(k)**2.2)*np.exp(-((wi+.6)/1.2)**2); NV = np.stack([np.cos(wi)*vv, np.sin(wi)*vv], 1); NT = r.random(k)*.07; NM = .5+9*r.random(k)**9; aus = []
    ort = lambda v, t: v*((1-np.exp(-1.5*t))/1.5)[:, None]+np.stack([0*t, g*t*t/2], 1)
    for f in range(bilder):
        t = (f+.7)*dt; h = np.zeros((Q, Q), np.float32); fein = np.zeros((Q, Q), np.float32)
        for b in range(4):
            tt = t-b*.0032; a = np.clip((tt-T[:, 1]-T[:, 2])/.10+.5, 0, 1)[:, None]; a = a*a*(3-2*a); p = ort(V[:, :2], np.clip(tt-T[:, 0], 0, None))*(1-a)+ort(V[:, 2:], np.clip(tt-T[:, 1], 0, None))*a+X+streu*(.0011*(1-a)+(.0004+.00016*gross[:, None])*a); q = (p+[X0, Y0])*Q; m = tt > T[:, 0]
            i, j = q[:, 0].astype(int), q[:, 1].astype(int); m &= (i >= 0) & (i < Q) & (j >= 0) & (j < Q); np.add.at(h, (j[m], i[m]), M[m]/4)
            p = (ort(NV, np.clip(tt-NT, 0, None))+[X0, Y0])*Q; i, j = p[:, 0].astype(int), p[:, 1].astype(int); m = (tt > NT) & (i >= 0) & (i < Q) & (j >= 0) & (j < Q); np.add.at(fein, (j[m], i[m]), NM[m]/4)
        d = G(h, 1.1)*4.2+G(h, 2.6)*4+G(fein, 1.0)*5; dicke = 1-np.exp(-d*.55); hoch = np.sqrt(np.clip(G(d, .9), 0, 24))*2.6; gy, gx = np.gradient(hoch); l = np.sqrt(gx*gx+gy*gy+1); b = np.stack([-gx/l*dicke, -gy/l*dicke, dicke], -1).reshape(P, S, P, S, 3).mean((1, 3)); aa = np.maximum(b[..., 2:], 1e-3); aus.append(np.concatenate([b[..., :2]/aa*.5+.5, b[..., 2:]], -1))
    return np.stack(aus).astype(np.float32)
if __name__ == '__main__': a = lauf(int(sys.argv[2]) if len(sys.argv) > 2 else 384); np.savez_compressed(sys.argv[1], a=a); print(a.shape, a.reshape(-1, 3).mean(0))
