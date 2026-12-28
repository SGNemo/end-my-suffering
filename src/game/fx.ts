/** Treffer-Effekte: Hieb, Blitz, Blut, Gift, Feuer und die anhaltenden Zustände an den Figuren. Kennt keine Spielregeln. */
import { leuchte } from './schein.ts';
import { KRUME } from './ofen.ts';
import { K } from './shaders.ts';
import { TROCKEN } from './wesen.ts';
import * as N from './natur.ts';
import { pinselhieb } from './pinsel.ts';
import { bebt, gespalten, schaufelt, verrusst } from './heldfx.ts';
import { kritfolge } from './kritfolge.ts';
import { entladung, naechste, type BlitzArt } from './blitz.ts';
import type { V3 } from './gl.ts';
import type { Bild } from './impact.ts';
import { GROSS, SCHWER } from './bildplan.ts';
import type { Treffer } from './chef/treffer.ts';
import { AURA, ICE, LEAF, TEAL, clamp, w2s } from './stage.ts';
import type { Actor, Pal, Stage } from './stage.ts';

const rnd = (a = 0, b = 1) => a + (b - a) * Math.random(), many = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: Math.round(n) }, (_, i) => f(i));
const aus = (p: number, k = 2) => (1 - clamp(p)) ** k;
export const BLUT: Pal = [[1, .62, .50], [.86, .05, .05], [.40, .005, .02]], GIFT: Pal = [[.95, .84, 1], [.66, .28, 1], [.24, .05, .62]], FEUER: Pal = [[1, .96, .72], [1, .52, .07], [.80, .10, .01]],
  DONNER: Pal = [[1, 1, .94], [1, .82, .26], [.92, .44, .05]], KRIT: Pal = [[1, .97, 1], [1, .42, .70], [.72, .06, .42]], STAHL: Pal = [[1, 1, 1], [1, .74, .34], [.85, .28, .05]];
const schwach = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];

/** Flamme mit Fuß bei (x, y), Höhe hh nach oben. */
export function flamme(st: Stage, x: number, y: number, hw: number, hh: number, seed: number, pal: Pal, amp: number): void { N.feuer(st, x, y, hh * 1.25, { breite: hw * 1.15, saat: Math.abs(seed * .137) % 1, pal, amp }); }
const stern = (st: Stage, x: number, y: number, r: number, pal: Pal, dur: number, o: { amp?: number; sq?: number; rot?: number; delay?: number } = {}) => {
  const s = rnd(0, 90); st.run(dur, (_, p) => { const g = 1 - Math.exp(-p * 9), R = r * (.35 + .65 * g) * 1.1; st.r.add.box(K.BURST, x, y, R, R * (o.sq ?? 1), 1.1, 1.1, [s, p], pal[0], pal[1], pal[2], (o.amp ?? 1) * (st.calm ? .55 : 1), o.rot ?? 0); }, o.delay ?? 0);
};
/** Ein messerscharfer Schnitt quer durchs Ziel: blitzt auf, reißt auf, verlischt. */
const schnitt = (st: Stage, x: number, y: number, len: number, rot: number, pal: Pal, delay = 0, dick = 1) => {
  st.run(.26, (q, p) => { const l = len * (1 - Math.exp(-q * 55)), w = 46 * dick * (q < .06 ? 1 : 1 - .75 * clamp((q - .06) / .2)); st.r.add.box(K.CUT, x, y, l, w, 1, 1, [clamp((p - .3) / .7), rot * 7], pal[0], pal[1], pal[2], 1.25, rot); }, delay);
};
const RUSS: V3 = [.26, .24, .27], BLUTDUNST: V3 = [.22, .025, .03], GIFTDUNST: V3 = [.15, .11, .19];
/** Der Hieb des Helden geht durch das Ziel hindurch: Er pflügt eine glühende Furche in den Boden, aus der nacheinander Erde, Steine und Funken brechen. k wächst mit dem Build. */
export function furche(st: Stage, a: Actor, pal: Pal, k = 1): void {
  const [x, y] = a.at(0), L = 470 * k, n = 6, P: [number, number][] = [[x - 70 * k, y + 16]], sch = rnd(-.05, .07), G = many(27, () => Math.random()), HELL: V3 = [N.ERDE[0] * 1.9, N.ERDE[1] * 1.9, N.ERDE[2] * 1.9];
  for (let i = 1; i <= 27; i++) P.push([x - 70 * k + (L + 70 * k) * i / 27, y + 16 + sch * L * i / 27 + rnd(-6, 6)]);
  st.run(.95, q => { const f = 1 - Math.exp(-q * 16); for (let i = 0; i < 27; i++) { const u = i / 27; if (f * 1.02 < u) break; if (q > .07 && G[(i * 5) % 27]! < .62) continue; /* die Furche zerfällt in einzelne Glutnester */ const al = clamp(1.25 - q / (.28 + .62 * G[i]!)) ** 1.5 * (1 - .5 * u); if (al < .02) continue; const w = (9 * (1 - u) + 2) * k * (.25 + .75 * al) * (.3 + 1.1 * G[(i * 7) % 27]!), A = P[i]!, B = P[i + 1]!, heiss = q < .09; st.r.lines.seg(K.LINE, A[0], A[1], B[0], B[1], w * .4, w * 2 + 3, heiss ? pal[0] : pal[1], pal[1], pal[2], Math.min(1, al) * (heiss ? 1 : .65)); } });
  for (let i = 0; i < n; i++) { const u = (i + .3) / n, X = x - 20 + L * u, Y = y + 16 + sch * L * u, z = k * (1 - .55 * u), d = .012 + .11 * u;
    N.rauch(st, X, Y - 34 * z, { r: 78 * z, weit: 30, n: 1, al: .95, dur: 1.35 + .3 * u, steig: 74 * z, zieht: 95, farbe: HELL, delay: d }); N.splitter(st, X, Y - 6, Y, 4, { k: .55 + .5 * z, kraft: 1.1 * z + .25, winkel: [-1.9, -.4], delay: d, glut: i < 2 ? pal[1] : undefined });
    N.funken(st, X, Y - 4, 11 * z, { pal, tempo: [250, 1350], winkel: [-1.75, -.35], leben: [.25, .95], boden: Y, w: 2.8, delay: d }); st.fleck(X, Y, 44 * z, 2, d); }
  N.staub(st, x + L * .3, y + 14, { r: 300 * k, al: .8, dur: 1.4, farbe: HELL }); N.glut(st, x + L * .3, y - 30, 16 * k, { pal, weit: L * .4, steig: 130, dur: 1.7 });
}
/** Risse im Boden, die nachglühen und von außen nach innen verlöschen. */
export const risse = (st: Stage, x: number, y: number, r: number, c: V3, dur: number, delay = 0) => {
  const n = 7, L: { p: [number, number][]; w: number; d: number }[] = [], pal: Pal = [[1, .93, .72], c, schwach(c, .5)];
  for (let i = 0; i < n; i++) { let w = i / n * 6.28 + rnd(-.3, .3), px = 0, py = 0; const p: [number, number][] = [[x, y]], l = r * rnd(.55, 1), k = 5; for (let j = 1; j <= k; j++) { w += rnd(-.55, .55); px += Math.cos(w) * l / k; py += Math.sin(w) * l / k; p.push([x + px, y + py * .42]); if (j > 1 && j < k && Math.random() < .55) { const u = w + (Math.random() < .5 ? -1 : 1) * rnd(.6, 1.1), m = l / k * rnd(.7, 1.3); L.push({ p: [[x + px, y + py * .42], [x + px + Math.cos(u) * m, y + (py + Math.sin(u) * m) * .42]], w: 1.6, d: j / k }); } } L.push({ p, w: 3.6, d: 0 }); }
  st.run(dur, (q, p) => { const g = 1 - Math.exp(-q * 34), al = .62 * aus(p, 1.5); for (const l of L) for (let i = 0; i + 1 < l.p.length; i++) { const k = l.d + i / l.p.length; if (k > g) break; const a = l.p[i]!, b = l.p[i + 1]!, am = al * clamp(1.25 - k * .55 - p * k); st.r.lines.seg(K.LINE, a[0], a[1], b[0], b[1], l.w * (1 - k * .6) * (.5 + .5 * al), 13, ...pal, am); } st.r.add.glow(x, y, r * .75, c, .55 * al, .42); }, delay);
};
/** Einschlagbild: ein, zwei Bilder wie mit Tusche, danach kurzer Stillstand. Läuft höchstens drei Mal je Sekunde. */
const einschlag = (st: Stage, x: number, y: number, c: V3, halt: number, bild: Bild = 'tusche', winkel = -.5) => {
  if (st.ohneBilder) return; const k = st.kritBild; if (!st.darfVoll(!!k)) { st.halt(Math.min(.03, halt)); return; }
  if (k) { st.halt(k.halt); st.einschlag = { x, y, c, bild, winkel: bild === 'schwert' ? k.L[0]!.w : winkel, t0: performance.now(), dur: k.halt * 1000 / st.tempo, linien: k.L }; const [u, v] = [x, y]; st.kamera.fahrt(st.t, u, v, .16, .01, .04, .8); return; }
  st.halt(Math.max(halt, SCHWER)); st.einschlag = { x, y, c, bild, winkel, t0: performance.now(), dur: 1000 * steht(st, SCHWER) };
};
/** Bei höherem Tempo steht ein Bild kürzer, aber nie so kurz, dass man es übersieht. */
const steht = (st: Stage, s: number): number => Math.max(.1, s / Math.max(1, st.tempo * .7));
/** Das letzte Glied einer langen Kette: volle Folge im Bild seines Elements. Liefert die echten Sekunden, die sie steht, oder 0. */
export function finale(st: Stage, a: Actor, bild: Bild, c: V3, winkel = -.6): number {
  if (!st.darfVoll(true)) return 0; const [x, y] = a.at(a.size * .5), dur = steht(st, GROSS); st.halt(GROSS); st.gegenlicht(x, y);
  st.einschlag = { x, y, c, bild, winkel, t0: performance.now(), dur: dur * 1000, linien: [{ x, y, w: winkel }] }; st.kamera.fahrt(st.t, x, y, .2, .01, .04, .8); st.kamera.ruck(st.t, winkel, 34); st.shake(18); return dur;
}
/** Zwei Blätter für einen schweren Treffer, der sonst kein eigenes Bild mitbringt. */
export const schwer = (st: Stage, a: Actor, bild: Bild, c: V3, winkel = -.6): void => { const [x, y] = a.at(a.size * .5); einschlag(st, x, y, c, SCHWER, bild, winkel); };
/** Ein Gegner fällt, und kein anderes Bild steht gerade. */
export const faellt = (st: Stage, a: Actor, bild: Bild, c: V3): void => { const [x, y] = a.at(a.size * .5); einschlag(st, x, y, c, .06, bild); };

