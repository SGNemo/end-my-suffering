/** Die eigene Regel des Helden im Kampf, gelesen nur aus den Schritten. Kein Balken, kein Zähler: Der Stand steht immer an der Figur selbst.
 *  Kerzenprinz: So viele Flammen, wie in seiner Krone brennen. Schneider: rote Fäden von seiner Hand zu jedem Angenähten, straffer und dichter bis zum Schnitt.
 *  Totengräber: Gefallene steigen blau aus der Erde und schlagen zu, der erste bleibt bis zum Ende bei ihm stehen. Rußgänger: Die Münze fliegt vor dem Hieb. Rotkappe: Sie trägt den Wolfskopf, seine Augen glühen. Trommler: Das Fell seiner Trommel glüht mit jedem Hieb heller, beim vierten schlägt er darauf (trommel.ts). Noch stumm (TON): Kerze geht an, Nadelstich, Toter steigt auf. */
import type { EnemyId, Spielweise } from '../core/data.ts';
import type { Step } from '../core/combat.ts';
import { sfx } from './audio.ts';
import * as N from './natur.ts';
import { K } from './shaders.ts';
import { leuchte } from './schein.ts';
import { bahn, garn, ladeSchere, reisst, ROT, saum } from './naht.ts';
import { BERNSTEIN, ladeRachen, setztAb, verwandelt } from './rachen.ts';
import { schlagAufsFell } from './trommel.ts';
import { Actor, type Pal, type Stage } from './stage.ts';
import type { V3 } from './gl.ts';
const KERZE: Pal = [[1, .92, .66], [1, .58, .16], [.6, .2, .03]], /** Die Flamme steht vor heller Aura, deshalb kaum Blau. */ DOCHT: Pal = [[1, .78, .28], [1, .42, .05], [.7, .14, .01]], GOLD: Pal = [[1, .95, .7], [1, .70, .24], [.6, .3, .05]], ERDE: V3 = [N.ERDE[0] * 1.4, N.ERDE[1] * 1.4, N.ERDE[2] * 1.4];
export const GEIST: Pal = [[.9, .97, 1], [.30, .55, 1], [.06, .16, .6]];
const uid = (u: number): string => `e${u}`, klemm = (x: number): number => Math.min(1, Math.max(0, x)), rnd = (a: number, b: number): number => a + (b - a) * Math.random();
/** Aussehen eines Gegners (LOOK in fight.ts). */
export type Aussehen = (id: EnemyId) => { sprite: string; size: number; scale?: number; shadow?: number; float?: boolean };
/** Stand der Regel, solange der Kampf läuft. */
export interface Regel { spiel: Spielweise; kerzen: number; an: number[]; stiche: number; naht: Map<number, number>; n: number; /** Rotkappe trägt den Wolfskopf, `seit` wann. */ wolf: boolean; seit: number; /** Trommler: Hiebe seit dem letzten Trommelschlag (0 bis 3) und wann er zuletzt aufs Fell schlug oder schlagen wird. */ takt: number; schlag: number; /** Wann seine Regel zuschlägt: Nur dann wechselt er überall kurz auf die Schlagzeichnungen. */ haut: number; /** Ein großer Schlag: Dafür stellt er die Trommel ab und kniet. */ gross: boolean }
export const neueRegel = (spiel: Spielweise): Regel => ({ spiel, kerzen: 0, an: [-9, -9, -9, -9, -9, -9], stiche: 0, naht: new Map(), n: 0, wolf: false, seit: -9, takt: 0, schlag: -9, haut: -9, gross: false });

/** Beginn des Kampfs. Beim Prinzen brennt die Krone im Auftritt, dann weht sie aus und wartet auf den ersten Hieb. */
export function beginnt(st: Stage, spiel: Spielweise | undefined, schluessel: (u: number) => string = uid): void {
  st.regel = spiel ? neueRegel(spiel) : null; const R = st.regel; if (!R) return;
  if (spiel === 'kerzen') { R.kerzen = 5; st.after(.85, () => { if (R.n) return; R.kerzen = 0; if (!st.calm) for (const [x, y] of st.kerzenOrte()) rauchfaden(st, x, y); }); }
  if (spiel === 'pelz') void ladeRachen(st.r);
  if (spiel === 'faden') { void ladeSchere(st.r); st.run(1e9, () => naehte(st, R, schluessel)); }
}
const rauchfaden = (st: Stage, x: number, y: number): void => N.rauch(st, x, y - 6, { r: 9, weit: 5, n: 1, al: .7, dur: .8, steig: 55, farbe: [.5, .47, .55] });

