"""Strömung in 3D: Rauch, Feuerball, Flamme. Selbst gerechnet, keine fremden Aufnahmen.
python3 stroemung.py explosion|flamme|staub <ausgabe.npz> [auflösung]"""
import sys, numpy as np
from scipy import fft
from numba import njit, prange, set_num_threads
f32 = np.float32

@njit(parallel=True, fastmath=True, cache=True)
def advekt(q, u, v, w, dt, aus):
    X, Y, Z = q.shape
    for i in prange(X):
        for j in range(Y):
            for k in range(Z):
                x = min(max(i-dt*u[i, j, k], 0.), X-1.001); y = min(max(j-dt*v[i, j, k], 0.), Y-1.001); z = min(max(k-dt*w[i, j, k], 0.), Z-1.001)
                a = int(x); b = int(y); c = int(z); fx = x-a; fy = y-b; fz = z-c
                aus[i, j, k] = ((q[a, b, c]*(1-fz)+q[a, b, c+1]*fz)*(1-fy)+(q[a, b+1, c]*(1-fz)+q[a, b+1, c+1]*fz)*fy)*(1-fx) + ((q[a+1, b, c]*(1-fz)+q[a+1, b, c+1]*fz)*(1-fy)+(q[a+1, b+1, c]*(1-fz)+q[a+1, b+1, c+1]*fz)*fy)*fx

@njit(parallel=True, fastmath=True, cache=True)
def klemm(q, alt, neu, u, v, w, dt):
    """MacCormack: zweite Ordnung, auf die Nachbarwerte begrenzt, damit feine Wirbel nicht verschmieren."""
    X, Y, Z = q.shape
    for i in prange(X):
        for j in range(Y):
            for k in range(Z):
                x = min(max(i-dt*u[i, j, k], 0.), X-1.001); y = min(max(j-dt*v[i, j, k], 0.), Y-1.001); z = min(max(k-dt*w[i, j, k], 0.), Z-1.001)
                a = int(x); b = int(y); c = int(z); lo = 1e9; hi = -1e9
                for d in range(8):
                    m = alt[a+(d & 1), b+((d >> 1) & 1), c+(d >> 2)]; lo = min(lo, m); hi = max(hi, m)
                q[i, j, k] = min(max(neu[i, j, k], lo), hi)

def adv(q, u, v, w, dt):
    a = np.empty_like(q); b = np.empty_like(q); advekt(q, u, v, w, dt, a); advekt(a, u, v, w, -dt, b); n = a+.5*(q-b); o = np.empty_like(q); klemm(o, q, n, u, v, w, dt); return o

class Projektion:
    """Macht die Strömung quellfrei (bis auf q) und dämpft, was feiner als das Gitter ist. Spiegelt am Boden, damit nichts hindurchfließt."""
    def __init__(self, F, spiegel):
        self.sp = spiegel; X, Y, Z = F; Y2 = Y*2 if spiegel else Y; self.Y = Y; self.F2 = (X, Y2, Z)
        a, b, c = (2*np.pi*np.fft.fftfreq(X)).astype(f32)[:, None, None], (2*np.pi*np.fft.fftfreq(Y2)).astype(f32)[None, :, None], (2*np.pi*np.fft.rfftfreq(Z)).astype(f32)[None, None, :]
        self.k = (a, b, c); self.k2 = a*a+b*b+c*c; self.k2[0, 0, 0] = 1; self.glatt = np.exp(-(self.k2/np.pi**2/.42)**2).astype(f32)
    def __call__(self, u, v, w, q):
        S = lambda f, z: np.concatenate([z*f[:, ::-1], f], 1) if self.sp else f
        U, V, W, Q = (fft.rfftn(S(f, z), workers=2) for f, z in ((u, 1), (v, -1), (w, 1), (q, 1))); a, b, c = self.k
        P = (1j*(a*U+b*V+c*W)-Q)/self.k2; o = []
        for f, k in ((U, a), (V, b), (W, c)): r = fft.irfftn((f+1j*k*P)*self.glatt, s=self.F2, workers=2).astype(f32); o.append(np.ascontiguousarray(r[:, self.Y:] if self.sp else r))
        return o

