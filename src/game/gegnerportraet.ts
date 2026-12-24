/** Ein fotorealistischer Gegner auf einer Leinwand in der HTML-Anzeige (Hinterhalt): dieselben Bilder wie im Kampf, rotes Gegenlicht statt der Lichter vom Kampfplatz. */
import { BILD } from './assets.ts';
import { GEGNER, gegnerName } from './gegnerbild.ts';
const lade = async (n: string): Promise<HTMLImageElement> => { const im = new Image(); im.src = BILD[n]!; await im.decode(); return im; };
/** Ersetzt `statt`, sobald die Bilder da sind. Fehlen sie, bleibt das alte Bild stehen. */
export async function gegnerPortraet(id: string, statt: HTMLElement, phase = 0): Promise<void> {
  const n = gegnerName(id), G = GEGNER[n]; if (!G || !BILD[`geg_${n}_c`] || !BILD[`geg_${n}_l`]) return;
  const [bc, bl] = await Promise.all([lade(`geg_${n}_c`), lade(`geg_${n}_l`)]); if (!statt.isConnected) return;
  const N = G.zu.r!, F = Array.from({ length: N }, (_, i) => G.f['r' + i]!), l = Math.max(...F.map(f => f[4])), o = Math.max(...F.map(f => f[5])), W = Math.ceil(l + Math.max(...F.map(f => f[2] - f[4]))), H = Math.ceil(o + Math.max(...F.map(f => f[3] - f[5]))), kl = bl.width / G.w;
  const bilder = F.map(([x, y, w, h, ax, ay]) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(bl, x * kl, y * kl, w * kl, h * kl, 0, 0, w, h); const L = g.getImageData(0, 0, w, h).data; g.clearRect(0, 0, w, h); g.drawImage(bc, x, y, w, h, 0, 0, w, h); const d = g.getImageData(0, 0, w, h), C = d.data;
    for (let i = 0; i < C.length; i += 4) { const a = L[i]! / 255, b = L[i + 1]! / 255, m = L[i + 2]! / 255, r = Math.max(0, 1 - a - b - m), E = [a * 1.1 + b * .30 + r * 2.2, a * .34 + b * .16 + r * .60, a * .22 + b * .16 + r * .34]; for (let k = 0; k < 3; k++) { const f = (C[i + k]! / 255) ** 2; let v = f * E[k]! * 1.3 + f * m * 1.6; v *= v / (v + .012); C[i + k] = 255 * (v / (1 + .4 * v)) ** .4545; } }
    g.putImageData(d, 0, 0); return { c, x: l - ax, y: o - ay }; });
  const e = document.createElement('canvas'), z = 2; e.width = W * z; e.height = H * z; e.className = 'echt'; e.style.cssText = statt.style.cssText; statt.replaceWith(e); const g = e.getContext('2d')!; g.imageSmoothingQuality = 'high';
  const male = (t: number): void => { if (!e.isConnected) return; const u = (t / 3400 + phase) % 1 * N, i = Math.floor(u), q = u - i; g.clearRect(0, 0, e.width, e.height); for (const [k, a] of [[i, 1], [(i + 1) % N, q]] as const) { const b = bilder[k]!; g.globalAlpha = a; g.drawImage(b.c, b.x * z, b.y * z, b.c.width * z, b.c.height * z); } requestAnimationFrame(male); }; requestAnimationFrame(male);
}
