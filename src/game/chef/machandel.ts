/** Der Vogel vom Machandelbaum im Kampf. Er singt sein Lied, und mit jeder Strophe wird der Schatten des Mühlsteins über dem Helden größer. Wer ihn mit verschiedenen Gliedern trifft, setzt seine Schwungfedern in Brand: Sechs Flammen an seinen Schwingen, dann stürzt er ab.
 *  Nie ein Balken: Die brennenden Federn und der Schatten am Boden sagen alles. Singt er zu Ende, wirft er den Stein wirklich ab, holt ihn sich danach zurück und trägt ihn wieder um den Hals.
 *  Der Stein ist gerechnet (`tools/art/quellen/muehlstein.py`, acht Lagen einer Drehung). Fallender Mühlstein, sein Schatten und brennende Federn gehören nur ihm. */
import { B } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { BILD } from '../assets.ts';
import { Blattfigur } from '../bossblatt.ts';
import { MACHANDEL_P, machandelRuhe, machandelSchlag } from '../bossposen.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import type { Zeichnung } from '../heldlicht.ts';
import { INTRO_MACHANDEL } from '../intro_machandel.ts';
import * as N from '../natur.ts';
import { antreten, bewegt, bis, eigenesEnde, jetzt, maleSatz, nachglut, takte, wach, zeige } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { leuchte } from '../schein.ts';
import { K } from '../shaders.ts';
import { w2s } from '../stage.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { zerfaellt } from '../zerfall.ts';
import type { Chefbild } from './art.ts';

type P2 = [number, number];
/** Glut in den Federn: Kern, Farbe, tief. */ const GLUT: Pal = [[1, .95, .78], [1, .54, .18], [.42, .11, .03]], MEHL: V3 = [.50, .46, .42], FEDER: readonly [V3, V3] = [[.05, .07, .10], [.26, .34, .42]];
const AURA = [1, 0, 0, .47, 0, 0, .13, 0, 0], FIGUR = HB.n + 280, STEIN = HB.n + 281;
/** Durchmesser des fallenden Steins in Bildpunkten. */ const GROSS = 268, /** Halbmesser seines Schattens am Boden */ SCHATTEN = 150;
const klemm = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), weich = (x: number): number => { x = klemm(x); return x * x * (3 - 2 * x); }, rnd = (a: number, b: number): number => a + (b - a) * Math.random();

/** `lage`: 0 liegt flach, 4 steht aufrecht, 8 liegt wieder. `rot` rollt den stehenden Stein. */
interface Stein { x: number; y: number; boden: number; lage: number; rot: number; d: number; al: number }
interface Stand { augen: P2[]; federn: P2[]; schnabel: P2; hals: P2; /** so viele Federn sollen brennen */ soll: number; glut: number[]; strophe: number; schatten: number; ruf: number; hoch: number; /** So lange gehören seine Angriffe zum Mühlstein. */ stein: number; treffer: number; oben: boolean; s: Stein | null; lauf: number; erklaert: boolean; zeit: number }
const neu = (): Stand => ({ augen: [], federn: [], schnabel: [-116, -209], hals: [-41, -176], soll: 0, glut: [0, 0, 0, 0, 0, 0], strophe: 0, schatten: 0, ruf: -9, hoch: 0, stein: -9, treffer: 0, oben: false, s: null, lauf: 0, erklaert: false, zeit: 0 });
let S = neu(), laedt: Promise<void> | null = null, figur: Blattfigur | null = null, bild: HTMLImageElement | null = null, blatt = '', art = 0, steinBlatt: Zeichnung | null = null, steinKey = -1;

const ort = (a: Actor, p: P2): P2 => { const [x, y] = a.gemalt?.[0] ? [a.gemalt[0].x, a.gemalt[0].y] : a.at(0); return [x + p[0] * a.scale, y + p[1] * a.scale]; };
const federn = (st: Stage, x: number, y: number, n: number, kraft = .6, boden = y + 40): void => N.splitter(st, x, y, boden, n, { stoff: 'fetzen', farbe: FEDER, kraft, r: [6, 17], liegt: 1.6 });
const imBild = (st: Stage): boolean => !!st.einschlag && performance.now() - st.einschlag.t0 <= st.einschlag.dur;

