"""Setzt die neuen Intro-Bilder der Bosse genau auf die alten, damit Augen, Licht und Fahrten der Intros weiter stimmen.
python3 intros.py <ordner mit den Bildern> <assets>   (Nah- und Ganzbild zeigen jetzt dieselbe Person)
Merkmale beider Bilder werden verglichen (SIFT), daraus Lage und Größe. Fehlt am Rand etwas, bleibt dort das alte Bild stehen."""
import sys, cv2, numpy as np
D, A = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
rechts = lambda b, x: cv2.imread(D + b + '_nah_ganz.jpg')[8:2010, x:2030]
def setze(neu, name, alt=None):
    a = cv2.imread(A + name + '.webp') if alt is None else alt; s = min(1, 1280 / neu.shape[0]); n = cv2.resize(neu, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    o = cv2.SIFT_create(6000); g = lambda i: cv2.createCLAHE(4, (8, 8)).apply(cv2.cvtColor(i, cv2.COLOR_BGR2GRAY)); k1, d1 = o.detectAndCompute(g(n), None); k2, d2 = o.detectAndCompute(g(a), None)
    m = [p for p, q in cv2.BFMatcher().knnMatch(d1, d2, k=2) if p.distance < .75 * q.distance]; M, i = cv2.estimateAffine2D(np.float32([k1[x.queryIdx].pt for x in m]), np.float32([k2[x.trainIdx].pt for x in m]), ransacReprojThreshold=6)
    H, W = a.shape[:2]; r = cv2.warpAffine(n, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); w = np.pad(np.full((n.shape[0] - 12, n.shape[1] - 12), 1., np.float32), 6); w = cv2.warpAffine(w, M, (W, H)); w = np.pad(w, 40, mode='edge'); w = cv2.GaussianBlur(cv2.erode(w, np.ones((25, 25))), (0, 0), 6)[40:-40, 40:-40, None]
    cv2.imwrite(A + name + '.webp', (r * w + a * (1 - w)).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90]); print(name, int(i.sum()), 'von', len(m))
setze(rechts('faenger', 846), 'p_intro_faenger_ganz'); setze(rechts('blaubart', 1040), 'p_intro_blaubart_ganz'); setze(rechts('sandmann', 852), 'p_intro_sandmann_ganz'); setze(rechts('altwolf', 1036), 'p_intro_wolf_seite')
setze(cv2.imread(D + 'fee_ganz.jpg'), 'p_intro_fee_ganz'); setze(cv2.imread(D + 'rumpel_nah.jpg'), 'p_intro_rumpel_nah')
f = cv2.imread(A + 'p_intro_fee_nah.webp'); setze(cv2.imread(D + 'fee_nah.jpg'), 'p_intro_fee_nah', f[:, ::-1])
