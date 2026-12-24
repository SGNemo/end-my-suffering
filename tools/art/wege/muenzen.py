"""Geschmiedete Münzen der Wegkarte: python3 muenzen.py <masken> <ziel>. Ein Streifen, je Feldart eine Münze (240 px).
weg_muenze_c: Metall und Schmelz mit Deckkraft, _n: Neigung und Höhe wie beim Boden, _m: im Mondlicht, _g: nur das Zeichen, es leuchtet im Spiel."""
import sys, numpy as np, cv2
IN, OUT = sys.argv[1:3]; S = 480; A = 240; yy, xx = np.mgrid[0:S, 0:S].astype(np.float32); x, y = (xx-S/2+.5)/(S/2), (yy-S/2+.5)/(S/2); sst = lambda a, b, v: (lambda t: t*t*(3-2*t))(np.clip((v-a)/(b-a), 0, 1)); G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
rng = np.random.default_rng(4); r = np.hypot(x, y); w = np.arctan2(y, x); out = {k: [] for k in 'cnmg'}
FORM = dict(kampf='rund', besonders='zacken', ereignis='raute', shop='eckig', feuer='rund', boss='zacken')
METALL = dict(kampf=(.50, .52, .56), besonders=(.52, .40, .36), ereignis=(.44, .40, .56), shop=(.60, .52, .54), feuer=(.62, .44, .28), boss=(.5, .36, .34))
SCHMELZ = dict(kampf=(.86, .90, .98), besonders=(1., .30, .22), ereignis=(.72, .50, 1.), shop=(1., .52, .80), feuer=(1., .58, .20), boss=(1., .3, .2))
for k in ('kampf', 'besonders', 'ereignis', 'shop', 'feuer', 'boss'):
    # d: 1 in der Mitte bis 0 am Rand der Form
    if FORM[k] == 'rund': q = r/.86
    elif FORM[k] == 'raute': q = (np.abs(x)**1.35+np.abs(y)**1.35)**(1/1.35)/.97
    elif FORM[k] == 'eckig': q = (np.abs(x)**5+np.abs(y)**5)**(1/5)/.80
    else: q = r/(.84+.10*np.abs(((w/np.pi*8) % 2)-1)**1.5)
    q = q+.008*G(rng.standard_normal((S, S)).astype(np.float32), 14)*14; a = sst(1.0, .975, q); m = cv2.imread(f'{IN}/{k}.png', 0).astype(np.float32)/255; m = cv2.warpAffine(m, np.float32([[.82*S/512, 0, S*.09], [0, .82*S/512, S*.09]]), (S, S), flags=cv2.INTER_AREA); hart = (m > .5).astype(np.uint8)
    d = cv2.distanceTransform(hart, cv2.DIST_L2, 5); rel = sst(0, 9, d)
    hammer = np.zeros((S, S), np.float32)
    for _ in range(170): cx, cy, rr = rng.uniform(0, S), rng.uniform(0, S), rng.uniform(16, 40); hammer = np.minimum(hammer, -.022*np.clip(1-((xx-cx)**2+(yy-cy)**2)/rr**2, 0, 1))
    rand = sst(.80, .84, q)*sst(1.0, .93, q); rille = sst(.72, .75, q)*sst(.80, .77, q); korn = G(rng.standard_normal((S, S)).astype(np.float32), 1.0)
    h = .22*sst(1.03, .94, q)+.075*rand-.035*rille+hammer*(1-rel)+.085*rel+.0013*korn; h -= .012*G(np.abs(rng.standard_normal((S, S)).astype(np.float32)), 2)*(1-rel)
    gx = cv2.Sobel(G(h, .9), cv2.CV_32F, 1, 0, ksize=3)/8*(S/2)/1.0*1.7; gy = cv2.Sobel(G(h, .9), cv2.CV_32F, 0, 1, ksize=3)/8*(S/2)*1.7; n = np.stack([-gx, gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    ao = np.clip(1-(G(h, 9)-h)*9, .25, 1); ab = np.clip(1.0+(h-G(h, 5))*14, .5, 1.5)  # Kanten blank gerieben, Tiefen schwarz
    rost = sst(.55, .8, .5+G(rng.standard_normal((S, S)).astype(np.float32), 12)*9)[..., None]*(1-rel[..., None]); c = np.array(METALL[k], np.float32)*(.62+.10*korn[..., None])*ab[..., None]*ao[..., None]**1.5; c = c*(1-.45*rost)+np.array([.26, .13, .06], np.float32)*.45*rost
    c = c*(1-rel[..., None]*.75)+np.array(SCHMELZ[k], np.float32)*(.62+.5*(rel*(1-rel)*4)[..., None])*rel[..., None]*.75; c = np.clip(c, 0, 1)
    L = np.array([-.45, .60, .66]); L /= np.linalg.norm(L); hb = (L+np.array([0, 0, 1])); hb /= np.linalg.norm(hb); m_ = (c**2.2)*(.10+1.25*np.clip(n@L, 0, 1)[..., None])*ao[..., None]+(np.clip(n@hb, 0, 1)**38*.55)[..., None]*np.array([.75, .85, 1.0]); m_ = np.clip(m_, 0, 1)**(1/2.2)
    kl = lambda b: cv2.resize(b.astype(np.float32), (A, A), interpolation=cv2.INTER_AREA); al = kl(a)[..., None]; f = lambda b: np.concatenate([np.clip(kl(b), 0, 1), al], -1)
    out['c'].append(f(c)); out['m'].append(f(m_)); out['n'].append(f(np.stack([n[..., 0]*.5+.5, n[..., 1]*.5+.5, h], -1))); out['g'].append(np.concatenate([kl(np.array(SCHMELZ[k], np.float32)*np.ones((S, S, 1), np.float32)), kl(G(m, .8))[..., None]], -1))
for k, l in out.items():
    b = (np.clip(np.hstack(l), 0, 1)*255+.5).astype(np.uint8); cv2.imwrite(f'{OUT}/weg_muenze_{k}.webp', b[..., [2, 1, 0, 3]], [cv2.IMWRITE_WEBP_QUALITY, 92])
