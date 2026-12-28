/** Die Tänzerin in den roten Schuhen im Kampf. Ihr Tempo steht nirgends als Zahl: Unter ihr brennen Kreise im Parkett, mit jeder Drehung einer mehr, und sie dreht sich in der Ruhe immer schneller.
 *  Steht sie auf der Spitze, halten die Kreise an, und jeder Treffer lässt sie weiter ausschlagen, bis sie kippt. Dann flammen alle Kreise auf und verkohlen, die Narben bleiben bis zum Ende des Kampfs im Holz.
 *  Brennende Kreise, die roten Bänder und die Sichel ihres Tritts gehören nur ihr. Die Figur steckt allein in `male()`, alles andere hängt an den Schuhen (`schuh()`) und an ihrer Mitte im Feld. */
import { B } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { Blattfigur } from '../bossblatt.ts';
import { TAENZERIN_P, pirouette, taenzerinRuhe } from '../bossposen.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import { INTRO_TAENZERIN } from '../intro_taenzerin.ts';
import * as N from '../natur.ts';
import { antreten, bewegt, bis, eigenesEnde, jetzt, maleSatz, nachglut, takte, wach, zeige } from '../posen.ts';
import type { Satz } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { leuchte } from '../schein.ts';
import { K } from '../shaders.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { zerfaellt } from '../zerfall.ts';
import type { Chefbild } from './art.ts';

type P2 = [number, number];
const FIGUR = HB.n + 270, SCHUHE = HB.n + 271, TAU = Math.PI * 2;
const ROT: Pal = [[1, .84, .76], [1, .10, .08], [.42, 0, .03]], KOHLE: V3 = [.012, .004, .004], STAUB: V3 = [.20, .15, .13], AURA = [1, 0, 0, .10, 0, 0, .10, 0, 0];
const klemm = (x: number): number => Math.max(0, Math.min(1, x)), weich = (x: number): number => { x = klemm(x); return x * x * (3 - 2 * x); }, hash = (n: number): number => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

interface Stand {
  /** Ihr Tempo, 0 bis B.taenzerin.max. */ v: number; spitze: boolean; fehlt: number; brauch: number; /** Wann sie zuletzt angestoßen wurde. */ stiess: number; seite: number; liegt: boolean; /** So viele Hiebe gehören noch zum Reigen. */ reigen: number;
  mitte: P2; /** Je Kreis: Glut 0 bis 1, wie tief die Narbe ist, wo der Schuh gerade läuft. */ ringe: { an: number; narbe: number; w: number }[]; flamme: number; bahn: { t: number; p: P2 }[];
  da: [number, number, number] | null; augen: P2[]; schuhe: [P2, P2]; rot: number; erklaert: Set<string>; t: number;
}
const neu = (): Stand => ({ v: 0, spitze: false, fehlt: 1, brauch: 1, stiess: -9, seite: 1, liegt: false, reigen: 0, mitte: [0, 0], ringe: Array.from({ length: B.taenzerin.max }, (_, i) => ({ an: 0, narbe: 0, w: i * 1.9 })), flamme: 0, bahn: [], da: null, augen: [], schuhe: [[0, -6], [-22, -68]], rot: 0, erklaert: new Set(), t: 0 });
let S = neu(), laedt: Promise<void> | null = null, figur: Blattfigur | null = null, blatt = '', leinwand: HTMLCanvasElement | null = null, paar: HTMLCanvasElement | null = null, art = 0;

const brust = (z: Actor): P2 => z.at(z.size * .55), imBild = (st: Stage): boolean => st.r.impact[2] > 0 && st.r.rest <= 0;
/** Wo ihr Schuh gerade ist, auch mitten im Sprung. */
const schuh = (A: Actor, i = 0): P2 => { const [x, y, m] = S.da ?? [...A.at(0), A.scale] as const, [u, v] = S.schuhe[i]!, c = Math.cos(S.rot), s = Math.sin(S.rot); return [x + (u * c - v * s) * m, y + (u * s + v * c) * m]; };

