/** Setzt unsere gemalten, leuchtenden Augen in ein fertiges Bild ein und lässt seine Flammen flackern. Für jede Figur mit eigener Augenart nutzbar. */
import { malIris } from './auge.ts';
import type { Augenart } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { schein } from './intro.ts';
import type { Ctx, Lage } from './intro.ts';
type RGB = readonly [number, number, number]; const TAU = Math.PI * 2;
/** Iris im Bild: Mitte, Halbmesser, Seite (-1 links im Bild), m: Öffnung zwischen den Lidern, alles in Bildpunkten der Vorlage. */
export interface AugeImBild { x: number; y: number; R: number; s: 1 | -1; m: [number, number][]; }
export const puls = (t: number): number => .8 + .2 * Math.sin(t * 4.2);
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };
export class AugenImBild {
  private faden: Augenfilm; private iris: HTMLCanvasElement; private licht: RGB; private kern: RGB;
  constructor(art: Augenart, licht: RGB = [255, 150, 45], kern: RGB = [255, 208, 105]) {
    this.licht = licht; this.kern = kern; this.faden = new Augenfilm(64, 64, true, art);
    const R = 60, [c, g] = blatt(R * 3, R * 3); this.iris = c; g.translate(R * 1.5, R * 1.5); malIris(g, R, 'alles', art); const v = g.createLinearGradient(0, -R, 0, R * .5); v.addColorStop(0, 'rgba(18,3,20,.75)'); v.addColorStop(.6, 'rgba(18,3,20,.22)'); v.addColorStop(1, 'rgba(18,3,20,0)'); g.fillStyle = v; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.fillStyle = '#fff'; for (const [x, y, r] of [[-.36, .10, .13], [.42, .44, .10]] as const) { g.beginPath(); g.ellipse(x * R, y * R, r * R, r * 1.25 * R, .3, 0, TAU); g.fill(); }
  }
  /** Lichtfäden am Auge. */
  faeden(g: Ctx, X: number, Y: number, s: 1 | -1, R: number, t: number, k: number): void { g.save(); this.faden.faeden(g, { zu: 0, x: 0, y: 0, pup: 1, dreh: 0 }, t, 1, k, [this.licht[0] / 255, this.licht[1] / 255, this.licht[2] / 180], 0, 56, [{ x: X, y: Y, s, R }]); g.restore(); }
  male(g: Ctx, L: Lage, A: AugeImBild[], t: number, faeden = 1, /** Wohin er schaut, -1 bis 1, und wie stark die Augen aufleuchten. */ blick: readonly [number, number] = [0, 0], glanz = 1): void {
    for (const a of A) { const [X, Y] = L.p(a.x + blick[0] * a.R * .32, a.y + blick[1] * a.R * .16), R = a.R * L.s, k = puls(t) * glanz; g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(this.iris, X - R * 1.5, Y - R * 1.5, R * 3, R * 3); g.restore();
      schein(g, X, Y + R * .2, R * 3.2, this.licht, .42 * k); schein(g, X, Y + R * .3, R * 1.1, this.kern, .38 * k, .7); if (faeden) this.faeden(g, X, Y, a.s, R * 1.15, t, .85 * k * faeden); }
  }
}
/** Flamme in der Vorlage: x, Fuß, Breite, Höhe. */
export type Flamme = readonly [number, number, number, number];
/** Zeichnet die Flammen der Vorlage noch einmal mit weichem Rand darüber, damit sie sich bewegen können. */
export function flammen(b: HTMLImageElement, F: readonly Flamme[]): (g: Ctx, L: Lage, t: number, k: number) => void {
  const T = F.map(([x, y, w, h]) => { const o = Math.max(0, y - h), hh = y - o, [c, q] = blatt(w * 2, hh); q.drawImage(b, x - w, o, w * 2, hh, 0, 0, w * 2, hh); q.globalCompositeOperation = 'destination-in'; const v = q.createRadialGradient(w, hh * .55, 2, w, hh * .55, Math.max(w, hh * .5)); v.addColorStop(.4, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(0, 0, w * 2, hh); return c; });
  return (g, L, t, k) => F.forEach(([x, y, , h], i) => { const f = .82 + .10 * Math.sin(t * 11 + i * 2.1) + .08 * Math.sin(t * 23 + i * 4.7), [X, Y] = L.p(x, y), c = T[i]!, z = L.s; g.save(); g.globalCompositeOperation = 'lighten'; g.globalAlpha = .8 * k; g.translate(X, Y); g.transform(1, 0, .05 * Math.sin(t * 7 + i * 2), .94 + .16 * f, 0, 0); g.drawImage(c, -c.width / 2 * z, -c.height * z, c.width * z, c.height * z); g.restore(); schein(g, X, Y - h * .42 * z, h * 1.2 * z * (.9 + .2 * f), [255, 150, 50], .55 * f * k, .5); });
}