// ---------- Hieb ----------
export interface Hieb { power?: number; big?: boolean; krit?: boolean; pal?: Pal; winkel?: number; /** Hieb des Helden: bricht durch, 0..1 nach Stärke des Builds */ held?: number; /** Ohne gezogenen Schnitt: ein Biss */ biss?: boolean; }
export function treffer(st: Stage, a: Actor, o: Hieb = {}): void {
  const stumpf = !!o.biss || o.held !== undefined && !st.schneidet; // Schaufel und Besen schneiden nicht
  const { power = 1, big = false, krit = false } = o, pal = krit ? KRIT : o.pal ?? STAHL, [x, y] = a.at(a.size * .5), [gx, gy] = a.at(0), w = o.winkel ?? rnd(-.9, .5), k = big ? Math.min(1.45, .9 + .25 * power) : .55;
  if (big) { einschlag(st, x, y, o.held !== undefined && pal === STAHL ? AURA[1] : pal[1], o.held !== undefined ? .09 : .05 * power, o.held !== undefined ? st.waffenbild : 'tusche', w); st.gegenlicht(x, y); if (o.held !== undefined && !st.calm && st.tempo < 2.5) st.kamera.ruck(st.t, w, krit ? 40 : 26); st.welle(x, y, 520 * k, 20 * k, .38); st.stoss(krit ? .055 : .04, x, y); }
  st.shake(big ? 17 * power : 6);
  if (big && o.held !== undefined && !krit) pinselhieb(st, x, y, gy, w, pal === STAHL ? AURA : pal, .82 + .34 * o.held, st.waffe); else if (!stumpf) schnitt(st, x, y, (big ? 295 : 165) * k, w, pal, 0, big ? 1 : .6); if (krit && !stumpf) { schnitt(st, x, y, 380, w + 1.25, pal, .05); schnitt(st, x + 6, y - 8, 300, w - .75, pal, .10, .7); for (let i = 0; i < 5; i++) schnitt(st, x + rnd(-70, 70), y + rnd(-60, 50), rnd(260, 420), rnd(-1.5, 1.5), pal, .14 + .045 * i, .75); }
  { const h = o.held !== undefined; stern(st, x, y, (big ? h && !krit ? 135 : 215 : 105) * k, h && pal === STAHL ? [STAHL[0], AURA[1], AURA[2]] : pal, big ? .24 : .18, { rot: w, amp: h && !krit ? .34 : .5 }); } { const held = o.held !== undefined, d = Math.cos(w) * (stumpf ? .4 : 1); leuchte(st, 'schlag', x - 150 * d, y - 40, held && pal === STAHL ? [STAHL[0], AURA[1], AURA[2]] : pal, { r: held ? 1080 + 220 * o.held! + (krit ? 250 : 0) : big ? 820 : 460, s: held ? 2 + (krit ? .5 : 0) : big ? 1.5 * k : .8, vx: 2100 * d, vy: 900 * Math.sin(w), h: gy - y + 40, lang: krit ? 1.7 : held ? 1.75 : 1, wetter: krit ? .6 : held ? .16 * k : 0 }); } if (o.held !== undefined) { const g = .82 + .42 * o.held + (krit ? .12 : 0); if (krit) kritfolge(st, a, pal, w, g); if (st.waffe === 'schaufel') schaufelt(st, a, pal === STAHL ? AURA : pal, g, krit); else if (st.waffe === 'besen') verrusst(st, a, pal === STAHL ? AURA : pal, g, krit, w); else if (st.waffe === 'trommel') bebt(st, a, pal === STAHL ? AURA : pal, g, krit); else if (st.waffe === 'axt') gespalten(st, a, pal === STAHL ? AURA : pal, g, krit); else { furche(st, a, pal, g); N.glut(st, x, y, 14, { pal: AURA, weit: 90, steig: 150, dur: 1.4 }); } }
  N.funken(st, x, y, big ? 80 * k : 16, { pal, tempo: [260, big ? 2100 : 900], winkel: [w - .85, w + .85], leben: [.2, big ? .95 : .5], boden: gy, w: big ? 3.4 : 2.4 });
  if (big) { N.funken(st, x, y, 16, { pal, tempo: [300, 1300], winkel: [w + 2.5, w + 3.7], leben: [.12, .4], boden: gy }); N.druck(st, gx, gy, 400 * k, .6 * k); N.splitter(st, gx, gy - 10, gy, 6 * k, { k: .8 * k, kraft: 1.05 }); N.rauch(st, x, y + 14, { r: 96 * k, weit: 84 * k, n: 3, al: .6, dur: 1.1, steig: 40, zieht: 60 * Math.cos(w), farbe: N.ERDE }); if (krit) { risse(st, gx, gy, 170 * k, pal[1], .7); N.glut(st, x, y, 22, { pal, weit: 120, steig: 120 }); } }
}