// ---------- Die Kreise im Parkett ----------
/** Ein Punkt auf einem Kreis am Boden. Nie ganz rund: Er ist aus vielen Runden geschliffen. */
const amKreis = (m: P2, r: number, w: number, n = 0): P2 => { const q = r * (1 + .018 * Math.sin(w * 3 + n * 2.1) + .011 * Math.sin(w * 7 + n)); return [m[0] + q * Math.cos(w), m[1] + q * .50 * Math.sin(w)]; };
const weite = (i: number): number => 88 + 35 * i;
function kreise(st: Stage, A: Actor | undefined): void {
  const dt = Math.min(.05, Math.max(0, st.t - S.t)), t = st.t; S.t = t; if (imBild(st)) return; const tot = !A || !!A.dead, k = S.v / B.taenzerin.max;
  st.world.kreise += ((tot ? 0 : S.v >= B.taenzerin.max ? .55 : 0) + S.flamme * 1.2 - st.world.kreise) * Math.min(1, dt * 5); S.flamme *= Math.exp(-dt * 2.2);
  S.ringe.forEach((R, i) => {
    const soll = !tot && !S.liegt && i < S.v ? 1 : 0; R.an += (soll - R.an) * Math.min(1, dt * (soll ? 5 : 2.2)); R.narbe = Math.max(R.narbe, R.an * .9); if (!S.spitze) R.w -= dt * (1.6 + 5.4 * k) * (st.calm ? .4 : 1) * (1 - i * .05); if (R.narbe < .02) return;
    const n = 34 + 3 * i, r = weite(i), glueht = Math.max(R.an, S.flamme * Math.min(1, R.narbe * 1.4)) * (st.calm ? .7 : 1), still = S.spitze ? .62 + .2 * Math.sin(t * 9 + i) : 1;
    for (let j = 0; j < n; j++) {
      const w = j / n * TAU, a = amKreis(S.mitte, r, w, i), b = amKreis(S.mitte, r, w + TAU / n * 1.06, i), d = .5 + .9 * hash(j * 3.1 + i * 17), nach = (((w - R.w) % TAU) + TAU) % TAU / TAU, h = S.spitze ? .5 : .30 + 1.1 * Math.exp(-nach * 4.2);
      st.r.img.seg(K.LINE, ...a, ...b, 5.2 * d, 3, KOHLE, KOHLE, KOHLE, .82 * R.narbe); if (glueht < .03) continue;
      st.r.img.seg(K.LINE, ...a, ...b, 2.4 * d, 4, ROT[1], ROT[1], ROT[2], klemm(glueht * h * still * 1.3)); st.r.add.seg(K.LINE, ...a, ...b, 2.2 * d, 15, h > 1 ? ROT[0] : ROT[1], ROT[1], ROT[2], .42 * glueht * h * still);
    }
    if (R.an > .3 && !S.spitze && !st.calm) { const p = amKreis(S.mitte, r, R.w, i); st.r.add.glow(...p, 11, ROT[0], .8 * R.an, .6); st.r.add.glow(...p, 40, ROT[1], .35 * R.an, .5); }
  });
  const hell = Math.max(S.flamme * 1.5, .10 + .075 * S.v * (S.spitze ? .8 : 1)) * (tot ? klemm(S.flamme) : S.liegt ? klemm(S.flamme) : 1); if (hell > .02) st.r.lights.push({ x: S.mitte[0], y: S.mitte[1] - 8, r: 380 + 50 * S.v, s: hell, c: [1, .22, .16], h: 24 });
}

// ---------- Die Bänder ----------
/** Ein rotes Band als weicher Streifen durch Punkte, zum Ende hin schmal. */
function band(st: Stage, P: P2[], breite: number, al: number, saat = 1, vorn = true): void {
  if (P.length < 3 || al < .02) return; const n = P.length, Q: [P2, P2][] = P.map((p, i) => { const a = P[Math.max(0, i - 1)]!, b = P[Math.min(n - 1, i + 1)]!, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = i / (n - 1), d = breite * Math.sin(Math.PI * Math.min(1, u * .86 + .10)) ** .7 * (.72 + .28 * Math.sin(u * 9 + saat)); return [[p[0] - dy / l * d, p[1] + dx / l * d], [p[0] + dy / l * d, p[1] - dx / l * d]]; });
  if (vorn) for (let i = 1; i < n; i++) { const u = i / n; st.r.lines.seg(K.LINE, ...P[i - 1]!, ...P[i]!, breite * .8 * Math.sin(Math.PI * Math.min(1, u * .86 + .10)), 3, [.72, .03, .05], [.55, .01, .03], ROT[2], al * .8); }
  st.r.add.band(K.SCHWEIF, Q, [saat, 260, 1], ...ROT, al * .8);
}
/** Bänder, die um einen Ort kreisen: enge Schraube vom Boden herauf. */
function schraube(st: Stage, m: P2, hoch: number, r: number, t: number, al: number, n = 2): void {
  for (let j = 0; j < n; j++) { const P: P2[] = []; for (let i = 0; i <= 22; i++) { const u = i / 22, w = -t + j * TAU / n + u * 4.4; P.push([m[0] + r * (.55 + .6 * u) * Math.cos(w), m[1] - hoch * (.08 + .8 * u) + r * .30 * Math.sin(w)]); } band(st, P, 6.5, al, j * 3 + 1); }
}
/** Bei jeder schnellen Bewegung ziehen die Bänder ihres Schuhs einen langen Bogen durch die Luft. */
function schleppe(st: Stage, A: Actor, zieht: boolean): void {
  const t = st.t; if (zieht && !imBild(st)) { const p = schuh(A), v = S.bahn.at(-1); if (!v || Math.hypot(p[0] - v.p[0], p[1] - v.p[1]) > 9) S.bahn.push({ t, p }); } S.bahn = S.bahn.filter(q => t - q.t < .34); const L = S.bahn; if (L.length < 3 || imBild(st)) return;
  const P: P2[] = []; for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < 4; j++) { const f = (n: 0 | 1): number => { const a = L[Math.max(0, i - 1)]!.p[n], b = L[i]!.p[n], c = L[i + 1]!.p[n], d = L[Math.min(L.length - 1, i + 2)]!.p[n], u = j / 4; return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3); }; P.push([f(0), f(1) + 7 * Math.sin(P.length * .5 - t * 16)]); }
  band(st, P, 9, .95, 2); band(st, P.map(([x, y], i) => [x + 14, y - 26 + 9 * Math.sin(i * .42 + t * 13)]), 5, .6, 5);
}