// ---------- Der Mühlstein ----------
function maleStein(st: Stage, q: Stein): void {
  if (!bild || q.al < .02) return; const c = steinBlatt ??= Object.assign(document.createElement('canvas'), { width: 320, height: 290 }) as Zeichnung, i = (Math.round(q.lage) % 8 + 8) % 8, s = q.d / 537;
  if (i !== steinKey) { steinKey = i; const g = c.getContext('2d')!; g.clearRect(0, 0, 320, 290); g.drawImage(bild, i % 4 * 320, Math.floor(i / 4) * 320, 320, 320, 15, 0, 290, 290); c.gemalt = true; /* ohne Flächen: gilt als Foto */ st.r.heroPic(STEIN, c); }
  // Der Drehpunkt des Bilds liegt unten, gerollt wird um die Mitte
  const h = 170 * s; st.r.sprites.push({ atlas: 'hero', f: String(STEIN), x: q.x - Math.sin(q.rot) * h, y: q.y + Math.cos(q.rot) * h, z: q.boden + 2, rot: q.rot, sq: 1, scale: s, flip: 1, al: q.al, hi: .48, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [1, .72, .46], left: false, ghost: 0 });
  st.r.shadows.push([q.x, q.boden, q.d * .5, .9 * q.al * klemm(1.2 - (q.boden - q.y) / 700)]);
}
/** Er setzt auf: Hof bebt, Staub, Steine, der Boden reißt. */
function schlaegtAuf(st: Stage, x: number, boden: number, k: number): void {
  if (!st.calm) st.shake(13 * k); st.stoss(.045 * k, x, boden); N.druck(st, x, boden, 640 * k, 1.1 * k, MEHL); N.splitter(st, x, boden - 10, boden + 6, Math.round(30 * k), { kraft: 1.15 * k, r: [6, 24] }); N.staub(st, x, boden + 6, { r: 210 * k, al: .6, farbe: MEHL }); N.funken(st, x, boden - 14, Math.round(26 * k), { pal: GLUT, tempo: [160, 900], winkel: [-3.0, -.14], boden });
  const n = 9, w0 = rnd(0, 1); st.run(2.6, (q, u) => { const l = weich(q * 9), a = (1 - u) ** 1.3; for (let i = 0; i < n; i++) { const w = w0 + i / n * 6.28; let px = x + Math.cos(w) * GROSS * .40, py = boden + Math.sin(w) * GROSS * .17; for (let j = 0; j < 4; j++) { const v = w + .5 * Math.sin(i * 7.7 + j * 2.9 + w0 * 9), r = (26 + 12 * ((i * 5 + j * 3) % 4)) * l * k, nx = px + Math.cos(v) * r, ny = py + Math.sin(v) * r * .44; st.r.img.seg(K.LINE, px, py, nx, ny, 2.0 - .42 * j, 5, [.01, .01, .012], [.01, .01, .012], [.01, .01, .012], .8 * a); px = nx; py = ny; } } }); // TON: Mühlstein schlägt auf
}
/** Wo er neben seinem Ziel liegen bleibt: etwas davor, damit man das Opfer weiter sieht. */ const neben = (z: Actor): P2 => { const [x, y] = z.at(0); return [x + 122, y + 16]; };
/** Der erste Treffer: Er fällt aus dem Dunkel, dreht sich einmal und schlägt flach auf. */
function faellt(st: Stage, z: Actor, hit: number): void {
  const [x, boden] = neben(z), q: Stein = { x, y: -260, boden, lage: 5, rot: 0, d: GROSS, al: 1 }, n = ++S.lauf; S.s = q;
  st.run(hit + .5, t => { if (n !== S.lauf) return; const u = Math.min(1, t / hit), v = klemm((t - hit) / .34); q.x = x + 90 * (1 - u); q.y = -260 + (boden - 30 + 260) * u * u - (t > hit ? 54 * Math.sin(Math.PI * v) : 0); q.lage = t < hit ? 3 + 5 * u : v < 1 ? 8 + (v < .5 ? 1 : 0) : 8; });
  st.after(hit, () => schlaegtAuf(st, x, boden, 1)); st.after(hit + .34, () => { if (n === S.lauf) { N.staub(st, x, boden, { r: 120, al: .4, farbe: MEHL }); if (!st.calm) st.shake(4); } });
}
/** Der zweite: Er springt vom ersten Opfer ab, überschlägt sich und kracht auf das nächste. */
function springt(st: Stage, z: Actor, hit: number): void {
  const a = S.s; if (!a) return faellt(st, z, hit); const [x, boden] = neben(z), x0 = a.x, b0 = a.boden, y0 = a.y, n = ++S.lauf, h = 250 + .22 * Math.abs(x - x0); N.staub(st, x0, b0, { r: 110, al: .4, farbe: MEHL });
  st.run(hit + .4, t => { if (n !== S.lauf) return; const u = Math.min(1, t / hit), v = klemm((t - hit) / .28); a.x = x0 + (x - x0) * u; a.boden = b0 + (boden - b0) * u; a.y = y0 + (boden - 30 - y0) * u - h * 4 * u * (1 - u) - (t > hit ? 30 * Math.sin(Math.PI * v) : 0); a.lage = 8 * u; });
  st.after(hit, () => schlaegtAuf(st, x, boden, .8));
}
/** Danach stößt er herab, fährt mit dem Kopf durch das Loch und nimmt ihn wieder mit. Der Staub verdeckt den Wechsel vom echten zum gezeichneten Stein. */
function holt(st: Stage, A: Actor, ab: number): void {
  const n = S.lauf; st.after(ab, () => {
    if (A.dead || !S.oben || n !== S.lauf) return; S.oben = false; const P = MACHANDEL_P, q = S.s, [ax] = A.at(0), W: P2 = q ? [(q.x + 48 * A.scale - ax) / 69, -.1] : [0, 0]; A.mods = [];
    zeige(st, A, [{ bis: .02, p: P.gleitet, weg: .55, z: 6.5, sicht: 0 }, { bis: .34, p: P.stoesst2, weg: 1, z: .7, fliegt: true, sicht: [0, 1] }, { bis: .48, p: P.landet, weg: 1, sq: .92 }, { bis: .66, p: P.hebtab, weg: .96, z: .5, fliegt: true, wisch: true }, { bis: .84, p: P.schlagauf, weg: .70, z: 1.1, fliegt: true }, { bis: 1.02, p: P.schlagab, weg: .36, z: 1.0, fliegt: true }, { bis: 1.18, p: P.schlagauf, weg: .10, z: .5, fliegt: true }, { bis: 1.4, p: P.landet, weg: 0 }], W, .1);
    st.after(.33, () => { if (n !== S.lauf || !q) return; N.staub(st, q.x, q.boden + 4, { r: 230, al: .85, farbe: MEHL }); N.rauch(st, q.x, q.boden - 60, { r: 90, weit: 100, n: 4, al: .6, farbe: MEHL, dur: 1.1 }); federn(st, q.x, q.boden - 60, 6); if (!st.calm) st.shake(4); st.run(.14, (_, u) => { q.al = 1 - u; }); st.after(.15, () => { if (n === S.lauf) S.s = null; }); }); // TON: Stein wird aufgenommen
  });
}

