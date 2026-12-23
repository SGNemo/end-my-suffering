/** Auftritt der Spiegelkönigin: Das Bild ist ein zersprungener Spiegel, und jede Scherbe zeigt sie in einem anderen Stil des Spiels. Alle Stile entstehen aus demselben beleuchteten Bild, darum stimmen Licht und Schatten überein. */
import { BILD } from './assets.ts';

type P = [number, number]; type Ctx = CanvasRenderingContext2D;
const W = 1920, H = 1080, MITTE: P = [960, 440], /** Ihr Gesicht im Bild. */ KOPF: P = [880, 300];
export const AUFTRITT_S = 2.9;
const clamp = (x: number) => Math.min(1, Math.max(0, x)), aus = (x: number) => 1 - (1 - clamp(x)) ** 3;
interface Scherbe { P: P[]; m: P; stil: number; ab: number; dx: number; dy: number; z: number; w: number; }
/** Risse laufen als Strahlen aus der Mitte, zwei gezackte Ringe teilen sie. Fester Zufall, jedes Mal dasselbe Muster. */
function muster(): Scherbe[] {
  let a = 77; const R = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }, n = 7, st = Array.from({ length: n }, (_, i) => (i + .5 * (R() - .5)) / n * 6.283 + .35);
  const pkt = (i: number, r: number): P => { const w = st[i % n]!; return [MITTE[0] + Math.cos(w) * r * 1.35, MITTE[1] + Math.sin(w) * r]; }, r1 = st.map(() => 215 + 70 * R()), r2 = st.map(() => 500 + 110 * R()), S: Scherbe[] = [];
  const dazu = (F: P[], stil: number, ab: number, Q = F) => { const m: P = [Q.reduce((s, p) => s + p[0], 0) / Q.length, Q.reduce((s, p) => s + p[1], 0) / Q.length]; S.push({ P: F, m, stil, ab, dx: 40 * (R() - .5), dy: 30 * (R() - .5), z: S.length ? Math.min(1.5, Math.max(.62, weit(Q, m) / 330)) : 1.35, w: (R() - .5) * 1.4 }); };
  // Äußere Scherben enden am Bildrand, damit jede eine sichtbare Mitte hat
  const rand = (i: number): P => { const w = st[i % n]!, c = Math.cos(w) * 1.35, s = Math.sin(w), k = Math.min(c > 0 ? (W + 60 - MITTE[0]) / c : (-60 - MITTE[0]) / c, s > 0 ? (H + 60 - MITTE[1]) / s : (-60 - MITTE[1]) / s); return [MITTE[0] + c * k, MITTE[1] + s * k]; };
  dazu(st.map((_, i) => pkt(i, r1[i]!)), 1, 0);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; dazu([pkt(i, r1[i]!), pkt(j, r1[j]!), pkt(j, r2[j]!), pkt(i, r2[i]!)], [2, 0, 3, 4, 0, 2, 4][i]!, .12 + .045 * ((i * 3) % n)); dazu([pkt(i, r2[i]!), pkt(j, r2[j]!), pkt(j, 2400), pkt(i, 2400)], [4, 3, 0, 1, 3, 1, 0][i]!, .26 + .045 * ((i * 5) % n), [pkt(i, r2[i]!), pkt(j, r2[j]!), rand(j), rand(i)]); }
  return S;
}
const weit = (Q: P[], m: P): number => Q.reduce((s, p) => s + Math.hypot(p[0] - m[0], p[1] - m[1]), 0) / Q.length;
const leinwand = (w = W, h = H): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };
const lade = async (n: string): Promise<HTMLImageElement> => { const i = new Image(); i.src = BILD[n]!; await i.decode(); return i; };

