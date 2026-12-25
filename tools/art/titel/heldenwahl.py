"""Heldenwahl: python3 heldenwahl.py <ziel> <ordner mit anime.onnx> [prinz,grab,russ]
wahl_<held>.webp: das Bild des Auftraggebers (p_intro_<held>_ganz), nur freigestellt. wahlort_<held>.webp: ein Kampfplatz des Spiels in seinem Licht, dunkel und nach hinten unscharf."""
import sys, os, cv2, numpy as np, onnxruntime as ort
ZIEL, MOD = sys.argv[1:3]; NUR = sys.argv[3].split(',') if len(sys.argv) > 3 else ['prinz', 'grab', 'russ']; A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/')
s = ort.InferenceSession(MOD+'/anime.onnx'); name = s.get_inputs()[0].name
def frei(b):
    h, w = b.shape[:2]; k = 1024/max(h, w); r = cv2.resize(b[..., ::-1].astype(np.float32)/255, (int(w*k), int(h*k)), interpolation=cv2.INTER_AREA); q = np.zeros((1024, 1024, 3), np.float32); hh, ww = r.shape[:2]; y, x = (1024-hh)//2, (1024-ww)//2; q[y:y+hh, x:x+ww] = r; q = (q-[.485, .456, .406]).transpose(2, 0, 1)[None].astype(np.float32)
    o = s.run(None, {name: q})[0].squeeze(); o = (o-o.min())/(o.max()-o.min()); return np.clip(cv2.resize(o[y:y+hh, x:x+ww], (w, h), interpolation=cv2.INTER_CUBIC), 0, 1)
# Ort, Mond, eigene Lampen, Himmel, Farbe des Himmels (B, G, R), Ausschnitt oben
ORT = {'prinz': ('hoehle', .5, 1.5, .5, (.6, .8, 1.)), 'grab': ('moor', 1.5, .5, 1.1, (1.5, 1., .55)), 'russ': ('stadt', 1.2, 1.0, 1.0, (1.25, .75, 1.)), }
lad = lambda n: cv2.resize(cv2.imread(A+n+'.webp'), (1920, 1080), interpolation=cv2.INTER_CUBIC).astype(np.float32)/255
for h in NUR:
    b = cv2.imread(A+f'p_intro_{h}_ganz.webp'); a = frei(b); print(h, b.shape)
    if h == 'russ': # Besen und Rauch sind zu dunkel fürs Modell: Besen als Umriss, Rauch nach seiner Helligkeit
        k = np.zeros(a.shape, np.uint8); cv2.fillPoly(k, [np.array([(519, 181), (533, 172), (556, 122), (590, 95), (628, 108), (668, 160), (684, 212), (683, 262), (668, 277), (600, 280), (586, 288), (572, 270), (552, 240), (424, 340), (412, 332), (545, 228)])], 255); a = np.maximum(a, cv2.GaussianBlur(k, (0, 0), 1.0).astype(np.float32)/255)
        l = cv2.GaussianBlur(b.max(2).astype(np.float32)/255, (0, 0), 1.2); l = np.clip((l-.03)*1.9, 0, .9); l[200:] = 0; l[:70] *= np.linspace(0, 1, 70)[:, None]; l[:, :300] = 0; l[:, 600:] = 0; l = np.where(k > 0, 0, l); neu = l > a; b = np.where(neu[..., None], np.clip(b/np.maximum(l, .05)[..., None], 0, 255), b).astype(np.uint8); a = np.maximum(a, l)
    cv2.imwrite(f'{ZIEL}/wahl_{h}.webp', np.dstack([b, a*255]).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
    o, m, f, hi, c = ORT[h]; p = 'platz_'+o; bild = lad(p+'_m')**2*.5*m*np.array([1.12, .85, .7])+lad(p+'_f')**2*2*.55*f+lad(p+'_h')**2*2*hi*.45*np.array(c)
    bild = cv2.GaussianBlur(bild, (0, 0), 2.2); bild = bild*1.6/(1+bild*1.2); cv2.imwrite(f'{ZIEL}/wahlort_{h}.webp', np.clip(bild**(1/2.2)*255, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 80])