// ---------- Blitz ----------
/** Schwerer Blitz: Vorblitz, Hauptschlag, zwei Nachschläge, Glut im Boden, Restspannung am Körper. */
export function himmel(st: Stage, a: Actor, delay = 0, pal: Pal = DONNER, erster = true, art: BlitzArt = naechste(), gross = 1): void {
  const [x, y] = a.at(a.size * .5), [gx, gy] = a.at(.02);
  entladung(st, x, y, gy, delay, pal, art, gross);
  st.after(delay, () => { if (erster) einschlag(st, x, y, pal[1], .06 * gross, 'blitz'); st.gegenlicht(x, y); st.shake(15 * gross); st.welle(gx, gy - 20, 560 * gross, 17, .42); st.stoss(.03, x, y); risse(st, gx, gy, 150 * gross, pal[1], .7); st.fleck(gx, gy, 62 * gross, 2, 0); N.explosion(st, gx, gy - 40 * gross, { r: 105 * gross, pal, rauch: RUSS, dur: .95, dunkel: true }); N.staub(st, gx, gy, { r: 250 * gross, al: .75, dur: 1.2 }); N.splitter(st, gx, gy - 12, gy, 11 * gross, { k: gross, kraft: 1.15, glut: pal[1] }); N.rauch(st, gx, gy - 70, { r: 74, k: gross, n: 3, weit: 46, steig: 120, dur: 1.9, al: .55, farbe: RUSS, delay: .12 }); N.glut(st, gx, gy - 40, 12 * gross, { pal, weit: 70, steig: 190 });
    N.funken(st, gx, gy - 14, 58 * gross, { pal, tempo: [240, 1700], winkel: [-3.0, -.14], leben: [.25, 1.15], boden: gy, w: 2.4 }); });
  leuchte(st, 'blitz', x - 20, art === 'rueck' || art === 'boden' ? gy - 30 : y - 150, pal, { r: 1250 * gross, s: 1.5, h: art === 'rueck' || art === 'boden' ? 30 : 190, wetter: .75 * Math.min(1, gross), delay });
  restspannung(st, a, .75, pal, delay + .1);
}
/** Kleine Entladungen kriechen noch über die Figur. */
export function restspannung(st: Stage, a: Actor, dur: number, pal: Pal, delay = 0): void {
  let n = -1, L: [number, number][][] = []; st.run(dur, (q, p) => { const k = Math.floor(q * 18); if (k !== n) { n = k; L = many(2, () => { const h = a.size * rnd(.1, .95), u = a.at(h), v = a.at(clamp(h + rnd(-.8, .8), .02, a.size)), w = 24 * a.size * .5; return [[u[0] + rnd(-w, w), u[1]], [v[0] + rnd(-w, w), v[1]]]; }); } for (const l of L) st.bolt(l, pal, .95 * aus(p, .8), 2.2, .24, 0); if (k % 3 === 0) { const c = a.at(a.size * .5); st.r.lights.push({ x: c[0], y: c[1], r: 260, s: .7 * aus(p), c: pal[1] }); } }, delay);
}
export function funkenschlag(st: Stage, a: Actor, delay: number, pal: Pal = ICE): void {
  st.after(delay, () => { const [x, y] = a.at(a.size * .5); stern(st, x, y, 120, pal, .18, { amp: .6 }); leuchte(st, 'blitz', x, y - 30, pal, { r: 940, s: 1.35, lang: .7 }); st.welle(x, y, 300, 11, .28); N.funken(st, x, y, 34, { pal, tempo: [200, 1250], leben: [.15, .7], boden: a.at(0)[1], schwer: .7 }); N.rauch(st, x, y, { r: 70, weit: 40, n: 2, al: .45, dur: .9, steig: 60, farbe: [.30, .34, .42] }); st.shake(6); }); restspannung(st, a, .5, pal, delay + .05);
}