/** Was dieser Schritt an der Regel ändert. vor: Sekunden bis zu seinem Einschlag. */
export function schritt(st: Stage, s: Step, vor: number, schluessel: (u: number) => string = uid): void {
  const R = st.regel; if (!R) return;
  if (s.main.kerzen !== undefined && R.spiel === 'kerzen') { const n = s.main.kerzen; st.after(vor, () => kerzen(st, R, n)); }
  if (R.spiel === 'faden' && s.naht) {
    const naht = s.naht, n = s.main.stiche ?? 0, blut = s.hits.map(h => h.uid);
    st.after(vor, () => {
      if (s.kind === 'schere') aufgetrennt(st, R, blut, schluessel);
      for (const u of [...R.naht.keys()]) if (!naht.includes(u)) R.naht.delete(u);
      for (const u of naht) if (!R.naht.has(u)) { R.naht.set(u, st.t); if (!st.calm) sticht(st, st.actor(schluessel(u))); }
      R.stiche = n; });
  }
  if (R.spiel === 'takt') { if (s.kind === 'trommel') { const T = st.t + Math.max(0, vor - .16); R.haut = T; R.gross = !!s.zuend; st.after(Math.max(0, vor - .16), () => schlagAufsFell(st, s.zuend ? 1.35 : 1)); } if (s.main.takt !== undefined) { const n = s.main.takt; st.after(vor, () => { R.takt = n; }); } }
  if (R.spiel === 'pelz' && s.main.wolf !== undefined && s.main.wolf !== R.wolf) { const an = s.main.wolf; /* Sie zieht ihn über, bevor er zubeißt, und setzt ihn erst nach dem Glied ab */ st.after(an ? Math.max(0, vor - .22) : vor + .12, () => wolf(st, R, an)); }
  if (s.wurf) muenze(st, s.wurf === 'kopf', vor);
}

// ---------- Kerzenprinz ----------
function kerzen(st: Stage, R: Regel, n: number): void {
  R.n++; const alt = R.kerzen; if (n === alt) return; R.kerzen = n; const O = st.kerzenOrte();
  for (let i = alt; i < n; i++) R.an[i] = st.t + .05 * (i - alt);
  if (st.calm || st.tempo >= 4) return;
  if (n > alt) { const o = O[Math.min(n, O.length) - 1]; if (o) { N.glut(st, o[0], o[1], 6, { pal: KERZE, weit: 16, steig: 90, dur: .7 }); st.licht(o[0] + 20, o[1], 260 + 50 * n, KERZE[1], .35 + .12 * n, .45); } }
  else { sfx.kerzeaus(); for (let i = n; i < Math.min(alt, O.length); i++) rauchfaden(st, ...O[i]!); }
}
/** Eine Flamme der Krone. i zählt von vorn, die sechste Kerze einer Zeichnung gehört zur fünften. Je mehr brennen, desto höher stehen alle. */
export function flamme(st: Stage, i: number, x: number, y: number): void {
  const R = st.regel!, k = Math.min(i, 4); if (k >= R.kerzen) return; const q = klemm((st.t - R.an[k]!) / .3), auf = q < 1 ? 1 + 1.5 * Math.sin(Math.PI * q) : 1, f = (st.calm ? 1 : .88 + .08 * Math.sin(st.t * 11 + i * 2.1) + .05 * Math.sin(st.t * 23 + i * 4.7)) * auf, h = (13 + 2.6 * R.kerzen) * f, A = st.r.add, weh = st.calm ? 0 : 2.2 * Math.sin(st.t * 5 + i * 1.7);
  A.glow(x, y - 4, 30 * f, KERZE[1], .55, .7); st.r.lines.seg(K.FUNKE, x + weh, y - h, x, y + 1, 4.6, 4, ...DOCHT, 1.5); A.glow(x, y - 2, 7, DOCHT[1], 1.2);
  if (k === 0) st.r.lights.push({ x: x + 10, y: y - 10, r: 200 + 55 * R.kerzen, s: .10 * R.kerzen, c: KERZE[1] });
}

