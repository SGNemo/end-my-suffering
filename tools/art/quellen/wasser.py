"""Wasser für die Nixe: `saeule` bricht aus dem Teich und fällt in sich zusammen, `kamm` ist die Gischt auf einer Woge, die nach links rollt (endlos).
Gerechnet mit einigen hunderttausend Tropfen im Raum, die in Fäden und Häuten starten, sich strecken und zerreißen. Licht kommt von links oben und verliert sich im Dunst der Tropfen.
python3 -I wasser.py <assets> [vorschau.png]  ->  p_nixe_wasser.webp (6 mal 6 Felder zu 384 mal 348: 24 Bilder Säule, 12 Bilder Kamm)"""
import sys, numpy as np
from scipy.ndimage import gaussian_filter as G, zoom, shift
from PIL import Image
W, H, S = 384, 348, 2; r = np.random.default_rng(5); G0 = 9.0
def rausch(n, m, k=1.): return np.interp(np.linspace(0, m-1, n), np.arange(m), r.normal(0, k, m))
def faeden(F, je, wink, v, heb, em, dick):
    """Je Faden: Richtung, Tempo; hinten langsamer, dazu Klumpen, die sich abschnüren. Gibt Ort, Geschwindigkeit, Start, Masse."""
    P, V, T, M = [], [], [], []
    for i in range(F):
        n = int(je*dick[i])+60; u = np.sort(r.random(n)); w = wink[i]+rausch(n, 14, .05); s = v[i]*(1-.60*u)*(1+rausch(n, 24, .05)); h = heb[i]*(1-.52*u)*(1+rausch(n, 20, .045))
        k = int(10+18*r.random()); c = np.floor(u*k+.35*r.random(n)).astype(int); z = r.random()*.25+.15
        for q in np.unique(c): m = c == q; s[m] = s[m]*(1-z)+s[m].mean()*z; h[m] = h[m]*(1-z)+h[m].mean()*z; w[m] = w[m]*(1-z)+w[m].mean()*z
        V.append(np.stack([np.cos(w)*s, np.sin(w)*s, h], 1)); P.append(np.stack([np.cos(w), np.sin(w), 0*w], 1)*(.02+.12*r.random())+r.normal(0, .010+.012*dick[i], (n, 3))); T.append(em[i]+u*.12); M.append(np.full(n, 1.)*(1.2-.7*u))
    return [np.concatenate(a) for a in (P, V, T, M)]
def bild(x, y, m, blur=1.):
    """Dicke zu Farbe: weiße Gischt, wo viele Tropfen Licht streuen, dunkles Glas, wo es dicht ist, Glanz auf den Kanten."""
    Q = np.zeros((H*S, W*S), np.float32); i, j = (x*S).astype(int), (y*S).astype(int); q = (i >= 0) & (i < W*S) & (j >= 0) & (j < H*S); np.add.at(Q, (j[q], i[q]), m[q])
    d = G(Q, .8)*1.0+G(Q, 2.2)*1.3; a = 1-np.exp(-d*1.25); hoch = np.sqrt(np.clip(G(Q, 1.5), 0, 30)); gy, gx = np.gradient(hoch*3.2); l = np.sqrt(gx*gx+gy*gy+1); n = np.stack([-gx/l, -gy/l, 1/l], -1)
    dunst = G(Q, 5); weg = np.zeros_like(dunst)
    for k in range(1, 9): weg += shift(dunst, (6*k, 5*k), order=1)*.5
    licht = np.exp(-weg*.42); hell = np.clip(n@np.array([-.42, -.66, .62]), 0, 1); gl = np.clip(n@np.array([-.30, -.55, .78]), 0, 1)**26; fein = np.clip(1-np.exp(-(Q-G(Q, 3))*1.4), 0, 1)
    k = (.14+.78*hell*licht+.26*licht)*(1-.45*(1-np.exp(-dunst*.30)))+gl*.85*(.25+.75*licht)+fein*.30*licht; k = np.clip(k, 0, 1.15)[..., None]
    c = np.array([.030, .085, .095])+(np.array([.80, .93, .92])-np.array([.030, .085, .095]))*k**1.15; f = np.concatenate([c*a[..., None], a[..., None]], -1); f = f.reshape(H, S, W, S, 4).mean((1, 3)); return f