// ---------- Lied ----------
/** Der Schatten des Steins über dem Helden: ein dunkles Rund mit Loch, durch das ein Fleck Licht fällt. Am Rand glimmt es, damit man ihn auch im Dunkeln sieht. */
function schwebt(st: Stage, dt: number): void {
  const ziel = S.strophe / B.machandel.strophen; S.schatten += (ziel - S.schatten) * Math.min(1, dt * (ziel > S.schatten ? 3 : 14)); const k = S.schatten; if (k < .02 || imBild(st)) return;
  const [x, y] = st.hero.at(0), r = SCHATTEN * (.42 + .58 * k), beb = st.calm ? 0 : Math.sin(st.t * 2.8) * 3 * k, D: V3 = [.004, .004, .006]; for (let i = 0; i < 3; i++) st.r.img.box(K.FLECK, x + beb, y + 6, r * 1.95, r * .82, 1, 1, [i * 3.7], D, D, D, .8 * k);
  st.r.add.box(K.RING, x + beb, y + 6, r * 1.2, r * .5, 1.2, 1.2, [.075], GLUT[1], undefined, undefined, 1.25 * k); st.r.add.box(K.RING, x + beb, y + 6, r * .32, r * .135, 1.2, 1.2, [.12], GLUT[1], undefined, undefined, .9 * k); st.r.add.glow(x + beb, y + 6, r * .24, [.66, .76, .95], .30 * k, .42);
  if (k > .55 && !st.calm && Math.random() < dt * 14 * k) { const px = x + rnd(-1, 1) * r * .8, py = y + rnd(-.3, .3) * r; st.run(.5, (_, u) => st.r.img.seg(K.LINE, px, py - 620 * (1 - u * u) - 30, px, py - 620 * (1 - u * u), 1.1, 4, MEHL, MEHL, MEHL, .22)); } // Mahlstaub rieselt voraus
}
/** Sein Ruf läuft als Welle aus Glut und warmer Luft über den Hof, je Strophe weiter. */
function ruft(st: Stage, A: Actor, n: number): void {
  S.ruf = st.t; for (let i = 0; i < 2 + n; i++) st.after(.20 * i, () => { if (A.dead || !S.strophe) return; const [x, y] = ort(A, S.schnabel); st.run(.9, (_, u) => { const r = 40 + (260 + 90 * n) * u ** .7; st.r.add.box(K.RING, x - 40 * u, y, r, r * .74, 1.2, 1.2, [.03 + .05 * u], GLUT[1], undefined, undefined, .34 * (1 - u) ** 1.5); }); N.glut(st, x - 14, y, 5 + 2 * n, { pal: GLUT, weit: 40, steig: 60, zieht: -150, dur: 1.5 }); });
  const [x, y] = ort(A, S.schnabel); leuchte(st, 'feuer', x - 40, y, GLUT, { r: 620 + 120 * n, s: .5 + .16 * n, lang: 1.4 }); // TON: Strophe n des Lieds
}