// ---------- Rotkappe ----------
function wolf(st: Stage, R: Regel, an: boolean): void { if (R.wolf === an) return; R.wolf = an; R.seit = st.t; if (st.calm || st.tempo >= 4) return; if (an) verwandelt(st); else setztAb(st); }
/** Die Augen des Wolfskopfs. Beim Überziehen lodern sie auf, bei Bewegung ziehen sie eine Spur aus Licht. */
export function wolfsaugen(st: Stage, O: [number, number][], x: number, y: number): void {
  const R = st.regel, seit = R ? st.t - R.seit : 9, f = (st.calm ? 1 : .9 + .1 * Math.sin(st.t * 3.1)) * (1 + 1.6 * Math.exp(-seit * 5)), A = st.r.add;
  for (const [u, v] of O) { A.glow(x + u, y + v, 21 * f, BERNSTEIN[1], .95, .5); A.glow(x + u, y + v, 6, BERNSTEIN[0], 1.7, .8); if (st.unterwegs && !st.calm) st.r.lines.seg(K.FUNKE, x + u - 74, y + v + 10, x + u, y + v, 3.4, 5, ...BERNSTEIN, .9); }
  if (O[0]) st.r.lights.push({ x: x + O[0][0] + 60, y: y + O[0][1] + 10, r: 260, s: .10 * f, c: BERNSTEIN[1] });
}

// ---------- Schneider ----------
/** Der Faden schlägt im Ziel ein. */
function sticht(st: Stage, a: Actor): void { const [x, y] = a.jetzt(a.size * .55); N.funken(st, x, y, 6, { pal: ROT, tempo: [120, 520], leben: [.1, .35] }); st.licht(x, y, 240, ROT[1], .5, .3); }
function naehte(st: Stage, R: Regel, schluessel: (u: number) => string): void {
  if (!R.naht.size || st.siegt) return; const [hx, hy] = st.heldOrt, reif = klemm(R.stiche / 10), weg = st.unterwegs, H: [number, number] = [hx + 34, hy - 118];
  for (const [u, seit] of R.naht) {
    const a = st.actors.get(schluessel(u)); if (!a || a.dead) continue; const [x, y] = a.jetzt(a.size * .55), da = klemm((st.t - seit) / .12), bebt = st.calm ? 0 : (weg ? 0 : 2.6 * reif * reif), je = Math.min(5, Math.max(1, Math.round(R.stiche / R.naht.size)));
    garn(st, bahn(H, [H[0] + (x - H[0]) * da, H[1] + (y - H[1]) * da], (1 - reif) * 62 * (weg ? .3 : 1), bebt, st.t), (.34 + .5 * reif) * (weg ? .55 : 1), .8 + .35 * reif);
    saum(st, x, y, -.95, 13 + 8 * je, je, 1, 0, .75 + .4 * reif, .62 + .12 * Math.min(3, a.size)); }
}
/** Die Schere fällt zu: Alle Fäden reißen, jede Naht springt auf. */
function aufgetrennt(st: Stage, R: Regel, ziele: number[], schluessel: (u: number) => string): void {
  const [hx, hy] = st.heldOrt; ziele.forEach((u, i) => { const a = st.actors.get(schluessel(u)); if (!a) return; const [x, y] = a.jetzt(a.size * .55), je = 5; R.naht.delete(u);
    if (st.tempo < 4) reisst(st, [hx + 34, hy - 118], [x, y], .02 * i); st.run(.45, q => saum(st, x, y, -.95, 30 + 14 * je, je, 1, klemm(q / .45) ** .5, 1.3, 1.2)); });
}

