/** Väterchen Frost im Kampf. Seine Laterne friert Karten ein: Sie hängen in Eisplatten über dem Platz. Was sie getan hätten, erstarrt mitten in der Luft als Zapfen, in dem die Farbe der Karte weiterglüht. Er bricht sich Zapfen ab und wirft damit, und taust du das Eis, stürzen alle auf ihn.
 *  Wie viel Eis noch zu tauen ist, zeigt der Boden: Von seinen Füßen wächst eine Eisfront auf dich zu und weicht mit jeder Kette.
 *  Das Eis ist echt (`tools/art/quellen/eis.py`), die Figur gezeichnet (Posen des Auftraggebers, `FROST_P` in `bossposen.ts`). */
import type { CardId } from '../../core/data.ts';
import { B, CARDS } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { toeneLaden } from '../audio.ts';
import { Blattfigur } from '../bossblatt.ts';
import { FROST_P, mitRuhe } from '../bossposen.ts';
import { ding, ladeDinge, legeDinge } from '../dinge.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import { COL } from '../icons.ts';
import { INTRO_FROST } from '../intro_frost.ts';
import * as N from '../natur.ts';
import { antreten, bewegt, bis, eigenesEnde, jetzt, maleSatz, nachglut, takte, wach, zeige } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { leuchte } from '../schein.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { w2s } from '../stage.ts';
import { zerfaellt } from '../zerfall.ts';
import type { Chefbild } from './art.ts';
import { ton } from './ton.ts';
import { karte, karten } from './zahnfee.ts';

type P2 = [number, number];
const ek = (uid: number): string => 'e' + uid;
const EIS: Pal = [[.94, .99, 1], [.34, .74, 1], [.05, .18, .42]], SPLITTER: readonly [V3, V3] = [[.24, .42, .56], [.86, .96, 1]], ATEM: V3 = [.56, .70, .84];
/** Eisblau, heller als Blaubart und ohne dessen Tiefe. */ const AURA = [.10, 0, .10, 0, .10, .42, 0, 0, .95];
/** Bildplätze: Figur, danach das Eis (150 bis 159 über `dinge.ts`), zwei Karten. */ const FIGUR = HB.n + 2, KARTE = HB.n + 4;
/** Formen auf `p_frost_eis`: 0 bis 3 Zapfen, 4 und 5 Brocken, 6 die Platte um eine Karte, 7 bis 9 Kristallnester vom niedrigen zum hohen. */ const PLATTE = 6, BROCKEN = 5, NEST = 7;
const klemm = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), weich = (x: number): number => { x = klemm(x); return x * x * (3 - 2 * x); }, hash = (n: number): number => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const farbe = (k: CardId): V3 => { const h = COL[CARDS[k].farbe]; return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as unknown as V3; };
/** Drückt sich sachte aus der Form, federt nach. */ const feder = (q: number, d: number): number => { const u = klemm(q / d); return u >= 1 ? 1 : 1 - Math.pow(1 - u, 3) * Math.cos(u * 5); };

interface Zapfen { k: CardId; form: number; da: number; platz: number; x: number; y: number }
interface Platte { k: CardId; platz: number; da: number }
interface Stand { platten: Platte[]; zapfen: Zapfen[]; eis: number; ganz: number; zeigt: number; hand: { z: Zapfen; t: number } | null; erklaert: boolean; lampe: P2; fuss: P2 | null; augen: P2[]; lodert: number }
const neu = (): Stand => ({ platten: [], zapfen: [], eis: 0, ganz: 1, zeigt: 0, hand: null, erklaert: false, lampe: [-20, -110], fuss: null, augen: [], lodert: -9 });
let S = neu(), laedt: Promise<void> | null = null, figur: Blattfigur | null = null, blatt = '';

