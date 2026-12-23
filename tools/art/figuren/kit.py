"""Baukasten fuer Figuren und Kulissen ohne Blender: weiche Koerper aus Grundformen, Fell, Stoff, Knochen, Zeichner.
Achsen wie im Spiel: x nach rechts, y in die Tiefe, z nach oben. Figuren schauen im Ruhezustand nach +x."""
import math, numpy as np
from numba import njit, prange
from skimage.measure import marching_cubes
EL = math.radians(33); SE, CE = math.sin(EL), math.cos(EL); PPU = 69.
f32 = np.float32
def V(*a): return np.array(a, float)
def hexc(h):
    if not isinstance(h, str): return np.array(h, float)
    h = h.lstrip('#'); return np.array([int(h[i:i+2], 16)/255 for i in (0, 2, 4)])
def rotm(rx=0, ry=0, rz=0):
    a, b, c = (math.radians(q) for q in (rx, ry, rz)); ca, sa, cb, sb, cc, sc = math.cos(a), math.sin(a), math.cos(b), math.sin(b), math.cos(c), math.sin(c)
    return np.array([[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]])@np.array([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]])@np.array([[1, 0, 0], [0, ca, -sa], [0, sa, ca]])
sst = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))

# ---------- Grundformen ----------
def C(a, b, ra, rb, bone, col, **k): return dict(t=0, a=V(*a), b=V(*b), ra=ra, rb=rb, bone=bone, col=hexc(col), **k)
def E(c, r, bone, col, rot=(0, 0, 0), **k):
    r = (r, r, r) if isinstance(r, (int, float)) else r; return dict(t=1, a=V(*c), r=V(*r), R=rotm(*rot), bone=bone, col=hexc(col), **k)
def _pack(P):
    A = np.zeros((len(P), 18))
    for i, p in enumerate(P):
        A[i, 0] = p['t']; A[i, 1] = 1 if p.get('cut') else 0; A[i, 2:5] = p['a']
        if p['t'] == 0: A[i, 5:8] = p['b']; A[i, 8:10] = p['ra'], p['rb']
        else: A[i, 5:8] = p['r']; A[i, 8:17] = p['R'].T.ravel()
    return A
@njit(cache=True, fastmath=True)
def _d1(q, x, y, z):
    px, py, pz = x-q[2], y-q[3], z-q[4]
    if q[0] == 0:
        bx, by, bz = q[5]-q[2], q[6]-q[3], q[7]-q[4]; bb = bx*bx+by*by+bz*bz+1e-12; t = min(1., max(0., (px*bx+py*by+pz*bz)/bb))
        return math.sqrt((px-t*bx)**2+(py-t*by)**2+(pz-t*bz)**2)-(q[8]+(q[9]-q[8])*t)
    u = q[8]*px+q[9]*py+q[10]*pz; v = q[11]*px+q[12]*py+q[13]*pz; w = q[14]*px+q[15]*py+q[16]*pz
    k0 = math.sqrt((u/q[5])**2+(v/q[6])**2+(w/q[7])**2); k1 = math.sqrt((u/q[5]**2)**2+(v/q[6]**2)**2+(w/q[7]**2)**2)+1e-9
    return k0*(k0-1)/k1
@njit(cache=True, fastmath=True, parallel=True)
def _grid(A, lo, res, nx, ny, nz, k, na, nf):
    G = np.empty((nx, ny, nz), np.float32)
    for i in prange(nx):
        for j in range(ny):
            for l in range(nz):
                x, y, z = lo[0]+i*res, lo[1]+j*res, lo[2]+l*res; d = 1e3
                for m in range(A.shape[0]):
                    e = _d1(A[m], x, y, z)
                    if A[m, 1] == 0: h = max(k-abs(d-e), 0.)/k; d = min(d, e)-h*h*k*.25
                    else: kk = k*.4; h = max(kk-abs(d+e), 0.)/kk; d = max(d, -e)+h*h*kk*.25
                if na: d += na*(math.sin(nf*x+1.7*math.sin(nf*.7*z))*math.sin(nf*1.1*y+1.3*math.sin(nf*.6*x))*math.sin(nf*.9*z+1.1*math.sin(nf*.8*y)))
                G[i, j, l] = d
    return G
