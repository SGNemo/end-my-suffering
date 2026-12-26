#!/usr/bin/env python3
"""Zerlegt die Szenenbilder der zwölf ersten Bosse (<boss>_auftritt.jpg, Bilder des Auftraggebers) für src/game/auftritt.ts.
Aufruf: python3 szenen.py <ordner mit bildern> <assets> <depth_anything_v2_vits.onnx> <isnet-anime.onnx> [boss,…]
Es wird nichts dazugemalt, nur zerlegt. Heraus kommen je Boss:
  p_intro_<boss>_ort    das Bild, 2000 breit; bei LOSE ist hinter der Figur weitergemalt, damit sie sich davor bewegen kann
  p_intro_<boss>_figur  nur bei LOSE: die freigestellte Figur
  p_intro_<boss>_karte  klein: R Entfernung (hell = nah), G wie stark Stoff und Haar wehen (WEHT), B Figur
Alle Orte zählen in Bildpunkten bei 2000 Breite, genau wie in src/game/auftritte.ts."""
import sys, os
import cv2, numpy as np, onnxruntime as ort
Q, ZIEL, TIEF, FREI = sys.argv[1:5]
W, H = 2000, 1125
NAME = dict(altwolf='wolf')
# Suchfeld der Figur
BOX = dict(gloeckner=(1000, 0, 1875, 1104), koenigin=(1050, 60, 1640, 1100), altwolf=(812, 187, 1938, 812), irrlicht=(1166, 20, 1458, 625), hexe=(958, 166, 1500, 1104), rumpel=(833, 291, 1312, 875), faenger=(1000, 187, 1541, 1104), sandmann=(1083, 166, 1791, 688), blaubart=(979, 218, 1604, 1041), zahnfee=(896, 20, 1791, 896), fee=(875, 354, 1187, 708), tod=(930, 229, 1437, 979))
# Diese Figuren bewegen sich als eigene Ebene
LOSE = ('gloeckner', 'koenigin', 'altwolf', 'faenger', 'tod')
# Was in der Maske nicht zur Figur gehört: Vielecke
WEG = dict(gloeckner=[[(990, 620), (1110, 640), (1212, 668), (1190, 706), (1105, 770), (1080, 812), (1075, 868), (990, 868)], [(1290, 385), (1500, 320), (1500, 480), (1385, 440), (1320, 392), (1290, 470), (1262, 470)]], altwolf=[[(1795, 640), (1872, 618), (1940, 600), (1940, 800), (1790, 800)]], faenger=[[(1514, 818), (1541, 790), (1541, 960), (1478, 960), (1496, 868)]], koenigin=[[(1100, 1062), (1700, 1062), (1700, 1125), (1100, 1125)]], hexe=[[(1080, 150), (1220, 150), (1250, 240), (1190, 300), (1080, 260)]], zahnfee=[[(896, 905), (1800, 905), (1800, 1000), (896, 1000)], [(1510, 600), (1800, 600), (1800, 900), (1510, 900)], [(1030, 600), (1170, 600), (1170, 690), (1030, 760)]], sandmann=[[(1280, 640), (1800, 640), (1800, 700), (1280, 700)]])
# Was sicher dazugehört, auch wenn man hindurchsieht
DAZU = dict(gloeckner=[[(1100, 258), (1148, 200), (1365, 190), (1414, 275), (1405, 325), (1350, 368), (1270, 384), (1180, 362), (1118, 312)]])
# Was weht: x, y, Halbmesser waagerecht und senkrecht, Stärke
WEHT = dict(
    gloeckner=[(1130, 560, 60, 110, .7), (1260, 850, 190, 60, .8)], koenigin=[(1400, 480, 90, 190, 1), (1250, 330, 40, 110, .35)],
    altwolf=[(1800, 480, 150, 130, 1), (1200, 240, 240, 60, .45), (1560, 260, 200, 50, .3)], irrlicht=[(1310, 180, 110, 190, 1), (1310, 580, 60, 70, .8)],
    hexe=[(1130, 900, 170, 110, .55), (1040, 580, 50, 90, .7), (1360, 420, 40, 90, .5)], rumpel=[(1010, 660, 90, 60, .5), (1050, 370, 60, 70, .35)],
    faenger=[(1420, 830, 130, 180, 1), (1170, 800, 80, 130, .7), (1400, 430, 50, 120, .7), (1390, 230, 60, 50, .8)], sandmann=[(1330, 560, 90, 70, .4)],
    blaubart=[(1080, 760, 140, 140, 1), (1170, 370, 60, 60, .25)], zahnfee=[(1040, 250, 160, 210, .55), (1640, 250, 200, 230, .55), (1590, 460, 130, 100, .5), (1160, 480, 60, 160, .6), (1540, 780, 60, 130, .9)],
    fee=[(1030, 600, 30, 60, .2)], tod=[])