// ---------- Figur ----------
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, J = jetzt(st, a), da = J?.sicht ?? 1, eigen = eigenesEnde(a), P = TAENZERIN_P, zuckt = a.clip?.n === 't' && t - a.clip.t0 < a.clip.hit + a.clip.back, nah = 1 - S.fehlt / Math.max(1, S.brauch), stoss = Math.exp(-(t - S.stiess) * 3.2);
  const wank = S.spitze ? (.18 + .82 * nah) * Math.sin(t * (2.6 + 2.4 * nah)) + 1.1 * S.seite * stoss * Math.cos((t - S.stiess) * 11) : 0;
  const R = S.liegt ? Math.floor(t * .8) % 3 ? P.sitzt : P.sitzt2 : zuckt ? P.treff2 : S.spitze ? Math.abs(wank) < .26 ? nah > .6 && Math.sin(t * 7) > .7 ? P.wankt3 : P.streckt : wank > 0 ? P.wankt1 : P.wankt2 : taenzerinRuhe(t, S.v, st.calm);
  const b = J?.key ?? `${Math.floor(t * 12)}|${R.b}|${R.sx ?? 1}|${R.rot ?? 0}`; if (b !== blatt) { blatt = b; const M = Math.max(.6, 1.5 * st.r.quality); leinwand = J ? maleSatz(F, J, x, y, 1 / 12, t, M, HB) : F.male(R, x, y, 1 / 12, t, M, HB); st.r.heroPic(FIGUR, leinwand); S.augen = F.augen(); if (F.hat('schuh')) S.schuhe = [F.ort('schuh', [0, -6]), F.ort('schuh2', [-22, -68])]; }
  if (eigen) die = 0; const m = a.scale * (J?.gross ?? 1), rot = (J ? o.rot : o.rot * .3) + (J ? 0 : wank * .055), k = (1 - die) * born * da, matt = S.liegt && !a.dead; S.da = [x, y, m]; S.rot = rot;
  if (wach(st, a)) S.augen.forEach(([u, v]) => { const s = (matt ? .35 : 1) * k; st.r.add.glow(x + u * m, y + v * m, 11, ROT[1], .8 * s, .5); st.r.add.glow(x + u * m, y + v * m, 2.6, ROT[0], 1.3 * s, .7); });
  // Die Schuhe glühen immer, je schneller, desto heller. Auch wenn sie liegt, ziehen sie schon wieder
  const eil = S.v / B.taenzerin.max, zerrt = matt ? .4 + .35 * Math.max(0, Math.sin(t * 5.2)) : .45 + .55 * eil; if (!imBild(st)) [0, 1].forEach(i => { const [u, v] = schuh(a, i); st.r.add.glow(u, v - 4, 34, ROT[1], .62 * zerrt * k, .7); st.r.add.glow(u, v - 4, 11, ROT[0], .34 * zerrt * k, .7); });
  schleppe(st, a, !!J && !a.dead && !S.liegt); if (!J && !S.liegt && !a.dead && !S.spitze && eil > .3 && !imBild(st) && !st.calm) schraube(st, [x, y], a.size * 62 * m, 46 + 34 * eil, t * (5 + 7 * eil), .16 + .44 * eil);
  st.r.lights.push({ x, y: y - 120, r: 400, s: (matt ? .22 : .42) * k, c: [1, .34, .28] });
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y, z: sy, rot: a.dead && !eigen ? 0 : rot, sq: a.dead || J ? o.sq : 1, scale: m, flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .62), wh: o.wh * .3, die, tint: o.tint, rim: [1, .26, .22], left: false, ghost: 0, aura: a.dead ? .8 * nachglut(st, a) : matt ? .42 : .82 + .12 * eil + (st.calm ? 0 : .04 * Math.sin(t * 1.9)), auraM: AURA });
}