// ---------- Blut ----------
/** Der Held wird getroffen: Schlag von rechts, Blut oder Schildfunken fliegen nach links, unter ihm bricht der Boden. schwer 0..1, `art`: wie dieser Boss trifft. */
export function heldTreffer(st: Stage, schwer: number, block: boolean, art?: Treffer, /** Gewöhnlicher Hieb eines Bosses: ohne gemalten Stern und Striche, das Licht macht `raumlicht.ts`. */ sanft = false): void {
  const a = st.hero, [x, y] = a.at(1.35), [gx, gy] = a.at(0), k = .6 + .7 * schwer, pal: Pal = block ? SCHILD : art?.pal ?? BLUT, funken = block ? SCHILD : art?.pal ?? STAHL, viel = block ? 1 : art?.funken ?? 1, blut = art?.blut ?? 1; if (!st.getroffen(schwer, block)) { N.funken(st, x + 20, y, Math.round(7 * viel), { pal: funken, tempo: [200, 700], winkel: [2.3, 4.1], boden: gy }); return; }
  if (art?.still && !block) { st.mod(a, .34, (q, _, o) => { o.tint = [.02, .02, .03, .7 * (1 - q)]; }); return; }
  if (!sanft) stern(st, x + 26, y, 120 * k, pal, .12, { amp: .55 }); if (!sanft || block) leuchte(st, block ? 'schild' : 'schlag', x + 60, y, pal, { r: 560 + 460 * schwer, s: 1 + .8 * schwer, vx: -900, lang: .6 + .6 * schwer }); N.funken(st, x + 20, y, Math.round((14 + 34 * schwer) * viel * (sanft ? .6 : 1)), { pal: funken, tempo: sanft ? [120, 700] : [200, 900 + 700 * schwer], winkel: [2.3, 4.1], boden: gy });
  if (!st.calm) { st.stoss(.02 + .035 * schwer, x, y); st.shake((6 + 16 * schwer) * (sanft ? .4 : 1)); } if (st.waffe === 'besen') N.rauch(st, x, y, { r: 70 * k, weit: 50, n: 3, al: .9, dur: .9, steig: 40, zieht: -90, farbe: RUSS }); if (!block) { if (blut) bluten(st, a, (.35 + .75 * schwer) * blut, -1, .8); if (schwer >= .5 && !sanft) for (const [w, dx, l] of art ? art.striche ?? [] : [[-.5, 10, 360]]) schnitt(st, x + dx, y, l, w, pal); } st.mod(a, .34, (q, _, o) => { o.tint = block ? [.1, .75, .7, .4 * (1 - q)] : [...(art ? art.pal[1] : [.85, .06, .04]) as [number, number, number], (.26 + .22 * schwer) * (1 - q)]; });
  if (schwer >= .5) { N.staub(st, gx - 60, gy, { r: 230 * k, al: .8, dur: 1.2 }); N.splitter(st, gx, gy - 8, gy, 8, { k: .8, winkel: [-2.8, -1.6] }); st.stoss(.035, x, y); }
}
/** Blut leuchtet nicht, aber der Treffer wirft rotes Licht. */
const BLUTLICHT: Pal = [[1, .62, .5], [1, .20, .14], [.62, .02, .03]], WELLE: Pal = [[1, .9, .66], [1, .66, .26], [.6, .24, .06]];
const SCHILD: Pal = [[.9, 1, 1], [.15, .85, .8], [.03, .35, .4]];
/** Figuren ohne Blut: Stroh, Wachs, Blech, Teig, Holz, Licht. */
/** Strahlen aus zusammenhängenden Tropfen, die im Flug abreißen und Flecken hinterlassen. */
export function bluten(st: Stage, a: Actor, menge: number, dir = 1, weit = 1): void {
  if (a.sprite === 'licht') { const [x, y] = a.at(a.size * .5); st.sparks(x, y, Math.round(8 + 22 * menge), TEAL, { sp: [120, 760] }); return; } // Flammen bluten nicht, sie sprühen
  if (a.sprite === 'ofen') { const [u, v] = a.at(a.size * .5); return st.sparks(u, v, Math.round(6 + 26 * menge), KRUME, { sp: [140, 820], grav: 1500, life: [.3, .9], w: 4 }); }
  if (TROCKEN.has(a.sprite)) { if (menge > .8) { const [u, v] = a.at(a.size * .5); N.funken(st, u, v, 10, { pal: BLUT, tempo: [90, 420], winkel: [-2.6, -.5], boden: a.at(0)[1], w: 2 }); } return; } // was wegfliegt, zeigt wesen.ts
  const [x, y] = a.at(a.size * .5), boden = w2s(a.x, a.y)[1], G = 1500, F = menge, R = (105 + 135 * Math.min(1.7, F)) * (.55 + .45 * weit), T = many(10 + F * 26, () => { const w = rnd(-1.7, .5); return { c: Math.cos(w) * dir, s: Math.sin(w), v: rnd(120, 1150) * weit, r: .8 + 2.6 * Math.random() ** 4, f: boden + 13 + rnd(-37, 37) * Math.sqrt(Math.random()), da: false }; }), A = st.r.arena;
  if (F > .2) st.after(.18, () => A.spur('blut', x + dir * R * rnd(.1, .4), boden + rnd(0, 16), 38 + 36 * Math.min(1.8, F), .44 + .24 * F, 1.25, rnd(-.12, .12))); // die Lache unter ihm wächst mit jedem Treffer
  const X = a === st.hero ? x + dir * R * .62 : x; // beim Helden bricht es hinter seinem Rücken heraus, sonst sieht man nicht, wie er den Schlag nimmt
  if (F > .2) N.spritzer(st, X, y, { r: R * (X === x ? .92 : .74), farbe: BLUTROT, dir, boden, rot: rnd(-.25, .2), dur: .64 + .14 * weit }); if (F > .8) N.spritzer(st, X, y - 12, { r: R * .72, farbe: BLUTROT, dir, rot: -.75, dur: .6, delay: .02 });
  st.run(.95, q => { for (const d of T) { const f = (t: number): [number, number] => { const k = d.v * (1 - Math.exp(-1.5 * t)) / 1.5; return [x + d.c * k, y + d.s * k + G * t * t / 2]; }, p = f(q); if (p[1] > d.f) { if (!d.da) { d.da = true; A.spur('blut', p[0], d.f, 4 + d.r * 2.6, .5, 1 + Math.abs(d.c) * d.v / 500, d.s * .2 * dir); } continue; } const u = f(Math.max(0, q - .009)); st.r.front.seg(K.BLOOD, u[0], u[1], p[0], p[1], d.r * 2, d.r + 1, BLUTROT, BLUTROT, BLUTROT, 1); } });
  if (F >= .7) for (let i = 1; i < 4; i++) st.after(.1 + .05 * i, () => A.spur('blut', x + dir * (R * .5 + 62 * i * weit), boden + rnd(-10, 26), 26 - 4 * i, .5, 2.1, rnd(-.1, .1))); // Schweif in Schlagrichtung
  if (F > .5) N.rauch(st, x + dir * 40, y, { r: 58 + 34 * F, weit: 50, n: 2, al: .5, dur: .7, steig: -10, zieht: dir * 90, farbe: BLUTDUNST });
}
const BLUTROT: V3 = [.30, .006, .012];
const landung = (vy: number, h: number, g: number) => (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * h))) / g;
export function blutung(st: Stage, a: Actor): void { bluten(st, a, .35, a.left ? -1 : 1, .75); const [x, y] = a.at(a.size * .5); schnitt(st, x, y, 150, rnd(-.9, .4), BLUT, 0, .6); leuchte(st, 'blut', x, y, BLUTLICHT, { r: 940, s: 1.8 }); }
export function blutTakt(st: Stage, a: Actor): void { bluten(st, a, .12, Math.random() < .5 ? -1 : 1, .42); const [x, y] = a.at(a.size * .45); leuchte(st, 'blut', x, y + 20, BLUTLICHT, { r: 560, s: 1.15, lang: .6, h: 30 }); st.mod(a, .3, (q, _, o) => { o.tint = [.7, .03, .05, .5 * (1 - q)]; o.sq += .03 * Math.sin(q * 9); }); }
/** Blutstrahlen: Jeder schießt kurz aus der Wunde, schwankt dabei, steigt im Bogen, reißt in der Luft ab und fällt. (von, bis) ist der Fächer in Bogenmaß, -1.57 zeigt nach oben. */
function blutstrahlen(st: Stage, x: number, y: number, boden: number, n: number, von: number, bis: number, kraft = 1): void {
  const G = 1900, M = 16, A = st.r.arena, L = many(n, i => ({ w: von + (bis - von) * (i + rnd(.15, .85)) / n, v: rnd(520, 1120) * kraft, T: rnd(.14, .26), b: rnd(12, 26), s: rnd(0, 6.28), sch: rnd(.05, .15), t0: rnd(0, .05), f: boden + rnd(-14, 40), da: false, tr: many(12, i => ({ a: (i + Math.random()) / 12, r: 1.3 + 4.6 * Math.random() ** 3, u: rnd(-70, 70), h: rnd(-60, 60) })) }));
  st.run(1.1, q => { for (const l of L) {
    const ort = (tau: number): [number, number] => { const t = q - l.t0 - tau, w = l.w + l.sch * Math.sin(tau * 24 + l.s), r = l.v * (1 - .62 * tau / l.T), k = (1 - Math.exp(-.9 * t)) / .9; return [x + Math.cos(w) * r * k, y + Math.sin(w) * r * k + G * t * t / 2]; };
    const alt = q - l.t0; if (alt <= .01) continue; const ab = Math.max(0, alt - l.T), P: [[number, number], [number, number]][] = [], K0: [number, number][] = many(M + 1, i => ort(Math.min(l.T, alt) * (1 - i / M))); let lang = 0; for (let i = 1; i <= M; i++) lang += Math.hypot(K0[i]![0] - K0[i - 1]![0], K0[i]![1] - K0[i - 1]![1]);
    const kopf = K0[M]!, B = l.b * Math.min(1, lang / 170); /* kurz wird er dünn statt klobig */ if (kopf[1] > l.f && !l.da) { l.da = true; A.spur('blut', kopf[0], l.f, 13 + l.b, .55, 1.5, rnd(-.1, .1)); } if (kopf[1] > l.f + 40 && K0[0]![1] > l.f) continue;
    for (let i = 0; i <= M; i++) { const a = K0[Math.max(0, i - 1)]!, b = K0[Math.min(M, i + 1)]!, dx = b[0] - a[0], dy = b[1] - a[1], h = Math.hypot(dx, dy) || 1, c = K0[i]!, yy = Math.min(c[1], l.f); P.push([[c[0] + dy / h * B, yy - dx / h * B], [c[0] - dy / h * B, yy + dx / h * B]]); }
    if (ab > .14) for (const d of l.tr) { const f = (z: number): [number, number] => { const m = ort(l.T * d.a - z), e = Math.max(0, ab - .14 + z); return [m[0] + d.u * e, m[1] + d.h * e]; }, m = f(0), v = f(-.007); if (m[1] < l.f) st.r.front.seg(K.BLOOD, v[0], v[1], m[0], m[1], d.r * 2, d.r + 1, BLUTROT, BLUTROT, BLUTROT, clamp((ab - .14) / .08)); } // reißt ab und fällt als Tropfen
    if (ab < .44) st.r.front.band(K.STRAHL, P, [l.s * .159, clamp(ab / .42), lang], BLUTROT, BLUTROT, BLUTROT, 1 - clamp((ab - .28) / .16)); } });
}
export function platzen(st: Stage, a: Actor): void {
  const [x, y] = a.at(a.size * .5); einschlag(st, x, y, [.95, .04, .06], .085, 'blut'); st.gegenlicht(x, y); st.shake(20); st.welle(x, y, 560, 24, .45); st.stoss(.05, x, y); leuchte(st, 'blut', x, y, BLUTLICHT, { r: 1250, s: 2, lang: 1.6 }); bluten(st, a, .8, 1, 1.25); if (!TROCKEN.has(a.sprite) && a.sprite !== 'licht' && a.sprite !== 'ofen') blutstrahlen(st, x, y, a.at(0)[1], st.tempo < 4 ? 12 : 5, -2.85, -.25, 1);
  N.rauch(st, x, y, { r: 130, weit: 120, n: 4, al: .62, dur: 1.2, steig: 10, farbe: BLUTDUNST }); N.druck(st, ...a.at(0), 520, 1, [.40, .20, .18]);
}

