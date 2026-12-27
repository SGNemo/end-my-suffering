/** Der Wolf der Rotkappe: der Biss, die Verwandlung und seine Augen. Nur ihr gehören: ein echter Wolfsrachen, der über dem Ziel zuklappt, und Laub, das sie beim Laufen aufwirft.
 *  Der Rachen besteht aus zwei Hälften mit gemeinsamem Kiefergelenk (`p_rachen_a` oben, `_b` unten, gebaut mit `tools/art/karten/rachen.py`). Noch stumm (TON): Verwandlung, Heulen, Kopf absetzen. Der Biss nimmt den vorhandenen Klang. */
import { BILD } from './assets.ts';
import { HB, type V3 } from './gl.ts';
import type { Zeichnung } from './heldlicht.ts';
import * as N from './natur.ts';
import { leuchte } from './schein.ts';
import { K } from './shaders.ts';
import type { Pal, Stage } from './stage.ts';
export const BERNSTEIN: Pal = [[1, .90, .62], [1, .42, .10], [.62, .12, .02]], FELL: V3 = [.13, .115, .12], LAUB: readonly [V3, V3] = [[.16, .05, .02], [.62, .22, .07]];
const PLATZ = HB.n + 350, klemm = (x: number): number => Math.min(1, Math.max(0, x)), rnd = (a: number, b: number): number => a + (b - a) * Math.random();
let bereit = false, laedt: Promise<void> | null = null;
export const ladeRachen = (r: Stage['r']): Promise<void> => laedt ??= (async () => { for (const [i, n] of ['p_rachen_a', 'p_rachen_b', 'p_rachen_c'].entries()) { if (!BILD[n]) return; const b = new Image(); b.src = BILD[n]!; await b.decode(); const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d')!.drawImage(b, 0, 0); (c as Zeichnung).gemalt = true; r.heroPic(PLATZ + i, c); } bereit = true; })();
/** Lage im Bild (beide Hälften gleich groß, 740 hoch): Kiefergelenk, gezählt ab dem Drehpunkt des Zeichners (`HB.y / HB.h` der Bildhöhe), und wie weit es bis zur Schnauzenspitze ist. */
export const KIEFER = { gelenk: [-2, 440 - 740 * HB.y / HB.h] as [number, number], weit: 272, zu: .42 };
/** Eine Hälfte: (x, y) das Gelenk, `len` von dort bis zur Schnauze. */
function haelfte(st: Stage, i: 0 | 1, x: number, y: number, rot: number, len: number, al: number, hell: number): void {
  const k = len / KIEFER.weit, c = Math.cos(rot), s = Math.sin(rot), u = -KIEFER.gelenk[0] * k, v = -KIEFER.gelenk[1] * k;
  st.r.sprites.push({ atlas: 'hero', f: String(PLATZ + i), x: x + c * u - s * v, y: y + s * u + c * v, z: 1e4 + 1 - i, rot, sq: 1, scale: k, flip: 1, al, hi: hell, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [0, 0, 0], left: false, ghost: 0 });
}
/** Der Rachen schießt vom Helden her auf das Ziel zu und klappt nach `zuT` Sekunden darüber zusammen. */
export function schnappt(st: Stage, x: number, y: number, boden: number, k = 1, delay = 0, zuT = .16): void {
  const L = 340 * k, [hx, hy] = st.heldOrt, w = Math.max(-.12, Math.min(.12, Math.atan2(y - (hy - 170), Math.max(200, x - hx)))), c = Math.cos(w), s = Math.sin(w), dauer = zuT + .34;
  const ort = (q: number): [number, number] => { const p = klemm(q / zuT), r = Math.max(0, q - zuT), vor = -L * .62 - 190 * (1 - p) ** 1.6 - 46 * klemm(r / .3) ** 2; return [x + c * vor, y + s * vor - L * .14]; };
  st.run(dauer, q => { const p = klemm(q / zuT), nach = Math.max(0, q - zuT), zu = p ** 3.2, ruettel = nach > 0 ? .05 * Math.exp(-nach * 14) * Math.sin(nach * 74) : 0, al = Math.min(klemm(q / .035), klemm((dauer - q) / .16)), [gx, gy] = ort(q), auf = .16 + .30 * Math.sin(Math.min(1, p * 1.6) * 1.57), o = auf * (1 - zu) - KIEFER.zu * zu;
    if (bereit) { haelfte(st, 1, gx, gy, w + o * .8 + ruettel, L, al, .9); haelfte(st, 0, gx, gy, w - o + ruettel, L, al, .9); }
    st.r.lights.push({ x: x - 90, y: y - 200, r: 820, s: .95 * al, c: BERNSTEIN[1] }); }, delay);
  // Sein Atem und schwarze Haare ziehen hinterher, dadurch löst er sich nicht einfach in Luft auf
  for (let i = 0; i < 4; i++) st.after(delay + .02 + .035 * i, () => { const [gx, gy] = ort(.035 * i); N.rauch(st, gx - 70 * k, gy + rnd(-70, 50), { r: 96 * k, weit: 46, n: 1, al: .8, dur: .75, steig: 18, zieht: -40, farbe: FELL }); });
  st.after(delay + zuT, () => { N.funken(st, x, y, 30 * k, { pal: BERNSTEIN, tempo: [260, 1300], winkel: [-3.0, -.2], leben: [.12, .5], boden }); N.splitter(st, x, y, boden, 7 * k, { stoff: 'fetzen', k: .8, kraft: 1, winkel: [-2.7, -.4] }); leuchte(st, 'schlag', x, y, BERNSTEIN, { r: 1150 * k, s: 1.5, lang: .9 }); st.kamera.ruck(st.t, w + .5, 26); st.shake(12 * k); });
}
/** Trockenes Laub fliegt hinter ihr hoch. */
export function laub(st: Stage, x: number, y: number, n: number, kraft = 1, winkel: [number, number] = [-2.6, -1.2]): void { N.splitter(st, x, y - 6, y, n, { farbe: LAUB, k: .55, kraft: .75 * kraft, winkel, r: [5, 13], liegt: 1.4 }); }
/** Sie zieht den Wolfskopf über: Dunkler Rauch schlägt an ihr hoch, darin gehen seine Augen auf, das Laub fliegt nach außen. */
export function verwandelt(st: Stage): void {
  const [x, y] = st.heldOrt; for (let i = 0; i < 7; i++) st.after(.022 * i, () => { const [u, v] = st.heldOrt; N.rauch(st, u + rnd(-46, 46), v - 30 - 28 * i, { r: 82 - 5 * i, weit: 34, n: 1, al: .95, dur: .8 + .05 * i, steig: 90, farbe: FELL }); });
  st.r.lights.push({ x, y: y - 170, r: 600, s: .7, c: BERNSTEIN[1] }); leuchte(st, 'schlag', x + 30, y - 190, BERNSTEIN, { r: 1050, s: .85, lang: 1.5, h: 190 }); N.glut(st, x, y - 120, 26, { pal: BERNSTEIN, weit: 90, steig: 210, dur: 1.4 }); N.druck(st, x, y, 620, 1); laub(st, x - 40, y, 8, 1.2, [-3.0, -1.9]); laub(st, x + 60, y, 8, 1.2, [-1.2, -.2]); st.welle(x, y - 150, 700, 20, .5); st.shake(8);
}
/** Sie setzt ihn ab: Der Rauch fällt von ihr herunter und kriecht über den Boden davon. */
export function setztAb(st: Stage): void { const [x, y] = st.heldOrt; for (let i = 0; i < 4; i++) N.rauch(st, x + 24 - 16 * i, y - 190 + 40 * i, { r: 58, weit: 30, n: 1, al: .75, dur: .9, steig: -60, zieht: -50, farbe: FELL, delay: .04 * i }); N.glut(st, x + 20, y - 200, 9, { pal: BERNSTEIN, weit: 30, steig: 60, dur: .9 }); }
/** Der ganze Kopf von vorn (`p_rachen_c`), riesig hinter ihr: `auf` = wie weit er aus dem Dunkel tritt, die Augen leuchten eigens. */
export function wolfsblick(st: Stage, x: number, y: number, gross: number, auf: number, al = 1): void {
  if (bereit) st.r.sprites.push({ atlas: 'hero', f: String(PLATZ + 2), x, y: y + 590 * (HB.y / HB.h - .5) * gross, z: 1, rot: 0, sq: 1, scale: gross, flip: 1, al: al * auf, hi: .55, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [0, 0, 0], left: false, ghost: 0 });
  for (const [u, v] of [[-72, -33], [73, -37]] as const) { st.r.add.glow(x + u * gross, y + v * gross, 58 * gross, BERNSTEIN[1], .9 * al * auf, .5); st.r.add.glow(x + u * gross, y + v * gross, 15 * gross, BERNSTEIN[0], 1.5 * al * auf, .8); }
}