/** Nur ihre Schuhe aus dem letzten Bild: Wenn sie zerfallen ist, stehen sie noch da. */
function nurSchuhe(): HTMLCanvasElement | null {
  const q = leinwand; if (!q || !figur) return null; const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = q.width; c.height = q.height; g.drawImage(q, 0, 0); const M = q.width / HB.w, d = g.getImageData(0, 0, c.width, c.height), A = d.data; // Rot der Schuhe, nur dicht um ihre zwei Orte
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const i = (y * c.width + x) * 4; if (!A[i + 3]) continue; const rot = klemm((A[i]! - 1.75 * Math.max(A[i + 1]!, A[i + 2]!)) / 26); let nah = 0; for (const [u, v] of S.schuhe) nah = Math.max(nah, 1 - weich((Math.hypot((x / M - HB.x - u) * .7, y / M - HB.y - v) - 15) / 14)); A[i + 3] = A[i + 3]! * nah * rot; }
  g.putImageData(d, 0, 0); return c;
}

/** Getroffen reißt es sie aus der Achse. Am Ende bricht sie mitten in der Drehung ab und setzt sich hin, endlich. Alle Kreise im Saal glühen noch einmal auf, sie wird zu rotem Staub, der sich ein letztes Mal dreht. Nur die Schuhe bleiben stehen, zucken einmal und verlöschen. */
bewegt('taenzerin', {
  geht: 5.8, augenAus: 1.7,
  treff: () => [{ bis: .16, p: TAENZERIN_P.treff1, sq: 1.02 }, { bis: .36, p: TAENZERIN_P.treff2 }],
  stirbt(st, a) {
    const P = TAENZERIN_P, lag = S.liegt, z0 = a.y, [x, y] = a.at(0); S.spitze = false; S.reigen = 0; zeige(st, a, lag ? [{ bis: .14, p: P.zuckt, zittert: 1.5 }, { bis: 9, p: P.sitzt }] : [{ bis: .26, p: P.treff1 }, { bis: .40, p: P.hinten, wisch: true }, { bis: .56, p: P.taumelt }, { bis: .70, p: P.kippt }, { bis: .80, p: P.faellt, sq: .94 }, { bis: 9, p: P.sitzt }]);
    if (!lag) st.after(.72, () => { st.shake(5); N.staub(st, x - 20, y + 4, { r: 150, al: .5, farbe: STAUB }); });
    st.after(1.3, () => { S.flamme = 1.3; leuchte(st, 'heil', x, y - 50, ROT, { r: 1200, s: 1.1, lang: 2.4 }); paar = nurSchuhe(); if (paar) st.r.heroPic(SCHUHE, paar); });
    zerfaellt(st, a, { stoff: 'licht', pal: [[1, .80, .70], [.95, .08, .08], [.07, .02, .03]], ab: 1.7, dur: 2.1, zieht: [.4, -1], wind: [70, -130], rauch: [.09, .05, .055], hell: 1.2, eigen: .5, n: 800 });
    st.run(3.4, (q, u) => { if (!paar) return; const an = weich(q / .5), aus = 1 - weich((u - .62) / .3), ruck = Math.exp(-(((q - 1.7) / .09) ** 2)) * 5, m = a.scale; st.r.sprites.push({ atlas: 'hero', f: String(SCHUHE), x, y: y - ruck, z: z0 - .02, rot: 0, sq: 1, scale: m, flip: 1, al: an, hi: .7, wh: 0, die: 0, tint: [0, 0, 0, 0], bleibt: true, rim: [1, .2, .16], left: false, ghost: 0, aura: .30 * aus, auraM: AURA }); for (const [e, f] of S.schuhe) st.r.add.glow(x + e * m, y + f * m - 4 - ruck, 34, ROT[1], .6 * an * aus, .6); st.r.lights.push({ x, y: y - 20, r: 260, s: .45 * an * aus, c: [1, .2, .16], h: 20 }); }, 2.4); // TON: Zwei Schuhe klacken einmal auf Holz
  },
});