// ---------- Gift ----------
const blase = (st: Stage, x: number, y: number, r: number, al: number) => st.r.front.box(K.BLASE, x, y, r, r, 1, 1, [], GIFT[1], GIFT[2], undefined, al);
function blasen(st: Stage, a: Actor, n: number, hoch: number, dur: number): void {
  const w = 26 * a.size * .5, P = many(n, () => { const p = a.at(a.size * rnd(.1, .8)); return { x: p[0] + rnd(-w, w), y: p[1], r: 2.5 + 8 * Math.random() ** 2.5, d: rnd(0, dur * .5), l: rnd(.3, .55), s: rnd(0, 6) }; });
  st.run(dur, q => { for (const b of P) { const k = (q - b.d) / b.l; if (k < 0 || k > 1.15) continue; const py = b.y - hoch * k, px = b.x + 6 * Math.sin(k * 7 + b.s); if (k < 1) blase(st, px, py, b.r * (.35 + .65 * Math.min(1, k * 2.2)), .95); else for (let i = 0; i < 5; i++) { const an = i * 1.256 + b.s, l = b.r * (1 + (k - 1) * 9); st.r.front.box(K.GLOW, px + l * Math.cos(an), py + l * Math.sin(an) + 60 * (k - 1) ** 2, 3, 3, 1, 1, [], GIFT[1], GIFT[2], undefined, .8); } } });
}
export function vergiften(st: Stage, a: Actor): void {
  const [x, y] = a.at(a.size * .55); giftguss(st, a, 1); N.rauch(st, x, y - 10, { r: 82, weit: 60, n: 3, al: .6, dur: 1.6, steig: 70, farbe: GIFTDUNST }); leuchte(st, 'gift', x, y + 30, GIFT, { r: 1000, s: 1.95, h: 20 }); blasen(st, a, 9, 46, .9); st.mod(a, .5, (q, _, o) => { o.tint = [.36, .08, .7, .55 * (1 - q)]; });
}
const GIFT_SAFT: V3 = [.15, .035, .30]; /** Gas ist dunkel und schwer und glimmt nur im Kern */ const GIFTGAS: V3 = [.11, .045, .17], GIFTGLUT: Pal = [[.80, .52, 1], [.42, .10, .80], [.13, .01, .32]];
/** Einzelne Tropfen fliegen im Bogen und lassen da, wo sie landen, einen Fleck. */
function tropfen(st: Stage, x: number, y: number, boden: number, n: number, f: V3, art: 'gift' | 'blut', dir = 0): void {
  if (st.tempo >= 4) n *= .4; const T = many(Math.round(n), () => { const w = rnd(-2.9, -.25), v = rnd(140, 900); return { c: Math.cos(w) + dir * .4, s: Math.sin(w), v, r: .8 + 3 * Math.random() ** 4, f: boden + rnd(-22, 48), da: false }; });
  st.run(1.1, q => { for (const d of T) { if (d.da) continue; const o = (t: number): [number, number] => { const k = d.v * (1 - Math.exp(-1.5 * t)) / 1.5; return [x + d.c * k, y + d.s * k + 750 * t * t]; }, p = o(q); if (p[1] > d.f) { d.da = true; st.r.arena.spur(art, p[0], d.f, 5 + d.r * 3, .5, 1.3, 0); continue; } const u = o(Math.max(0, q - .022)); st.r.front.seg(K.BLOOD, u[0], u[1], p[0], p[1], d.r * 2, d.r + 1, f, f, f, 1); } });
}
/** Zähe Flüssigkeit spritzt nach beiden Seiten und leuchtet durch. */
const giftguss = (st: Stage, a: Actor, k: number): void => { const [x, y] = a.at(a.size * .55), boden = w2s(a.x, a.y)[1]; for (const dir of [1, -1]) N.spritzer(st, x, y, { r: 98 * rnd(.85, 1.15), k, farbe: GIFT_SAFT, durch: .75, dir, boden, rot: rnd(-.5, .1), dur: .65 }); tropfen(st, x, y, boden, 16 * k, GIFT_SAFT, 'gift'); };
export function giftTakt(st: Stage, a: Actor, n = 1): void { blasen(st, a, 5 + Math.min(9, n), 60, .85); const [x, y] = a.at(a.size * .5); leuchte(st, 'gift', x, y + 30, GIFT, { r: 680, s: 1.3, lang: .6, h: 20 }); N.rauch(st, x, y, { r: 62, weit: 34, n: 2, al: .5, dur: 1.2, steig: 90, farbe: GIFTDUNST }); st.mod(a, .45, (q, t, o) => { o.tint = [.40, .10, .78, .62 * (1 - q)]; o.x += .035 * Math.sin(t * 60) * (1 - q); }); }
export function seuche(st: Stage, a: Actor): void {
  const [x, y] = a.at(a.size * .5), [gx, gy] = a.at(0); einschlag(st, x, y, GIFT[1], .08, 'gift'); st.shake(15); leuchte(st, 'gift', x, y, GIFT, { r: 1300, s: 2, lang: 1.5 }); giftguss(st, a, 1.7); N.explosion(st, x, y - 10, { r: 190, pal: GIFTGLUT, rauch: GIFTGAS, dur: 1.7, dunkel: true, glut: .30 }); tropfen(st, x, y, gy, 46, GIFT_SAFT, 'gift'); N.funken(st, x, y, 26, { pal: GIFT, tempo: [160, 900], winkel: [-3.0, -.14], leben: [.3, .9], boden: gy, w: 2 }); blasen(st, a, 26, 110, 1.1);
  N.druck(st, gx, gy, 860, 1, GIFTDUNST); N.staub(st, gx, gy, { r: 560, al: .5, dur: 1.9, farbe: GIFTDUNST, delay: .06 }); N.rauch(st, gx, gy - 60, { r: 135, weit: 320, n: 3, al: .42, dur: 1.9, steig: 34, farbe: GIFTDUNST });
}