// ---------- Figur ----------
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, matt = t < a.benommen && !a.dead, J = jetzt(st, a), da = J?.sicht ?? 1, eigen = eigenesEnde(a), singt = S.strophe > 0 && !a.dead, zuckt = a.clip?.n === 't' && t - a.clip.t0 < a.clip.hit + a.clip.back, dt = klemm(t - S.zeit, 0, .1); S.zeit = t;
  const hoch = S.strophe >= B.machandel.strophen && !J && !matt && !a.dead; S.hoch += ((hoch ? 1 : 0) - S.hoch) * Math.min(1, dt * 5); S.glut.forEach((g, i) => { S.glut[i] = i < S.soll ? Math.min(1, g + dt * 5) : Math.max(0, g - dt * .8); });
  const b = J?.key ?? String(Math.floor(t * (hoch ? 24 : 12)) * 8 + (matt ? 1 : hoch ? 2 : zuckt ? 3 : 0)); if (b !== blatt) {
    blatt = b; const P = MACHANDEL_P, M = Math.max(.6, 1.5 * st.r.quality), R = matt ? Math.floor(t * 1.4) % 2 ? P.matt : P.matt2 : hoch ? machandelSchlag(t * 7.4, st.calm ? .4 : 1) : zuckt ? P.treff2 : st.calm ? P.ruhe : machandelRuhe(t, singt);
    const c = J ? maleSatz(F, J, x, y, 1 / 12, t, M, HB) : F.male(R, x, y, 1 / 12, t, M, HB); S.augen = F.augen(); S.schnabel = F.ort(singt ? 'maul' : 'spitze', S.schnabel); S.hals = F.ort('stein', S.hals); S.federn = [0, 1, 2, 3, 4, 5].map(i => F.ort('f' + i, S.federn[i] ?? [0, -160])); st.r.heroPic(FIGUR, c);
  }
  if (eigen) die = 0; const m = a.scale * (J?.gross ?? 1), k = (1 - die) * born * da, rot = J ? o.rot : o.rot * .3, Y = y - S.hoch * (34 + (st.calm ? 0 : 12 * Math.sin(t * 3.7 + 1))), voll = S.strophe / B.machandel.strophen, brennt = S.glut.reduce((p, q) => p + q, 0) / 6;
  if (wach(st, a)) for (const [u, v] of S.augen) { st.r.add.glow(x + u * m, Y + v * m, 11 + 5 * voll, GLUT[1], (matt ? .2 : .6 + .5 * voll) * k, .6); st.r.add.glow(x + u * m, Y + v * m, 3, GLUT[0], (matt ? .3 : 1.0) * k, .8); }
  if (k > .1 && !imBild(st)) S.federn.forEach(([u, v], i) => { const g = S.glut[i]! * (a.dead ? nachglut(st, a) : 1); if (g < .03) return; const X = x + u * m, Z = Y + v * m, h = (124 + 18 * (i % 3)) * g * k; N.feuer(st, X, Z + 12, h, { breite: h * .40, pal: GLUT, saat: .13 + i * .157, amp: .95 * g, neigung: .12 }); st.r.add.glow(X, Z, 74 * g, GLUT[1], .42 * g * k); if (!st.calm && Math.random() < dt * 4 * g) N.glut(st, X, Z - 10, 1, { pal: GLUT, weit: 14, steig: 90, dur: 1.2 }); });
  st.r.lights.push({ x, y: Y - 160, r: 430 + 160 * brennt, s: (.38 + .22 * voll + .55 * brennt * (st.calm ? 1 : .92 + .08 * Math.sin(t * 17))) * k, c: [1, .62, .32] });
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y: Y, z: sy, rot: a.dead && !eigen ? 0 : rot, sq: a.dead || J ? o.sq : 1, scale: m, flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .54), wh: o.wh * .3, die, tint: o.tint, rim: [1, .56, .24], left: false, ghost: 0, aura: a.dead ? .8 * nachglut(st, a) : matt ? .45 : .80 + .22 * voll + .2 * brennt + (st.calm ? 0 : .04 * Math.sin(t * 1.9)), auraM: AURA });
}

