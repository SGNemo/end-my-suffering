/** Von der Tinte befallene Gegner: Ein Teil ihres Körpers ist flache Tuschezeichnung. Hier steht, was ihre Regeln (`tinte` im Schritt) auf dem Platz zeigen.
 *  Tinte ist schwarz und nass, sie leuchtet nie. Was hell ist, kommt vom Papier darunter und bleibt dunkler als der Held. */
import type { Step } from '../core/combat.ts';
import type { V3 } from './gl.ts';
import { K } from './shaders.ts';
import { TODZEIT } from './gegnerbild.ts';
import { rauch, splitter, spritzer, staub } from './natur.ts';
import { leuchte } from './schein.ts';
import { LEAF, TEAL, type Actor, type Pal, type Stage } from './stage.ts';

export const TINTE: V3 = [.012, .012, .018], PAPIER: V3 = [.50, .50, .55];
const SCHWARZ: readonly [V3, V3] = [[.008, .008, .012], [.07, .07, .09]], BLASS: Pal = [[.80, .82, .90], [.42, .44, .54], [.10, .10, .16]], ERDE: V3 = [.30, .25, .21];
const BODENKRUME: readonly [V3, V3] = [[.05, .04, .03], [.30, .24, .19]];
const rnd = (a: number, b: number): number => a + Math.random() * (b - a);
/** Nasse Tinte spritzt nach beiden Seiten und bleibt als Fleck in der Arena. */
export function kleckst(st: Stage, x: number, y: number, boden: number, k = 1, dir = 0): void {
  for (const d of dir ? [dir] : [-1, 1]) spritzer(st, x, y, { r: 130 * k, dir: d, farbe: TINTE, boden, glanz: 1 });
  st.r.arena.spur('russ', x + rnd(-20, 20), boden, 70 * k, .55);
}
/** Je Bild aufgerufen: was ihnen anzusehen ist, solange es gilt. Wer wieder aufsteht, liegt in Tinte, die Blasen wirft; der Hirsch wirft beim Scharren Erde. */
const naechste = new WeakMap<Actor, number>();
export function befallen(st: Stage, a: Actor, x: number, y: number): void {
  if (a.pfand && !a.dead) schild(st, a); if (a.weich && !a.dead) tropft(st, a, x); const v = visier.get(a); if (v) { if (a.dead) visier.delete(a); else linie(st, a, v.ziel, v.seit); }
  if (a.mut && !a.dead && st.t >= (naechste.get(a) ?? 0)) { naechste.set(a, st.t + .22); rauch(st, x + rnd(-34, 34), y - rnd(10, a.size * 40), { r: rnd(20, 34), n: 1, weit: 10, al: .5, farbe: [.05, .05, .07], steig: 70, dur: 1 }); if (Math.random() < .3) st.r.arena.spur('russ', x + rnd(-40, 40), a.at(0)[1], 34, .2); return; } // angestachelt: Tinte steigt an ihm hoch
  const liegt = a.dead && a.wartet, scharrt = !a.dead && a.film?.reihe === 's' && !a.clip; if (!liegt && !scharrt) return;
  if (st.t < (naechste.get(a) ?? 0)) return; naechste.set(a, st.t + (liegt ? .34 : .46)); const [, b] = a.at(0);
  if (liegt) { if (st.t - a.dead > .8) { spritzer(st, x + rnd(-55, 55), b - 6, { r: rnd(28, 46), dir: Math.random() < .5 ? 1 : -1, farbe: TINTE, boden: b, glanz: 1 }); st.r.arena.spur('russ', x + rnd(-60, 60), b, 46, .3); } return; }
  staub(st, x - 62, b, { r: 95, al: .7, dur: .7, farbe: ERDE, zieht: 90 }); splitter(st, x - 58, b - 4, b, 4, { stoff: 'krume', farbe: BODENKRUME, r: [3, 9], kraft: .55, winkel: [-1.3, -.3], liegt: .6 }); st.shake(1.2);
}
/** Der Hirsch senkt den Kopf und scharrt, bis er losrennt oder stolpert. TON: Hufe scharren, Schnauben */
function scharrt(st: Stage, a: Actor): void {
  a.film = { reihe: 's', t0: st.t, dur: 12, u: p => p * 12 / .92 % 1 }; const [x, y] = a.at(1.5), [, b] = a.at(0);
  rauch(st, x - 95, y, { r: 40, n: 3, weit: 26, al: .4, farbe: [.62, .66, .78], steig: 8, zieht: -70, dur: 1.1, sanft: true }); staub(st, x - 60, b, { r: 150, al: .7, dur: .9, farbe: ERDE }); leuchte(st, 'schlag', x - 90, y, BLASS, { s: .9 });
}
/** Eine Kette hat ihn erwischt: Die Vorderbeine knicken ein, er rutscht und kommt wieder hoch. TON: Sturz, Hufe auf Stein */
function stolpert(st: Stage, a: Actor): void {
  a.clip = null; a.film = { reihe: 'd', t0: st.t, dur: 1.5, fest: true, u: p => .40 * Math.min(1, Math.sin(Math.PI * Math.min(1, p * 1.02)) * 1.5) }; const [x, y] = a.at(0);
  st.after(.26, () => { staub(st, x - 50, y, { r: 230, al: .85, dur: 1.1, farbe: ERDE }); splitter(st, x - 50, y - 6, y, 11, { stoff: 'krume', farbe: BODENKRUME, r: [4, 12], kraft: .8, liegt: .8 }); kleckst(st, x - 90, y - 24, y, .5, -1); leuchte(st, 'schlag', x - 40, y - 70, BLASS, { s: 1.5 }); st.shake(7); });
}
/** Der Torfmann stemmt sich aus seiner eigenen Tinte. TON: nasses Aufreißen, tiefes Stöhnen */
function steht(st: Stage, a: Actor): void {
  a.dead = 0; a.wartet = false; a.clip = null; a.film = { reihe: 'd', t0: st.t, dur: 1.15, fest: true, u: p => { const k = Math.max(0, (p - .06) / .94); return .74 * (1 - k * k * (3 - 2 * k)); } }; const [x, y] = a.at(0);
  kleckst(st, x, y - 14, y, .6); leuchte(st, 'schlag', x + 20, y - 90, BLASS, { s: 1.6 }); st.shake(4);
  st.after(.45, () => { kleckst(st, x - 30, y - 70, y, .4, -1); staub(st, x, y, { r: 150, al: .5, dur: .9, farbe: ERDE }); });
}
/** Der Todesschrei der Alraune: Er läuft als Welle durch die Luft und reißt die Kette ab. TON: gellender Schrei, plötzliche Stille */
function schreit(st: Stage, a: Actor, held: Actor): void {
  if (a.dead) { a.film = { reihe: 'd', t0: st.t, dur: .6, fest: true, u: p => .12 + .12 * p }; a.dead = st.t + .6 - .24 * TODZEIT; } // sie bäumt sich auf und schreit, erst danach fällt sie
  const [x, y] = a.at(a.size * .62), [, b] = a.at(0), [hx, hy] = held.at(1.6); st.after(.5, () => kleckst(st, x, b - 8, b, .3));
  for (let i = 0; i < 3; i++) st.after(i * .11, () => { st.welle(x, y, 620 - i * 90, 20, .55); st.ring(x, y, 30, 560 - i * 110, PAPIER, .55, .8, .55); });
  leuchte(st, 'schlag', x, y, BLASS, { s: 1.7 }); st.shake(9);
  st.after(.28, () => { st.welle(hx, hy, 240, 14, .3); splitter(st, hx + 40, hy, held.at(0)[1], 8, { stoff: 'fetzen', farbe: SCHWARZ, r: [4, 11], kraft: .7, winkel: [2.4, 3.9], liegt: .5 }); });
}
/** Der Weidenkerl zieht Wasser aus dem Boden: Es läuft als dünnes grünes Licht an ihm hoch. TON: Holz knarrt, Wasser zieht hoch */
function saugt(st: Stage, a: Actor): void {
  const [x, y] = a.at(0), hoch = a.size * .55; for (const d of [-1, 1]) st.stream([x + d * rnd(90, 150), y + rnd(-4, 10)], () => a.at(hoch), LEAF, 5, .7, d > 0 ? .12 : 0);
  leuchte(st, 'heil', x, y - 60, LEAF, { s: .6 }); splitter(st, x, y - 180, y, 4, { stoff: 'fetzen', farbe: [[.05, .10, .03], [.26, .40, .14]], r: [4, 9], kraft: .35, liegt: 1 });
}
// ---------- Akt 2: der Hofstaat ----------
const MESSING: Pal = [[1, .90, .66], [.86, .62, .28], [.24, .13, .04]], PORZELLAN: readonly [V3, V3] = [[.16, .15, .15], [.74, .71, .66]], VIOLETT: V3 = [.34, .10, .62], DAUNE: readonly [V3, V3] = [[.16, .16, .18], [.72, .72, .74]];
const kurz = (st: Stage, a: Actor, reihe: string, dur: number, u: (p: number) => number = p => p): void => { a.clip = null; a.film = { reihe, t0: st.t, dur, fest: reihe !== 's', u }; };
/** Wen der Lehnstuhl hält oder der Leibjäger getroffen hat: Er ist von seinem Platz weg, bis ihn jemand löst. */
const weg = new WeakMap<Actor, { x: number; y: number; z: number; rot: number; seit: number; los: number }>();
function entrueckt(st: Stage, g: Actor, x: number, y: number, z: number, rot: number, al: number): void {
  const w = { x, y, z, rot, seit: st.t, los: 0 }; weg.set(g, w); st.run(.5, (_, p) => { g.al = 1 + (al - 1) * p; });
  st.mod(g, 1e9, (_, q, o) => { if (weg.get(g) !== w && !w.los) return; const b = w.los ? (st.t - w.los) / .55 : 0; if (b >= 1) return; const e = Math.min(1, q / .42), k = (w.los ? 1 - b * b * (3 - 2 * b) : e * e * (3 - 2 * e)), h = w.los ? b : e; o.x += x * k; o.y += y * k; o.z += z * k + (x ? 1.5 : .3) * 4 * h * (1 - h); o.rot += rot * k + (x && k > .99 ? .05 * Math.sin(st.t * 9) : 0); });
}
function kommtFrei(st: Stage, g: Actor): void { const w = weg.get(g); if (!w) return; w.los = st.t; weg.delete(g); const von = g.al; st.run(.55, (_, p) => { g.al = von + (1 - von) * p; }); st.after(.55, () => { g.al = 1; g.mods = g.mods.filter(m => m.dur < 1e8); const [x, y] = g.at(0); staub(st, x, y, { r: 130, al: .6, dur: .8, farbe: ERDE }); }); }
/** Der Herold bläst: Der Ton drückt die Luft in Wellen über den Platz, wer ihn hört, dem steigt Tinte an den Beinen hoch. TON: verbeultes Horn, tief und schief */
function blaest(st: Stage, a: Actor, wer: Actor[]): void {
  kurz(st, a, 's', 1.15, p => p * .9); st.after(.34, () => { const [x, y] = a.at(a.size * .74), X = x - 96; for (let i = 0; i < 3; i++) st.after(i * .15, () => { st.welle(X, y, 460 - i * 60, 15, .5); st.ring(X, y, 16, 300 - i * 50, MESSING[1], .5, .8, .5); });
    leuchte(st, 'schlag', X, y, MESSING, { s: 1.2 }); staub(st, X - 40, a.at(0)[1], { r: 170, al: .5, dur: .9, farbe: ERDE, zieht: -80 }); st.shake(4); wer.forEach((w, i) => st.after(.12 + i * .08, () => { if (w === a || w.dead) return; w.mut = true; const [wx, wy] = w.at(0); kleckst(st, wx, wy - 10, wy, .45); st.flinch(w, .3, false); })); });
}
/** Eine Gans ist gefallen, die anderen bäumen sich auf. TON: Fauchen, viele Flügel */
function wuetend(st: Stage, wer: Actor[]): void { wer.forEach((w, i) => { if (w.dead) return; st.after(i * .07, () => { w.mut = true; kurz(st, w, 'a', .62, p => .40 * Math.sin(Math.PI * Math.min(1, p * 1.05)) ** .7); const [x, y] = w.at(w.size * .6), b = w.at(0)[1]; splitter(st, x, y, b, 9, { stoff: 'fetzen', farbe: DAUNE, r: [4, 10], kraft: .7, liegt: 1.4 }); kleckst(st, x, b - 6, b, .3); }); }); st.shake(3); }
/** Der Lehnstuhl greift sich einen Gefährten und zieht ihn auf seinen Sitz. TON: Holz ächzt, Polster reißt auf */
function packt(st: Stage, a: Actor, g?: Actor): void {
  st.act(a, .42, .5, .2); const [x, y] = a.at(a.size * .5), b = a.at(0)[1]; if (g && g !== st.hero) st.after(.36, () => { const [gx, gy] = g.at(g.size * .5); splitter(st, gx, gy, g.at(0)[1], 7, { stoff: 'holz', r: [4, 10], kraft: .7 }); st.shake(6); entrueckt(st, g, a.x - .55 - g.x, a.y - .42 - g.y, .72, .16, .92); });
  st.after(.8, () => { splitter(st, x - 40, y, b, 8, { stoff: 'fetzen', farbe: [[.10, .02, .03], [.44, .10, .12]], r: [5, 12], kraft: .5, liegt: 1.2 }); staub(st, x, b, { r: 180, al: .6, dur: .9, farbe: ERDE }); leuchte(st, 'schlag', x, y, BLASS, { s: .8 }); });
}
/** Der Leibjäger legt an. Worauf er zielt, sagt eine dünne Tuschelinie, die dichter wird, je näher der Schuss kommt. TON: Sehne spannt, Klacken */
const visier = new WeakMap<Actor, { ziel: Actor; seit: number }>();
export const zieltAuf = (a: Actor): Actor | undefined => visier.get(a)?.ziel;
const ZIELT = 3.4;
function legtAn(st: Stage, a: Actor, z: Actor): void { a.film = { reihe: 's', t0: st.t, dur: 30, u: p => p * 30 / 2.6 % 1 }; visier.set(a, { ziel: z, seit: st.t }); const [x, y] = a.at(a.size * .62); splitter(st, x - 60, y, a.at(0)[1], 3, { stoff: 'holz', r: [3, 6], kraft: .4 }); leuchte(st, 'schlag', x - 70, y, BLASS, { s: .7 }); }
function linie(st: Stage, a: Actor, z: Actor, seit: number): void {
  const [ax, ay] = a.at(a.size * .93), [zx, zy] = z.jetzt(z.size * .55), k = Math.min(1, (st.t - seit) / ZIELT), x0 = ax - 116, y0 = ay, n = 26, zi = 5 * (1 - k), wx = zi * Math.sin(st.t * 2.1), wy = zi * 1.6 * Math.sin(st.t * 1.7 + 1);
  for (let i = 0; i < n; i++) { const u = i / n, v = (i + .35 + .6 * k) / n; if (u > .1 + k * 1.2) break; const p = (q: number): [number, number] => [x0 + (zx + wx - x0) * q, y0 + (zy + wy - y0) * q], [xa, ya] = p(u), [xb, yb] = p(v), al = (.16 + .5 * k) * (1 - .4 * u); st.r.lines.seg(K.LINE, xa, ya, xb, yb, 1.1 + .8 * k, 3, PAPIER, PAPIER, TINTE, al); }
}
/** Ein Treffer reißt ihm die Waffe herum, der Bolzen geht in den Himmel. TON: Bolzen sirrt ins Leere */
function verzieht(st: Stage, a: Actor): void { visier.delete(a); kurz(st, a, 't', .9); const [x, y] = a.at(a.size * .7), b = a.at(0)[1]; bolzen(st, [x - 80, y], [x - 420, y - 620], .3); splitter(st, x - 70, y, b, 7, { stoff: 'holz', r: [3, 9], kraft: .8, liegt: 1 }); kleckst(st, x - 60, y, b, .4, -1); leuchte(st, 'schlag', x - 60, y, BLASS, { s: 1.1 }); st.shake(5); }
/** Schwarzer Bolzen mit hellem Kopf, dahinter kurz verwirbelte Luft. */
function bolzen(st: Stage, a: readonly [number, number], b: readonly [number, number], dur: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = (b[0] - a[0]) / l, s = (b[1] - a[1]) / l; st.run(dur + .16, q => { const u = Math.min(1, q / dur) * l, w = Math.max(0, 1 - Math.max(0, q - dur) / .16), t = Math.max(0, u - 330); st.r.lines.seg(K.LINE, a[0] + c * t, a[1] + s * t, a[0] + c * u, a[1] + s * u, 1.6, 10, PAPIER, [.3, .3, .34], TINTE, .55 * w); if (q < dur) { const h = Math.max(0, u - 74); st.r.lines.seg(K.LINE, a[0] + c * h, a[1] + s * h, a[0] + c * u, a[1] + s * u, 3.4, 5, [.86, .86, .9], [.5, .5, .55], TINTE, 1); } });
}
/** Der Schuss: durch den Gefährten hindurch in den Helden, `hit` Sekunden nach dem Aufruf. TON: Sehne schlägt, Bolzen trifft zweimal */
export function schiesst(st: Stage, a: Actor, held: Actor, wen: Actor | undefined, hit: number): void {
  visier.delete(a); st.act(a, hit * .45, .4); const los = hit * .45; st.after(los, () => { const [x, y] = a.at(a.size * .63), von: [number, number] = [x - 96, y], z = held.at(held.size * .5); leuchte(st, 'schlag', von[0], von[1], BLASS, { s: 1 }); staub(st, x - 60, a.at(0)[1], { r: 140, al: .5, dur: .8, farbe: ERDE });
    if (!wen) { bolzen(st, von, z, hit - los); return; } const m = wen.at(wen.size * .5), d = (hit - los) * .5; bolzen(st, von, m, d); st.after(d, () => { bolzen(st, m, z, d); st.flinch(wen, 1, false); spritzer(st, m[0], m[1], { r: 120, dir: -1, farbe: TINTE, boden: wen.at(0)[1], glanz: 1 }); entrueckt(st, wen, 0, 0, 0, -.34, .42); }); });
}
/** Der Mundschenk gießt den anderen ein. Heilung bleibt grün, auch hier. TON: Zinnkrug gluckert */
function schenkt(st: Stage, a: Actor, wer: Actor[]): void { kurz(st, a, 's', 1.2, p => p * .9); st.after(.4, () => { const [x, y] = a.at(a.size * .60); wer.forEach((w, i) => { if (w === a || w.dead) return; const z = (): [number, number] => w.at(w.size * .55); st.stream([x - 50, y], z, LEAF, 6, .55, i * .06); st.after(.5 + i * .06, () => { const [wx, wy] = z(); leuchte(st, 'heil', wx, wy, LEAF, { s: .7 }); }); }); spritzer(st, x - 50, y, { r: 60, dir: -1, farbe: TINTE, boden: a.at(0)[1], glanz: 1 }); }); }
/** Er wirft dem Helden den Becher Gift ins Gesicht. TON: Schwapp, Husten */
export const PROST = .5;
function prost(st: Stage, a: Actor, held: Actor): void { st.act(a, PROST * .7, .5); st.after(PROST * .55, () => { const [x, y] = a.at(a.size * .6), [hx, hy] = held.at(held.size * .7), von: [number, number] = [x - 60, y]; st.run(PROST * .45, (_, p) => { for (let i = 0; i < 5; i++) { const u = Math.max(0, p - i * .07), X = von[0] + (hx - von[0]) * u, Y = von[1] + (hy - von[1]) * u - 190 * u * (1 - u), v = Math.min(1, u + .06); st.r.lines.seg(K.LINE, X, Y, von[0] + (hx - von[0]) * v, von[1] + (hy - von[1]) * v - 190 * v * (1 - v), 6 - i * .8, 7, [.62, .36, .95], VIOLETT, [.05, .01, .10], .9); } }); });
  st.after(PROST, () => { const [x, y] = held.at(held.size * .7), b = held.at(0)[1]; for (const d of [-1, 1]) spritzer(st, x + 26, y, { r: 120, dir: d, farbe: VIOLETT, boden: b, glanz: 1, durch: .4 }); st.r.arena.spur('gift', x, b, 80, .5); leuchte(st, 'gift', x + 30, y, [[.8, .6, 1], [.5, .2, .9], [.12, .02, .24]], { s: 1 }); }); }
