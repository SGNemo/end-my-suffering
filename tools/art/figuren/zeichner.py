"""Aus Puffern werden gestochene Bilder: Farbe, Umriss, Schwelle der Gravurlinien, Schatten, Richtung."""
import cv2, numpy as np
from kit import *
def down(a, SS): return cv2.resize(a.astype(f32), (a.shape[1]//SS, a.shape[0]//SS), interpolation=cv2.INTER_AREA)
def hatch(H, pid, SS, sp=4.6):
    """Linien laufen um die Form, Abstand auf dem Bild etwa gleich."""
    p = H*PPU/sp; g = np.zeros_like(p)
    for ax in (0, 1): e = np.abs(np.roll(p, -1, ax)-p); e = np.where(pid == np.roll(pid, -1, ax), e, 0); g = np.maximum(g, e) if ax else e**2+0*g
    gx, gy = (np.abs(np.roll(p, -1, a)-p)*(pid == np.roll(pid, -1, a)) for a in (0, 1)); g = np.hypot(gx, gy); g = cv2.GaussianBlur(np.minimum(g, 3).astype(f32), (0, 0), 1.2*SS)*SS*sp
    lv = np.round(np.log2(np.clip(g, .12, 8))); p = p*2.**-lv; t = np.abs((p % 1)*2-1); fade = sst(.10, .22, g)*(1-sst(5, 8, g)); return .5+(t-.5)*fade
def frame(v, n, d, yaw, W, H, ax, ay, SS=3, scale=1., inkw=1., key=KEY, sp=4.6):
    zb, b, pid, sha, key = gbuf(v, n, d, yaw, W, H, ax, ay, SS, scale, key); al = (zb < 1e8).astype(f32); z = np.where(al > 0, zb, 0).astype(f32)
    N = b[..., 3:6]; N = N/(np.linalg.norm(N, axis=2, keepdims=True)+1e-6)*al[..., None]; m = np.round(b[..., 7]); cl = (m == 3); fur = cl | (m == 6); met = (m == 1); glo = (m == 2); wet = (m == 4); sem = (m == 5)
    # Tinte: Tiefensprung, Teilgrenze, Falte
    big = np.where(al > 0, zb, 60).astype(f32); K = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)); dz = big-cv2.erode(big, K); e = sst(.05, .12, dz)*(al > 0)
    dp = np.zeros_like(al); cr = np.zeros_like(al)
    for a in (0, 1): q = (pid != np.roll(pid, 1, a)); dp = np.maximum(dp, q*(~fur | ~np.roll(fur, 1, a))); cr = np.maximum(cr, sst(.35, .75, 1-(N*np.roll(N, 1, a)).sum(2))*~fur)
    fd = 0*fur*sst(.045, .10, dz)*.8; ink = np.clip(np.maximum(np.maximum(e, dp*.8), np.maximum(cr*.7, fd)), 0, 1)*al; r = max(1, round(SS*inkw*.72)); ink = cv2.dilate(ink.astype(f32), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r, r)))
    # Licht: Hauptlicht mit Schatten, Kontaktdunkel, Glanz
    nl = N@key; ao = np.zeros_like(al)
    for s_ in (3, 9): gb = lambda q: cv2.GaussianBlur(q.astype(f32), (0, 0), s_*SS); ao += np.clip((z-gb(z*al)/(gb(al)+1e-3))*al*1.1, 0, .45)
    sh = np.clip(nl*.62+.38, 0, 1)*(.45+.55*sha)*(1-ao)+.12*np.clip(N[..., 2], 0, 1)+.05; hv = key+V(0, -CE, SE); hv /= np.linalg.norm(hv); spc = np.clip(N@hv, 0, 1)
    sh = np.where(met, sh*.62, sh)+met*(.95*sst(.93, .985, spc)+.25*sst(.72, .8, -N[..., 0]*.7+N[..., 2]*.4))*(.3+.7*sha)+wet*(.9*sst(.95, .985, spc)-.04)*(.3+.7*sha)+0; sh = np.where(sem, np.maximum(sh, .72), sh); lum = b[..., :3]@np.array([.3, .55, .15], f32); T = hatch(b[..., 6], pid, SS, sp); T = np.where(fur, .72, T); T = np.where(cl, .30+.68*np.clip(b[..., 6], 0, 1)**1.4, T); T = np.where(glo, 0, T); sh = np.where(glo, 1.25, np.clip(sh, 0, 1))
    T = np.clip(T, 0, 1)*.8; T = T*(1-ink)+ink; A = down(al, SS); w = np.maximum(A, 1e-3)[..., None]
    col = down(b[..., :3]*al[..., None], SS)/w; S = np.maximum(A, .0); big = cv2.GaussianBlur(cv2.dilate(A, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))), (0, 0), .7); S = .5*np.clip(big*1.1, 0, 1)+.5*A
    nx = N[..., 0]; ny = N[..., 2]*CE+N[..., 1]*SE; return dict(rgb=np.clip(col, 0, 1)*sst(0, .3, A)[..., None], S=S, T=down(np.where(al > 0, T, 1), SS), sh=np.clip(down(sh*al, SS)/w[..., 0]*.8, 0, 1), nx=down(nx, SS)/w[..., 0]*.5+.5, ny=down(ny, SS)/w[..., 0]*.5+.5, glow=down(glo*al, SS))
def look(F, L=None, lcol=(1, .5, .2), bg=.02):
    """Vorschau wie im Spiel. L: Lichtrichtung (x rechts, y oben) oder None."""
    a = np.clip(F['S']*2-1, 0, 1); ol = np.clip(F['S']*2, 0, 1); T = F['T']/.8; sh = F['sh']/.8; lum = F['rgb']@np.array([.3, .55, .15]); nx, ny = F['nx']*2-1, F['ny']*2-1; nz = np.sqrt(np.clip(1-nx**2-ny**2, 0, 1))
    tn = sh*(.50+.75*lum)
    if L is None: k = 0; l = 0*a
    else: l = np.clip((nx*L[0]+ny*L[1]+nz*.5)/1.12, 0, 1)*1.3; k = .9
    w = sst(-.13, .13, tn*1.05+l*.5-T)*sst(.04, .14, tn+l); rim = np.clip(ol-cv2.erode(ol.astype(f32), np.ones((3, 3))), 0, 1); P = np.array([.93, .89, .80]); u = (P*(w*(.42+.5*np.clip(tn, 0, 1)))[..., None])+.01; u = u*a[..., None]+rim[..., None]*.42*P
    c = F['rgb']*(sh[..., None]*.55+l[..., None]*np.array(lcol)*1.5)*(.45+.75*w[..., None]); g = F['glow'][..., None]; o = u*(1-k*.9)+c*k; o = o*(1-g)+F['rgb']*g; return np.clip(o*ol[..., None]+bg*(1-ol[..., None]), 0, 1)
def sheet(fs, fn, cols=6, z=2):
    im = [np.hstack([look(F), look(F, (-.75, .5))]) for F in fs]; h = max(i.shape[0] for i in im); w = max(i.shape[1] for i in im); im = [np.pad(i, ((0, h-i.shape[0]), (0, w-i.shape[1]), (0, 0))) for i in im]
    while len(im) % cols: im.append(np.zeros_like(im[0]))
    o = np.vstack([np.hstack(im[i:i+cols]) for i in range(0, len(im), cols)]); cv2.imwrite(fn, cv2.resize((o[..., ::-1]*255).astype(np.uint8), None, fx=z, fy=z, interpolation=cv2.INTER_CUBIC))
