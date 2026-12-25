/** Die Riesenhände der Marionette: Das gemalte Bild des Auftraggebers, in dem sich jeder Finger für sich bewegt. Jeder hängt an einer Feder, spielt in der Ruhe leise mit den Fäden, krümmt sich beim Ziehen und schnellt weg, wenn sein Faden reißt. */
import { HB } from '../gl.ts';
import type { Zeichnung } from '../heldlicht.ts';
import type { Stage } from '../stage.ts';

/** Größe des Bilds: Die Hand liegt doppelt so groß auf ihrer Fläche, damit sie scharf bleibt. */ export const HANDBILD = .5;
const HS = .54 / HANDBILD, W = 540, H = 420, ZELLE = 27;
/** Kleiner, Ring-, Mittel-, Zeigefinger, Daumen der linken Hand (die rechte ist gespiegelt): Ansatz, Spitze, halbe Breite, Richtung des Krümmens. */
const F = [{ a: [48, 262], b: [122, 408], w: 40, r: -1 }, { a: [100, 226], b: [205, 392], w: 38, r: -1 }, { a: [205, 105], b: [272, 288], w: 40, r: -1 }, { a: [318, 58], b: [416, 160], w: 48, r: 1 }, { a: [335, 235], b: [522, 276], w: 46, r: -1 }] as const;
export interface Hand { seite: 0 | 1; /** Winkel und Tempo je Finger. */ w: number[]; v: number[]; ziel: number[]; t: number; blatt: number; bild: HTMLCanvasElement | null }
export const neueHand = (seite: 0 | 1): Hand => ({ seite, w: F.map(() => 0), v: F.map(() => 0), ziel: F.map(() => 0), t: NaN, blatt: -1, bild: null });
const weich = (x: number): number => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
/** Wohin ein Punkt der ruhenden Hand gerade gewandert ist (Bildpunkte, 540 x 420). */
export function finger(h: Hand, x: number, y: number): [number, number] {
  if (h.seite) x = W - x; let dx = 0, dy = 0;
  F.forEach((f, i) => {
    const lx = f.b[0] - f.a[0], ly = f.b[1] - f.a[1], l = Math.hypot(lx, ly), px = x - f.a[0], py = y - f.a[1], u = (px * lx + py * ly) / l / l, v = Math.abs(px * ly - py * lx) / l, k = weich(u / .55) * (1 - weich((v - f.w * .75) / (f.w * .6))); if (k <= 0) return;
    const w = f.r * h.w[i]! * k, c = Math.cos(w), s = Math.sin(w), kurz = 1 - .10 * Math.max(0, h.w[i]!) * k; dx += (px * c - py * s) * kurz - px; dy += (px * s + py * c) * kurz - py;
  }); return [h.seite ? W - x - dx : x + dx, y + dy];
}
/** Rechnet die Finger weiter und malt die Hand, höchstens 24-mal je Sekunde. */
export function handbild(st: Stage, h: Hand, b: HTMLImageElement, platz: number, t: number): void {
  if (Number.isNaN(h.t)) h.t = t; const dt = Math.min(.1, Math.max(0, t - h.t)), n = Math.ceil(dt * 120); h.t = t; let tempo = 0;
  for (let q = 0; q < n; q++) for (let i = 0; i < F.length; i++) { h.v[i]! += ((h.ziel[i]! - h.w[i]!) * 240 - h.v[i]! * 13) * dt / n; h.w[i]! += h.v[i]! * dt / n; }
  for (const v of h.v) tempo = Math.max(tempo, Math.abs(v)); const nr = Math.floor(t * (tempo > .5 ? 24 : 12) + h.seite * .5); if (h.bild && nr === h.blatt) return; h.blatt = nr;
  const c = h.bild ??= Object.assign(document.createElement('canvas'), { width: HB.w, height: HB.h }), g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, HB.w, HB.h);
  const ox = HB.w / 2 - W / 2 * HS, oy = HB.h / 2 - H / 2 * HS, z = ZELLE;
  for (let y = 0; y < H; y += z) for (let x = 0; x < W; x += z) { const zw = Math.min(z, W - x), zh = Math.min(z, H - y), [ax, ay] = finger(h, x, y), [bx, by] = finger(h, x + zw, y), [dx, dy] = finger(h, x, y + zh); g.setTransform((bx - ax) / zw * HS, (by - ay) / zw * HS, (dx - ax) / zh * HS, (dy - ay) / zh * HS, ox + ax * HS, oy + ay * HS); g.drawImage(b, h.seite * W + x, y, Math.min(zw + 1, W - x), Math.min(zh + 1, H - y), 0, 0, Math.min(zw + 1, W - x), Math.min(zh + 1, H - y)); }
  (c as Zeichnung).gemalt = true; st.r.heroPic(platz, c);
}
