/** Der Stoff des Trommlers: gelber Schall, der durch den Boden läuft. Nur ihm gehören die Welle im Grund, der Kies, der auf jedem Schlag hüpft, und das glühende Fell.
 *  Der Stand seiner Regel (heldregel.ts) steht nur hier: Je näher der vierte Hieb, desto heller das Fell. Noch stumm (TON): Trommelschlag, Wirbel, Marschtritt. */
import * as N from './natur.ts';
import { K } from './shaders.ts';
import { leuchte } from './schein.ts';
import type { Pal, Stage } from './stage.ts';
import type { V3 } from './gl.ts';
export const GELB: Pal = [[1, .96, .74], [1, .74, .13], [.62, .32, .02]];
const HELL: V3 = [N.ERDE[0] * 1.6, N.ERDE[1] * 1.6, N.ERDE[2] * 1.6], rnd = (a: number, b: number): number => a + (b - a) * Math.random();
/** Ein Bogen auf dem Boden, perspektivisch flach. von, bis in Bogenmaß, 0 zeigt nach rechts. */
function bogen(st: Stage, x: number, y: number, r: number, von: number, bis: number, dick: number, al: number, zacken: number[]): void {
  const n = zacken.length - 1, P = zacken.map((z, i): [number, number, number] => { const w = von + (bis - von) * i / n; return [x + Math.cos(w) * r, y + Math.sin(w) * r * .30 + z, Math.sin(Math.PI * Math.min(1, Math.max(0, i / n))) ** .5]; });
  for (let i = 0; i < n; i++) { const a = P[i]!, b = P[i + 1]!, k = (a[2] + b[2]) / 2; if (k > .05) st.r.lines.seg(K.LINE, a[0], a[1], b[0], b[1], dick * k, 16 * k, ...GELB, al * k); }
}
/** Die Welle läuft vom Helden nach rechts durch den Boden, in dreien hintereinander. Was darüber liegt, hüpft. k: Stärke, weit: wie weit sie kommt. */
export function grundwelle(st: Stage, x: number, y: number, k = 1, weit = 1250, dur = .55): void {
  const Z = Array.from({ length: 3 }, () => { const a = rnd(0, 6), b = rnd(0, 6); return Array.from({ length: 37 }, (_, i) => 2.6 * Math.sin(i * .42 + a) + 1.6 * Math.sin(i * .95 + b)); }), ruhig = st.calm || st.tempo >= 4;
  for (let j = 0; j < (ruhig ? 1 : 3); j++) st.run(dur + .22, q => { const p = Math.min(1, q / dur), r = 60 + (weit - 60) * p ** .8, al = (1 - Math.max(0, q - dur * .5) / (dur * .5 + .22)) * (1 - .3 * j); if (al > .02) bogen(st, x, y, r, -.95, .95, (6.5 - 1.7 * j) * k, 1.25 * al, Z[j]!); }, .055 * j);
  st.run(dur, q => { const r = 60 + (weit - 60) * (q / dur) ** .8; st.r.lights.push({ x: x + r, y: y - 14, r: 560 * k, s: 1.5 * k * (1 - .55 * q / dur), c: GELB[1], h: 20 }); });
  if (ruhig) return; const n = Math.round(6 * Math.min(1.3, k));
  for (let i = 0; i < n; i++) { const p = (i + .7) / n, X = x + 60 + (weit - 60) * p, Y = y + rnd(-60, 60) * p; if (X > 1880) break; st.after(dur * p ** 1.25, () => { N.splitter(st, X, Y - 4, Y, 4, { k: .55 * k, kraft: .62 * k, winkel: [-1.95, -1.2] }); N.staub(st, X, Y, { r: 120 * k, al: .5, dur: .8, farbe: HELL }); }); }
}
/** Beide Stöcke fallen aufs Fell: Der Grund unter ihm springt, die Welle läuft los. */
export function schlagAufsFell(st: Stage, k = 1, weit = 1250, gross = false): void {
  const [x, y] = st.heldOrt; if (st.regel) { st.regel.schlag = st.t; st.regel.gross = gross; } leuchte(st, 'schlag', x + 40, y - 90, GELB, { r: 900 * k, s: 1.25 * k, lang: 1.1, h: 90, vx: 1500 }); N.funken(st, x + 46, y - 108, Math.round(12 * k), { pal: GELB, tempo: [160, 760], winkel: [-2.4, -.7], leben: [.15, .5], boden: y });
  grundwelle(st, x + 30, y - 4, k, weit); st.shake(9 * k);
}
/** Das glühende Fell. O: Mitte und die Enden der langen Achse ab Fuß, takt: Hiebe seit dem letzten Trommelschlag (0 bis 3). */
export function fell(st: Stage, O: [number, number][], x: number, y: number, takt: number, seit: number): void {
  const [m, a, b] = O; if (!m || !a || !b) return; const puls = seit >= 0 ? Math.exp(-seit * 5) : 0, stand = [.10, .24, .50, 1][Math.min(3, takt)]!, f = stand * (st.calm ? 1 : takt === 3 ? .84 + .16 * Math.sin(st.t * 12.6) : 1) + 1.6 * puls, A = st.r.add;
  const ax = (b[0] - a[0]) / 2, ay = (b[1] - a[1]) / 2, l = Math.hypot(ax, ay) || 1, nx = -ay / l, ny = ax / l, kurz = l * .42, X = x + m[0], Y = y + m[1]; A.glow(X, Y, l * 1.5, GELB[1], .42 * f, .55); A.glow(X, Y, l * .7, GELB[0], .30 * f, .5);
  for (const [r, s] of [[.96, 1], [.58, .5]] as const) { if (r < .9 && f < .4) continue; let v: [number, number] | null = null; for (let i = 0; i <= 18; i++) { const w = i / 18 * 6.283, c = Math.cos(w) * r, d = Math.sin(w) * r * kurz, p: [number, number] = [X + ax * c + nx * d, Y + ay * c + ny * d]; if (v) st.r.lines.seg(K.LINE, ...v, ...p, 1.5, 6 + 5 * f, ...GELB, Math.min(1.3, f) * s); v = p; } }
  st.r.lights.push({ x: X + 30, y: Y - 10, r: 230 + 170 * Math.min(1.5, f), s: .22 * f, c: GELB[1] });
}
/** Der Kies hüpft in Ringen um eine Stelle, so wie Sand auf einem Fell. */
export function kies(st: Stage, x: number, y: number, k = 1): void {
  for (let j = 0; j < 2; j++) st.after(.05 * j, () => { for (const d of [-1, 1]) { const X = x + d * (70 + 85 * j) * k; N.splitter(st, X, y - 4, y, 5, { k: .55 * k, kraft: .8 * k, winkel: [-1.57 + d * .1 - .25, -1.57 + d * .1 + .25] }); } });
}
