/** Was nur dem Schneider gehört: roter Faden, Nadelwurf, Nähte in der Luft und die zufallende Schere.
 *  Der Faden ist aus drei Fasern gedreht, Licht läuft in Punkten darüber. Durchgeschnitten schnurrt er zu beiden Seiten weg und fällt. */
import * as N from './natur.ts';
import { K } from './shaders.ts';
import { leuchte } from './schein.ts';
import type { Pal, Stage } from './stage.ts';
export type P2 = [number, number];
export const ROT: Pal = [[1, .86, .82], [1, .16, .22], [.55, .01, .05]];
const klemm = (x: number): number => Math.min(1, Math.max(0, x)), rnd = (a: number, b: number): number => a + (b - a) * Math.random();
/** Ein Stück Garn entlang der Punkte. */
export function garn(st: Stage, P: P2[], al: number, dick = 1): void {
  let L = 0; const q = st.t;
  for (let i = 0; i < P.length - 1; i++) { const a = P[i]!, b = P[i + 1]!, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    for (const f of [0, 2.1]) { const s0 = 1.5 * dick * Math.sin(L * .17 + f), s1 = 1.5 * dick * Math.sin((L + l) * .17 + f), glanz = Math.max(0, Math.sin(L * .018 - q * 17 + f)) ** 8; st.r.lines.seg(K.LINE, a[0] + nx * s0, a[1] + ny * s0, b[0] + nx * s1, b[1] + ny * s1, .85 * dick, 4 + 5 * glanz, ...ROT, al * (.62 + .8 * glanz)); }
    L += l; }
}
/** Bahn von a nach b, hängt um `durch` durch und zittert um `zittert`. */
export function bahn(a: P2, b: P2, durch: number, zittert = 0, q = 0, n = 18): P2[] { return Array.from({ length: n + 1 }, (_, i): P2 => { const u = i / n; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + durch * 4 * u * (1 - u) + zittert * Math.sin(Math.PI * u) * Math.sin(q * 95 + u * 9)]; }); }
/** Die Nadel fliegt von der Hand ins Ziel und zieht den Faden hinter sich her, dann steht er straff, bis `dauer` um ist. */
export function nadelwurf(st: Stage, a: () => P2, b: P2, flug: number, dauer: number): void {
  let da = false;
  st.run(dauer, q => { const p = klemm(q / flug), A = a(), kopf: P2 = [A[0] + (b[0] - A[0]) * p, A[1] + (b[1] - A[1]) * p], w = Math.atan2(b[1] - A[1], b[0] - A[0]), al = 1 - klemm((q - dauer * .75) / (dauer * .25));
    garn(st, bahn(A, kopf, 26 * (1 - p), p < 1 ? 3 : 7 * (1 - klemm((q - flug) / .16)), q), al);
    if (p < 1) { const c = Math.cos(w) * 34, s = Math.sin(w) * 34; st.r.lines.seg(K.FUNKE, kopf[0] - c, kopf[1] - s, kopf[0] + c, kopf[1] + s, 3.4, 9, [1, 1, 1], [.8, .86, .95], ROT[1], 1.3); st.r.lights.push({ x: kopf[0], y: kopf[1], r: 230, s: .55, c: ROT[1] }); }
    else if (!da) { da = true; N.funken(st, b[0], b[1], 7, { pal: ROT, tempo: [140, 620], leben: [.12, .4] }); } });
}
/** Ein Faden reißt oder wird durchgeschnitten: Beide Enden schnurren zurück und fallen. */
export function reisst(st: Stage, a: P2, b: P2, delay = 0): void {
  const m = rnd(.35, .65), M: P2 = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m];
  st.run(.55, q => { const p = 1 - Math.exp(-q * 9), al = (1 - q / .55) ** 1.3; for (const E of [a, b]) { const e: P2 = [M[0] + (E[0] - M[0]) * p, M[1] + (E[1] - M[1]) * p * .6 + 240 * q * q], n = 14; garn(st, Array.from({ length: n + 1 }, (_, i): P2 => { const u = i / n, r = 16 * p * u; return [E[0] + (e[0] - E[0]) * u + r * Math.cos(u * 13 + q * 20), E[1] + (e[1] - E[1]) * u + r * Math.sin(u * 13 + q * 20) + 90 * q * q * u]; }), al); } }, delay);
}
/** Eine genähte Wunde in der Luft: Kreuzstiche entlang einer Linie. `auf` 0 zu bis 1 aufgesprungen, `da` wie weit schon genäht. */
export function saum(st: Stage, x: number, y: number, w: number, len: number, n: number, da: number, auf: number, al: number, dick = 1): void {
  const c = Math.cos(w), s = Math.sin(w), O = (u: number, v: number): P2 => [x + c * u - s * v, y + s * u + c * v];
  for (let i = 0; i < n; i++) { const u = ((i + .5) / n * 2 - 1) * len, k = klemm(da * n - i); if (k <= 0) continue; const h = 17 * dick * k, weg = auf * (30 + 40 * Math.abs(Math.sin(i * 7.3)));
    for (const r of [-1, 1]) { if (auf <= 0) { const A = O(u - r * 9 * dick, -h), B = O(u + r * 9 * dick, h); st.r.lines.seg(K.LINE, ...A, ...B, 1.5 * dick, 7, ...ROT, al); } else for (const v of [-1, 1]) { const A = O(u + v * r * 9 * dick, v * (h + weg)), B = O(u + v * r * (9 * dick + 6 * auf), v * (h * .45 + weg)); st.r.lines.seg(K.LINE, ...A, ...B, 1.3 * dick, 6, ...ROT, al * (1 - auf)); } } }
}
/** Zwei Klingen aus Licht fallen zu. (x, y): wo sie sich treffen, w Richtung, len Länge ab dem Gelenk. */
export function schereZu(st: Stage, x: number, y: number, w: number, len: number, pal: Pal, dauer = .34, delay = 0): void {
  const zuT = .075;
  st.run(dauer, q => { const zu = klemm(q / zuT) ** 2, al = q < .12 ? 1 : (1 - (q - .12) / (dauer - .12)) ** 2, off = .62 * (1 - zu) + .012, gx = x - Math.cos(w) * len * .62, gy = y - Math.sin(w) * len * .62;
    for (const s of [-1, 1]) { const r = w + s * off, c = Math.cos(r), d = Math.sin(r), nx = -d * s, ny = c * s, Q: [P2, P2][] = Array.from({ length: 13 }, (_, i): [P2, P2] => { const u = i / 12, b = 46 * (1 - u) ** .75 * (.4 + .6 * al); return [[gx + c * len * u, gy + d * len * u], [gx + c * len * u + nx * b, gy + d * len * u + ny * b]]; });
      st.r.front.band(K.HIEB, Q, [3.1 * s, 1 - al, .1, .25], [.95, .97, 1], [.62, .66, .74], [.05, .03, .05], al); st.r.lines.seg(K.LINE, gx, gy, gx + c * len, gy + d * len, 1 + 1.4 * al, 16 * al + 3, [1, .97, .95], pal[1], pal[2], 1.5 * al); } }, delay);
  st.after(delay + zuT, () => { N.funken(st, x, y, 26, { pal, tempo: [300, 1500], winkel: [w - .5, w + .5], leben: [.12, .5] }); leuchte(st, 'schlag', x, y, pal, { r: 900, s: 1.1, lang: .8 }); });
}