// ---------- Totengräber ----------
/** Wer aufsteht, wenn niemand Bestimmtes gefallen ist: jemand, dessen Bilder schon da sind. */
const NAMENLOS: EnemyId[] = ['butzemann', 'waechter', 'ritter', 'scheuche'];
let zahl = 0;
/** Ein Gefallener steigt aus der Erde. Liefert die Figur, die danach zuschlägt. */
export function steigtAuf(st: Stage, wer: EnemyId | null, look: Aussehen, x: number, y: number, key = `toter${zahl++}`): Actor {
  const da = NAMENLOS.filter(id => st.r.hatGegner(look(id).sprite)), id = wer && !look(wer).float && st.r.hatGegner(wer === 'ratte' ? 'ratte0' : look(wer).sprite) ? wer : da[Math.floor(Math.random() * da.length)] ?? 'scheuche', l = look(id), a = new Actor({ key, x, y, left: true, ...l, sprite: id === 'ratte' ? 'ratte0' : l.sprite, flip: -1 });
  a.born = st.t - 1; st.actors.set(a.key, a); const [u, v] = a.at(0);
  st.mod(a, 1e9, (_, q, o) => { const p = klemm(q / .16); o.z -= (1 - p) ** 2 * a.size * .45; o.tint = [.10, .30, .95, .62]; o.hi = Math.max(o.hi, .5); });
  st.run(1.6, q => { if (!st.actors.has(a.key)) return; const [X, Y] = a.at(a.size * .5); a.al = Math.min(a.al, .92); st.r.lights.push({ x: X, y: Y, r: 330, s: .55 * klemm(q / .1), c: GEIST[1] }); });
  N.splitter(st, u, v - 6, v, 10, { k: .8, kraft: 1, winkel: [-2.5, -.6], liegt: 1 }); N.staub(st, u, v, { r: 170, al: .7, dur: 1, farbe: ERDE }); N.kegel(st, u, v + 6, u, v - 300, 70, GEIST[1], .9, .3); N.glut(st, u, v - 30, 12, { pal: GEIST, weit: 60, steig: 150, dur: 1 }); st.licht(u, v - 60, 480, GEIST[1], 1, .5);
  return a;
}
/** Er hat zugeschlagen und zerfällt wieder zu Erde. */
export function sinktEin(st: Stage, a: Actor, delay: number): void {
  st.after(delay, () => { const [u, v] = a.at(0), h = a.size * 60; for (let i = 0; i < 3; i++) N.rauch(st, u + rnd(-20, 20), v - h * (.2 + .3 * i), { r: 46, weit: 30, n: 1, al: .8, dur: .8, steig: -20, farbe: ERDE }); N.glut(st, u, v - h * .5, 14, { pal: GEIST, weit: 50, steig: 170, dur: 1.1 }); });
  st.run(.28, q => { a.al = Math.max(0, 1 - q / .26); }, delay); st.after(delay + .3, () => st.actors.delete(a.key));
}
/** Wo die stehen, die bis zum Ende bei ihm bleiben: vor und neben ihm, frei von den Gefährten. */
const WACHE: [number, number][] = [[-2.7, -2.6], [-3.6, 3.4], [-5.3, -4.7]];
/** Einer bleibt: steht schon da, oder steigt jetzt an seinem Platz auf. */
export function diener(st: Stage, platz: number, wer: EnemyId | null, look: Aussehen): Actor {
  let funke = 0; const key = `diener${platz}`, da = st.actors.get(key); if (da) return da; const p = WACHE[platz] ?? WACHE[0]!, a = steigtAuf(st, wer, look, p[0], p[1], key);
  st.run(1e9, () => { if (!st.actors.has(key)) return; const [x, y] = a.at(a.size * .5); a.al = Math.min(a.al, .92); st.r.lights.push({ x, y, r: 230, s: .5 + (st.calm ? 0 : .06 * Math.sin(st.t * 1.7 + platz)), c: GEIST[1] });
    st.r.add.glow(x, y, a.size * 62, GEIST[1], .34 * a.al, .75); if (st.t > funke) { funke = st.t + .35; const [u, v] = a.at(0); N.glut(st, u, v - a.size * 20, 3, { pal: GEIST, weit: a.size * 16, steig: 110, dur: 1.2 }); } });
  return a;
}
/** Der Kampf ist aus: Alle, die geblieben sind, sinken zurück in die Erde. */
export function entlaesst(st: Stage): void { let n = 0; for (const [k, a] of [...st.actors]) if (k.startsWith('diener')) sinktEin(st, a, .5 + .25 * n++); }

// ---------- Rußgänger ----------
/** Doppelt oder nichts: Die Münze fliegt hoch, blitzt im Drehen und fällt auf den Hieb. */
function muenze(st: Stage, kopf: boolean, vor: number): void {
  if (st.tempo >= 4) return; const T = vor + .35;
  st.run(T, q => { const p = q / T, [hx, hy] = st.heldOrt, h = 4 * p * (1 - p) * 230, w = q * 26, X = hx + 70 + 40 * p, Y = hy - 190 - h, flach = p > .92 ? 1 : Math.abs(Math.cos(w)), b = 2 + 15 * flach;
    for (let i = -7; i <= 7; i++) { const l = b * Math.sqrt(1 - (i / 7.6) ** 2); st.r.lines.seg(K.LINE, X - l, Y + i * 2.1, X + l, Y + i * 2.1, 1.7, 2.4, ...GOLD, .95); } if (flach > .92) st.r.add.glow(X, Y, 60, GOLD[1], 1); st.r.lights.push({ x: X, y: Y, r: 260, s: .4 + .5 * flach, c: GOLD[1] }); });
  sfx.muenze(T / st.tempo); st.after(T, () => { const [hx, hy] = st.heldOrt, x = hx + 110, y = hy - 190; if (kopf) { N.funken(st, x, y, 26, { pal: GOLD, tempo: [200, 1100], leben: [.2, .7] }); st.licht(x, y, 700, GOLD[1], 1.3, .5); } else N.rauch(st, x, y, { r: 40, weit: 16, n: 2, al: .8, dur: .7, steig: 30, farbe: [.17, .15, .20] }); });
}