/** Der Hieb trifft die Maske der Zofe: Porzellan springt, sie selbst spürt kaum etwas. TON: Porzellan klirrt dumpf */
export function maskeFaengt(st: Stage, a: Actor): void { const [x, y] = a.at(a.size * .86), b = a.at(0)[1]; splitter(st, x - 10, y, b, 10, { stoff: 'knochen', farbe: PORZELLAN, r: [3, 9], kraft: .8, winkel: [2.2, 4.4], liegt: 1.4 }); leuchte(st, 'schlag', x - 30, y, BLASS, { s: 1 }); st.ring(x, y, 12, 90, PAPIER, .3, 1, .6); }
/** Der Hieb fährt durch den leeren Mantel: Staub und Fäden, kein Widerstand. */
export function insLeere(st: Stage, a: Actor): void { const [x, y] = a.at(a.size * .5), b = a.at(0)[1]; staub(st, x + 40, y + 60, { r: 120, al: .5, dur: .8, farbe: ERDE, zieht: 110 }); splitter(st, x + 30, y, b, 6, { stoff: 'fetzen', farbe: [[.12, .02, .03], [.48, .10, .13]], r: [4, 10], kraft: .7, winkel: [-1, .4], liegt: 1.2 }); }
// ---------- Akt 3: das Amt ----------
const ZETTEL: readonly [V3, V3] = [[.16, .15, .12], [.62, .57, .46]], WACHSROT: readonly [V3, V3] = [[.07, .008, .008], [.36, .05, .04]], ZAHN: readonly [V3, V3] = [[.24, .21, .15], [.78, .72, .58]], FLUEGEL: readonly [V3, V3] = [[.08, .05, .03], [.36, .25, .14]];
const zettel = (st: Stage, x: number, y: number, b: number, n: number, winkel?: [number, number]): void => splitter(st, x, y, b, n, { stoff: 'fetzen', farbe: ZETTEL, r: [5, 12], kraft: .6, winkel, liegt: 1.4 });
/** Der gepfändete Schild steht als dünner türkiser Bogen vor dem Pfänder, solange noch etwas davon da ist. */
function schild(st: Stage, a: Actor): void {
  const [x, y] = a.at(a.size * .46), w = a.size * 26, h = a.size * 52, k = Math.min(1, a.pfand! / 30), n = 14, al = (.22 + .5 * k) * a.al * (.88 + .12 * Math.sin(st.t * 3)); const p = (i: number): [number, number] => { const u = Math.PI * (.62 + .76 * i / n); return [x - 26 + w * Math.cos(u), y + h * Math.sin(u)]; };
  for (let i = 0; i < n; i++) { const [xa, ya] = p(i), [xb, yb] = p(i + 1), m = Math.sin(Math.PI * (i + .5) / n); st.r.lines.seg(K.LINE, xa, ya, xb, yb, 1.4 + 2 * k * m, 11, TEAL[0], TEAL[1], TEAL[2], al * (.35 + .65 * m)); }
}
/** Der weiche Wachsmann tropft, je weicher, desto mehr. */
function tropft(st: Stage, a: Actor, x: number): void { if (st.t < (naechste.get(a) ?? 0)) return; naechste.set(a, st.t + .9 / a.weich!); const b = a.at(0)[1], px = x + rnd(-42, 42); splitter(st, px, a.at(a.size * rnd(.35, .7))[1], b, 2, { stoff: 'krume', farbe: WACHSROT, r: [3, 6], kraft: .12, winkel: [1.2, 1.9], liegt: 1.6 }); st.r.arena.spur('russ', px, b, 26 + 5 * a.weich!, .22); }
/** Jeder Treffer macht das Wachs weicher: Er sackt ein Stück zusammen und bleibt so, bis er hart wird. TON: weicher, satter Schlag in Wachs */
export function weicher(st: Stage, a: Actor, n: number): void {
  if (a.weich === undefined) st.mod(a, 1e9, (_, q, o) => { const k = Math.min(1, (a.dead ? 0 : a.sackt ?? 0) / 8); o.sq += .10 * k; o.rot += .035 * k * Math.sin(q * 1.3); }); const von = a.sackt ?? 0; a.weich = n; st.run(n ? .25 : .5, (_, p) => { if (a.weich === n) a.sackt = von + (n - von) * p; });
}
/** Der Pfänder hakt den Schild vom Helden ab und hängt ihn sich vor. TON: Eisenhaken klirrt, Schild reißt ab */
function pfaendet(st: Stage, a: Actor, held: Actor, n: number): void {
  kurz(st, a, 's', 1.2, p => p * .9); st.after(.42, () => { const [hx, hy] = held.at(1.4); splitter(st, hx + 40, hy, held.at(0)[1], 6, { stoff: 'glas', r: [4, 10], kraft: .6, liegt: .4 }); st.stream([hx + 30, hy], () => a.at(a.size * .46), TEAL, 16, .5); leuchte(st, 'schlag', hx + 40, hy, TEAL, { s: 1.1 }); st.shake(5); st.after(.45, () => { a.pfand = n; const [x, y] = a.at(a.size * .46); st.ring(x - 40, y, 20, 130, TEAL[1], .35, 1, .7); }); });
}
/** Er lässt den Schild fallen, der Held bekommt ihn zurück. TON: Klirren */
function gibt(st: Stage, a: Actor, held: Actor): void { a.pfand = 0; const [x, y] = a.at(a.size * .46); st.stream([x - 30, y], () => held.at(1.4), TEAL, 18, .5); leuchte(st, 'schlag', x - 40, y, TEAL, { s: 1.2 }); st.after(.5, () => st.shieldUp(held)); }
/** Er dreht die Kurbel: Die Töne laufen als Wellen über den Platz, die anderen zucken im Takt. TON: verstimmte Drehorgel, zwei Takte */
function leiert(st: Stage, a: Actor, wer: Actor[]): void {
  kurz(st, a, 's', 1.3, p => p * 1.8 % .95); const [x, y] = a.at(a.size * .45); for (let i = 0; i < 4; i++) st.after(.15 + i * .24, () => { st.ring(x - 40, y, 14, 210 + i * 30, MESSING[1], .5, .7, .4); zettel(st, x - 50, y - 20, a.at(0)[1], 2, [2.4, 4]); });
  leuchte(st, 'schlag', x - 40, y, MESSING, { s: .8 }); wer.forEach((w, i) => { if (w === a || w.dead) return; st.mod(w, 1.1, (p, _, o) => { const k = Math.sin(Math.PI * p); o.x -= .10 * k * Math.abs(Math.sin(p * 18.8)); o.sq += .05 * k * Math.sin(p * 37.7); }, .2 + i * .06); st.after(.3 + i * .06, () => { const [wx, wy] = w.at(0); staub(st, wx, wy, { r: 90, al: .5, dur: .6, farbe: ERDE }); }); });
}
/** Die Schuldtruhe bricht auf, Zähne prasseln auf den Boden. TON: Riegel springt, eine Handvoll Zähne */
function offen(st: Stage, a: Actor, n: number): void { const [x, y] = a.at(a.size * .4), b = a.at(0)[1]; splitter(st, x, y, b, 8 + n * 2, { stoff: 'knochen', farbe: ZAHN, r: [5, 10], kraft: .9, liegt: 2.2 }); zettel(st, x, y - 20, b, 8); leuchte(st, 'schlag', x, y, MESSING, { s: 1.5 }); st.shake(6); }
/** Die Waage kippt. Schlägt sie für den Helden aus, läuft das Gewicht zu ihm, sonst steigt Tinte an ihm hoch. TON: Ketten rasseln, Schale schlägt auf */
function wiegt(st: Stage, a: Actor, held: Actor, du: boolean): void {
  kurz(st, a, 's', 1.4, p => du ? p * .47 : .5 + p * .47); st.after(.65, () => { const [x, y] = a.at(a.size * .42), X = x + (du ? -90 : 90), b = a.at(0)[1]; st.ring(X, y, 12, 120, MESSING[1], .4, .6, .7); leuchte(st, 'schlag', X, y, MESSING, { s: 1 }); st.shake(4);
    if (du) { st.stream([X, y], () => held.at(1.4), MESSING, 14, .5); st.after(.5, () => { const [hx, hy] = held.at(1.2); st.ring(hx, hy, 150, 30, MESSING[1], .4, 1, .7); }); } else { a.mut = true; kleckst(st, x, b - 8, b, .6); } });
}
/** Das Wachs wird wieder hart, die Beulen springen heraus. TON: Knistern */
function hart(st: Stage, a: Actor): void { weicher(st, a, 0); const [x, y] = a.at(a.size * .5); splitter(st, x, y, a.at(0)[1], 6, { stoff: 'krume', farbe: WACHSROT, r: [3, 8], kraft: .5, liegt: 1 }); st.ring(x, y, 40, 120, [.45, .10, .08], .3, 1, .5); }
/** Die Aktenmotte setzt sich an eine Karte: Schuppen und Papier rieseln. TON: Flügel schwirren, trockenes Nagen */
function nagt(st: Stage, a: Actor): void { kurz(st, a, 's', 1.2, p => p * 1.8 % .95); for (let i = 0; i < 3; i++) st.after(.2 + i * .25, () => { const [x, y] = a.at(a.size * .6); zettel(st, x - 30, y, a.at(0)[1], 3); }); }
/** Der Schreiber kennt diesen Schlag schon: Papier und Tinte fangen ihn auf. TON: Feder kratzt */
export function notiert(st: Stage, a: Actor): void { const [x, y] = a.at(a.size * .55), b = a.at(0)[1]; zettel(st, x - 20, y, b, 6, [2.3, 4.1]); spritzer(st, x - 20, y, { r: 70, dir: -1, farbe: TINTE, boden: b, glanz: 1 }); }
/** Zerfressene Wirkung: Die Karte trifft nur noch halb, Schuppen fallen aus dem Treffer. */
export function zernagt(st: Stage, a: Actor): void { const [x, y] = a.at(a.size * .6); splitter(st, x, y, a.at(0)[1], 6, { stoff: 'fetzen', farbe: FLUEGEL, r: [3, 8], kraft: .5, liegt: 1 }); }
/** Der Schlag landet auf dem gepfändeten Schild. */
export function faengtPfand(st: Stage, a: Actor): void { const [x, y] = a.at(a.size * .46); st.ring(x - 60, y, 14, 90, TEAL[1], .28, 1, .8); leuchte(st, 'schlag', x - 70, y, TEAL, { s: .8 }); }
/** Siegelkäfer kleben auf der Heilung: Wachs spritzt vom Helden, je Käfer ein Siegel. TON: Siegel drückt in Wachs */
export function versiegelt(st: Stage, held: Actor, n: number): void { for (let i = 0; i < Math.min(4, n); i++) st.after(i * .07, () => { const [x, y] = held.at(rnd(.9, 1.9)); splitter(st, x + rnd(-24, 24), y, held.at(0)[1], 4, { stoff: 'krume', farbe: WACHSROT, r: [4, 9], kraft: .4, liegt: 1 }); st.ring(x, y, 34, 8, [.5, .08, .06], .25, 1, .6); }); }
export function tinte(st: Stage, a: Actor, s: Pick<Step, 'tinte' | 'wen' | 'amount'>, held: Actor, wer: Actor[]): void {
  const g = s.wen && st.actors.get(s.wen);
  switch (s.tinte) {
    case 'scharrt': scharrt(st, a); break; case 'stolpert': stolpert(st, a); break; case 'steht': steht(st, a); break; case 'schrei': schreit(st, a, held); break; case 'saugt': saugt(st, a); break;
    case 'horn': blaest(st, a, wer); break; case 'wut': wuetend(st, wer); break; case 'packt': packt(st, a, g || undefined); break; case 'laesst': case 'zurueck': if (g) kommtFrei(st, g); if (s.tinte === 'laesst' && !a.dead) st.flinch(a, .6, false); break;
    case 'zielt': legtAn(st, a, g || held); break; case 'verzieht': verzieht(st, a); break; case 'schenkt': schenkt(st, a, wer); break; case 'prost': prost(st, a, held); break;
    case 'pfaendet': pfaendet(st, a, held, s.amount); break; case 'gibt': gibt(st, a, held); break; case 'leiert': leiert(st, a, wer); break; case 'offen': offen(st, a, s.amount); break; case 'wiegtdu': case 'wiegter': wiegt(st, a, held, s.tinte === 'wiegtdu'); break; case 'hart': hart(st, a); break; case 'nagt': nagt(st, a); break;
  }
}