// ---------- Was in der Luft hängt ----------
/** Orte der Zapfen: ein flacher Bogen zwischen den beiden Seiten. */ const haken = (i: number): P2 => [690 + 92 * i, 262 - 30 * Math.sin(Math.PI * (i + .5) / 7) + 26 * (i % 2)];
const plattenort = (i: number): P2 => [300 + 156 * i, 232 + 20 * i];
/** Ein Zapfen mit der Farbe seiner Karte im Inneren. `rot`: 0 heißt Spitze nach unten. */
function zapfen(st: Stage, z: Pick<Zapfen, 'k' | 'form'>, x: number, y: number, hoch: number, rot: number, al = 1, glut = 1, tiefe = 1.05e4): void {
  const f = farbe(z.k), s = Math.sin(rot), c = Math.cos(rot), q = hoch / 170; ding(st, 'eis', z.form, x, y, hoch, 0, { rot, z: tiefe, al, hell: 1.15 });
  for (const [d, r, k] of [[-34, 26, .55], [-6, 22, .5], [22, 15, .4]] as const) st.r.add.glow(x - s * d * q, y + c * d * q, r * q, f, k * glut * al, 1.25);
  st.r.add.glow(x + s * 20 * q, y - c * 20 * q, 7 * q, [1, 1, 1], .5 * glut * al); st.r.lights.push({ x, y: y + 30, r: 250, s: .30 * glut * al, c: f });
}
const PLATTENHOEHE = 196;
function platte(st: Stage, p: Platte, i: number): void {
  const q = st.t - p.da, k = feder(q - .28, .3), auf = klemm(q / .3), [zx, zy] = plattenort(i), [hx, hy] = st.hero.at(2), u = weich(auf), x = hx + (zx - hx) * u, y = hy + (zy - hy) * u - 60 * Math.sin(Math.PI * u) + (st.calm ? 0 : 3 * Math.sin(st.t * .9 + i * 2)), rot = (i ? .05 : -.06) + (1 - u) * .8, m = 1.06 * (.45 + .55 * u), o = 58.5 * m, rest = klemm(S.zeigt / Math.max(1, S.ganz));
  st.r.sprites.push({ atlas: 'hero', f: String(KARTE + p.platz), x: x + Math.sin(rot) * o, y: y - Math.cos(rot) * o, z: 1.04e4, rot, sq: 1, scale: m, flip: 1, al: klemm(q / .08), hi: .95 - .45 * k * rest, wh: 0, die: 0, tint: [.30, .58, .82, .46 * k * (.3 + .7 * rest)], rim: [0, 0, 0], left: false, ghost: 0 });
  if (k <= 0) return; ding(st, 'eis', BROCKEN, x, y, PLATTENHOEHE * 1.05, 0, { rot: rot + .1, z: 1.045e4, al: .40 * k * (.25 + .75 * rest), hell: .8 }); ding(st, 'eis', PLATTE, x, y, PLATTENHOEHE * (.7 + .3 * k), 0, { rot, z: 1.05e4, al: klemm(k * 1.4) * (.45 + .55 * rest), hell: .85 }); st.r.add.glow(x, y, 120, EIS[1], .10 * k); st.r.lights.push({ x, y: y + 40, r: 280, s: .22 * k, c: EIS[1] });
  // Je weniger Eis bleibt, desto mehr tropft es
  if (rest < .95) for (let j = 0; j < 4; j++) { const v = (st.t * (.7 + .2 * j) + hash(j + i * 9)) % 1; if (hash(j * 3 + i) < rest) continue; st.r.add.glow(x - 52 + 34 * j, y + 88 + 210 * v * v, 3, [.80, .94, 1], .9 * (1 - v)); }
}
/** Kristalle der Eisfront: feste Orte auf dem Platz, `d` ist ihr Abstand zu ihm auf dem Weg zu dir. */
const FRONT = Array.from({ length: 15 }, (_, i) => { const d = .5 + 9.2 * hash(i * 1.7), y = -2.9 + 5.2 * hash(i * 3.1); return { x: 7.8 - d + .5 * (hash(i) - .5), y, d: d + .18 * y * y * .5, h: 62 + 74 * hash(i * 5.3) ** 2, w: (hash(i * 7.9) - .5) * .7, f: i % 4, s: hash(i * 2.3) }; });
/** Ein Nest aus Eiskristallen, das aus dem Schnee wächst. `x`, `y` ist sein Fuß, `k` wie weit es heraus ist. */
function kristall(st: Stage, art: number, x: number, y: number, hoch: number, rot: number, k: number, al = 1, tiefe = y): void { const h = hoch * k; ding(st, 'eis', NEST + art, x + Math.sin(rot) * h * .5, y - Math.cos(rot) * h * .5, h, 0, { rot, z: tiefe, al, hell: 1 }); }
function eisfront(st: Stage, A: Actor): void {
  const da = S.platten.length && !A.dead ? .16 + .84 * klemm(S.zeigt / Math.max(1, S.ganz)) : 0, weit = 9.6 * da;
  for (const c of FRONT) { const k = weich((weit - c.d) / .9); if (k < .02) continue; const [x, y] = w2s(c.x, c.y), h = c.h * (.3 + .7 * k) * (c.d > weit - 1.6 ? 1.35 : 1); const al = klemm(k * 1.5);
kristall(st, c.f % 3 ? 0 : 1, x, y + 5, h * 1.75, c.w * .25, k, al); st.r.add.glow(x, y - h * .25, h * .5, EIS[1], .10 * k); const b = Math.max(0, Math.sin(st.t * 1.1 + c.s * 40)) ** 24; if (b > .05) st.r.add.glow(x, y - h * .6, 7, EIS[0], .8 * b * k); }
  if (weit > 1) { const [x, y] = w2s(7.8 - weit, -.3); st.r.lights.push({ x, y, r: 330, s: .20, c: EIS[1], h: 10 }); }
}
function haengt(st: Stage, A: Actor): void {
  let vor = st.t; st.run(1e9, () => {
    const dt = klemm(st.t - vor, 0, .1); vor = st.t; S.zeigt += (S.eis - S.zeigt) * Math.min(1, dt * 5); eisfront(st, A); S.platten.forEach((p, i) => platte(st, p, i));
    for (const z of S.zapfen) { const q = st.t - z.da; if (q < 0) continue; const k = feder(q, .26), [x, y] = haken(z.platz); z.x += (x - z.x) * Math.min(1, dt * 7); z.y += (y - z.y) * Math.min(1, dt * 7); zapfen(st, z, z.x, z.y + (st.calm ? 0 : 4 * Math.sin(st.t * 1.1 + z.platz * 1.7)), 196 * k, st.calm ? 0 : .05 * Math.sin(st.t * .8 + z.platz), 1, .75 + .25 * Math.sin(st.t * 2.2 + z.platz) + 1.4 * Math.exp(-q * 5)); }
    if (S.hand) { const h = S.hand, q = st.t - h.t, u = weich(q / .34), [lx, ly] = greif(A), x = h.z.x + (lx - h.z.x) * u, y = h.z.y + (ly - h.z.y) * u - 40 * Math.sin(Math.PI * u); zapfen(st, h.z, x, y, 196, 1.35 * u, 1, 1.2); }
  });
}
/** Hält er einen Zapfen, schwebt er über seiner ausgestreckten Hand. */ const greif = (A: Actor): P2 => { const [x, y] = A.at(0); return [x - 132 * A.scale, y - 214 * A.scale]; };
/** Die Flamme der Laterne, auch wenn er sich gerade bewegt. */ const laterne = (A: Actor): P2 => { const [x, y] = S.fuss ?? A.at(0); return [x + S.lampe[0] * A.scale, y + S.lampe[1] * A.scale]; };