// ---------- Feuer ----------
/** Feuer hinterlässt schwarzen Boden, der noch glimmt, und Rauch, der stehen bleibt und mit dem Wind abzieht. */
function verkohlt(st: Stage, [x, y]: readonly [number, number], r: number, k: number): void { const A = st.r.arena; A.spur('russ', x, y, r * 1.25, .6 * k); A.spur('glut', x, y, r, .95 * k); A.qualm('hitze', x, y - r * .5, r, .5 * k); for (let i = 0; i < 4; i++) st.after(.2 + .3 * i, () => A.qualm('rauch', x + rnd(-.5, .5) * r, y - r * (.25 + .25 * i), r * rnd(.8, 1.15) + 30, .20 * k)); }
/** n: wie viele gleichzeitig Feuer fangen. Ihr Licht teilt sich auf, sonst wird alles weiß. */
export function brand(st: Stage, a: Actor, hitze = 1, n = 1): void {
  verkohlt(st, a.at(0), 95, .6);
  const [x, y] = a.at(0), k = Math.min(1.8, .8 + .12 * hitze), h = 105 * a.size * .5 * k + 60, S = many(3, i => ({ x: (i - 1) * 24 * a.size * .5, s: rnd(0, 60), h: rnd(.65, 1.25), d: rnd(0, .10) }));
  st.run(.62, q => { for (const f of S) { const u = q - f.d; if (u < 0) continue; const g = Math.min(1, u / .10), al = aus((u - .22) / .32, 1); flamme(st, x + f.x, y + 10, 74 * k * (.6 + .4 * g), h * f.h * g * 1.7, f.s, FEUER, (n > 2 ? .75 : 1.05) * al); } });
  leuchte(st, 'feuer', x, y - 70, FEUER, { r: 960, s: 1.55 * k / n ** .6, vy: -260, h: 70 }); N.glut(st, x, y - 50, 22 * k, { weit: 60, steig: 260, dur: 1.4 }); N.rauch(st, x, y - 120 * k, { r: 72 * k, weit: 34, n: 3, al: .55, dur: 1.7, steig: 120, farbe: RUSS, delay: .16 }); st.mod(a, .5, (q, _, o) => { o.tint = [1, .34, .04, .5 * (1 - q)]; });
}
export function brandTakt(st: Stage, a: Actor, hitze = 1): void {
  const [x, y] = a.at(0), k = Math.min(1.9, .8 + .14 * hitze), S = many(4, i => ({ x: (i - 1.5) * 22 * a.size * .5, s: rnd(0, 60), h: rnd(.7, 1.2) })); st.run(.42, (_, p) => { for (const f of S) flamme(st, x + f.x, y + 6, 34 * k, (70 + 60 * a.size * .5) * k * f.h * Math.sin(Math.PI * Math.min(1, p * 1.05)) ** .6, f.s, FEUER, 1.1 * aus((p - .5) / .5, 1)); });
  leuchte(st, 'feuer', x, y - 50, FEUER, { r: 640, s: 1.2, lang: .5, h: 50 }); N.glut(st, x, y - 50, 9 * k, { weit: 36, steig: 220, dur: 1.1 }); N.rauch(st, x, y - 100 * k, { r: 48 * k, weit: 20, n: 1, al: .4, dur: 1.2, steig: 110, farbe: RUSS, delay: .1 }); st.mod(a, .35, (q, _, o) => { o.tint = [1, .34, .04, .55 * (1 - q)]; });
}
export function feuerstoss(st: Stage, a: Actor, hitze = 1): void {
  verkohlt(st, a.at(0), 270, 1.2);
  const [x, y] = a.at(a.size * .42), [gx, gy] = a.at(0), k = Math.min(1.5, .9 + .08 * hitze); einschlag(st, x, y, [1, .42, .04], .09, 'feuer'); st.gegenlicht(x, y); st.shake(24 * k); st.welle(x, y, 760 * k, 34, .55); st.stoss(.055, x, y);
  N.explosion(st, x, y - 20, { r: 290 * k, dur: 1.7, dunkel: true }); N.explosion(st, x + 30, y - 120 * k, { r: 170 * k, dur: 1.5, delay: .11, dunkel: true }); leuchte(st, 'feuer', x, y - 30, FEUER, { r: 1500, s: 2.3, lang: 1.4, vy: -700, h: 110, wetter: .5 });
  N.druck(st, gx, gy, 900 * k, 1.5); risse(st, gx, gy, 260 * k, [1, .42, .06], 1.2); N.splitter(st, gx, gy - 16, gy, 24, { k: 1.2, kraft: 1.35, glut: [1, .45, .08] }); N.funken(st, x, y, 90, { tempo: [300, 2100], leben: [.3, 1.3], boden: gy, w: 3 }); N.glut(st, x, y, 46, { weit: 190, steig: 230, dur: 2.4 }); N.rauch(st, x, y - 130, { r: 150 * k, weit: 90, n: 3, al: .6, dur: 2.6, steig: 90, farbe: RUSS, delay: .3 }); st.fleck(gx, gy, 150 * k, 2, 0);
}

