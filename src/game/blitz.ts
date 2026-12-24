/** Blitze: verästelte Entladungen wie auf Fotos, in mehreren Arten. Der Kanal bleibt stehen und flackert, statt jedes Bild neu zu springen. */
import { stein } from './schein.ts';
import type { Pal, Stage } from './stage.ts';
import { K } from './shaders.ts';
type P = [number, number];
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a), gauss = () => Math.random() + Math.random() + Math.random() - 1.5;
/** Ein Stück Kanal: Anfang, Ende, Dicke, Entfernung vom Ursprung 0..1, Tiefe der Verästelung. */
interface Stueck { a: P; b: P; w: number; s: number; t: number }
/** Zackiger Weg: große Knicke zuerst, dann immer feinere. */
export function weg(a: P, b: P, rau = .16, fein = 15): P[] {
  let q: P[] = [a, b], r = rau; const n = Math.max(1, Math.min(7, Math.ceil(Math.log2(Math.hypot(b[0] - a[0], b[1] - a[1]) / fein))));
  for (let k = 0; k < n; k++) { const o: P[] = [q[0]!]; for (let i = 0; i + 1 < q.length; i++) { const u = q[i]!, v = q[i + 1]!, m = .5 + .2 * gauss(), d = gauss() * r; o.push([u[0] + (v[0] - u[0]) * m - (v[1] - u[1]) * d, u[1] + (v[1] - u[1]) * m + (v[0] - u[0]) * d], v); } q = o; r *= .97; }
  return q;
}
export function baum(a: P, b: P, o: { w?: number; aeste?: number; tiefe?: number; rau?: number; s0?: number; t?: number; weit?: number } = {}): Stueck[] {
  const { w = 1, aeste = 9, tiefe = 2, rau = .15, s0 = 0, t = 0, weit = .42 } = o, q = weg(a, b, rau), L = Math.hypot(b[0] - a[0], b[1] - a[1]), S: Stueck[] = [], n = q.length - 1, W = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (let i = 0; i < n; i++) S.push({ a: q[i]!, b: q[i + 1]!, w: t ? w * (1 - .75 * i / n) : w, s: s0 + (1 - s0) * i / n, t });
  if (tiefe) for (let i = 0; i < aeste; i++) { const k = Math.floor(rnd(.04, .84) * n), u = k / n, l = L * weit * rnd(.25, 1) * (1 - .55 * u), v = W + (Math.random() < .5 ? -1 : 1) * rnd(.25, .95), p = q[k]!; S.push(...baum(p, [p[0] + l * Math.cos(v), p[1] + l * Math.sin(v)], { w: w * rnd(.30, .5), aeste: Math.ceil(aeste * .45), tiefe: tiefe - 1, rau: rau * 1.15, s0: s0 + (1 - s0) * u, t: t + 1, weit })); }
  return S;
}
/** p: wie weit die Entladung gewachsen ist. zweige: Helligkeit der Äste, die nach dem ersten Schlag verglühen. */
export function zeig(st: Stage, S: Stueck[], pal: Pal, I: number, d: number, p = 1, zweige = 1): void {
  const L = st.r.lines, h = st.calm ? .55 : 1, m = (c: readonly [number, number, number], k: number): [number, number, number] => [c[0] * k, c[1] * k, c[2] * k]; I *= h; if (I < .03) return;
  S.forEach((e, i) => { if (e.s > p) return; const z = e.t ? zweige * (e.t > 1 ? .55 : .8) : 1; if (z * I < .04) return; const w = Math.max(1.1, d * e.w);
    if (!e.t && i % 2 === 0) { const f = S[i + 1] ?? e, g = f.t ? e : f; L.seg(K.LINE, e.a[0], e.a[1], g.b[0], g.b[1], d * 1.6, d * 15, [0, 0, 0], m(pal[1], .10), m(pal[2], .34), I); }
    L.seg(K.LINE, e.a[0], e.a[1], e.b[0], e.b[1], w, 7 + w * 5, m(pal[0], .8), m(pal[1], .62), m(pal[2], .55), I * z); });
}
/** Helligkeit über die Zeit: Hauptentladung und Nachschläge durch denselben Kanal. */
const PULS = [[0, 1.3], [.07, .85], [.14, 1.1], [.25, .65], [.34, .3]] as const;
const hell = (q: number) => PULS.reduce((s, [t, a]) => q < t ? s : Math.max(s, a * Math.exp(-(q - t) / .05)), .6 * Math.exp(-q / .2));
/** Schlägt es mehrmals hintereinander ein, kommt jeder Blitz von der anderen Seite. */
let von = 1; const seitenweise = (): number => von = -von;
export type BlitzArt = 'schlag' | 'gabel' | 'netz' | 'rueck' | 'boden';
const ARTEN: BlitzArt[] = ['schlag', 'gabel', 'netz', 'rueck', 'boden']; let letzte = -1;
export const naechste = (): BlitzArt => { let i = Math.floor(rnd(0, ARTEN.length)); if (i === letzte) i = (i + 1) % ARTEN.length; letzte = i; return ARTEN[i]!; };
/** Die Entladung selbst. (x, y) Trefferpunkt, gy Boden darunter. */
export function entladung(st: Stage, x: number, y: number, gy: number, delay: number, pal: Pal, art: BlitzArt, gross = 1): void {
  const seite = seitenweise(), x0 = x + seite * rnd(60, 300), B: Stueck[][] = [], ziel: P = [x, gy - 4];
  if (art === 'gabel') { B.push(baum([x0 - 130, -40], [x - 6, y - 40], { aeste: 6, w: .85 }), baum([x + rnd(170, 360), -40], [x + 5, y - 36], { aeste: 6, w: .85 }), baum([x, y - 42], ziel, { aeste: 2, rau: .1 })); }
  else if (art === 'netz') { B.push(baum([x0, -40], ziel, { aeste: 7 })); for (let i = 0; i < 4; i++) { const u = x0 + rnd(-90, 90), s = i % 2 ? 1 : -1; B.push(baum([u, rnd(-10, 60)], [u + s * rnd(330, 720), rnd(20, 190)], { aeste: 9, w: .42, t: 1, weit: .34 })); } }
  else if (art === 'rueck') B.push(baum(ziel, [x + rnd(-190, 190), -60], { aeste: 14, weit: .55, w: 1.05 }));
  else B.push(baum([x0, -40], ziel, { aeste: art === 'boden' ? 5 : 11 }));
  // Am Boden kriecht die Ladung weiter
  const n = art === 'boden' ? 9 : 5; for (let i = 0; i < n; i++) { const w = i / n * 6.28 + rnd(-.3, .3), l = rnd(.5, 1) * (art === 'boden' ? 330 : 150) * gross; B.push(baum(ziel, [x + l * Math.cos(w), gy + l * .36 * Math.sin(w)], { aeste: 4, tiefe: 1, w: art === 'boden' ? .5 : .34, t: 1, rau: .2 })); }
  const dicke = 6.2 * gross, neu = art === 'netz' || art === 'boden';
  // Vorentladung tastet sich zum Ziel
  st.run(.08, (_, p) => { for (const S of B) zeig(st, S, pal, .30, 2.2, p, .7); }, Math.max(0, delay - .08));
  st.run(neu ? .72 : .62, q => { const I = hell(q), z = Math.exp(-q / (neu ? .22 : .13)); for (const S of B) zeig(st, S, pal, I, dicke * (.55 + .45 * Math.min(1, I)), 1, z);
    st.r.add.box(K.CLOUD, x0, 130, 1200, 135, 2.5, 1, [x0], [pal[1][0], pal[1][1] * .85, pal[1][2] * .8], undefined, undefined, I * .75); st.r.add.glow(x, gy - 10, 210 * gross, pal[1], .75 * I, .42); st.r.lights.push({ x: x - 10, y: y - 110, r: 760 * gross, s: 1.0 * I * stein(st), c: [pal[1][0], pal[1][1] * .95, Math.max(pal[1][2], .34)] }); }, delay);
}
