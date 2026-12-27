/** Knusperhexe im Kampf: was am Ofen und mit den Truppen zu sehen ist. Kennt keine Regeln, bekommt nur Figuren und Werte. */
import { ding } from './dinge.ts';
import * as N from './natur.ts';
import { clamp, w2s } from './stage.ts';
import type { Actor, Pal, Stage } from './stage.ts';
import type { V3 } from './gl.ts';

export const ZUCKER: Pal = [[1, .90, .95], [1, .24, .56], [.55, .04, .26]], KRUME: Pal = [[1, .86, .66], [.86, .46, .22], [.36, .14, .08]];
/** Echtes Ofenfeuer, nur an den Spitzen noch rosa. */ const HERD: Pal = [[1, .90, .70], [1, .36, .20], [.72, .05, .20]], RUSS: V3 = [.26, .20, .22], MEHL: V3 = [.66, .56, .46];
const DUNST: V3 = [.62, .20, .36], weich = (t: number) => t * t * (3 - 2 * t);
/** Mitte der Ofentür und Rand des Schornsteins, aus dem Modell abgelesen (knusper.py, Drehung 248). */
export const tuer = (a: Actor): [number, number] => w2s(a.x - .32 * a.scale, a.y - .79 * a.scale, 1.2 * a.scale), schlot = (a: Actor): [number, number] => w2s(a.x + .26 * a.scale, a.y + .34 * a.scale, 3.12 * a.scale);
/** Risse nach dem Leben des Ofens, 0 bis 1. */
export const ofenBild = (a: Actor, leben: number): void => { a.fest = `ofen_${leben > .75 ? 0 : leben > .5 ? 1 : leben > .25 ? 2 : 3}`; };
/** Glut in jedem Bild: schwach, solange er leer ist. Sitzt jemand drin, pulsiert sie und es klopft von innen. */
export function ofenGlut(st: Stage, a: Actor, k: number, dx: number, dy: number): void {
  if (a.al < .3 || a.scale < .35) return; const [x, y] = tuer(a), t = st.t, v = a.voll ? 1 : .38, p = st.calm ? 1 : 1 + (a.voll ? .20 * Math.sin(t * 5.2) : .06 * Math.sin(t * 1.7)) + .05 * Math.sin(t * 13), s = v * p * k;
  st.r.lights.push({ x: x + dx - 30, y: y + dy + 20, r: 330 + 130 * v, s: .75 * s, c: [1, .26, .50] }); st.r.add.glow(x + dx, y + dy, 58, HERD[1], .34 * s);
  for (let i = 0; i < (a.voll ? 4 : 2); i++) { const u = a.voll ? i / 3 * 2 - 1 : i * 2 - 1; N.feuer(st, x + dx + 22 * u * (a.voll ? 1 : .6), y + dy + 40, (a.voll ? 128 - 40 * Math.abs(u) : 62) * (.92 + .1 * Math.sin(t * 4 + i * 2)), { pal: HERD, amp: (a.voll ? .85 : .5) * k, saat: i * .27 + .1, neigung: a.voll ? -.16 : 0 }); }
  if (a.voll && !st.calm && t - a.klopft > .95) { a.klopft = t; st.mod(a, .22, (q, _, o) => { o.rot += .022 * Math.sin(q * 12.6) * (1 - q); o.sq *= 1 + .02 * Math.sin(q * 6.3); }); N.funken(st, x, y, 7, { pal: HERD, tempo: [80, 420], winkel: [2.2, 4.6], boden: a.at(0)[1] }); const [u, w] = schlot(a); N.rauch(st, u, w, { r: 42, weit: 16, n: 2, al: .7, steig: 90, dur: 2, farbe: RUSS }); }
}
/** Lebkuchen fliegt zur Truppe, danach wächst sie bis zur Größe b. */
export function maesten(st: Stage, hexe: Actor, w: Actor, b: number, vor: number): void {
  const von = hexe.at(1.5); st.act(hexe, vor * .7, .35);
  st.run(vor, (_, p) => { const z = w.at(w.size * .8), k = weich(p), x = von[0] + (z[0] - von[0]) * k, y = von[1] + (z[1] - von[1]) * k - 190 * Math.sin(k * Math.PI); lebkuchen(st, x, y, 19, p * 9); });
  st.after(vor, () => { const z = w.at(w.size * .7), a = w.scale; N.splitter(st, z[0], z[1], w.at(0)[1], 26, { stoff: 'krume', kraft: .7, winkel: [-3, -.1], r: [5, 17] }); N.rauch(st, z[0], z[1], { r: 54, weit: 40, n: 3, al: .45, dur: 1, farbe: MEHL }); st.licht(z[0], z[1], 420, ZUCKER[1], .9, .5);
    st.run(.5, (_, p) => { w.scale = a + (b - a) * weich(p) + .06 * Math.sin(p * Math.PI); }); st.mod(w, .5, (p, _, o) => { o.sq *= 1 - .10 * Math.sin(p * 9.4) * (1 - p); }); st.after(.52, () => { w.scale = b; }); });
}
/** Ein Lebkuchenherz mit Zuckerguss, ihm folgen Krümel und Mehl. */
function lebkuchen(st: Stage, x: number, y: number, r: number, w: number): void { ding(st, 'herz', 0, x, y, r * 6.4, w * .6, { rot: .5 * Math.sin(w * .7), rand: [.6, .16, .32] }); if (Math.random() < .3) N.splitter(st, x, y, y + 260, 1, { stoff: 'krume', kraft: .2, r: [4, 9], liegt: .2 }); st.r.lights.push({ x, y, r: 260, s: .5, c: ZUCKER[1] }); }
/** Der Ofen schiebt sich aus dem Boden. */
export function waechst(st: Stage, o: Actor): void {
  const [x, y] = w2s(o.x, o.y); const g = o.scale; o.scale = .1; st.run(.30, (_, p) => { o.scale = g * (.1 + .9 * weich(p)); }); st.after(.31, () => { o.scale = g; }); st.mod(o, .6, (p, _, q) => { q.sq *= 1 + .07 * Math.sin(p * 9.4) * (1 - p); }); st.dust(o.x - .5, o.y - .3, 0); st.dust(o.x + .5, o.y - .3, .06); N.splitter(st, x, y, y + 12, 22, { stoff: 'stein', k: 1.1 }); N.splitter(st, x, y, y + 12, 26, { stoff: 'krume', k: 1.2 }); N.staub(st, x, y + 6, { r: 300, al: .75, dur: 1.5 }); st.licht(x - 40, y - 80, 700, HERD[1], 1.4, .7); st.shake(8);
}
/** Der Ofen bricht unter der Truppe hervor, wirft sie hoch, verschluckt sie, versinkt und kommt neben der Hexe wieder hoch. Danach ist sie verborgen, der Ofen voll. Dauert schluckS. */
export const schluckS = 1.7;
export function verschlucken(st: Stage, hexe: Actor, w: Actor, ofen: Actor): void {
  const heim = { x: ofen.x, y: ofen.y }, g = ofen.scale, groesse = w.scale, [bx, by] = w2s(w.x, w.y); hexe.clip = null; st.act(hexe, .3, .5, .7); ofen.scale = .02; ofen.al = 0;
  // Der Boden glüht auf, die Truppe spürt es
  st.run(.42, (_, p) => { st.r.lights.push({ x: bx, y: by, r: 340, s: 1.1 * p, c: [1, .26, .50] }); st.r.add.glow(bx, by, 60 + 110 * p, ZUCKER[1], .9 * p, .28); }); st.mod(w, .36, (p, q, o) => { if (!st.calm) o.x += .05 * p * Math.sin(q * 70); }); st.dust(w.x, w.y, .12);
  st.after(.34, () => { ofen.x = w.x + .32 * g; ofen.y = w.y + .85 * g; ofen.al = 1; ofen.fest = 'ofen_a2'; w.schein = [.62, .12, .32]; st.run(.2, (_, p) => { ofen.scale = g * (.1 + .9 * weich(p)); }); N.splitter(st, bx, by, by + 14, 30, { stoff: 'stein', k: 1.25 }); N.splitter(st, bx, by, by + 14, 34, { stoff: 'krume', k: 1.3 }); N.druck(st, bx, by, 520, .9); N.explosion(st, bx, by - 50, { r: 120, pal: HERD, rauch: RUSS, dur: .7 }); st.shake(11); st.stoss(.02, bx, by); });
  // Hochgeworfen, dann kopfüber in die offene Tür
  st.mod(w, .72, (p, _, o) => { const k = weich(clamp((p - .35) / .65)); o.z += 2.5 * Math.sin(Math.min(1, p * 1.02) * Math.PI) + .55 * k; o.rot += 2.6 * k; }, .36); st.run(.72, (_, p) => { w.scale = groesse * (1 - .66 * clamp((p - .55) / .45)); w.al = 1 - clamp((p - .92) / .08); }, .36);
  st.after(1.08, () => { const T = tuer(ofen); w.al = 0; w.schein = null; ofen.fest = 'ofen_0'; st.halt(.07); st.shake(10); N.explosion(st, T[0] - 20, T[1], { r: 120, pal: HERD, rauch: RUSS, dur: .8 }); N.funken(st, T[0], T[1], 24, { pal: HERD, winkel: [2.2, 4.4], boden: ofen.at(0)[1] }); st.mod(ofen, .22, (p, _, o) => { o.sq *= 1 - .16 * Math.sin(p * Math.PI); }); });
  st.after(1.26, () => { w.scale = groesse; st.run(.14, (_, p) => { ofen.scale = g * (1 - .92 * weich(p)); }); st.dust(ofen.x, ofen.y - .3, 0); });
  st.after(1.42, () => { ofen.x = heim.x; ofen.y = heim.y; ofen.scale = g; ofen.voll = true; ofen.klopft = st.t; waechst(st, ofen); const [x, y] = schlot(ofen); for (let i = 0; i < 4; i++) N.rauch(st, x, y, { r: 46 + 14 * i, weit: 20, n: 2, al: .75, steig: 110 + 40 * i, dur: 2.2, farbe: RUSS, delay: .1 * i }); });
}
/** Der Ofen birst, die Truppe springt heraus und läuft an ihren Platz zurück. */
export function geborsten(st: Stage, ofen: Actor, w: Actor | null, wieder: number): void {
  const T = tuer(ofen); ofen.voll = false; ofen.fest = 'ofen_4'; if (st.darfBlitzen()) st.flash(T[0], T[1], 320, ZUCKER[1], 1.6, .4, 2); st.zerreissen(T[0], T[1], ZUCKER[1]); st.halt(.12); st.stoss(.045, T[0], T[1]); st.shake(16); const b = ofen.at(0)[1];
  N.explosion(st, T[0], T[1] - 20, { r: 215, pal: HERD, rauch: RUSS, dur: 1.4 }); N.druck(st, T[0], b, 760, 1.2); N.splitter(st, T[0], T[1], b, 34, { stoff: 'stein', k: 1.4, glut: HERD[1], kraft: 1.2 }); N.splitter(st, T[0], T[1], b, 44, { stoff: 'krume', k: 1.4, kraft: 1.2 }); N.funken(st, T[0], T[1], 34, { pal: HERD, boden: b });
  if (!w) return; const dx = ofen.x - .5 - w.x, dy = ofen.y - 1.0 - w.y; w.al = 1; w.scale = wieder; st.mod(w, .85, (p, _, o) => { const k = 1 - weich(p); o.x += dx * k; o.y += dy * k; o.z += 1.7 * Math.sin(Math.min(1, p * 1.05) * Math.PI) + .4 * k; o.rot -= .5 * Math.sin(p * Math.PI); });
  st.after(.85, () => { st.dust(w.x, w.y, 0); st.heal(w, .05); });
}
/** Sie hat genug genascht: Die Truppe fliegt im Bogen von ihr zurück an ihren Platz, so dünn wie zuvor. */
export function spuckt(st: Stage, hexe: Actor, w: Actor): void {
  const dx = hexe.x - 1 - w.x, dy = hexe.y - w.y; w.al = 1; w.scale = 1; st.mod(w, .8, (p, _, o) => { const k = 1 - weich(p); o.x += dx * k; o.y += dy * k; o.z += 1.9 * Math.sin(Math.min(1, p * 1.05) * Math.PI) + .9 * k; o.rot -= 1.1 * Math.sin(p * Math.PI); });
  const [x, y] = hexe.at(1.4); N.splitter(st, x, y, hexe.at(0)[1], 16, { stoff: 'krume', k: 1, kraft: .8 }); st.after(.8, () => st.dust(w.x, w.y, 0));
}
/** Nicht gerettet: Der Ofen geht auf, die Kraft der Truppe strömt in die Hexe. Einschlag nach vor Sekunden. */
export function frisst(st: Stage, hexe: Actor, ofen: Actor, vor: number): void { satt(st, hexe, ofen, vor, 1); }
/** Ohne Truppe isst sie nur, was sie für sich gebacken hat. */
export function ausgebacken(st: Stage, hexe: Actor, ofen: Actor, vor: number): void { satt(st, hexe, ofen, vor, .5); }
function satt(st: Stage, hexe: Actor, ofen: Actor, vor: number, k: number): void {
  const T = tuer(ofen), [x, y] = schlot(ofen); st.mod(ofen, .5, (p, _, o) => { o.sq *= 1 - .09 * Math.sin(p * Math.PI * 3) * (1 - p); }); st.act(hexe, vor * .6, .5, .4);
  st.flash(T[0], T[1], 190, k === 1 ? [1, .12, .22] : ZUCKER[1], .8 + .5 * k, .5, .8 + .6 * k); for (let i = 0; i < 5; i++) N.rauch(st, x, y, { r: 50 + 13 * i, weit: 24, n: 2, al: .85 * k, steig: 130 + 36 * i, dur: 2.4, farbe: RUSS, delay: .06 * i });
  // Eine Feuerzunge schlägt aus der Tür zu ihr hinüber
  const n = Math.round(4 * k); for (let i = 0; i < n; i++) N.kugel(st, T, hexe.at(1.7), vor * (.55 + .45 * i / n), { r: 16 + 9 * k, pal: HERD, bogen: 40 + 26 * (i % 3), delay: vor * .4 * i / n }); N.splitter(st, T[0], T[1], ofen.at(0)[1], Math.round(20 * k), { stoff: 'krume' });
  st.after(vor, () => { const h = hexe.at(1.6); st.flash(h[0], h[1], 230, ZUCKER[1], 1.4, .5, 1.5); N.glut(st, h[0], h[1], Math.round(30 * k), { pal: HERD, weit: 90 }); N.rauch(st, h[0], h[1], { r: 90, weit: 70, n: 3, al: .5, dur: 1.6, farbe: RUSS }); });
}