def wirbel(u, v, w, eps, s):
    """Gibt den Wirbeln zurück, was das grobe Gitter schluckt. Gemessen am geglätteten Feld, sonst schaukelt sich das Gitter selbst auf."""
    from scipy.ndimage import gaussian_filter as G
    g = lambda a, x: np.gradient(a, axis=x).astype(f32); u0, v0, w0 = (G(a, s, truncate=2.5) for a in (u, v, w))
    ox = g(w0, 1)-g(v0, 2); oy = g(u0, 2)-g(w0, 0); oz = g(v0, 0)-g(u0, 1); m = np.sqrt(ox*ox+oy*oy+oz*oz)
    a, b, c = g(m, 0), g(m, 1), g(m, 2); l = np.sqrt(a*a+b*b+c*c)+1e-3; a /= l; b /= l; c /= l
    u += eps*(b*oz-c*oy); v += eps*(c*ox-a*oz); w += eps*(a*oy-b*ox)

def rauschen(form, gross, saat):
    from scipy.ndimage import zoom
    r = np.random.default_rng(saat); o = np.zeros(form, f32); amp = 1.
    for s in (gross, gross/2, gross/4, gross/8):
        n = [max(2, int(np.ceil(d/s))+3) for d in form]; z = zoom(r.normal(size=n).astype(f32), [d/(m-2) for d, m in zip(form, n)], order=1)[:form[0], :form[1], :form[2]]
        o[:z.shape[0], :z.shape[1], :z.shape[2]] += amp*z; amp *= .6
    return o

@njit(parallel=True, fastmath=True, cache=True)
def schau(rho, T, S, dicke, bild):
    """Strahlen von vorn durch das Volumen. bild: Glut, Deckung, Licht von links oben, Licht von rechts."""
    X, Y, Z = rho.shape
    for i in prange(X):
        for j in range(Y):
            tr = 1.; e = 0.; l1 = 0.; l2 = 0.
            for k in range(Z-1, -1, -1):
                r = rho[i, j, k]*dicke
                if r > 1e-4 or T[i, j, k] > .01:
                    a = 1-np.exp(-r); t = T[i, j, k]
                    e += tr*t*t*.11; l1 += tr*a*S[0, i, j, k]; l2 += tr*a*S[1, i, j, k]; tr *= 1-a
                    if tr < .003: break
            bild[i, j, 0] = e; bild[i, j, 1] = 1-tr; bild[i, j, 2] = l1; bild[i, j, 3] = l2

@njit(parallel=True, fastmath=True, cache=True)
def abschatten(rho, dicke, S):
    """Wie viel Licht kommt an? Ein Strahl nach links oben vorn, einer nach rechts oben vorn, dazu weiches Streulicht."""
    X, Y, Z = rho.shape
    for i in prange(X):
        for j in range(Y):
            for k in range(Z):
                if rho[i, j, k]*dicke < 2e-4: S[0, i, j, k] = 1; S[1, i, j, k] = 1; continue
                for n in range(2):
                    dx = -.62 if n == 0 else .72; dy = .62 if n == 0 else .30; dz = .48 if n == 0 else .62; s = 0.; st = 2.; x = i+.5; y = j+.5; z = k+.5
                    for q in range(26):
                        x += dx*st; y += dy*st; z += dz*st
                        if x < 0 or y < 0 or z < 0 or x >= X or y >= Y or z >= Z: break
                        s += rho[int(x), int(y), int(z)]*st
                    d = s*dicke; S[n, i, j, k] = .72*np.exp(-d*.85)+.28*np.exp(-d*.18)