@njit(cache=True, fastmath=True)
def _dists(A, P):
    D = np.empty((P.shape[0], A.shape[0]))
    for i in range(P.shape[0]):
        for m in range(A.shape[0]): D[i, m] = abs(_d1(A[m], P[i, 0], P[i, 1], P[i, 2]))
    return D
def vnormals(v, f):
    n = np.cross(v[f[:, 1]]-v[f[:, 0]], v[f[:, 2]]-v[f[:, 0]]); N = np.zeros_like(v)
    for k in range(3):
        for c in range(3): N[:, c] += np.bincount(f[:, k], n[:, c], len(v))
    return N/(np.linalg.norm(N, axis=1, keepdims=True)+1e-12)

class Model:
    """Netz mit Knochen. h: Laufwert der Gravurlinien in Welteinheiten, m: Stoffart (0 matt, 1 Metall, 2 leuchtend, 3 Fell)."""
    def __init__(s): s.bones = {}; s.parts = []; s.npart = 0; s.rng = np.random.default_rng(5); s.done = None
    def bone(s, name, parent, *pos): s.bones[name] = (parent, V(*pos)); return s
    def bi(s, b): return list(s.bones).index(b)
    def add(s, v, f, col, w, h, m=0, mix=0., n0=None, pid=None):
        """w: Knochenname oder (n, Knochen)-Matrix."""
        n = len(v); s.npart += 1
        if isinstance(w, str): W = np.zeros((n, len(s.bones)), f32); W[:, s.bi(w)] = 1
        else: W = w
        col = np.broadcast_to(hexc(col), (n, 3)) if isinstance(col, str) or np.ndim(col) == 1 else col
        s.parts.append(dict(v=np.asarray(v, float), f=np.asarray(f, np.int64), c=np.asarray(col, f32), w=W, h=np.asarray(np.broadcast_to(h, n), f32), m=np.asarray(np.broadcast_to(m, n), f32), mix=np.full(n, mix, f32), n0=np.zeros((n, 3)) if n0 is None else n0, p=np.full(n, s.npart) if pid is None else pid)); return s
    def blob(s, prims, k=.08, res=.022, noise=(0, 0), kc=.012, kb=.07, m=0, dens=0, flen=1., hs=1.):
        A = _pack(prims); add = [p for p in prims if not p.get('cut')]
        lo = np.min([np.minimum(p['a'], p['b'])-max(p['ra'], p['rb']) if p['t'] == 0 else p['a']-p['r'].max() for p in add], 0)-.08; hi = np.max([np.maximum(p['a'], p['b'])+max(p['ra'], p['rb']) if p['t'] == 0 else p['a']+p['r'].max() for p in add], 0)+.08
        n = np.ceil((hi-lo)/res).astype(int)+1; G = _grid(A, lo, res, *n, k, *noise)
        v, f, _, _ = marching_cubes(G, 0, spacing=(res,)*3); v = v+lo; f = f[:, ::-1]; N = vnormals(v, f)
        D = _dists(A, v); wc = np.exp(-(D-D.min(1, keepdims=True))/kc); wc /= wc.sum(1, keepdims=True); Db = D+np.array([1e3 if p.get('cut') else 0 for p in prims]); wb = np.exp(-(Db-Db.min(1, keepdims=True))/kb); wb /= wb.sum(1, keepdims=True)
        col = wc@np.array([p['col'] for p in prims]); W = np.zeros((len(v), len(s.bones)), f32)
        for i, p in enumerate(prims): W[:, s.bi(p['bone'])] += wb[:, i].astype(f32)
        ax = np.array([p.get('ax', (p['b']-p['a']) if p['t'] == 0 else p['R']@V(0, 0, 1.)) for p in prims], float); ax /= np.linalg.norm(ax, axis=1, keepdims=True)+1e-9
        ws = np.exp(-(Db-Db.min(1, keepdims=True))/.05); ws /= ws.sum(1, keepdims=True); H = sum(ws[:, i]*((v-p['a'])@ax[i]) for i, p in enumerate(prims))*hs
        if not dens: s.add(v, f, col, W, H, m)
        else:
            fl = wc@np.array([p.get('fur', 1.) if not p.get('cut') else 0. for p in prims])*flen; fw = ws@np.array([p.get('flow', ax[i]) for i, p in enumerate(prims)], float); s.add(v, f, col, W, H, np.where(fl > .015, 6, m)); s.fur(v, f, N, col, W, H, fl, fw, dens)
        return s
    def fur(s, v, f, N, col, W, H, fl, flow, dens, lift=.35, width=.34, jit=.22):
        r = s.rng; ar = np.linalg.norm(np.cross(v[f[:, 1]]-v[f[:, 0]], v[f[:, 2]]-v[f[:, 0]]), axis=1)/2; n = int(ar.sum()*dens); i = r.choice(len(f), n, p=ar/ar.sum()); i = i[fl[f[i, 0]] > .015]; n = len(i)
        b = r.dirichlet((1, 1, 1), n)[..., None]; g = lambda q: (q[f[i]]*b).sum(1); P, nn, F = g(v), g(N), g(flow); vi = f[i, 0]; L = fl[vi]*r.uniform(.6, 1.35, n)
        F += r.normal(0, jit, (n, 3)); t = F-(F*nn).sum(1, keepdims=True)*nn; t /= np.linalg.norm(t, axis=1, keepdims=True)+1e-9; sd = np.cross(nn, t); wd = (L*width)[:, None]*.5; L = L[:, None]; rows = []; ns = []
        for q, wq in ((0, .7), (.38, 1), (.74, .62)):
            c = P-nn*.01+t*L*q+nn*L*lift*(q-.55*q*q); rows += [c-sd*wd*wq, c+nn*wd*.55*wq, c+sd*wd*wq]; ns += [nn-sd*.55, nn-t*.15, nn+sd*.55]
        q = 1.; rows.append(P+t*L+nn*L*lift*.45); ns.append(nn+t*.3); vv = np.stack(rows, 1).reshape(-1, 3); n0 = np.stack(ns, 1).reshape(-1, 3); n0 /= np.linalg.norm(n0, axis=1, keepdims=True)
        T = []
        for a in (0, 3):
            for e in (0, 1): T += [(a+e, a+e+1, a+e+4), (a+e, a+e+4, a+e+3)]
        T += [(6, 7, 9), (7, 8, 9)]; ff = (np.array(T)[None]+np.arange(n)[:, None, None]*10).reshape(-1, 3); rep = lambda q: np.repeat(q, 10, 0)
        cc = np.clip(col[vi]*r.uniform(.8, 1.18, (n, 1)), 0, 1); tip = np.tile(np.array([.72, .72, .72, .95, 1, .95, 1.1, 1.15, 1.1, 1.3]), n)[:, None]
        s.npart += 40; s.add(vv, ff, np.clip(rep(cc)*tip, 0, 1), rep(W[vi]), np.tile([1, 0, 1, 1, 0, 1, 1, 0, 1, .3], n), 3, 1., n0, rep(s.npart-r.integers(0, 40, n)))
    # ---------- Feste Teile ----------
    def lathe(s, prof, col, bone, loc=(0, 0, 0), rot=(0, 0, 0), seg=40, m=0, wob=0., hs=1., closed=True, rf=None):
        prof = np.array(prof, float); a = np.linspace(0, 2*np.pi, seg, endpoint=False); R = prof[:, 0][:, None]*np.ones(seg)
        if wob: R = R*(1+wob*np.sin(a*3+prof[:, 1][:, None]*5)*.6+wob*np.sin(a*7+2)*.4)
        if rf is not None: R = R*rf(a[None], prof[:, 1][:, None])
        v = np.stack([R*np.cos(a), R*np.sin(a), prof[:, 1][:, None]+0*R], -1).reshape(-1, 3); f = []
        for i in range(len(prof)-1):
            j = np.arange(seg); k = (j+1) % seg; f += [np.stack([i*seg+j, i*seg+k, (i+1)*seg+k], 1), np.stack([i*seg+j, (i+1)*seg+k, (i+1)*seg+j], 1)]
        s.add(v@rotm(*rot).T+V(*loc), np.concatenate(f), col, bone, v[:, 2]*hs, m); return s
    def tube(s, pts, rad, col, bone, seg=10, n=None, m=0, bones=None, wob=0., hs=1., laengs=False):
        """Schlauch durch Punkte (Catmull-Rom). bones: Knochen je Stuetzpunkt."""
        P = np.array(pts, float); R = np.broadcast_to(np.array(rad, float), len(P)); n = n or max(6, 6*(len(P)-1)); t = np.linspace(0, len(P)-1, n); i = np.minimum(t.astype(int), len(P)-2); u = (t-i)[:, None]; Q = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]])
        a, b, c, d = Q[i], Q[i+1], Q[i+2], Q[i+3]; p = .5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3); r = np.interp(t, np.arange(len(P)), R); T = np.gradient(p, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)+1e-9
        up = V(0, 0, 1) if abs(T[:, 2]).mean() < .8 else V(0, 1, 0); A = np.cross(T, up); A /= np.linalg.norm(A, axis=1, keepdims=True)+1e-9; B = np.cross(A, T); th = np.linspace(0, 2*np.pi, seg, endpoint=False)
        rr = r[:, None]*(1+wob*np.sin(th*3+t[:, None]*4)); v = (p[:, None]+rr[..., None]*(np.cos(th)[None, :, None]*A[:, None]+np.sin(th)[None, :, None]*B[:, None])).reshape(-1, 3); f = []
        for k in range(n-1): j = np.arange(seg); q = (j+1) % seg; f += [np.stack([k*seg+j, k*seg+q, (k+1)*seg+q], 1), np.stack([k*seg+j, (k+1)*seg+q, (k+1)*seg+j], 1)]
        v = np.vstack([v, p[:1], p[-1:]]); j = np.arange(seg); q = (j+1) % seg; f += [np.stack([0*j+n*seg, q, j], 1), np.stack([0*j+n*seg+1, (n-1)*seg+j, (n-1)*seg+q], 1)]
        h = np.concatenate([np.repeat(np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]), seg), [0, 1]])*hs; W = bone
        if bones:
            W = np.zeros((n, len(s.bones)), f32)
            for k in range(n): W[k, s.bi(bones[i[k]])] += 1-u[k, 0]; W[k, s.bi(bones[i[k]+1])] += u[k, 0]
            W = np.vstack([np.repeat(W, seg, 0), W[:1], W[-1:]])
        if laengs: h = np.concatenate([(th[None]*np.maximum(r, .05)[:, None]).ravel(), [0, 0]])*hs
        s.add(v, np.concatenate(f), col, W, h, m); return s
    def cloth(s, fn, col, wfn, nu=70, nv=30, hem=None, m=0, hs=1., cols=None, along=False):
        """Stoffbahn: fn(u,v) liefert Punkte, wfn(u,v) Knochengewichte (dict), hem(u) die untere Kante 0..1."""
        u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing='ij'); vv = v*(hem(u) if hem else 1); P = np.stack(np.broadcast_arrays(*fn(u, vv)), -1).reshape(-1, 3); i, j = np.meshgrid(np.arange(nu-1), np.arange(nv-1), indexing='ij'); a = (i*nv+j).ravel()
        f = np.concatenate([np.stack([a, a+nv, a+nv+1], 1), np.stack([a, a+nv+1, a+1], 1)]); W = np.zeros((nu*nv, len(s.bones)), f32)
        for b, w in wfn(u, vv).items(): W[:, s.bi(b)] += np.broadcast_to(w, u.shape).ravel()
        W /= W.sum(1, keepdims=True); L = np.linalg.norm(np.diff(P.reshape(nu, nv, 3)[:, nv//2], axis=0), axis=1).sum(); s.add(P, f, col if cols is None else cols(u, vv).reshape(-1, 3), W, (vv if along else u).ravel()*L*hs, m); return s
    def plate(s, pts, th, col, bone, loc=(0, 0, 0), rot=(0, 0, 0), m=0, hs=1.):
        """Flache Platte, Umriss in (y, z), Dicke in x."""
        p = np.array(pts, float); n = len(p); c = p.mean(0); v = np.vstack([np.c_[np.full(n, th/2), p], np.c_[np.full(n, -th/2), p], [[th*.8, *c], [-th*.8, *c]]]); j = np.arange(n); k = (j+1) % n
        f = np.concatenate([np.stack([0*j+2*n, j, k], 1), np.stack([0*j+2*n+1, n+k, n+j], 1), np.stack([j, n+j, n+k], 1), np.stack([j, n+k, k], 1)]); s.add(v@rotm(*rot).T+V(*loc), f, col, bone, (v[:, 2])*hs, m); return s
    def ball(s, c, r, col, bone, m=0, rot=(0, 0, 0), seg=16):
        r = np.broadcast_to(np.array(r, float), 3); t = np.linspace(0, np.pi, seg//2+1); s.lathe(np.c_[np.sin(t), -np.cos(t)], col, bone, seg=seg, m=m); p = s.parts[-1]; p['v'] = (p['v']*r)@rotm(*rot).T+V(*c); p['h'] = p['h']*r[2]; return s
    def quader(s, c, g, col, bone, rot=(0, 0, 0), p=7, seg=28, rau=.03):
        """Behauener Stein: Kugel, zum Kasten gedrueckt, mit Schlagspuren. g: halbe Kanten."""
        s.ball((0, 0, 0), 1, col, bone, seg=seg); q = s.parts[-1]; v = q['v']; v = v/((np.abs(v)**p).sum(1)**(1/p))[:, None]; o = s.rng.uniform(0, 6, 3); v = v*(1+rau*np.sin(v@np.array([5., 3, 4])+o[0])[:, None]+rau*np.sin(v@np.array([-3., 7, 6])+o[1])[:, None]); v = v*np.array(g, float); q['h'] = ((v[:, 2]+v[:, 0]*.5)*1.3).astype(f32); q['v'] = v@rotm(*rot).T+V(*c); return s
    # ---------- Haltung ----------
    def finish(s):
        o = np.cumsum([0]+[len(p['v']) for p in s.parts]); s.done = {k: np.concatenate([p[k] for p in s.parts]) for k in ('v', 'c', 'w', 'h', 'm', 'mix', 'n0', 'p')}; s.done['f'] = np.concatenate([p['f']+a for p, a in zip(s.parts, o)]); return s
    def pose(s, P):
        """P: Knochen -> (rx, ry, rz[, tx, ty, tz[, Groesse]]) in Grad und Einheiten."""
        if s.done is None: s.finish()
        d = s.done; G = {}
        for b, (par, pos) in s.bones.items():
            q = P.get(b, ()); q = tuple(q)+(0,)*(6-len(q))+((1,) if len(q) < 7 else ()); A = np.eye(4); A[:3, :3] = rotm(*q[:3])*q[6]; A[:3, 3] = pos+V(*q[3:6])-A[:3, :3]@pos; G[b] = G[par]@A if par else A
        M = np.tensordot(d['w'], np.stack([G[b][:3] for b in s.bones]), 1); v = np.einsum('nij,nj->ni', M[:, :, :3], d['v'])+M[:, :, 3]
        n = vnormals(v, d['f']); n0 = np.einsum('nij,nj->ni', M[:, :, :3], d['n0']); n0 /= np.linalg.norm(n0, axis=1, keepdims=True)+1e-9; mx = d['mix'][:, None]; n = n*(1-mx)+n0*mx; return v, n

# ---------- Zeichner ----------
@njit(cache=True, fastmath=True)
def _raster(X, F, At, Pid, W, H, zb, buf, pid, only):
    K = At.shape[1]
    for t in range(F.shape[0]):
        a, b, c = F[t, 0], F[t, 1], F[t, 2]; x0, y0, x1, y1, x2, y2 = X[a, 0], X[a, 1], X[b, 0], X[b, 1], X[c, 0], X[c, 1]; ar = (x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(ar) < 1e-9: continue
        for y in range(max(0, int(math.ceil(min(y0, y1, y2)-.5))), min(H-1, int(math.floor(max(y0, y1, y2)-.5)))+1):
            for x in range(max(0, int(math.ceil(min(x0, x1, x2)-.5))), min(W-1, int(math.floor(max(x0, x1, x2)-.5)))+1):
                px, py = x+.5, y+.5; w2 = ((x1-x0)*(py-y0)-(px-x0)*(y1-y0))/ar; w1 = ((px-x0)*(y2-y0)-(x2-x0)*(py-y0))/ar; w0 = 1-w1-w2
                if w0 < -1e-6 or w1 < -1e-6 or w2 < -1e-6: continue
                z = w0*X[a, 2]+w1*X[b, 2]+w2*X[c, 2]
                if z < zb[y, x]:
                    zb[y, x] = z
                    if only: continue
                    pid[y, x] = Pid[a]
                    for k in range(K): buf[y, x, k] = w0*At[a, k]+w1*At[b, k]+w2*At[c, k]
                    if K > 7: buf[y, x, 7] = At[a, 7]
KEY = V(-.55, -.45, .85); KEY /= np.linalg.norm(KEY)
def gbuf(v, n, d, yaw, W, H, ax, ay, SS=3, scale=1., key=KEY):
    """Zeichnet eine Haltung in Puffer. (ax, ay): Fusspunkt im Bild."""
    R = rotm(0, 0, yaw).T; v = v@R*scale; n = n@R; vd = V(0, CE, -SE); fl = (n@vd) > 0; n = np.where(fl[:, None] & (d['mix'] == 0)[:, None], -n, n); X = np.c_[(v[:, 0]*PPU+ax)*SS, (ay-(v[:, 1]*SE+v[:, 2]*CE)*PPU)*SS, v@vd]
    w, h = W*SS, H*SS; zb = np.full((h, w), 1e9); buf = np.zeros((h, w, 9), f32); pid = np.zeros((h, w), np.int64)
    _raster(X, d['f'], np.c_[d['c'], n, d['h'], d['m'], v[:, 2]].astype(f32), d['p'], w, h, zb, buf, pid, False)
    # Schatten vom Hauptlicht
    a = np.cross(key, V(0, 0, 1)); a /= np.linalg.norm(a); b = np.cross(a, key); lx, ly, lz = v@a, v@b, -(v@key); FS = d['f'][d['mix'][d['f'][:, 0]] == 0]; s = 60.; o = (lx.min()-.1, ly.min()-.1); sw, sh = int((lx.max()-o[0]+.1)*s)+2, int((ly.max()-o[1]+.1)*s)+2; sz = np.full((sh, sw), 1e9); _raster(np.c_[(lx-o[0])*s, (ly-o[1])*s, lz], FS, np.zeros((len(v), 1), f32), d['p'], sw, sh, sz, np.zeros((1, 1, 1), f32), pid, True)
    yy, xx = np.nonzero(zb < 1e8); sx = (xx+.5)/SS-ax; sy = ay-(yy+.5)/SS; dp = zb[yy, xx]; Y = sy/PPU*SE+dp*CE; Z = sy/PPU*CE-dp*SE; P = np.c_[sx/PPU, Y, Z]; q = ((P@a-o[0])*s, (P@b-o[1])*s, -(P@key)); sha = np.zeros((h, w), f32); acc = 0
    for i in (-1.2, 0, 1.2):
        for j in (-1.2, 0, 1.2): acc = acc+(sz[np.clip((q[1]+j).astype(int), 0, sh-1), np.clip((q[0]+i).astype(int), 0, sw-1)] > q[2]-np.where(np.round(buf[yy, xx, 7]) % 3 == 0, .13, .06))
    sha[yy, xx] = acc/9; return zb, buf, pid, sha, key
