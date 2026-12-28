/** Von der Tinte befallene Gegner: Ein Teil ihres Körpers ist flache Tuschezeichnung. Hier steht, was ihre Regeln (`tinte` im Schritt) auf dem Platz zeigen.
 *  Tinte ist schwarz und nass, sie leuchtet nie. Was hell ist, kommt vom Papier darunter und bleibt dunkler als der Held. */
import type { Step } from '../core/combat.ts';
import type { V3 } from './gl.ts';
import { TODZEIT } from './gegnerbild.ts';
import { rauch, splitter, spritzer, staub } from './natur.ts';
import { leuchte } from './schein.ts';
import { LEAF, type Actor, type Pal, type Stage } from './stage.ts';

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
export function tinte(st: Stage, a: Actor, was: NonNullable<Step['tinte']>, held: Actor): void {
  if (was === 'scharrt') scharrt(st, a); else if (was === 'stolpert') stolpert(st, a); else if (was === 'steht') steht(st, a); else if (was === 'schrei') schreit(st, a, held); else saugt(st, a);
}