/** Getroffen reißt es ihm die Flügel hoch. Am Ende steigt er noch einmal auf, brennt und verglüht im Fallen zu Glut und Federn. Der Mühlstein bleibt: Er rollt ein Stück über den Hof und legt sich langsam auf die Seite. */
bewegt('machandel', {
  geht: 5.6, augenAus: 1.9,
  treff: () => [{ bis: .16, p: MACHANDEL_P.treff1, sq: 1.02, z: .12 }, { bis: .36, p: MACHANDEL_P.treff2 }],
  stirbt(st, a) {
    const P = MACHANDEL_P, [x, y] = a.at(0); S.strophe = 0; S.stein = -9; S.oben = false; S.s = null; const n = ++S.lauf; S.soll = 6;
    zeige(st, a, [{ bis: .20, p: P.treff1, z: .3 }, { bis: .40, p: P.schlagauf, z: .7, fliegt: true, wisch: true }, { bis: .60, p: P.schlagab, z: 1.05, fliegt: true }, { bis: .82, p: P.trudelt, z: .8, fliegt: true, zittert: .8 }, { bis: 1.02, p: P.trudelt2, z: .2, fliegt: true }, { bis: 1.7, p: P.liegt, sq: .84 }, { bis: 9, p: P.liegt }], [0, 0], .02);
    st.after(1.03, () => { if (!st.calm) st.shake(8); N.staub(st, x, y + 4, { r: 210, al: .55, farbe: MEHL }); federn(st, x, y - 60, 26, .8, y + 10); N.glut(st, x, y - 70, 30, { pal: GLUT, weit: 190, steig: 190, dur: 2.4 }); });
    st.after(1.5, () => leuchte(st, 'feuer', x, y - 80, GLUT, { r: 1300, s: 1.25, lang: 2.6 })); zerfaellt(st, a, { stoff: 'glut', pal: GLUT, ab: 1.7, dur: 2.1, zieht: [.5, -.86], wind: [-54, -120], rauch: [.20, .19, .21], hell: 1.4, eigen: .3, n: 820 });
    // Der Stein: rollt aus der Glut nach links, wird langsamer, kippt
    st.run(3.75, q => { if (n !== S.lauf) return; const d = 158, u = klemm(q / 1.7), w = 1 - (1 - u) ** 2.2, X = x - 60 - 330 * w, kipp = klemm((q - 1.62) / .62), s = S.s ??= { x: X, y, boden: y + 16, lage: 5, rot: 0, d, al: 0 }; s.x = X; s.al = klemm(q * 2.6); s.rot = kipp > 0 ? s.rot * .9 : -(330 * w) / (d / 2); s.lage = 5 + 3 * kipp ** 1.6; s.y = s.boden - d * (.49 - .36 * kipp ** 1.8); }, 1.85);
    st.after(4.1, () => { if (n !== S.lauf || !S.s) return; if (!st.calm) st.shake(5); N.staub(st, S.s.x, S.s.boden, { r: 130, al: .5, farbe: MEHL }); N.splitter(st, S.s.x, S.s.boden - 6, S.s.boden + 4, 8, { kraft: .5 }); }); // TON: letzter Ruf, Verglühen, Stein rollt und kippt
  },
});

