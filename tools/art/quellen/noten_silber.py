"""Macht aus den mintgrünen Noten angelaufenes Silber mit glimmenden Sprüngen: python3 noten_silber.py <alt.webp> <neu.webp>
Wölbung aus dem Umriss, darauf kaltes Glanzlicht von links oben. Grün bleibt nur in den Rissen."""
import sys, cv2, numpy as np
b = cv2.imread(sys.argv[1], cv2.IMREAD_UNCHANGED).astype(np.float32) / 255; a = b[..., 3]; c = b[..., :3]; l = c @ np.array([.1, .6, .3], np.float32)
m = (a > .5).astype(np.uint8); d = cv2.distanceTransform(m, cv2.DIST_L2, 5); h = np.sqrt(np.minimum(d, 26) / 26) * 26; h = cv2.GaussianBlur(h, (0, 0), 1.6) + 5 * cv2.GaussianBlur(l, (0, 0), 1.2)
gx, gy = cv2.Sobel(h, cv2.CV_32F, 1, 0) / 8, cv2.Sobel(h, cv2.CV_32F, 0, 1) / 8; n = np.dstack([-gx, -gy, np.ones_like(h) * .9]); n /= np.linalg.norm(n, axis=2, keepdims=True)
L = np.array([-.5, -.68, .54]); H = L + [0, 0, 1]; H = H / np.linalg.norm(H); diff = np.clip(n @ L, 0, 1); spec = np.clip(n @ H, 0, 1) ** 26; gegen = np.clip(n @ np.array([.75, .5, .2]), 0, 1) ** 3
fleck = cv2.GaussianBlur(l, (0, 0), 2.5); riss = np.clip((l - fleck) * 5.5, 0, 1) ** 1.3
silber = np.array([.80, .80, .76]); o = (.07 + .50 * diff * (.45 + .9 * fleck))[..., None] * silber + spec[..., None] * np.array([1, .98, .94]) * .95 + gegen[..., None] * np.array([.42, .62, .22]) * .30 + riss[..., None] * np.array([.45, .95, .30]) * .60
cv2.imwrite(sys.argv[2], (np.dstack([np.clip(o, 0, 1), a]) * 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 92])