// ---------- Angriffe ----------
/** Eine Drehung aus gehaltenen Blättern: von `ab` an `n` Viertel, jedes `d` lang, auf dem Weg von `w0` nach `w1`. */
const dreht = (ab: number, n: number, d: number, w0: number, w1: number, z = 0): Satz[] => Array.from({ length: n }, (_, i) => ({ bis: ab + d * (i + 1), p: pirouette((i + 1) / 4), weg: w0 + (w1 - w0) * (i + 1) / n, z, wisch: true }));
/** Die rote Sichel, die ihr Schuh durch die Luft zieht: Mitte, Halbmesser, Winkel von bis. */
function sichel(st: Stage, m: () => P2, r: number, von: number, nach: number, delay: number, k = 1, flach = 1): void {
  st.run(.42, (q, u) => { if (imBild(st)) return; const auf = weich(q / .09), al = 1 - weich((u - .30) / .7), [cx, cy] = m(), P: P2[] = [], Q: [P2, P2][] = []; for (let i = 0; i <= 26; i++) { const v = i / 26, w = von + (nach - von) * auf * v, d = 26 * k * Math.sin(Math.PI * Math.min(1, v * .80 + .06)) * (1 - .55 * u), c = Math.cos(w), s = Math.sin(w) * flach, R = r * (1 + .10 * u); P.push([cx + c * R, cy + s * R]); Q.push([[cx + c * (R - d), cy + s * (R - d)], [cx + c * (R + d * .25), cy + s * (R + d * .25)]]); }
    for (let i = 1; i < P.length; i++) st.r.lines.seg(K.LINE, ...P[i - 1]!, ...P[i]!, 3.2 * k * al * Math.sin(Math.PI * i / P.length), 5, ROT[0], ROT[0], ROT[1], al); st.r.add.band(K.SCHWEIF, Q, [4, 420, 1], ...ROT, 1.7 * al * k); }, delay);
}
/** Ein Kreis, der sich vom Einschlag aus im Boden weitet. */
function reif(st: Stage, m: P2, r: number, delay: number): void { st.run(.55, (_, u) => { if (imBild(st)) return; const R = r * (.25 + .75 * weich(u * 1.6)), al = 1 - weich((u - .25) / .75); for (let i = 0; i < 40; i++) { const w = i / 40 * TAU, a = amKreis(m, R, w), b = amKreis(m, R, w + TAU / 38), d = .5 + hash(i * 5.3); st.r.img.seg(K.LINE, ...a, ...b, 6 * d, 3, KOHLE, KOHLE, KOHLE, .8 * al); st.r.add.seg(K.LINE, ...a, ...b, 3 * d, 18, ROT[0], ROT[1], ROT[2], .8 * al); } }, delay); }
const funkt = (st: Stage, z: Actor, w: [number, number], n = 20): void => { const [x, y] = brust(z); N.funken(st, x, y, n, { pal: ROT, tempo: [200, 950], winkel: w, boden: z.at(0)[1] }); };