def lauf(art, N):
    """Gitter: x quer, y hoch, z zum Betrachter. Gibt Bilder (Zeit, y nach unten, x, 4) zurück."""
    k0 = N/96  # alles in Gitterweiten, damit jede Auflösung gleich aussieht
    if art == 'explosion': F = (N, N, N*3//4); bilder, schritte, kuehl, auftrieb, eps = 64, 3, .0058, .020*k0, .5
    elif art == 'flamme': F = (N*5//8, N*5//4, N*5//8); bilder, schritte, kuehl, auftrieb, eps = 80, 3, .0, .16*k0, .30
    else: F = (N*3//2, N*3//4, N*3//4); bilder, schritte, kuehl, auftrieb, eps = 64, 3, .0, .0, .5
    u, v, w, T, rho = (np.zeros(F, f32) for _ in range(5)); S = np.zeros((2, *F), f32); X, Y, Z = np.meshgrid(*[np.arange(n, dtype=f32) for n in F], indexing='ij'); cx, cz = F[0]/2, F[2]/2; aus = []
    rand = np.minimum(1, np.minimum(np.minimum(X, F[0]-1-X), np.minimum(F[1]-1-Y, np.minimum(Z, F[2]-1-Z)))/(5*k0)).astype(f32)
    if art == 'explosion': rand = np.minimum(rand, Y/(5*k0)).astype(f32)
    nz = rauschen(F, N/5, 3); proj = Projektion(F, art != 'explosion'); tu = proj(*(rauschen(F, N/7, 20+i) for i in range(3)), np.zeros(F, f32)); stark, zeit = {'explosion': (.085*k0, 12), 'staub': (.075*k0, 11), 'flamme': (0, 1)}[art]; vor = 90 if art == 'flamme' else 0
    if art == 'explosion':
        cy = F[1]*.36; r = np.sqrt((X-cx)**2+(Y-cy)**2+(Z-cz)**2)/(N*.105); kern = np.clip(1.25-r+.55*nz, 0, 1); T += kern*1.9; rho += kern*1.5
    if art == 'staub':
        r = np.sqrt((X-cx)**2+(Z-cz)**2)/(N*.18); h = Y/(N*.09); kern = np.clip(1.2-r+.5*nz, 0, 1)*np.clip(1.4-h, 0, 1); rho += kern*2.4
    for n in range(vor+bilder*schritte):
        dt = 1.; q = np.zeros(F, f32)
        if art == 'explosion':
            t = n/3; q += np.clip(T, 0, 2)*(.17*np.exp(-t/2.2)+.004*np.exp(-t/12))*(1+.5*nz)
        if art == 'staub':
            t = n/3; kr = np.exp(-((X-cx)**2+(Z-cz)**2)/(N*.12)**2-(Y/(N*.06))**2); q += kr*(.66*np.exp(-t/2.6))*(1+.8*nz)
            if n < 14: h = .16*k0*np.clip(1.6-Y/(N*.07), 0, 1)*np.clip(rho, 0, 1); d = np.sqrt((X-cx)**2+(Z-cz)**2)+1; u += h*(X-cx)/d; w += h*(Z-cz)/d
        if art == 'flamme':
            zit = 1+.35*np.sin(n*.21)+.25*np.sin(n*.47+1); d = np.sqrt((X-cx-2.*np.sin(n*.13))**2+(Z-cz)**2)/(N*.10); quelle = (np.clip(1.15-d+.5*np.roll(nz, n*2, 1)*.8, 0, 1)*(Y < N*.05)*(Y > 1)).astype(f32)
            T = np.maximum(T, quelle*1.5*zit); q += quelle*.05
            T -= .010+.040*T*(Y/F[1]); np.clip(T, 0, None, out=T); rho = T*.7
        u, v, w = proj(u, v, w, q)
        wirbel(u, v, w, eps*k0*(1 if art == 'flamme' else np.exp(-n/50)), 1.2*k0**.5)
        if stark: h = stark*np.exp(-n/3/zeit)*np.clip(rho*2, 0, 1); u += h*np.roll(tu[0], n//4, 1); v += h*np.roll(tu[1], n//4, 1); w += h*np.roll(tu[2], n//4, 1)
        v += auftrieb*T*dt-(.002*rho if art != 'flamme' else 0)
        g = {'explosion': .972, 'flamme': .975, 'staub': .968}[art]; V = 7*k0; u, v, w = (np.clip(a, -V, V) for a in (u, v, w)); u, v, w = (adv(a, u, v, w, dt)*g for a in (u, v, w)); T = adv(T, u, v, w, dt); rho = adv(rho, u, v, w, dt) if art != 'flamme' else rho
        for a in (T, rho): a *= .7+.3*rand; np.clip(a, 0, None, out=a)
        if art == 'explosion': T -= kuehl+.012*T*T; np.clip(T, 0, None, out=T); rho *= .982-.05*(rho < .06) if n > 60 else 1
        if art == 'staub': rho *= .984-.05*(rho < .05) if n > 50 else 1
        if n >= vor and (n-vor) % schritte == schritte-1:
            dk = {'explosion': .22, 'staub': .16, 'flamme': .02}[art]; b = np.zeros((F[0], F[1], 4), f32)
            if art == 'flamme': S[:] = 1
            else: abschatten(rho, dk, S)
            schau(rho, T, S, dk, b); aus.append(b.transpose(1, 0, 2)[::-1].copy())
    a = np.stack(aus)
    if art == 'flamme': k = (np.arange(16)/16)[:, None, None, None].astype(f32); a[:16] = a[64:]*(1-k)+a[:16]*k; a = a[:64]  # nahtlose Schleife
    return a

if __name__ == '__main__':
    set_num_threads(4); a = lauf(sys.argv[1], int(sys.argv[3]) if len(sys.argv) > 3 else 96); np.savez_compressed(sys.argv[2], a=a); print(sys.argv[1], a.shape, a.reshape(-1, 4).max(0), a.reshape(-1, 4).mean(0))
