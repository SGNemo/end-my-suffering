"""Scherben spiegeln den Saal statt Himmelblau: python3 scherbenglas.py <alt.webp> <p_spiegel_glas.webp> <neu.webp>"""
import sys, cv2, numpy as np
b = cv2.imread(sys.argv[1], cv2.IMREAD_UNCHANGED).astype(np.float32) / 255; s = cv2.imread(sys.argv[2]).astype(np.float32) / 255; H, W = b.shape[:2]; c, a = b[..., :3], b[..., 3]; l = c.mean(2)
r = np.random.default_rng(2); o = np.zeros_like(c); bw, bh = 320, 290
for j in range(H // bh):
    for i in range(W // bw):
        z = .62 + .2 * r.random(); w, h = int(bw * z), int(bh * z); x, y = r.integers(60, s.shape[1] - w - 60), r.integers(90, 470 - h // 2); o[j * bh:(j + 1) * bh, i * bw:(i + 1) * bw] = cv2.resize(s[y:y + h, x:x + w], (bw, bh), interpolation=cv2.INTER_CUBIC)
kante = np.clip((l - .72) * 3.4, 0, 1)[..., None]; g = np.clip(l - .16, 0, 1)[..., None]
n = o * 1.5 * (1 - kante) + g ** 1.7 * np.array([.62, .58, .55]) * .8 + kante * np.array([.95, .92, .90]) * .75
cv2.imwrite(sys.argv[3], (np.dstack([np.clip(n, 0, 1), a]) * 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 92])