// ---------- Übriges ----------
export function welle(st: Stage, x: number, y: number): void { st.shake(12); st.welle(x, y, 1500, 26, .8); for (let i = 0; i < 3; i++) st.ring(x, y, 60, 1500, [1, .72, .3], .8, .9, 1.1, i * .11); for (const d of [-1, 1]) leuchte(st, 'schlag', x, y, WELLE, { r: 1250, s: 1.7, vx: d * 3400, h: 60, lang: 1.5 }); for (let i = 1; i < 5; i++) for (const d of [-1, 1]) N.staub(st, x + d * 190 * i, y + 90, { r: 150, al: .5, dur: .9, delay: .07 * i }); }
export function strahl(st: Stage, von: Actor, a: Actor, delay: number): void {
  st.stream(von.at(1.4), () => a.at(a.size * .5), LEAF, 40, delay / .72); st.stream(von.at(1.4), () => a.at(a.size * .5), LEAF, 20, .55); // Lebenskraft fließt hinüber, kein Laserstrahl
  { const u = von.at(1.5), v = a.at(a.size * .5); leuchte(st, 'schild', u[0], u[1], LEAF, { r: 820, s: 1.3, vx: (v[0] - u[0]) * 6, vy: (v[1] - u[1]) * 6, lang: 1.4 }); leuchte(st, 'heil', v[0], v[1], LEAF, { r: 780, s: 1.2, delay: .05 }); }
  st.after(delay, () => { const [x, y] = a.at(a.size * .5); stern(st, x, y, 110, LEAF, .2); st.welle(x, y, 300, 12, .3); N.funken(st, x, y, 34, { pal: LEAF, tempo: [200, 1200], boden: a.at(0)[1], leben: [.2, .9] }); N.glut(st, x, y, 16, { pal: LEAF, weit: 90, steig: 120, dur: 1.4 }); N.staub(st, ...a.at(0), { r: 190, al: .5 }); st.shake(9); });
}
/** Heilung am Helden: weiches Licht von unten, Glut steigt auf. */
export function heilt(st: Stage, menge: number): void { const [x, y] = st.hero.at(0), k = Math.min(1, menge / 25); leuchte(st, 'heil', x, y - 60, LEAF, { r: 640 + 320 * k, s: 1 + .45 * k, vy: -420, h: 60, delay: .08 }); N.glut(st, x, y - 30, 8 + 14 * k, { pal: LEAF, weit: 70, steig: 170, dur: 1.5 }); }
/** Schild: kurzer kalter Schlag, der den Platz türkis anleuchtet. */
export function schirmt(st: Stage, menge: number): void { const [x, y] = st.hero.at(1.3), k = Math.min(1, menge / 25); leuchte(st, 'schild', x + 40, y, SCHILD, { r: 660 + 300 * k, s: 1.1 + .4 * k }); }