D, S = [ort.InferenceSession(p, providers=['CPUExecutionProvider']) for p in (TIEF, FREI)]
def tiefe(b):
    t = (cv2.resize(b, (518, 518), interpolation=cv2.INTER_AREA)[..., ::-1] / 255. - [.485, .456, .406]) / [.229, .224, .225]
    d = np.squeeze(D.run(None, {D.get_inputs()[0].name: t.transpose(2, 0, 1)[None].astype('f')})[0]); return cv2.resize((d - d.min()) / (d.max() - d.min()), (W, H))
def maske(b, n):
    x0, y0, x1, y1 = BOX[n]; c = b[y0:y1, x0:x1]; h, w = c.shape[:2]; q = max(h, w); m = np.zeros((h, w), 'f'); y, x = (q - h) // 2, (q - w) // 2
    for ga in (1, .6):
        s = np.zeros((q, q, 3), 'u1'); s[y:y + h, x:x + w] = ((c / 255.) ** ga * 255).astype('u1')
        r = S.run(None, {S.get_inputs()[0].name: (cv2.resize(s, (1024, 1024))[..., ::-1] / 255. - [.485, .456, .406]).transpose(2, 0, 1)[None].astype('f')})[0][0, 0]
        m = np.maximum(m, cv2.resize(((r - r.min()) / (r.max() - r.min())).astype('f'), (q, q))[y:y + h, x:x + w])
    M = np.zeros((H, W), 'f'); M[y0:y1, x0:x1] = m; M = np.clip((M - .12) / .76, 0, 1)
    if n in WEG: v = np.ones((H, W), 'f'); [cv2.fillPoly(v, [np.array(p, 'i4')], 0) for p in WEG[n]]; M *= cv2.GaussianBlur(v, (0, 0), 1.2)
    for p in DAZU.get(n, []): v = np.zeros((H, W), 'f'); cv2.fillPoly(v, [np.array(p, 'i4')], 1); M = np.maximum(M, cv2.GaussianBlur(v, (0, 0), 1.2))
    k, l, st, _ = cv2.connectedComponentsWithStats((M > .3).astype('u1')); gross = st[1:, 4].max() if k > 1 else 0
    for i in range(1, k):
        if st[i, 4] < min(260, gross * .02): M[l == i] = 0
    return M
def fuelle(b, loch):
    """Füllt von außen nach innen in halber Größe, darüber das feine Rauschen des Bilds."""
    k = cv2.resize(b, (W // 2, H // 2), interpolation=cv2.INTER_AREA); l = cv2.resize(loch, (W // 2, H // 2)); f = cv2.resize(cv2.inpaint(k, (l > .02).astype('u1') * 255, 5, cv2.INPAINT_TELEA), (W, H), interpolation=cv2.INTER_CUBIC)
    a = cv2.GaussianBlur(loch, (0, 0), 1.5)[..., None]; return (b * (1 - a) + f * a).astype('u1')
if __name__ == '__main__':
    for n in (sys.argv[5].split(',') if len(sys.argv) > 5 else BOX):
        b = cv2.resize(cv2.imread(os.path.join(Q, n + '_auftritt.jpg')), (W, H), interpolation=cv2.INTER_AREA); m = maske(b, n); z = tiefe(b); p = os.path.join(ZIEL, 'p_intro_' + NAME.get(n, n))
        ort_ = b
        if n in LOSE:
            loch = cv2.dilate(m, np.ones((11, 11))); loch = (loch > .06).astype('f'); ort_ = fuelle(b, loch); z = cv2.inpaint((cv2.resize(z, (500, 281)) * 255).astype('u1'), (cv2.resize(cv2.dilate(loch, np.ones((9, 9))), (500, 281)) > 0).astype('u1'), 5, cv2.INPAINT_TELEA) / 255.; z = cv2.resize(z, (W, H))
            cv2.imwrite(p + '_figur.webp', np.dstack([b, (m * 255).astype('u1')]), [cv2.IMWRITE_WEBP_QUALITY, 90])
        g = np.zeros((H, W), 'f'); Y, X = np.mgrid[0:H, 0:W].astype('f')
        for x, y, rx, ry, k in WEHT[n]: g = np.maximum(g, k * np.clip(1.25 - 1.25 * (((X - x) / rx) ** 2 + ((Y - y) / ry) ** 2), 0, 1))
        g = cv2.GaussianBlur(g * (np.ones_like(m) if n in LOSE else cv2.dilate(m, np.ones((9, 9)))), (0, 0), 6)
        cv2.imwrite(p + '_ort.webp', ort_, [cv2.IMWRITE_WEBP_QUALITY, 90]); cv2.imwrite(p + '_karte.webp', cv2.resize((np.dstack([m, g, cv2.GaussianBlur(z.astype('f'), (0, 0), 3)]) * 255).clip(0, 255).astype('u1'), (640, 360), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 88]); print(n, flush=True)
