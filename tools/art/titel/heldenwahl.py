"""Heldenwahl: python3 heldenwahl.py <ziel> <ordner mit anime.onnx> [prinz,grab,russ,schneid,rot,tromm]
wahl_<held>.webp: das Bild des Auftraggebers (p_intro_<held>_ganz), nur freigestellt. wahlort_<held>.webp: ein Kampfplatz des Spiels in seinem Licht, dunkel und nach hinten unscharf."""
import sys, os, cv2, numpy as np, onnxruntime as ort
ZIEL, MOD = sys.argv[1:3]; NUR = sys.argv[3].split(',') if len(sys.argv) > 3 else ['prinz', 'grab', 'russ', 'schneid', 'rot', 'tromm']; A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/')
s = ort.InferenceSession(MOD+'/anime.onnx'); name = s.get_inputs()[0].name
def frei(b):
    h, w = b.shape[:2]; k = 1024/max(h, w); r = cv2.resize(b[..., ::-1].astype(np.float32)/255, (int(w*k), int(h*k)), interpolation=cv2.INTER_AREA); q = np.zeros((1024, 1024, 3), np.float32); hh, ww = r.shape[:2]; y, x = (1024-hh)//2, (1024-ww)//2; q[y:y+hh, x:x+ww] = r; q = (q-[.485, .456, .406]).transpose(2, 0, 1)[None].astype(np.float32)
    o = s.run(None, {name: q})[0].squeeze(); o = (o-o.min())/(o.max()-o.min()); return np.clip(cv2.resize(o[y:y+hh, x:x+ww], (w, h), interpolation=cv2.INTER_CUBIC), 0, 1)