/** Anhaltende Zustände: Blut tropft, Gift blubbert, Feuer brennt an der Figur, solange die Werte da sind. */
export function anhaltend(st: Stage, a: Actor, x: number, y: number, dt: number): void {
  const t = st.t, w = 24 * a.size * .5, h = 57 * a.size;
  if (a.bleed > 0 && Math.random() < dt * Math.min(7, 1.2 + a.bleed * .5)) { const px = x + rnd(-w, w) * .7, y0 = y - h * rnd(.25, .6), f = y + rnd(-4, 14), T = Math.sqrt(2 * (f - y0) / 1300), r = rnd(1.8, 3.2), c: V3 = [.60, .012, .03]; st.run(T, q => { const v = y0 + 650 * q * q; st.r.front.seg(K.BLOOD, px, v - 5 - 18 * q, px, v, r * 1.7, r + 1, c, c, c, 1); }); st.after(T, () => st.r.arena.spur('blut', px, f, rnd(9, 17), .42)); }
  if (a.gift > 0) { const D = st.r.arena, k = Math.min(1, .45 + a.gift * .05), g = a.size * .5; // Gaswolke: hängt am Körper, kriecht am Boden weiter
    D.qualm('gas', x + 46 * g * Math.sin(t * .9 + a.phase), y - h * .45, 95 * g + 34, dt * .55 * k, .9); D.qualm('gas', x + 80 * g * Math.sin(t * .5 + a.phase * 2), y - 8, 150 * g + 40, dt * .45 * k, .34); if (Math.random() < dt * 1.1) D.spur('gift', x + rnd(-w, w) * 1.6, y + rnd(-4, 14), rnd(9, 20), .32);
    const n = Math.min(6, 2 + Math.floor(a.gift / 3)); for (let i = 0; i < n; i++) { const z = t * (.7 + .13 * i) + i * .37 + a.phase, k = z % 1, s = Math.floor(z) * 12.9 + i * 7.1, u = Math.sin(s) * .5 + .5, v = Math.sin(s * 1.7) * .5 + .5; blase(st, x + (u - .5) * 2 * w + 4 * Math.sin(t * 5 + i), y - h * (.15 + .5 * v) - 38 * k, (3 + 5 * v) * Math.min(1, k * 3), k > .93 ? 0 : .9); } st.r.add.glow(x, y - h * .45, 70 * a.size * .5, GIFT[1], .16 + .02 * Math.min(8, a.gift)); }
  if (a.brand > 0) {
    // Je heißer, desto größer. Kurz vor dem Hochgehen flackert alles hell und unruhig.
    { const D = st.r.arena, k = Math.min(1.6, .6 + .1 * a.brand); D.qualm('rauch', x + rnd(-10, 10), y - h * 1.15, 62 + 22 * k, dt * .75 * k); D.qualm('hitze', x, y - h * .8, 70, dt * .9 * k); D.spur('russ', x + rnd(-w, w), y + rnd(-6, 10), 52, dt * .30); D.spur('glut', x + rnd(-w, w), y + rnd(-6, 10), 46, dt * .55 * k); }
    const k = Math.min(1.9, .55 + .11 * a.brand), gleich = a.zunder === 1, fl = gleich ? .75 + .45 * Math.abs(Math.sin(t * 17 + a.phase)) : 1 + .1 * Math.sin(t * 13 + a.phase), pal: Pal = gleich && Math.sin(t * 17 + a.phase) > .3 ? [[1, 1, .9], [1, .78, .32], [1, .30, .03]] : FEUER;
    for (let i = 0; i < 2; i++) flamme(st, x + (i ? 7 : -5) * a.size * .5, y + 9, (34 + 17 * a.size) * (.7 + .3 * k), (62 + 36 * a.size) * k * fl * (i ? .72 : 1), i * 3.7 + a.phase, pal, (i ? .55 : .8) * fl); st.r.lights.push({ x, y: y - 50, r: 330 + 90 * k, s: (.25 + .2 * k) * fl, c: [1, .46, .12] });
    if (Math.random() < dt * 7 * k) N.glut(st, x, y - h * .5, 1, { weit: 24, steig: 210, dur: 1.3 }); if (Math.random() < dt * 1.6) N.rauch(st, x, y - h * 1.1, { r: 34 + 14 * k, n: 1, al: .32, dur: 1.5, steig: 80, farbe: RUSS, sanft: true });
  }
}

// ---------- Fusionen ----------
/** Roter Blitz, Pestblitz, violettes und blutiges Feuer. */
export const ROT: Pal = [[1, .86, .60], [1, .19, .035], [.60, .004, .012]], PEST: Pal = [[.97, .88, 1], [.74, .26, 1], [.30, .02, .78]], PESTFEUER: Pal = [[1, .86, .98], [.84, .26, 1], [.40, .03, .78]], BLUTFEUER: Pal = [[1, .90, .66], [1, .22, .05], [.74, .01, .03]];
/** Flammensäule, die hochschießt und oben abreißt. */
export function saeule(st: Stage, a: Actor, pal: Pal, k = 1, dur = .7): void {
  verkohlt(st, a.at(0), 170 * k, .9);
  const [x, y] = a.at(0), S = many(5, i => ({ x: (i - 2) * 26 * k, s: rnd(0, 60), h: rnd(.7, 1.25) * (i === 2 ? 1.35 : 1), d: rnd(0, .06) }));
  st.run(dur, q => { for (const f of S) { const u = q - f.d; if (u < 0) continue; const g = 1 - Math.exp(-u * 16), al = aus((u - .2) / (dur - .26), 1.2); flamme(st, x + f.x * g, y + 12, 84 * k, 330 * k * f.h * g, f.s, pal, .85 * al); } });
  leuchte(st, 'feuer', x, y - 90, pal, { r: 1200 * k, s: 1.8, vy: -520, h: 90 }); N.explosion(st, x, y - 40 * k, { r: 150 * k, pal, rauch: RUSS, dur: 1.2, dunkel: true }); N.staub(st, x, y, { r: 260 * k, al: .7 }); N.funken(st, x, y - 30, 40 * k, { pal, tempo: [250, 1500], winkel: [-2.3, -.8], leben: [.3, 1.1], boden: y }); N.glut(st, x, y - 140 * k, 26 * k, { pal, weit: 90, steig: 280, dur: 1.9 }); N.rauch(st, x, y - 260 * k, { r: 105 * k, weit: 50, n: 3, al: .5, dur: 1.9, steig: 130, farbe: RUSS, delay: .2 });
}
/** Die Farbe eines Elements läuft als Riss und Ring über den Boden. */
const wucht = (st: Stage, a: Actor, pal: Pal, k: number, bild: Bild): void => { const [x, y] = a.at(a.size * .5), [gx, gy] = a.at(0); einschlag(st, x, y, pal[1], .09 * k, bild); st.gegenlicht(x, y); st.shake(22 * k); st.welle(x, y, 760 * k, 26, .5); st.stoss(.06, x, y); risse(st, gx, gy, 230 * k, pal[1], 1); N.druck(st, gx, gy, 760 * k, 1.2 * k); };
/** Ein verschmolzener Schritt trifft: Hauptziel (k 0) voll, die anderen kleiner. Hiebe bringen ihren Schnitt selbst mit. */
export function fusion(st: Stage, id: string, a: Actor, k: number): void {
  const [x, y] = a.at(a.size * .5), g = k ? .6 : 1;
  switch (id) {
    case 'roterblitz': himmel(st, a, 0, ROT, false, k ? 'schlag' : 'gabel', 1.35 * g); if (!k) wucht(st, a, ROT, 1, 'blitz'); saeule(st, a, ROT, .95 * g); break;
    case 'pestblitz': himmel(st, a, 0, PEST, false, k ? 'schlag' : 'boden', 1.3 * g); if (!k) wucht(st, a, PEST, .95, 'blitz'); vergiften(st, a); break;
    case 'flammenhieb': if (!k) wucht(st, a, FEUER, .8, 'feuer'); saeule(st, a, FEUER, 1.05 * g); break;
    case 'donnerhieb': himmel(st, a, 0, DONNER, false, k ? 'schlag' : 'rueck', 1.35 * g); if (!k) wucht(st, a, DONNER, .9, 'blitz'); break;
    case 'blutfeuer': if (!k) { feuerstoss(st, a, 7); saeule(st, a, BLUTFEUER, 1.25, .85); } bluten(st, a, 1.7 * g, 1, 1.35); bluten(st, a, 1.2 * g, -1, 1.2); break;
    case 'pestfeuer': if (!k) { wucht(st, a, PESTFEUER, 1, 'feuer'); N.rauch(st, x, y, { r: 130, weit: 170, n: 4, al: .6, dur: 1.9, steig: 60, farbe: GIFTDUNST }); } saeule(st, a, PESTFEUER, 1.15 * g, .85); blasen(st, a, 12 * g, 120, .9); break;
  }
}
