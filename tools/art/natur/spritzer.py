"""Flüssigkeit, die aufspritzt: Fäden, die sich strecken, dünner werden und in Tropfen zerreißen. Gibt je Bild Neigung (R, G) und Deckung (B).
python3 spritzer.py <ausgabe.npz>"""
import sys, numpy as np
from scipy.ndimage import gaussian_filter as G
def lauf(P=256, bilder=64):
    r = np.random.default_rng(5); X0, Y0 = P*.24, P*.66; g = P*1.35; dt = .95/bilder; S = 2; Q = P*S; aus = []
    n = 46; w = np.sort(r.normal(-.62, .52, n)); v = P*(.5+1.35*r.random(n)**1.3)*np.exp(-((w+.62)/.95)**2); m = 40; D = []
    for a in range(n):
        s = np.linspace(.08, 1, m)+r.normal(0, .010, m); d = np.interp(np.arange(m), np.arange(0, m+4, 4), r.normal(0, .035, len(np.arange(0, m+4, 4)))); dick = P*.0115*(.45+1.1*r.random())*(1-.45*s); knoten = (.55+.9*np.interp(np.arange(m), np.arange(0, m+3, 3), r.random(len(np.arange(0, m+3, 3)))))
        D.append(np.stack([np.cos(w[a]+d)*v[a]*s, np.sin(w[a]+d)*v[a]*s, dick*knoten, np.full(m, a), .22+.5*r.random(m), s], 1))
    D = np.concatenate(D); k = 520; wi = r.normal(-.7, .85, k); vv = P*(.2+1.6*r.random(k)**1.6); T = np.stack([np.cos(wi)*vv, np.sin(wi)*vv, P*(.0022+.0085*r.random(k)**3.5), np.full(k, -1), np.full(k, 9.), np.ones(k)], 1); D = np.concatenate([D, T])
    yy, xx = np.mgrid[0:Q, 0:Q].astype(np.float32)
    for f in range(bilder):
        t = (f+.6)*dt; z = 1.5; e = (1-np.exp(-z*t))/z; x = (X0+D[:, 0]*e)*S; y = (Y0+D[:, 1]*e+g*t*t/2)*S; h = np.zeros((Q, Q), np.float32)
        lang = np.hypot(D[:, 0], D[:, 1])*e/m*S; ra = D[:, 2]*S*np.where(D[:, 3] < 0, 1, np.clip(1.25/np.sqrt(1+(lang/ (D[:, 2]*S*1.1))**2)+.25, 0, 1.2))*np.clip(1.15-t*.55, .3, 1)
        ra = np.where((D[:, 3] >= 0) & (t > D[:, 4]) & ((np.arange(len(D))*7) % 5 > 1), ra*np.clip(1-(t-D[:, 4])*9, 0, 1), ra)
        for i in range(len(D)):
            R = ra[i]*2.1
            if R < .8 or x[i] < -R or y[i] < -R or x[i] > Q+R or y[i] > Q+R: continue
            a, b, c, d = max(0, int(x[i]-R)), min(Q, int(x[i]+R)+2), max(0, int(y[i]-R)), min(Q, int(y[i]+R)+2); q = 1-((xx[c:d, a:b]-x[i])**2+(yy[c:d, a:b]-y[i])**2)/(R*R); h[c:d, a:b] += np.clip(q, 0, None)**2*ra[i]*1.6
        hoch = np.sqrt(np.clip(h-.55, 0, None))*2.6; al = np.clip((h-.45)/.5, 0, 1); hoch = G(hoch, .8); gy, gx = np.gradient(hoch); l = np.sqrt(gx*gx+gy*gy+1); b = np.stack([-gx/l*al, -gy/l*al, al], -1); b = b.reshape(P, S, P, S, 3).mean((1, 3)); aa = np.maximum(b[..., 2:], 1e-3); aus.append(np.concatenate([b[..., :2]/aa*.5+.5, b[..., 2:]], -1))
    return np.stack(aus).astype(np.float32)
if __name__ == '__main__': a = lauf(); np.savez_compressed(sys.argv[1], a=a); print(a.shape, a.reshape(-1, 3).mean(0))