/** Tritt: zwei Drehungen auf dich zu, dann steht das Bein waagerecht in der Luft. */
function tritt(st: Stage, A: Actor, z: Actor, hit: number): void {
  const P = TAENZERIN_P, s = hit / .5; zeige(st, A, takte([{ bis: .05, p: P.l1 }, { bis: .10, p: P.l1b, weg: .05 }, ...dreht(.10, 6, .052, .05, .86, .10), { bis: .47, p: P.hebt, weg: .92, wisch: true, gross: 1.05 }, { bis: .50, p: P.tritt, weg: 1, wisch: true, gross: 1.1 }, { bis: .64, p: P.trittaus, weg: 1.03, gross: 1.1 }, { bis: .82, p: P.l2, weg: 1.02, gross: 1.09 }, { bis: .90, p: P.senkt, weg: .96 }, ...dreht(.90, 5, .07, .9, .06), { bis: 1.42, p: P.streckt }], hit), bis(A, z, 2.15, -.04), .02);
  sichel(st, () => { const [x, y] = brust(z); return [x + 150, y + 40]; }, 260, .5, -2.75, hit - .06, 1.1, .8); st.after(hit, () => funkt(st, z, [Math.PI - .6, Math.PI + .5])); const [x, y] = A.at(0); st.after(.1 * s, () => N.staub(st, x, y + 2, { r: 60, al: .4, farbe: STAUB })); // TON: Rauschen von Stoff, dumpfer Tritt
}
/** Spagat: Sie springt hoch über das Feld und mitten durch dich hindurch, die Bänder zeichnen den Bogen nach. */
function spagat(st: Stage, A: Actor, z: Actor, hit: number): void {
  const P = TAENZERIN_P, s = hit / .5; zeige(st, A, takte([{ bis: .12, p: P.kauert, sq: .96 }, { bis: .20, p: P.schwebt, weg: .24, z: 1.5, wisch: true }, { bis: .38, p: P.springt, weg: .62, z: 2.3, gross: 1.06 }, { bis: .50, p: P.spagat, weg: 1, z: .62, wisch: true, gross: 1.14 }, { bis: .70, p: P.spagat, weg: 1.08, z: .30, gross: 1.14 }, { bis: .82, p: P.l2, weg: 1.06, sq: .96, gross: 1.06 }, ...dreht(.80, 6, .07, 1.0, .06, .25), { bis: 1.42, p: P.streckt }], hit), bis(A, z, 1.45, -.05), .02);
  sichel(st, () => { const [x, y] = brust(z); return [x + 120, y - 60]; }, 250, -1.2, 2.5, hit - .05, 1.2); const [zx, zy] = z.at(0), [x, y] = A.at(0); st.after(.13 * s, () => N.staub(st, x, y + 2, { r: 90, al: .5, farbe: STAUB })); st.after(hit, () => { funkt(st, z, [Math.PI - .2, Math.PI + 1.1], 24); N.staub(st, zx + 40, zy + 4, { r: 120, al: .45, farbe: STAUB }); N.splitter(st, zx + 20, zy, zy + 6, 7, { kraft: .7, r: [3, 8] }); }); // TON: Sprung, Landung auf Holz
}
/** Feger: tief am Boden, das Bein zieht einen Kreis und nimmt dir den Stand. */
function feger(st: Stage, A: Actor, z: Actor, hit: number): void {
  const P = TAENZERIN_P; zeige(st, A, takte([...dreht(0, 5, .048, 0, .6), { bis: .34, p: P.kauert, weg: .84, wisch: true }, { bis: .42, p: P.kauert, weg: .90 }, { bis: .50, p: P.fegt, weg: 1, wisch: true, gross: 1.08 }, { bis: .64, p: P.fegtaus, weg: 1.03, gross: 1.08 }, { bis: .82, p: P.l2, weg: 1.02, gross: 1.07 }, { bis: .90, p: P.hebt, weg: .9, wisch: true }, ...dreht(.90, 5, .07, .85, .06), { bis: 1.42, p: P.streckt }], hit), bis(A, z, 2.0, -.05), .02);
  const m: P2 = [z.at(0)[0] + 60, z.at(0)[1]]; reif(st, m, 260, hit - .05); sichel(st, () => [m[0], m[1] - 14], 220, .3, -3.6, hit - .07, 1.0, .42); st.after(hit, () => { N.druck(st, ...m, 300, .55, STAUB); N.splitter(st, m[0] - 40, m[1], m[1] + 6, 10, { kraft: .8, r: [3, 10] }); funkt(st, z, [Math.PI, Math.PI + 1.2], 14); }); // TON: Schuh schleift übers Parkett
}
/** Reigen: Sie ist zu schnell für ein Bild. Bänder und Kreise schließen sich um dich, sie ist überall zugleich und dann schon wieder fort. */
function reigenhieb(st: Stage, A: Actor, z: Actor, hit: number, zweiter: boolean): void {
  const P = TAENZERIN_P, [zx, zy] = z.at(0), W = bis(A, z, 1.7, -.05), /* Erster Tritt: Sie steht hinter dem Opfer und trifft es mit dem gestreckten Bein. */ hinten = (zx - 138 * A.scale - A.at(0)[0]) / 69 / W[0], T: Satz[] = [...dreht(0, 6, .05, zweiter ? .2 : 0, 1.15, .06)]; T.push({ bis: .40, p: P.hinten, weg: 1.55, wisch: true, gross: .96, sicht: .85 }, { bis: .46, p: P.eng, weg: 1.35, wisch: true, sicht: .9 }, { bis: .50, p: zweiter ? P.spagat : P.arabeske, weg: zweiter ? 1 : hinten, z: zweiter ? .5 : 0, wisch: true, gross: 1.12 }, { bis: .70, p: zweiter ? P.spagat : P.arabeske2, weg: zweiter ? 1.02 : hinten, z: zweiter ? .3 : 0, gross: 1.12 }, ...dreht(.70, 6, .06, .95, .05), { bis: 1.2, p: P.streckt }); zeige(st, A, takte(T, hit), W, .02);
  st.run(hit + .34, (q, u) => { if (imBild(st)) return; const an = weich(q / .15) * (1 - weich((u - .7) / .3)); schraube(st, [zx, zy], z.size * 66, 118 - 50 * weich(q / hit), q * 15 + (zweiter ? 2 : 0), .85 * an, 3); st.r.lights.push({ x: zx, y: zy - 60, r: 420, s: .8 * an, c: [1, .22, .16] }); });
  reif(st, [zx, zy], 210, .06); reif(st, [zx, zy], 290, hit - .04); sichel(st, () => brust(z), 230, zweiter ? 2.6 : -.4, zweiter ? -.8 : -3.8, hit - .06, 1.1, .7); st.after(hit, () => funkt(st, z, [0, TAU], 26)); // TON: Wirbel aus Stoff und Schritten, zwei schnelle Tritte
}

