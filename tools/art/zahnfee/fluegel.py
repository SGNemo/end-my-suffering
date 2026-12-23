"""Schneidet die Flügel der Zahnfee aus dem Ganzkörperbild der Person (768 x 1280): python3 fluegel.py <bild.png> ../../../assets
Nichts wird neu gezeichnet. Ergänzt ist nur, was im Bild fehlt: die Fläche hinter Arm und Haar (weich aufgefüllt, im Spiel verdeckt) und ein schmaler schwarzer, ausgefranster Saum dort, wo der Bildrand den Flügel abschneidet.
Beide Seiten nutzen den linken Flügel, rechts gespiegelt: Dort verdeckt nichts die Zeichnung."""
import sys, numpy as np, cv2
RAND = 44; K = 2  # Platz links vom Bildrand, Vergrößerung für weiche Kanten
VORN = [(264.7,425),(241,446),(201.6,482),(158.4,515.5),(118.8,544.5),(82.8,580.5),(46.8,621.5),(21.6,647),(9,664),(0,677),(-8,690),(-17,718),(-23,752),(-25,792),(-24,835),(-20,880),(-13,925),(-3,965),(9,991),(36,951),(54,931),(72,904),(101,859),(119,845),(151,828.5),(194.5,812),(216,798),(245,778),(273.7,754.7),(290,733),(288,688),(290,659),(302.5,612.5),(324,558.4),(334,520),(322,486),(300,452),(280,432)]
HINTEN = [(200,800),(180,850),(161,900.5),(146.6,947),(137.6,976),(136.6,1012),(139.4,1062.6),(148,1102),(157,1078),(178,1049),(199,1023),(211,1001),(213,1040),(214,1078),(226,1050),(238,1030),(247,1014),(254,992),(266,972),(274,950),(288,925),(302,902),(303.6,864.5),(299,799.7),(291,740),(270,758),(240,781)]
ARM = [(262,415),(256,470),(255,486),(268,516),(277,532),(288,537),(303,521),(312,490),(318,455),(326,470),(345,520),(345,410),(300,405)]
b = cv2.imread(sys.argv[1]); aus = sys.argv[2]; b = cv2.copyMakeBorder(b, 0, 0, RAND, 0, cv2.BORDER_REFLECT_101)
fl = lambda P, k=1: (np.array([[(x + RAND) * k, y * k] for x, y in P]) * 16).round().astype(np.int32)
def maske(P, k=1): m = np.zeros((b.shape[0] * k, b.shape[1] * k), np.uint8); cv2.fillPoly(m, [fl(P, k)], 255, cv2.LINE_AA, 4); return m
aussen = maske(VORN) < 128; aussen[565:] = False; aussen[:, :RAND + 262] = False; aussen = cv2.dilate(aussen.astype(np.uint8), np.ones((7, 7))) * 255
b = cv2.inpaint(b, maske(ARM) | aussen, 7, cv2.INPAINT_TELEA)
g = cv2.resize(b, None, fx=K, fy=K, interpolation=cv2.INTER_LANCZOS4); rng = np.random.default_rng(4)
def teil(P, name, rand):
    m = maske(P, K).astype(float) / 255
    if rand:  # links vom Bildrand schwarz, von dort greifen schmale Zacken in Faserrichtung in die Zeichnung
        s = np.zeros(m.shape, np.uint8); Y = np.arange(668, 1000, 7.); cv2.fillPoly(s, [fl([(-RAND, 664), (12, 664)] + [(1 + (9 + 9 * np.sin(y * .045) + rng.uniform(0, 8)) * min(1, (y - 660) / 40), y) for y in Y] + [(-RAND, 1000)], K)], 255, cv2.LINE_AA, 4); y = 684.
        while y < 962:
            br, l = rng.uniform(5, 13), rng.uniform(26, 70) if rng.random() > .3 else rng.uniform(14, 24); w = np.radians(rng.uniform(50, 66)); cv2.fillPoly(s, [fl([(-3, y - br / 2), (l * np.cos(w) * .45, y - l * np.sin(w) * .62), (l * np.cos(w), y - l * np.sin(w)), (l * np.cos(w) * .5, y - l * np.sin(w) * .36), (-3, y + br / 2)], K)], 255, cv2.LINE_AA, 4); y += br * rng.uniform(.8, 1.5)
        s = cv2.GaussianBlur(s, (0, 0), .8) / 255.; h = g * (1 - s[..., None]) + (np.array([8, 5, 5]) + np.clip(np.arange(m.shape[0]) / K - 860, 0, 100)[:, None, None] * np.array([.17, .14, .13])) * s[..., None]
    else: h = g
    ys, xs = np.where(m > 0); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; o = np.dstack([np.clip(h, 0, 255), m * 255])[y0:y1, x0:x1].astype(np.uint8)
    cv2.imwrite(f'{aus}/{name}.webp', o, [cv2.IMWRITE_WEBP_QUALITY, 92]); print(name, 'x', x0 / K - RAND, x1 / K - RAND, 'y', y0 / K, y1 / K, o.shape); return o
v = teil(VORN, 'p_fee_fluegel_vorn', True); h = teil(HINTEN, 'p_fee_fluegel_hinten', False)
if len(sys.argv) > 3: # Vorschau auf Grau
    A = [cv2.cvtColor(np.uint8(o[..., :3] * (o[..., 3:] / 255.) + np.array([70, 40, 90]) * (1 - o[..., 3:] / 255.)), cv2.COLOR_BGR2RGB) for o in (v, h)]; H = max(a.shape[0] for a in A); cv2.imwrite(sys.argv[3], np.hstack([cv2.copyMakeBorder(a, 0, H - a.shape[0], 0, 20, cv2.BORDER_CONSTANT) for a in A])[..., ::-1])