// ---------- Effekte ----------
/** Eis zerspringt: Splitter, Eisstaub, ein kaltes Licht. */
function springt(st: Stage, x: number, y: number, boden: number, k = 1, c: V3 = EIS[1]): void {
  N.splitter(st, x, y, boden, Math.round(16 * k), { stoff: 'glas', farbe: SPLITTER, kraft: .8 * k, r: [4, 15], k }); N.staub(st, x, y + 20, { r: 120 * k, al: .5, farbe: [.72, .82, .92], dur: 1.2 }); N.funken(st, x, y, Math.round(18 * k), { pal: [[1, 1, 1], c, [c[0] * .3, c[1] * .3, c[2] * .3]], tempo: [90, 620], boden, leben: [.3, .9] });
}
/** Kalter Atem: Reif rollt am Boden nach außen. */
const reif = (st: Stage, x: number, y: number, r = 170, dir = 0): void => { for (let i = 0; i < 3; i++) N.rauch(st, x + dir * 60 * i, y - 8, { r: r * (.6 + .2 * i), weit: r, n: 3, al: .34, dur: 1.5, steig: 8, zieht: dir * (120 + 60 * i), farbe: ATEM, sanft: true, delay: .05 * i }); };
/** Die Flamme der Laterne schlägt hoch. */
const lodern = (st: Stage, A: Actor, vor: number): void => { S.lodert = st.t + vor; st.run(vor + .5, q => { const [x, y] = laterne(A), k = q < vor ? weich(q / vor) : 1 - weich((q - vor) / .5); st.r.add.glow(x, y, 150, EIS[1], .6 * k); st.r.add.glow(x, y, 40, EIS[0], .9 * k); st.r.lights.push({ x, y, r: 760, s: 1.3 * k, c: EIS[1] }); }); };