def saeule(n=24):
    F = 230; w = r.random(F)*6.283; innen = r.random(F) < .34; v = np.where(innen, r.random(F)**.8*1.15, .8+1.5*r.random(F)); heb = np.where(innen, 2.2+3.6*r.random(F)**1.2, 1.4+2.6*r.random(F)); em = np.where(innen, .05*r.random(F), .03*r.random(F)); dick = .25+1.5*r.random(F)**2.6
    P, V, T, M = faeden(F, 2300, w, v, heb, em, dick)
    k = 26000; a = r.random(k)*6.283; s = r.random(k)**.7*1.7; N = np.stack([np.cos(a)*s, np.sin(a)*s, (.8+5.2*r.random(k)**1.6)*(1-.22*s)], 1); P = np.r_[P, r.normal(0, .06, (k, 3))]; V = np.r_[V, N]; T = np.r_[T, .10*r.random(k)]; M = np.r_[M, .5+6*r.random(k)**12]; st = r.normal(0, 1, (len(P), 3)); aus = []
    for f in range(n):
        t = .035+(f+.5)/n*.96; x, y, m = [], [], []
        for b in range(4):
            q = np.clip(t-b*.005-T, 0, None); z = .55; e = ((1-np.exp(-z*q))/z)[:, None]; p = P+V*e+st*(.012+.05*q[:, None]**1.3)*.5; p[:, 2] -= G0*q*q/2; auf = (q > 0) & (p[:, 2] > -.02); per = 1/(1+.10*p[:, 1]); x.append((W/2+p[:, 0]*per*150)[auf]); y.append((H-26+p[:, 1]*13-p[:, 2]*per*225)[auf]); m.append(M[auf]/4*np.clip(1.5-.75*q[auf], .3, 1))
        aus.append(bild(np.concatenate(x), np.concatenate(y), np.concatenate(m)*.17))
    return aus
def kamm(n=12):
    """Endlos: Tropfen reißen gleichmäßig von der rollenden Kante ab. Der Kamm steht im Bild, die Tropfen fliegen voraus (links) und fallen zurück."""
    L = 1.0; F = 210; P, V, T, M = [], [], [], []
    for i in range(F):
        c = int(500+2400*r.random()**2.4); u = np.sort(r.random(c)); a = r.normal(0, .06); vx = (-1.5+2.1*r.random())*(1-.5*u)+rausch(c, 12, .10); vz = (.7+2.4*r.random()**1.5)*(1-.45*u)+rausch(c, 12, .10); x0 = r.normal(0, .34)
        P.append(np.stack([x0+rausch(c, 8, .02), np.full(c, a), -.55*abs(x0)**1.4+0*u], 1)+r.normal(0, .014, (c, 3))); V.append(np.stack([vx, 0*u, vz], 1)); T.append((r.random()+u*.16) % 1.); M.append(np.full(c, 1.)*(1.2-.7*u))
    P, V, T, M = [np.concatenate(q) for q in (P, V, T, M)]; st = r.normal(0, 1, (len(P), 3)); aus = []
    for f in range(n):
        x, y, m = [], [], []
        for b in range(4):
            q = ((f/n-b*.006-T) % 1.)*L; p = P+V*q[:, None]+st*(.008+.05*q[:, None]); p[:, 2] -= G0*.5*q*q/2; g = np.clip(q/.05, 0, 1)*np.clip((.98-q)/.35, 0, 1); x.append(W*.56+p[:, 0]*135); y.append(H*.62-p[:, 2]*135); m.append(M/4*g)
        aus.append(bild(np.concatenate(x), np.concatenate(y), np.concatenate(m)*.20))
    return aus
if __name__ == '__main__':
    B = saeule()+kamm(); o = np.zeros((H*6, W*6, 4), np.float32); rx = np.clip(np.minimum(np.arange(W), np.arange(W)[::-1])/26, 0, 1); ry = np.clip(np.minimum(np.arange(H), np.arange(H)[::-1]*2.0)/22, 0, 1); rand = (rx[None]*ry[:, None])[..., None]
    for i, b in enumerate(B): o[i//6*H:i//6*H+H, i%6*W:i%6*W+W] = b*rand
    a = np.maximum(o[..., 3:], 1e-3); e = np.concatenate([np.clip(o[..., :3]/a, 0, 1)**(1/1.5), o[..., 3:]], -1); im = Image.fromarray((np.clip(e, 0, 1)*255).astype(np.uint8), 'RGBA'); im.save(f'{sys.argv[1]}/p_nixe_wasser.webp', quality=58, alpha_quality=60, method=5)
    if len(sys.argv) > 2: v = Image.new('RGBA', im.size, (14, 34, 38, 255)); v.alpha_composite(im); v.convert('RGB').resize((im.width*3//5, im.height*3//5), 3).save(sys.argv[2])
