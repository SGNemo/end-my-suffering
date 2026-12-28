/** Der halbe Kegelbruder aus dem Ereignis hilft einen Kampf lang: Aus dem Dunkel links rollt sein Schädel über das Feld und räumt alle Gegner ab. Ihn selbst sieht man nie, nur den Schädel.
 *  Bild ist der gemalte Schädel des Ereignisses, echt sind Staub, Splitter und Licht. TON: Schädel rollt über Stein, Knochen klappern. */
import { BILD } from './assets.ts';
import { HB } from './gl.ts';
import type { Zeichnung } from './heldlicht.ts';
import * as N from './natur.ts';
import { leuchte } from './schein.ts';
import type { Actor, Pal, Stage } from './stage.ts';
export const GEISTGLUT: Pal = [[.80, 1, .96], [.20, .86, .78], [.03, .30, .30]];
const PLATZ = String(HB.n + 360), R = 88, klemm = (x: number): number => Math.min(1, Math.max(0, x));
let laedt: Promise<void> | null = null, bereit = false;
export const ladeSchaedel = (r: Stage['r']): Promise<void> => laedt ??= (async () => { const q = BILD.p_ereignis_kegel_schaedel; if (!q) { laedt = null; return; } const b = new Image(); b.src = q; await b.decode(); const c = document.createElement('canvas'); c.width = HB.w; c.height = HB.h; c.getContext('2d')!.drawImage(b, HB.x - 160, HB.h / 2 - 160, 320, 320); (c as Zeichnung).gemalt = true; r.heroPic(+PLATZ, c); bereit = true; })();
/** Rollt durch alle Ziele, das erste trifft er nach `hit` Sekunden. Ergibt je Ziel, wann er dort ist. */
export function rollt(st: Stage, ziele: readonly Actor[], hit: number): number[] {
  void ladeSchaedel(st.r); const orte = ziele.map(a => a.at(0)), x1 = Math.min(...orte.map(o => o[0])), y1 = orte.reduce((s, o) => s + o[1], 0) / orte.length + 14, x0 = -140, y0 = st.heldOrt[1] + 46, v = (x1 - x0) / Math.max(.12, hit), weit = 2080, dauer = (weit - x0) / v;
  const ort = (q: number): [number, number, number] => { const x = x0 + v * q, p = klemm((x - x0) / (x1 - x0)); return [x, y0 + (y1 - y0) * p, Math.abs(Math.sin(q * 15 / Math.max(.3, dauer))) * 26 * (1 - p * .5)]; };
  st.run(dauer, q => { const [x, y, h] = ort(q), al = klemm((weit - x) / 160), rot = (x - x0) / R, dy = R + h, c = Math.cos(rot), s = Math.sin(rot), k = 2 * R / 300, mitte = (HB.h / 2 - HB.y) * k;
    if (bereit) st.r.sprites.push({ atlas: 'hero', f: PLATZ, x: x + s * mitte, y: y - dy - c * mitte, z: y + 40, rot, sq: 1, scale: k, flip: 1, al, hi: .8, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [0, 0, 0], left: false, ghost: 0 });
    st.r.lights.push({ x, y: y - 60, r: 520, s: .7 * al, c: GEISTGLUT[1] }); });
  for (let i = 0; i < 6; i++) st.after(dauer * (.08 + .13 * i), () => { const [x, y] = ort(dauer * (.08 + .13 * i)); N.staub(st, x - 40, y, { r: 46, al: .5 }); });
  return orte.map(([x]) => hit + (x - x1) / v);
}
/** Was beim Aufprall wegfliegt. */
export function raeumtAb(st: Stage, a: Actor, k: number): void { const [x, y] = a.at(0); leuchte(st, 'schlag', x, y - 70, GEISTGLUT, { r: 620, s: k ? .6 : 1 }); N.staub(st, x, y, { r: 90 }); }