/** Angriff 1: Er stößt den Stab auf, und eine Spur aus Eisspitzen bricht auf das Opfer zu aus dem Boden, bis sie es von unten trifft. */
function spitzen(st: Stage, A: Actor, z: Actor, hit: number): void {
  ton(st, 'frost.spitzen', hit);
  const s = hit / .5, los = .20 * s, [ax, ay] = A.at(0), a: P2 = [ax - 14, ay + 6], e = z.at(0), n = 11, L: { p: P2; t: number; h: number; w: number; f: number }[] = [];
  zeige(st, A, takte([{ bis: .05, p: FROST_P.holt }, { bis: .15, p: FROST_P.hebt, z: .10, gross: 1.02 }, { bis: .20, p: FROST_P.stoesst, z: 0, wisch: true, gross: 1.04 }, { bis: .34, p: FROST_P.stoesst, sq: .95, zittert: .7, gross: 1.04 }, { bis: .62, p: FROST_P.greift, gross: 1.04 }, { bis: 1.0, p: FROST_P.l2, gross: 1.04 }], hit));
  for (let i = 0; i < n; i++) { const u = (i + 1) / n, t = los + (hit - los) * u ** 1.35; for (const d of i === n - 1 ? [-1, 0, 1] : [i % 2 ? .5 : -.5]) L.push({ p: [a[0] + (e[0] - a[0]) * u + d * 46, a[1] + (e[1] - a[1]) * u + (i === n - 1 ? 8 * Math.abs(d) : 16 * d)], t, h: i === n - 1 ? (d ? 190 : 270) : 90 + 80 * u + 50 * hash(i * 3), w: i === n - 1 ? d * .32 : (hash(i * 9) - .5) * .5 - .18, f: i === n - 1 ? (d ? 1 : 2) : i < 4 ? 0 : 1 }); }
  st.run(hit + 1.0, q => { for (const c of L) { const k = q - c.t; if (k < 0) continue; const auf = feder(k, .12), ab = weich((k - .42 - .2 * hash(c.t * 91)) / .3), h = c.h * auf * (1 - .35 * ab); if (ab >= 1) continue; kristall(st, c.f, c.p[0], c.p[1] + 6, h, c.w, 1, 1 - ab, c.p[1] + 2); } const k = klemm((q - los) / (hit - los)), x = a[0] + (e[0] - a[0]) * k ** .74, y = a[1] + (e[1] - a[1]) * k ** .74; if (q > los && q < hit) st.r.lights.push({ x, y: y - 30, r: 420, s: .9, c: EIS[1], h: 20 }); });
  st.after(los, () => { reif(st, a[0], a[1], 130, -1); leuchte(st, 'schild', a[0], a[1] - 40, EIS, { r: 520, s: 1.0, lang: .5 }); N.splitter(st, a[0], a[1] - 6, a[1], 8, { kraft: .5 }); });
  L.forEach((c, i) => { if (i % 2 === 0) st.after(c.t, () => N.splitter(st, c.p[0], c.p[1] - 4, c.p[1], 4, { kraft: .55, r: [3, 9] })); });
  st.after(hit, () => { springt(st, e[0], e[1] - 70, e[1], 1.1); st.shake(8); });
}
/** Angriff 2: Er geht auf das Opfer zu und hält ihm die Laterne vor. Der Atem rollt über das Opfer, es steht einen Herzschlag lang in einem Eisblock, dann springt der Block. */
function hauch(st: Stage, A: Actor, z: Actor, hit: number): void {
  const s = hit / .5, los = .12 * s, zu = .34 * s; zeige(st, A, takte([{ bis: .06, p: FROST_P.l1, weg: .18 }, { bis: .11, p: FROST_P.l1b, weg: .42 }, { bis: .16, p: FROST_P.leuchtet2, weg: 1, wisch: true, gross: 1.05 }, { bis: .82, p: FROST_P.leuchtet, weg: 1, gross: 1.08 }, { bis: .98, p: FROST_P.l2, weg: .96, gross: 1.07 }, { bis: 1.10, p: FROST_P.l1, weg: .4, gross: 1.03 }, { bis: 1.2, p: FROST_P.neigt, weg: 0 }], hit), bis(A, z, 4.4)); lodern(st, A, los);
  st.after(los, () => { const [x, y] = laterne(A), e = z.at(z.size * .5); for (let i = 0; i < 9; i++) { const u = i / 8, t = u * (zu - los); N.rauch(st, x + (e[0] - x) * u, y + (e[1] - y) * u, { r: 46 + 84 * u, weit: 30 + 40 * u, n: 2, al: .5, dur: .9, steig: 0, zieht: -150, farbe: ATEM, sanft: true, delay: t }); } st.stream([x, y], () => z.at(z.size * .5), EIS, 26, zu - los); });
  const h0 = Math.max(150, z.at(0)[1] - z.at(z.size * z.scale)[1]);
  st.run(hit - zu * .8, (_, p) => { const [x, y] = z.at(0), k = feder(p * .2, .13), m = h0 * 1.55; ding(st, 'eis', BROCKEN, x, y - h0 * .52, m * k, 0, { z: y + 3, al: .72 * k, hell: .75 }); for (const [dx, w, f, q] of [[-50, -.12, 1, 1.0], [46, .14, 1, 1.1], [4, 0, 0, 1.0]] as const) kristall(st, f, x + dx * h0 / 170, y + 8, h0 * 1.15 * q, w, k, .95 * klemm(k), y + 5); st.r.lights.push({ x, y: y - 90, r: 420, s: .9 * k, c: EIS[1] }); }, zu * .8);
  st.mod(z, hit - zu * .8 + .3, (_, q, o) => { const d = hit - zu * .8, k = q < d ? klemm(q / .06) : 1 - klemm((q - d) / .3); o.tint = [.42, .70, .92, Math.max(o.tint[3], .55 * k)]; }, zu * .8);
  st.after(hit, () => { const [x, y] = z.at(z.size * .5), b = z.at(0)[1]; springt(st, x, y, b, 1.5); springt(st, x, y - 60, b, .8); reif(st, x, b, 150); st.shake(9); });
}
/** Angriff 3, mit deinem eigenen Treffer: Mit der Laterne schlägt er den abgebrochenen Zapfen los, und im Opfer platzt die Farbe der Karte heraus. */
function wurf(st: Stage, A: Actor, z: Actor, hit: number): void {
  const h = S.hand!; S.hand = null; const c = farbe(h.z.k), s = hit / .5, los = .20 * s, a = greif(A); zeige(st, A, takte([{ bis: .10, p: FROST_P.greift }, { bis: .17, p: FROST_P.holtweit }, { bis: .23, p: FROST_P.wirft, wisch: true, gross: 1.05 }, { bis: .58, p: FROST_P.wirft, gross: 1.08 }, { bis: .92, p: FROST_P.l2, gross: 1.07 }, { bis: 1.05, p: FROST_P.holt }], hit));
  st.run(hit, q => { const e = z.at(z.size * .5), u = klemm((q - los) / (hit - los)) ** 1.5, x = a[0] + 34 * weich(q / los) * (1 - u) + (e[0] - a[0]) * u, y = a[1] + (e[1] - a[1]) * u, w = Math.atan2(e[1] - a[1], e[0] - a[0]) - Math.PI / 2; zapfen(st, h.z, x, y, 190, q < los ? 1.35 + (w - 1.35) * weich(q / los) : w, 1, 1.5); if (u > 0) for (let i = 1; i < 6; i++) { const v = Math.max(0, u - .05 * i); st.r.add.glow(a[0] + (e[0] - a[0]) * v, a[1] + (e[1] - a[1]) * v, 30 - 4 * i, i % 2 ? c : EIS[1], .5 - .08 * i); } st.r.lights.push({ x, y, r: 460, s: 1.1, c }); });
  st.after(los, () => { const [x, y] = laterne(A); N.splitter(st, x, y, A.at(0)[1], 9, { stoff: 'glas', farbe: SPLITTER, kraft: .7, r: [3, 9] }); leuchte(st, 'schild', x, y, EIS, { r: 480, s: 1, lang: .4 }); });
  st.after(hit, () => { const [x, y] = z.at(z.size * .5), b = z.at(0)[1]; springt(st, x, y, b, 1.3, c); leuchte(st, 'schlag', x, y, [[1, 1, 1], c, [c[0] * .3, c[1] * .3, c[2] * .3]], { r: 820, s: 1.7, h: 80 }); st.shake(10); });
}