// ---------- Angriffe ----------
const brust = (z: Actor): P2 => z.at(z.size * .55);
/** Kopf zurück, dann hackt er zweimal wie ein Reiher zu. */
function hackt(st: Stage, A: Actor, z: Actor, hit: number): void {
  const P = MACHANDEL_P, s = hit / .5; zeige(st, A, takte([{ bis: .07, p: P.l1 }, { bis: .13, p: P.l1b, weg: .10 }, { bis: .24, p: P.gleitet, weg: .5, z: .35, fliegt: true, wisch: true }, { bis: .36, p: P.breitet, weg: 1, fliegt: true }, { bis: .46, p: P.neigt, weg: 1.02 }, { bis: .60, p: P.hackt, weg: 1.03, wisch: true, gross: 1.06 }, { bis: .70, p: P.geht, weg: 1.0 }, { bis: .84, p: P.hackt2, weg: 1.03, wisch: true, gross: 1.05 }, { bis: 1.02, p: P.l2, weg: .60, z: .55, fliegt: true, wisch: true }, { bis: 1.18, p: P.landet, weg: .2 }, { bis: 1.32, p: P.duckt }], hit), bis(A, z, 199 * A.scale / 69 - .25, -.05), .05);
  st.after(.76 * s, () => { if (A.dead) return; const [x, y] = brust(z); st.flinch(z, .4); N.funken(st, x + 20, y, 10, { pal: GLUT, tempo: [120, 560], boden: z.at(0)[1] }); federn(st, x + 30, y, 3, .4, z.at(0)[1]); }); // TON: zweimal Schnabel
}
/** Er steigt auf, legt die Schwingen an und reißt mit den Krallen durch das Opfer, dann trägt ihn der Schwung im Bogen nach Hause. */
function taucht(st: Stage, A: Actor, z: Actor, hit: number): void {
  const P = MACHANDEL_P, s = hit / .5, W = bis(A, z, 1.5, -.05); zeige(st, A, takte([{ bis: .10, p: P.duckt, sq: .92 }, { bis: .20, p: P.hebtab, z: 1.0, weg: .08, fliegt: true, wisch: true }, { bis: .30, p: P.schlagauf, z: 2.0, weg: .26, fliegt: true }, { bis: .40, p: P.stuerzt, z: 1.1, weg: .62, fliegt: true, gross: 1.03 }, { bis: .50, p: P.stoesst, z: .25, weg: 1, fliegt: true, gross: 1.05 }, { bis: .62, p: P.reisst, z: .35, weg: 1.12, fliegt: true, wisch: true, gross: 1.08 }, { bis: .82, p: P.l2, weg: 1.0, z: 1.1, fliegt: true, gross: 1.06 }, { bis: 1.0, p: P.schlagauf, z: 1.7, weg: .58, fliegt: true }, { bis: 1.18, p: P.schlagab, z: .8, weg: .18, fliegt: true }, { bis: 1.36, p: P.landet }], hit), W, .05);
  let vor: P2 | null = null; const Q: [P2, P2, number][] = []; st.run(.75 * s, q => { const p = ort(A, S.hals); if (vor && q > .3 * s && q < .62 * s) Q.push([vor, p, st.t]); vor = p; for (const [a, b, t0] of Q) { const u = (st.t - t0) / .16; if (u < 1) st.r.add.seg(K.LINE, a[0], a[1], b[0], b[1], 7 * (1 - u) + 1, 40, GLUT[0], GLUT[1], GLUT[2], .42 * (1 - u)); } });
  st.after(hit, () => { const [x, y] = z.at(0); N.druck(st, x, y, 380, .6, MEHL); federn(st, x, y - 120, 12, .9, y); }); // TON: Sturzflug
}
/** Er bleibt stehen, breitet die Schwingen aus und schlägt einmal: Ein Wind voll Glut und Federn fegt über den Hof. */
function fegt(st: Stage, A: Actor, z: Actor, hit: number): void {
  const P = MACHANDEL_P, s = hit / .5; zeige(st, A, takte([{ bis: .10, p: P.duckt, sq: .95 }, { bis: .28, p: P.schlagauf, weg: .12, z: .35, fliegt: true, wisch: true }, { bis: .34, p: P.schlagauf, weg: .12, z: .4, zittert: .8 }, { bis: .56, p: P.schlagab, weg: .2, z: .2, wisch: true, gross: 1.05 }, { bis: .78, p: P.fegt, weg: .2, gross: 1.04 }, { bis: .90, p: P.l1, weg: .14 }, { bis: 1.02, p: P.l1b, weg: .06 }, { bis: 1.2, p: P.duckt }], hit), bis(A, z, 2.4), .15);
  st.after(.34 * s, () => { if (A.dead) return; const [ax, ay] = ort(A, [-120, -150]), [x, y] = brust(z), d = .20 * s, T = Array.from({ length: 34 }, () => ({ v: rnd(.75, 1.25), y0: rnd(-90, 90), y1: rnd(-70, 90), s: rnd(0, .06), h: Math.random() < .5 }));
    st.run(d + .5, q => { for (const p of T) { const f = (u: number): P2 => { const v = u * p.v; return [ax + (x - 260 - ax) * v / 1.6, ay + p.y0 * (1 - v * .5) + (y + p.y1 - ay) * v / 1.6 + 26 * Math.sin(v * 5 + p.y0)]; }, u = (q - p.s) / d, al = 1 - klemm((u - 1.6) / 1.6); if (u < 0 || al <= 0) continue; const a = f(Math.max(0, u - .16)), b = f(u); st.r.lines.seg(K.FUNKE, a[0], a[1], b[0], b[1], p.h ? 4.4 : 2.6, 10, GLUT[0], GLUT[1], GLUT[2], (p.h ? 1 : .7) * al); } });
    N.rauch(st, (ax + x) / 2, (ay + y) / 2 + 40, { r: 110, weit: 220, n: 5, al: .32, zieht: -420, dur: .9, farbe: [.26, .25, .28] }); st.run(d, (_, u) => st.r.lights.push({ x: ax + (x - ax) * u, y: ay + 20, r: 620, s: 1.1, c: GLUT[1] })); federn(st, ax - 60, ay, 10, 1.1, z.at(0)[1]); }); // TON: Flügelschlag, Fauchen
}