# Ort, Mond, eigene Lampen, Himmel, Farbe des Himmels (B, G, R), Ausschnitt oben
ORT = {'tromm': ('hohlweg', 1.3, 1.4, 1.2, (.7, .95, 1.2)), 'rot': ('birken', 1.0, 2.0, 1.1, (.6, .8, 1.3)), 'schneid': ('theater', 1.5, 2.2, 1.6, (.55, .5, 1.5)), 'prinz': ('hoehle', .5, 1.5, .5, (.6, .8, 1.)), 'grab': ('moor', 1.5, .5, 1.1, (1.5, 1., .55)), 'russ': ('stadt', 1.2, 1.0, 1.0, (1.25, .75, 1.)), }
lad = lambda n: cv2.resize(cv2.imread(A+n+'.webp'), (1920, 1080), interpolation=cv2.INTER_CUBIC).astype(np.float32)/255
for h in NUR:
    b = cv2.imread(A+f'p_intro_{h}_ganz.webp'); a = frei(b); print(h, b.shape)
    if h == 'russ': # Besen und Rauch sind zu dunkel fürs Modell: Besen als Umriss, Rauch nach seiner Helligkeit
        k = np.zeros(a.shape, np.uint8); cv2.fillPoly(k, [np.array([(519, 181), (533, 172), (556, 122), (590, 95), (628, 108), (668, 160), (684, 212), (683, 262), (668, 277), (600, 280), (586, 288), (572, 270), (552, 240), (424, 340), (412, 332), (545, 228)])], 255); a = np.maximum(a, cv2.GaussianBlur(k, (0, 0), 1.0).astype(np.float32)/255)
        l = cv2.GaussianBlur(b.max(2).astype(np.float32)/255, (0, 0), 1.2); l = np.clip((l-.03)*1.9, 0, .9); l[200:] = 0; l[:70] *= np.linspace(0, 1, 70)[:, None]; l[:, :300] = 0; l[:, 600:] = 0; l = np.where(k > 0, 0, l); neu = l > a; b = np.where(neu[..., None], np.clip(b/np.maximum(l, .05)[..., None], 0, 255), b).astype(np.uint8); a = np.maximum(a, l)
    if h == 'schneid': # Raum voller Schneiderpuppen: nur sein Ausschnitt, aufgehellt, geht ins Modell, die Schere kommt als Umriss dazu (Punkte: Bild ab 180, 100, 1,6fach)
        a = np.zeros(b.shape[:2], np.float32); a[300:1260, 200:540] = frei((np.power(b/255., .4)*255).astype(np.uint8)[300:1260, 200:540]); a = np.clip((a-.3)/.6, 0, 1)
        def um(*l):
            k = np.zeros((1280*4, 768*4), np.uint8)
            for q, v in l: cv2.fillPoly(k, [np.array([((x/1.6+180)*4, (y/1.6+100)*4) for x, y in q]).round().astype(np.int32)], v)
            return cv2.GaussianBlur(cv2.resize(k, (768, 1280), interpolation=cv2.INTER_AREA).astype(np.float32)/255, (0, 0), .8)
        rund = lambda q: [tuple(p) for p in np.array([.5*((2*q[i])+(q[(i+1)%len(q)]-q[i-1])*s+(2*q[i-1]-5*q[i]+4*q[(i+1)%len(q)]-q[(i+2)%len(q)])*s*s+(3*q[i]-q[i-1]-3*q[(i+1)%len(q)]+q[(i+2)%len(q)])*s**3) for i in range(len(q)) for s in np.linspace(0, .9, 8)])]
        r = lambda *q: rund([np.array(p, float) for p in q])
        koerper = um(([(215, 370), (420, 370), (425, 540), (490, 590), (512, 800), (505, 870), (512, 1060), (480, 1110), (445, 1090), (455, 1200), (440, 1205), (452, 1300), (500, 1600), (535, 1780), (525, 1830), (480, 1830), (425, 1750), (420, 1700), (350, 1690), (350, 1750), (180, 1785), (160, 1765), (240, 1690), (250, 1610), (210, 1000), (200, 870), (222, 780), (205, 705), (130, 780), (70, 740), (75, 700), (170, 590), (190, 540), (215, 490)], 255))
        schere = um(([(300, 70), (425, 540), (440, 540)], 0), (r((370, 54), (425, 64), (464, 105), (480, 170), (478, 235), (462, 300), (438, 370), (424, 460), (415, 560), (380, 540), (300, 420), (250, 355), (229, 260), (232, 180), (258, 108), (305, 68)), 255), (r((362, 98), (408, 114), (437, 152), (440, 210), (425, 275), (394, 336), (340, 365), (300, 346), (272, 300), (263, 245), (272, 180), (300, 128), (330, 105)), 0), (r((640, 201), (700, 215), (735, 255), (747, 310), (740, 380), (715, 440), (672, 493), (620, 520), (560, 526), (520, 550), (470, 602), (432, 585), (465, 500), (500, 400), (525, 305), (555, 245), (595, 212)), 255), (r((640, 249), (688, 264), (714, 310), (714, 370), (690, 428), (650, 468), (610, 480), (575, 470), (553, 440), (552, 380), (570, 320), (598, 272)), 0), ([(425, 950), (490, 900), (500, 965), (525, 1080), (562, 1250), (600, 1420), (620, 1532), (570, 1380), (520, 1240), (480, 1130), (445, 1040)], 255), ([(218, 1145), (228, 1262), (157, 1418), (175, 1290)], 255))
        a = np.maximum(a*koerper, schere); b = np.clip(b*1.12, 0, 255).astype(np.uint8)
    p = max(0, round(b.shape[0]*.6)-b.shape[1]); b, a = (np.pad(q, ((0, 0), (p//2, p-p//2))+((0, 0),)*(q.ndim-2)) for q in (b, a)) # immer 3 zu 5, sonst verzerrt ihn die Auswahl
    cv2.imwrite(f'{ZIEL}/wahl_{h}.webp', np.dstack([b, a*255]).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
    o, m, f, hi, c = ORT[h]; p = 'platz_'+o; bild = lad(p+'_m')**2*.5*m*np.array([1.12, .85, .7])+lad(p+'_f')**2*2*.55*f+lad(p+'_h')**2*2*hi*.45*np.array(c)
    bild = cv2.GaussianBlur(bild, (0, 0), 2.2); bild = bild*1.6/(1+bild*1.2); bild[-70:] *= np.linspace(1, 0, 70)[:, None, None]; cv2.imwrite(f'{ZIEL}/wahlort_{h}.webp', np.clip(bild**(1/2.2)*255, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 80])