// ---------- Figur ----------
bewegt('frost', {
  geht: 3.4, augenAus: 2.2,
  treff: () => [{ bis: .13, p: FROST_P.treff1, sq: 1.03, zittert: .6 }, { bis: .32, p: FROST_P.treff2 }],
  /** Die Flamme seiner Laterne flackert und geht aus. Ohne sie ist er nur Schnee, und der Wind nimmt ihn mit. */
  stirbt(st, a) {
    ton(st, 'frost.ende');
    zeige(st, a, [{ bis: .2, p: FROST_P.treff1, zittert: 1.2 }, { bis: .42, p: FROST_P.treff2, rot: .02 }, { bis: 1.2, p: FROST_P.matt }, { bis: 9, p: FROST_P.sinkt }]); S.platten = []; S.eis = 0; for (const z of S.zapfen) springt(st, z.x, z.y, a.at(0)[1], .5, farbe(z.k)); S.zapfen = []; S.hand = null;
    st.run(1.5, (_, p) => { const [x, y] = laterne(a), k = (1 - p) * (.6 + .4 * Math.sin(st.t * 31) * Math.sin(st.t * 17)); st.r.add.glow(x, y, 90, EIS[1], .8 * k); st.r.add.glow(x, y, 26, EIS[0], k); st.r.lights.push({ x, y, r: 620, s: .9 * k, c: EIS[1] }); });
    zerfaellt(st, a, { stoff: 'sand', pal: [[1, 1, 1], [.70, .88, 1], [.20, .34, .50]], ab: 1.5, dur: 2.2, zieht: [.4, -.92], wind: [-230, -30], schwer: 40, rauch: ATEM, hell: 1.3, eigen: .12, n: 1150 });
  },
});
/** Er rührt sich kaum. Ab und zu hebt er den Kopf, als hörte er etwas unter dem Schnee. */
const ruhe = (t: number, calm: boolean) => { const u = t % 14; return calm ? FROST_P.steht : mitRuhe(t, FROST_P, u < 5.6 ? FROST_P.steht : u < 7.6 ? FROST_P.horcht : u < 9 ? FROST_P.neigt : FROST_P.lauert); };
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, matt = t < a.benommen || !!a.dead, J = jetzt(st, a), da = J?.sicht ?? 1, eigen = eigenesEnde(a), b = J?.key ?? String(Math.floor(t * 12) * 2 + (matt ? 1 : 0));
  if (b !== blatt) { blatt = b; const Q = Math.max(.6, 1.5 * st.r.quality); st.r.heroPic(FIGUR, J ? maleSatz(F, J, x, y, 1 / 12, t, Q, HB) : F.male(matt ? FROST_P.matt : S.hand ? FROST_P.haelt : ruhe(t, st.calm), x, y, 1 / 12, t, Q, HB)); S.augen = F.augen(); S.lampe = F.ort('lampe', [-20, -110]); }
  S.fuss = [x, y];
  if (eigen) die = 0; const m = a.scale * (J?.gross ?? 1), k = (1 - die) * born * da, fl = st.calm ? 1 : .90 + .06 * Math.sin(t * 7.3) + .04 * Math.sin(t * 17.1), brennt = a.dead ? 0 : matt ? .25 : 1;
  if (wach(st, a)) for (const [u, v] of S.augen) { st.r.add.glow(x + u * m, y + v * m, 8, EIS[1], (matt ? .2 : .42) * k, .5); st.r.add.glow(x + u * m, y + v * m, 2.2, [.86, .97, 1], (matt ? .4 : .9) * k, .7); }
  // Seine Laterne: Die Flamme steht still, nur ihr Licht atmet. Darunter sinkt kalter Atem
  const [lx, ly] = [x + S.lampe[0] * m, y + S.lampe[1] * m]; st.r.add.glow(lx, ly, 74 * m, EIS[1], .42 * k * fl * brennt); st.r.add.glow(lx, ly, 17 * m, EIS[0], .75 * k * fl * brennt); st.r.lights.push({ x: lx, y: ly, r: 440, s: .55 * k * fl * brennt, c: EIS[1] });
  if (!st.calm && brennt) for (let i = 0; i < 7; i++) { const u = (t * .32 + i / 7) % 1; st.r.add.glow(lx + 16 * Math.sin(i * 2.4 + t * .6) * (1 + u), ly + (18 + 74 * u) * m, 2 + 2 * hash(i), [.76, .91, 1], .5 * Math.sin(Math.PI * u) * k); }
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y, z: sy, rot: a.dead && !eigen ? 0 : J ? o.rot : o.rot * .3, sq: a.dead || J ? o.sq : 1, scale: m, flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .62), wh: o.wh * .3, die, tint: o.tint, rim: [.34, .70, 1], left: false, ghost: 0, aura: a.dead ? .8 * nachglut(st, a) : matt ? .46 : .82 + (st.calm ? 0 : .04 * Math.sin(t * 1.7)), auraM: AURA });
}