export const TAENZERIN_BILD: Chefbild = {
  hit: .5, abschied: 6.0,
  look: { sprite: 'taenzerin', size: 3.3, scale: 1.14, shadow: 74 }, platz: id => id === 'taenzerin' ? [6.9, .1] : undefined, intro: INTRO_TAENZERIN,
  lade: st => laedt ??= (async () => { figur = await new Blattfigur('taenzerin').lade(); st.maler.set('taenzerin', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })(),
  raeume() { if (!laedt) return; laedt = null; figur?.frei(); figur = null; blatt = ''; leinwand = paar = null; },
  aufbau(f) { const st = f.st; S = neu(); S.t = st.t; blatt = ''; paar = null; art = Math.floor(Math.random() * 3); antreten(st, 'taenzerin'); const M = S, A = [...st.actors.values()].find(a => a.sprite === 'taenzerin'); if (A) S.mitte = A.at(0); st.run(1e6, () => { if (M === S) kreise(st, A); }); },
  schlag(f, A, ziel, hit) {
    const st = f.st; let w = 2.8; if (S.reigen > 0) { S.reigen--; reigenhieb(st, A, ziel, hit, S.reigen === 0); w = S.reigen ? 3.0 : -.5; } else { art = (art + 1) % 3; if (art === 0 || st.tempo >= 4 || st.calm) tritt(st, A, ziel, hit); else if (art === 1) { spagat(st, A, ziel, hit); w = 2.4; } else { feger(st, A, ziel, hit); w = 3.3; } }
    st.after(hit, () => { const [x, y] = brust(ziel); bossbild(st, x, y, ROT[1], 'kreise', w); });
  },
  schritt(f, s, A, vor) {
    const st = f.st, P = TAENZERIN_P, sag = (t: string): void => { const [x, y] = A.at(A.size * 1.02); f.ui.pop([x - A.size * .62, y], t, { name: '', icon: '', col: '#ffb3a6' }, false); }, einmal = (k: string, a: string, b: string): void => { if (!S.erklaert.has(k)) { S.erklaert.add(k); f.ui.banner(a, b); } }, [x, y] = A.at(0), v = s.von ?? 0;
    if (s.was === 'dreht') { S.spitze = false; const n = 4 + 2 * Math.min(2, Math.floor(v / 2)); zeige(st, A, [{ bis: .08, p: P.wankt3 }, ...dreht(.08, n, Math.max(.045, .085 - .008 * v), 0, 0, .10), { bis: .08 + n * Math.max(.045, .085 - .008 * v) + .12, p: P.streckt }], [0, 0], .02); // TON: Stoff rauscht, Schuh schleift, mit jedem Tempo höher
      st.after(vor * .5, () => { S.v = v; const i = Math.max(0, v - 1), m = S.mitte; for (let j = 0; j < 7; j++) { const p = amKreis(m, weite(i), j * .9 + v); st.after(.035 * j, () => N.funken(st, ...p, 3, { pal: ROT, tempo: [60, 320], winkel: [.5, 2.6], boden: p[1] + 4 })); } leuchte(st, 'schlag', m[0], m[1] - 30, ROT, { r: 520 + 60 * v, s: .5 + .09 * v }); if (v >= B.taenzerin.max) einmal('voll', 'Zu schnell für ihre eigenen Füße', 'Jetzt tanzt sie durch alle hindurch. Stürzt sie aus diesem Tempo, fällt sie am tiefsten.'); }); }
    if (s.was === 'aufspitze') { S.v = v; S.spitze = true; S.fehlt = S.brauch = Math.max(1, s.wert ?? 1); S.stiess = -9; zeige(st, A, [{ bis: .10, p: P.eng, wisch: true }, { bis: vor + .22, p: P.streckt, sq: 1.02 }], [0, 0], .02); st.after(vor, () => { sag(S.fehlt === 1 ? 'Ein Glied' : `${S.fehlt} Glieder`); leuchte(st, 'heil', x, y - 20, ROT, { r: 420, s: .5 }); einmal('spitze', 'Sie steht auf der Spitze', 'Jetzt bringt jedes Kettenglied sie zum Wanken.'); }); } // TON: Schuhspitze setzt hart auf, ein Balken knarrt
    if (s.was === 'strauchelt') st.after(vor, () => { S.fehlt = s.wert ?? 1; S.brauch = Math.max(1, s.tuer ?? S.brauch); S.stiess = st.t; S.seite = -S.seite; sag(`Noch ${S.fehlt}`); const [u, w] = schuh(A); N.funken(st, u, w, 7, { pal: ROT, tempo: [80, 380], winkel: [.4, 2.7], boden: w + 3 }); }); // TON: Schuh kratzt, sie fängt sich
    if (s.was === 'gestuerzt') { const war = s.wert ?? 0; zeige(st, A, [{ bis: Math.max(.08, vor - .02), p: P.wankt2, zittert: 1.5 }, { bis: vor + .12, p: P.kippt, zittert: 2, sq: 1.03 }, { bis: vor + .24, p: P.hinten, wisch: true }, { bis: vor + .36, p: P.kippt, z: .10, wisch: true }, { bis: vor + .50, p: P.faellt, sq: .92 }, { bis: vor + .7, p: P.sitzt }], [0, 0], .02); // TON: Knacken, Sturz auf Parkett, Glut zischt aus
      st.after(vor, () => { S.spitze = false; S.flamme = .6 + .16 * war; st.halt(.05); const [u, w] = brust(A); N.funken(st, u, w, 22 + 5 * war, { pal: ROT, tempo: [200, 1000], boden: y }); }); st.after(vor + .34, () => { S.liegt = true; S.v = 0; A.clip = null; A.benommen = st.t + B.taenzerin.liegt * WAIT; st.shake(5 + 1.6 * war); N.druck(st, x - 20, y, 300 + 70 * war, .5 + .12 * war, STAUB); N.splitter(st, x - 20, y, y + 6, 8 + 3 * war, { kraft: .7 + .1 * war, r: [3, 11] }); leuchte(st, 'feuer', x, y - 30, ROT, { r: 700 + 110 * war, s: .9 + .14 * war, lang: 1.4 }); for (let i = 0; i < Math.max(1, war); i++) { const p = amKreis(S.mitte, weite(i), i * 2.4); N.rauch(st, ...p, { r: 60, n: 2, al: .3, farbe: [.10, .07, .07], steig: 50, dur: 1.5, sanft: true }); } f.ui.banner('Gestürzt', war >= 4 ? 'So schnell wie sie war, so schwer ist sie gefallen.' : 'Sie ist schutzlos, bis die Schuhe sie wieder hochreißen.'); }); }
    if (s.was === 'hochgerissen') { A.benommen = 0; zeige(st, A, [{ bis: vor * .5, p: P.zuckt, zittert: 2 }, { bis: vor * .8, p: P.faellt, zittert: 2 }, { bis: vor + .06, p: P.schwebt, z: .9, wisch: true, gross: 1.05 }, { bis: vor + .22, p: P.streckt, z: 1.0, gross: 1.05 }, ...dreht(vor + .22, 6, .06, 0, 0, .5), { bis: vor + .76, p: P.tobt, wisch: true }, { bis: vor + 1.2, p: P.tobt2 }], [0, 0], .02); // TON: Schuhe zerren, Bänder schnalzen
      st.after(vor * .8, () => { S.liegt = false; S.v = v; leuchte(st, 'schlag', x, y - 60, ROT, { r: 760, s: 1.1 }); st.run(.6, (q, u) => { if (!imBild(st)) schraube(st, [x, y], 250, 84, q * 14, .8 * (1 - u), 3); }); N.glut(st, x, y, 18, { pal: ROT, weit: 90 }); einmal('hoch', 'Die Schuhe reißen sie hoch', 'Sie will nicht mehr. Die Schuhe schon.'); }); }
    if (s.was === 'wirbeltanz') { S.reigen = 2; zeige(st, A, dreht(0, 8, .05, 0, 0, .15), [0, 0], .02); st.after(vor * .5, () => { S.flamme = Math.max(S.flamme, .5); leuchte(st, 'schlag', x, y - 40, ROT, { r: 700, s: .8 }); }); } // TON: Drehen schwillt an
  },
};