export const MACHANDEL_BILD: Chefbild = {
  hit: .5, abschied: 6.0,
  look: { sprite: 'machandel', size: 3.9, scale: 1.2, shadow: 150 }, platz: id => id === 'machandel' ? [8.1, .3] : undefined, intro: INTRO_MACHANDEL,
  lade: st => laedt ??= (async () => { const i = new Image(); i.src = BILD['p_machandel_stein']!; const [f] = await Promise.all([new Blattfigur('machandel').lade(), i.decode()]); figur = f; bild = i; st.maler.set('machandel', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })(),
  raeume() { if (!laedt) return; laedt = null; figur?.frei(); figur = null; bild = null; blatt = ''; steinBlatt = null; steinKey = -1; },
  aufbau(f) {
    const st = f.st; S = neu(); S.zeit = st.t; blatt = ''; steinKey = -1; art = Math.floor(Math.random() * 3); antreten(st, 'machandel'); const M = S; let vor = st.t;
    st.run(1e6, () => { if (M !== S) return; const dt = klemm(st.t - vor, 0, .1); vor = st.t; schwebt(st, dt); if (S.s && !imBild(st)) maleStein(st, S.s); });
  },
  schlag(f, A, ziel, hit) {
    const st = f.st, fall = st.t < S.stein; if (fall) { if (S.treffer++) springt(st, ziel, hit); else { faellt(st, ziel, hit); st.after(hit, () => { if (st.t < S.stein + 1) S.strophe = 0; }); } holt(st, A, hit + (S.treffer > 1 ? .55 : 1.9)); } else { art = (art + 1) % 3; [hackt, taucht, fegt][art]!(st, A, ziel, hit); }
    st.after(hit, () => { const [x, y] = brust(ziel); bossbild(st, x, y, GLUT[1], fall ? 'muehlstein' : 'schwinge', fall ? Math.PI / 2 : Math.PI); });
  },
  schritt(f, s, A, vor) {
    const st = f.st, P = MACHANDEL_P, brennt = s.von ?? 0;
    if (s.was === 'strophe') { S.strophe = s.wert ?? 1; S.soll = brennt; ruft(st, A, S.strophe); if (!st.calm) zeige(st, A, [{ bis: vor + .1, p: P.neigt }, { bis: vor + .55, p: P.schmettert, wisch: true, sq: 1.02 }, { bis: vor + .85, p: P.schmettert2 }, { bis: vor + 1.25 + .2 * S.strophe, p: P.schmettert }], [0, 0], .2); if (S.strophe === B.machandel.strophen) { const [x, y] = A.at(0); N.staub(st, x, y, { r: 150, al: .5, farbe: MEHL }); federn(st, x, y - 60, 6, .6, y); } if (!S.erklaert) { S.erklaert = true; f.ui.banner('Er singt vom Mühlstein', 'Schläge, Karten und Gefährten: Jede Art setzt je Strophe eine Feder in Brand.'); } }
    if (s.was === 'federbrand') st.after(vor, () => { const alt = S.soll; S.soll = brennt; for (let i = alt; i < brennt; i++) { const p = S.federn[i]; if (!p) continue; const [x, y] = ort(A, p); N.funken(st, x, y, 14, { pal: GLUT, tempo: [90, 520], boden: A.at(0)[1] }); N.explosion(st, x, y, { r: 46, glut: .9, pal: GLUT, dunkel: true, dur: .7 }); if (i === brennt - 1) leuchte(st, 'feuer', x, y, GLUT, { r: 620, s: .95 }); } }); // TON: Feder fängt Feuer
    if (s.was === 'muehlstein') {
      const v = Math.max(.36, vor); S.stein = st.t + 3.4; S.treffer = 0; S.oben = true; S.soll = brennt; A.mods = []; const [x, y] = A.at(0); zeige(st, A, [{ bis: v * .3, p: P.hebtab, z: 1.1, sq: .92, wisch: true }, { bis: v * .65, p: P.schlagauf, z: 3.2, weg: .15, fliegt: true }, { bis: v, p: P.schlagab, z: 6.4, weg: .3, fliegt: true, sicht: [1, .6] }, { bis: v + .12, p: P.schlagauf, z: 8, weg: .4, fliegt: true, sicht: [.6, 0] }, { bis: 9, p: P.gleitet, z: 8, weg: .4, sicht: 0 }], [-9, 0], .1);
      N.staub(st, x, y, { r: 200, al: .6, farbe: MEHL }); federn(st, x, y - 80, 14, .9, y); f.ui.banner('Das Lied ist aus', 'Der Mühlstein fällt.'); const n = S.lauf; st.after(3.4, () => { if (S.oben && n === S.lauf) holt(st, A, 0); }); // TON: Flügel, dann Stille
    }
    if (s.was === 'absturz') {
      const v = Math.max(.3, vor); S.strophe = 0; S.oben = false; S.soll = B.machandel.federn; A.mods = []; const [x, y] = A.at(0);
      zeige(st, A, [{ bis: v * .4, p: P.treff1, z: .8, wisch: true }, { bis: v * .7, p: P.trudelt, z: 1.1, fliegt: true, zittert: 1 }, { bis: v, p: P.trudelt2, z: .15, fliegt: true }, { bis: v + .5, p: P.liegt, sq: .82 }], [0, 0], .1); leuchte(st, 'feuer', x, y - 200, GLUT, { r: 900, s: 1.1 });
      st.after(v, () => { if (A.dead) return; A.benommen = st.t + B.machandel.liegt * WAIT; S.soll = brennt; if (!st.calm) st.shake(14); st.halt(.09); st.stoss(.05, x, y - 60); N.explosion(st, x, y - 60, { r: 170, pal: GLUT, glut: 1, dur: 1.1 }); leuchte(st, 'feuer', x, y - 60, GLUT, { r: 1300, s: 1.7 }); N.druck(st, x, y, 620, 1, MEHL); N.splitter(st, x, y - 10, y + 8, 26, { kraft: 1 }); federn(st, x, y - 70, 24, 1.1, y + 6); N.glut(st, x, y - 60, 26, { pal: GLUT, weit: 170, steig: 200, dur: 2.2 }); f.ui.banner('Er stürzt ab', 'Er liegt am Boden und steckt mehr ein.'); }); // TON: Absturz
    }
  },
};