export class Auftritt {
  private stile: HTMLCanvasElement[] = []; private S = muster(); bereit = false;
  /** Rechnet die fünf Stile einmal aus: 0 Stich, 1 Licht, 2 8-Bit, 3 Comic mit Rasterpunkten, 4 Buntglas. */
  async baue(): Promise<void> {
    if (this.bereit) return; const [farbe, stich] = await Promise.all([lade('p_auftritt_farbe'), lade('p_auftritt_stich')]), x0 = 130, g0 = (g: Ctx, von: string, bis: string) => { const v = g.createRadialGradient(KOPF[0], KOPF[1], 40, KOPF[0], KOPF[1], 620); v.addColorStop(0, von); v.addColorStop(1, bis); g.fillStyle = v; g.fillRect(0, 0, W, H); };
    const mach = (von: string, bis: string, i: HTMLImageElement): [HTMLCanvasElement, Ctx] => { const [c, g] = leinwand(); g0(g, von, bis); g.drawImage(i, x0, 0); return [c, g]; };
    const [st] = mach('#1d1b26', '#050409', stich), [li] = mach('#33205c', '#06030c', farbe);
    // 8-Bit: klein rechnen, Farben auf wenige Stufen, hart vergrößern
    const [k, kg] = leinwand(192, 108); kg.drawImage(mach('#152a66', '#04040e', farbe)[0], 0, 0, 192, 108); const kd = kg.getImageData(0, 0, 192, 108); for (let i = 0; i < kd.data.length; i += 4) for (let j = 0; j < 3; j++) { const m = ((i >> 2) % 2 + Math.floor((i >> 2) / 192) % 2) % 2 * 18; kd.data[i + j] = Math.round((kd.data[i + j]! * 1.25 + m - 9) / 51) * 51; } kg.putImageData(kd, 0, 0); const [bit, bg] = leinwand(); bg.imageSmoothingEnabled = false; bg.drawImage(k, 0, 0, W, H);
    // Comic: Farben in drei Stufen, Schatten als Rasterpunkte
    const [co, cg] = mach('#7a1a44', '#14030c', farbe), cd = cg.getImageData(0, 0, W, H), D = cd.data; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, l = (D[i]! * .3 + D[i + 1]! * .55 + D[i + 2]! * .15) / 255, u = (x + y) % 14 - 7, v = ((x - y) % 14 + 14) % 14 - 7, r = 6.4 * Math.sqrt(1 - Math.min(1, l * 1.7)), f = l < .06 ? .25 : u * u + v * v < r * r ? .42 : 1.25; for (let j = 0; j < 3; j++) D[i + j] = Math.min(255, Math.round(D[i + j]! / 64) * 64 * f + (l < .06 ? 6 : 10)); } cg.putImageData(cd, 0, 0);
    // Buntglas: Rauten mit der Farbe ihrer Mitte, dazwischen Blei
    const quelle = mach('#1b3470', '#0a0618', farbe)[1].getImageData(0, 0, W, H).data, [bu, ug] = leinwand(); ug.fillStyle = '#060509'; ug.fillRect(0, 0, W, H); const q = 26; for (let j = -1; j * q * .75 < H + q; j++) for (let i = -1; i * q < W + q; i++) { const x = i * q + (j % 2 ? q / 2 : 0), y = j * q * .75, a = (Math.min(H - 1, Math.max(0, Math.round(y))) * W + Math.min(W - 1, Math.max(0, Math.round(x)))) * 4, s = 1.35 + .35 * Math.sin(i * 12.9 + j * 78.2); ug.fillStyle = `rgb(${[0, 1, 2].map(c => Math.min(255, quelle[a + c]! * s + 8) | 0).join(',')})`; ug.beginPath(); ug.moveTo(x - q / 2 + 1.6, y); ug.lineTo(x, y - q * .75 + 2); ug.lineTo(x + q / 2 - 1.6, y); ug.lineTo(x, y + q * .75 - 2); ug.fill(); }
    this.stile = [st, li, bit, co, bu]; this.bereit = true;
  }
  /** q 0..1. Erst einzelne Scherben, dann der ganze Spiegel, dann fällt er und gibt den Kampf frei. ruhig: ohne Fallen und Rutschen, nur Überblenden. */
  zeichne(g: Ctx, q: number, name: string, ruhig: boolean): void {
    g.clearRect(0, 0, W, H); const fall = clamp((q - .80) / .20), dunkel = clamp(q / .05) * (1 - clamp(fall * 1.6)); g.fillStyle = `rgba(3,2,8,${dunkel})`; g.fillRect(0, 0, W, H);
    for (const s of this.S) {
      const p = clamp((q - .03 - s.ab * .75) / .07); if (p <= 0) continue; const e = aus(p), f = ruhig ? 0 : fall * fall; g.save(); g.globalAlpha = ruhig ? e * (1 - fall) : clamp(p * 3) * (1 - clamp((fall - .75) * 4));
      const wx = (s.m[0] - MITTE[0]) * f * .55, wy = (s.m[1] - MITTE[1]) * f * .25 + 1250 * f; g.translate(s.m[0] + wx, s.m[1] + wy); g.rotate(s.w * f * .6); const k = ruhig ? 1 : 1 + .10 * (1 - e); g.scale(k, k); g.translate(-s.m[0], -s.m[1]);
      g.beginPath(); s.P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.save(); g.clip(); const z = s.z * (1 + .06 * q); g.fillStyle = '#05040a'; g.fillRect(s.m[0] - W, s.m[1] - H, 2 * W, 2 * H); g.translate(s.m[0] + s.dx, s.m[1] + s.dy); g.scale(z, z); g.drawImage(this.stile[s.stil]!, -KOPF[0], -KOPF[1]);
      g.restore(); g.lineJoin = 'round'; g.strokeStyle = '#04030a'; g.lineWidth = 9; g.stroke(); g.strokeStyle = `rgba(200,232,255,${.55 + .45 * (1 - e)})`; g.lineWidth = 2.2; g.stroke();
      if (p < 1 && !ruhig) { g.fillStyle = `rgba(225,240,255,${.55 * (1 - e)})`; g.fill(); } g.restore();
    }
    const n = clamp((q - .42) / .10) * (1 - clamp(fall * 3)); if (n > 0) { g.save(); g.globalAlpha = n; const v = g.createLinearGradient(0, 700, 0, H); v.addColorStop(0, 'rgba(4,2,10,0)'); v.addColorStop(.55, 'rgba(4,2,10,.88)'); g.fillStyle = v; g.fillRect(0, 700, W, H - 700); g.textAlign = 'center'; g.font = "700 128px 'Grenze Gotisch'"; g.fillStyle = '#f3ecdf'; g.shadowColor = '#7fb8ff'; g.shadowBlur = 34; g.fillText(name, W / 2, 985 + (ruhig ? 0 : 18 * (1 - aus(n)))); g.restore(); }
  }
}
