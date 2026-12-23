"""Baut nur noch das Kachel-Rauschen: python build.py <ausgabe>
Gegner und Truppen: figuren/bauen.py. Kulissen und Boden: figuren/umbau.py. Held: src/game/anime.ts. Die frueheren Blender-Atlanten stehen in der Git-Historie."""
import sys, numpy as np, cv2
OUT = sys.argv[1]; f32 = np.float32
def fbm(n, seed, beta):
    r = np.random.default_rng(seed); fy = np.fft.fftfreq(n)[:, None]; fx = np.fft.fftfreq(n)[None]; f = np.hypot(fx, fy); f[0, 0] = 1
    z = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n)))/f**beta).real; z -= z.min(); return (z/z.max()).astype(f32)
im = cv2.resize(np.dstack([fbm(1024, 1, 1.5), fbm(1024, 2, 1.9), fbm(1024, 3, 1.1)]), (512, 512), interpolation=cv2.INTER_AREA)
cv2.imwrite(f'{OUT}/rauschen.webp', (np.clip(im, 0, 1)*255+.5).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 92])