let art = 0;
export const FROST_BILD: Chefbild = {
  hit: .5, abschied: 4.6,
  look: { sprite: 'frost', size: 4.2, scale: 1.24, shadow: 96 }, platz: id => id === 'frost' ? [8.4, .2] : undefined, intro: INTRO_FROST,
  lade: st => laedt ??= (async () => { toeneLaden('frost'); const [f] = await Promise.all([new Blattfigur('frost').lade(), ladeDinge('eis')]); figur = f; st.maler.set('frost', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })(),
  raeume() { if (!laedt) return; laedt = null; figur?.frei(); figur = null; blatt = ''; },
  aufbau(f) { toeneLaden('frost'); const st = f.st, A = [...st.actors.values()].find(a => a.sprite === 'frost'); S = neu(); blatt = ''; art = Math.random() < .5 ? 1 : 0; legeDinge(st, 'eis'); antreten(st, 'frost'); st.after(.35, () => ton(st, 'frost.stab')); for (const c of f.c.cards) void karte(c); if (A) haengt(st, A); },
  schlag(f, A, ziel, hit) {
    const st = f.st; if (S.hand) wurf(st, A, ziel, hit); else { art = 1 - art; if (art && st.tempo < 4 && !st.calm) hauch(st, A, ziel, hit); else spitzen(st, A, ziel, hit); }
    st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .55); bossbild(st, x, y, EIS[1], 'eis', -1.57); });
  },
  toene: { einfrieren: 'frost.friert', erstarrt: 'frost.funke', eissturz: 'frost.sturz' },
  schritt(f, s, A, vor) {
    const st = f.st, t = st.t; S.ganz = Math.max(1, s.von ?? S.ganz);
    if (s.was === 'einfrieren') {
      const k = s.eis?.at(-1); if (!k) return; A.benommen = 0; lodern(st, A, vor * .7); zeige(st, A, [{ bis: vor * .22, p: FROST_P.neigt }, { bis: vor * .62, p: FROST_P.holt }, { bis: vor * .62 + .07, p: FROST_P.leuchtet2, wisch: true, gross: 1.03 }, { bis: vor + .55, p: FROST_P.leuchtet, gross: 1.05 }]);
      st.after(vor * .7, () => { const [x, y] = laterne(A); st.stream([x, y], () => st.hero.at(1.6), EIS, 34, vor * .3); });
      st.after(vor, () => { const platz = [0, 1].find(i => !S.platten.some(p => p.platz === i)) ?? 0; S.eis = s.wert ?? 0; const c = karten.get(k); if (c) st.r.heroPic(KARTE + platz, c); S.platten = [...S.platten, { k, platz, da: st.t }]; const [x, y] = st.hero.at(1.6), b = st.hero.at(0)[1]; springt(st, x, y, b, .6); reif(st, x, b, 150); leuchte(st, 'schild', x, y, EIS, { r: 820, s: 1.3 });
        f.ui.banner(`Eingefroren: ${CARDS[k].name}`, S.erklaert ? 'Jede Kette taut das Eis.' : 'Was sie auslösen würde, erstarrt in der Luft. Lange Ketten tauen das Eis.'); S.erklaert = true; });
    }
    if (s.was === 'erstarrt') {
      const k = s.karten?.at(-1); if (!k) return; const frei = [3, 2, 4, 1, 5, 0, 6].find(i => !S.zapfen.some(z => z.platz === i)) ?? 0, i = S.platten.findIndex(p => p.k === k), [x, y] = plattenort(Math.max(0, i)), c = farbe(k); st.stream([x, y], () => haken(frei), [[1, 1, 1], c, [c[0] * .3, c[1] * .3, c[2] * .3]], 14, vor);
      S.zapfen.push({ k, form: frei % 4, da: t + vor, platz: frei, x: haken(frei)[0], y: haken(frei)[1] }); st.after(vor, () => { const p = haken(frei); st.r.lights.push({ x: p[0], y: p[1], r: 500, s: 1.2, c }); N.funken(st, p[0], p[1], 12, { pal: [[1, 1, 1], c, EIS[2]], tempo: [60, 340], boden: 700, leben: [.2, .6] }); N.rauch(st, p[0], p[1] + 10, { r: 50, weit: 24, n: 2, al: .4, dur: .9, steig: -20, farbe: ATEM, sanft: true }); });
    }
    if (s.was === 'tauen') st.after(vor, () => { S.eis = s.wert ?? 0; S.platten.forEach((_, i) => { const [x, y] = plattenort(i); N.splitter(st, x, y + 70, 700, 3, { stoff: 'glas', farbe: SPLITTER, kraft: .35, r: [2, 7] }); if (!i) f.ui.pop([x, y - 96], `noch ${s.wert}`, { name: '', icon: '', col: '#bfe8ff' }, false); }); });
    if (s.was === 'zapfenhieb') { const i = Math.max(0, S.zapfen.findIndex(z => z.k === s.beute)), z = S.zapfen.splice(i, 1)[0]; zeige(st, A, [{ bis: vor * .4, p: FROST_P.haelt }, { bis: vor + 1.2, p: FROST_P.greift, gross: 1.02 }]); if (z) { S.hand = { z, t }; springt(st, z.x, z.y - 50, 640, .35, farbe(z.k)); } }
    if (s.was === 'eissturz') {
      const Z = S.zapfen, L = s.hits.map(h => st.actor(ek(h.uid))); S.zapfen = []; const E = L.length ? L : [A];
      // Erst reißt das Eis über den Karten, dann lösen sich die Zapfen, drehen sich um und stürzen
      S.platten.forEach((p, i) => { const [x, y] = plattenort(i); st.after(.04 + .08 * i, () => { S.platten = S.platten.filter(q => q !== p); springt(st, x, y, 640, 1); leuchte(st, 'schlag', x, y, [[1, 1, 1], farbe(p.k), EIS[2]], { r: 700, s: 1.1 }); }); st.run(.5, (_, u) => { const e = st.hero.at(1.6), v = weich(u), m = 1.06 * (1 - .5 * v), X = x + (e[0] - x) * v, Y = y + (e[1] - y) * v; st.r.sprites.push({ atlas: 'hero', f: String(KARTE + p.platz), x: X, y: Y - 58.5 * m, z: 1.1e4, rot: 0, sq: 1, scale: m, flip: 1, al: 1 - v ** 4, hi: 1, wh: .5 * (1 - v), die: 0, tint: [0, 0, 0, 0], rim: [0, 0, 0], left: false, ghost: 0 }); st.r.add.glow(X, Y, 90, farbe(p.k), .5 * (1 - v)); }, .06 + .08 * i); }); S.eis = 0;
      Z.forEach((z, i) => { const e0 = E[i % E.length]!, d = Math.max(.2, vor + .10 * i), ziel = (): P2 => { const [x, y] = e0.at(e0.size * .5); return [x + 60 * (hash(i * 3) - .5), y + 50 * (hash(i * 5) - .5)]; }, c = farbe(z.k);
        st.run(d, (_, u) => { const e = ziel(), r = klemm(u / .35), v = klemm((u - .35) / .65) ** 2.4, w = Math.atan2(e[1] - z.y, e[0] - z.x) - Math.PI / 2, x = z.x - 16 * r * (1 - v) + (e[0] - z.x) * v, y = z.y - 22 * weich(r) * (1 - v) + (e[1] - z.y) * v; zapfen(st, z, x, y, 196, w * weich(r), 1, 1 + r); if (v > .02) for (let j = 1; j < 5; j++) { const q = Math.max(0, v - .07 * j); st.r.add.glow(z.x + (e[0] - z.x) * q, z.y + (e[1] - z.y) * q, 24 - 4 * j, c, .45 - .09 * j); } });
        st.after(d, () => { const [x, y] = ziel(), b = e0.at(0)[1]; springt(st, x, y, b, .8, c); leuchte(st, 'schlag', x, y, [[1, 1, 1], c, [c[0] * .3, c[1] * .3, c[2] * .3]], { r: 760, s: 1.2, h: 80 }); st.flinch(e0, .5); }); });
      st.after(vor, () => { A.benommen = st.t + B.frost.baff * WAIT; reif(st, ...A.at(0), 190); f.ui.banner('Das Eis bricht', 'Deine Karten sind zurück, und er ist kurz benommen.'); });
    }
  },
};
