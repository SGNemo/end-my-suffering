/** Knusperhexe im Kampf: was am Ofen und mit den Truppen zu sehen ist. Kennt keine Regeln, bekommt nur Figuren und Werte. */
import { K } from './shaders.ts';
import { clamp, w2s } from './stage.ts';
import type { Actor, Pal, Stage } from './stage.ts';
import type { V3 } from './gl.ts';

export const ZUCKER: Pal = [[1, .90, .95], [1, .24, .56], [.55, .04, .26]], KRUME: Pal = [[1, .86, .66], [.86, .46, .22], [.36, .14, .08]];
const DUNST: V3 = [.62, .20, .36], weich = (t: number) => t * t * (3 - 2 * t);
/** Mitte der Ofentür und Rand des Schornsteins, aus dem Modell abgelesen (knusper.py, Drehung 248). */
export const tuer = (a: Actor): [number, number] => w2s(a.x - .32 * a.scale, a.y - .79 * a.scale, 1.2 * a.scale), schlot = (a: Actor): [number, number] => w2s(a.x + .26 * a.scale, a.y + .34 * a.scale, 3.12 * a.scale);
/** Risse nach dem Leben des Ofens, 0 bis 1. */
export const ofenBild = (a: Actor, leben: number): void => { a.fest = `ofen_${leben > .75 ? 0 : leben > .5 ? 1 : leben > .25 ? 2 : 3}`; };
/** Glut in jedem Bild: schwach, solange er leer ist. Sitzt jemand drin, pulsiert sie und es klopft von innen. */
export function ofenGlut(st: Stage, a: Actor, k: number, dx: number, dy: number): void {
  const [x, y] = tuer(a), t = st.t, v = a.voll ? 1 : .38, p = st.calm ? 1 : 1 + (a.voll ? .20 * Math.sin(t * 5.2) : .06 * Math.sin(t * 1.7)) + .05 * Math.sin(t * 13), s = v * p * k;
  st.r.lights.push({ x: x + dx - 30, y: y + dy + 20, r: 330 + 130 * v, s: .75 * s, c: [1, .26, .50] }); st.r.add.glow(x + dx, y + dy, 58, ZUCKER[1], .55 * s); st.r.add.glow(x + dx - 14, y + dy + 78, 120, ZUCKER[1], .30 * s, .22);
  if (a.voll && !st.calm && t - a.klopft > .95) { a.klopft = t; st.mod(a, .22, (q, _, o) => { o.rot += .022 * Math.sin(q * 12.6) * (1 - q); o.sq *= 1 + .02 * Math.sin(q * 6.3); }); st.sparks(x, y, 4, ZUCKER, { sp: [60, 260], life: [.2, .5] }); const [u, w] = schlot(a); st.smoke(u, w, 1.5, DUNST, .22, 14, 110); }
}
/** Lebkuchen fliegt zur Truppe, danach wächst sie bis zur Größe b. */
export function maesten(st: Stage, hexe: Actor, w: Actor, b: number, vor: number): void {
  const von = hexe.at(1.5); st.act(hexe, vor * .7, .35);
  st.run(vor, (_, p) => { const z = w.at(w.size * .8), k = weich(p), x = von[0] + (z[0] - von[0]) * k, y = von[1] + (z[1] - von[1]) * k - 190 * Math.sin(k * Math.PI); lebkuchen(st, x, y, 19, p * 9); });
  st.after(vor, () => { const z = w.at(w.size * .7), a = w.scale; st.sparks(z[0], z[1], 18, KRUME, { sp: [60, 380], grav: 900 }); st.flash(z[0], z[1], 120, ZUCKER[1], .9, .5, .8);
    st.run(.5, (_, p) => { w.scale = a + (b - a) * weich(p) + .06 * Math.sin(p * Math.PI); }); st.mod(w, .5, (p, _, o) => { o.sq *= 1 - .10 * Math.sin(p * 9.4) * (1 - p); }); st.after(.52, () => { w.scale = b; }); });
}
/** Ein Lebkuchenherz: zwei Bögen und eine Spitze aus Licht. */
function lebkuchen(st: Stage, x: number, y: number, r: number, w: number): void {
  const P: [number, number][] = [[0, 1], [-.95, .1], [-.85, -.55], [-.4, -.75], [0, -.35], [.4, -.75], [.85, -.55], [.95, .1], [0, 1]], c = .72 + .28 * Math.cos(w * .35), q = P.map(([a, b]) => [x + a * r * c, y + b * r] as const);
  st.r.add.glow(x, y, r * 2.8, ZUCKER[1], .5); st.r.add.glow(x, y, r, KRUME[1], 1.1); q.slice(1).forEach((b, i) => { const a = q[i]!; st.r.lines.seg(K.LINE, a[0], a[1], b[0], b[1], 2.2, 9, ...ZUCKER, 1); });
}
/** Der Ofen schiebt sich aus dem Boden. */
export function waechst(st: Stage, o: Actor): void {
  const [x, y] = w2s(o.x, o.y); const g = o.scale; o.scale = .1; st.run(.30, (_, p) => { o.scale = g * (.1 + .9 * weich(p)); }); st.after(.31, () => { o.scale = g; }); st.mod(o, .6, (p, _, q) => { q.sq *= 1 + .07 * Math.sin(p * 9.4) * (1 - p); }); st.dust(o.x - .5, o.y - .3, 0); st.dust(o.x + .5, o.y - .3, .06); st.sparks(x, y, 20, KRUME, { sp: [80, 460], ang: [-2.6, -.5], grav: 1300 }); st.flash(x, y - 60, 190, ZUCKER[1], 1, .5, 1.1); st.shake(6);
}
/** Der Ofen bricht unter der Truppe hervor, wirft sie hoch, verschluckt sie, versinkt und kommt neben der Hexe wieder hoch. Danach ist sie verborgen, der Ofen voll. Dauert schluckS. */
export const schluckS = 1.7;
export function verschlucken(st: Stage, hexe: Actor, w: Actor, ofen: Actor): void {
  const heim = { x: ofen.x, y: ofen.y }, g = ofen.scale, groesse = w.scale, [bx, by] = w2s(w.x, w.y); hexe.clip = null; st.act(hexe, .3, .5, .7); ofen.scale = .02; ofen.al = 0;
  // Der Boden glüht auf, die Truppe spürt es
  st.run(.42, (_, p) => { st.r.lights.push({ x: bx, y: by, r: 340, s: 1.1 * p, c: [1, .26, .50] }); st.r.add.glow(bx, by, 60 + 110 * p, ZUCKER[1], .9 * p, .28); }); st.mod(w, .36, (p, q, o) => { if (!st.calm) o.x += .05 * p * Math.sin(q * 70); }); st.dust(w.x, w.y, .12);
  st.after(.34, () => { ofen.x = w.x + .32 * g; ofen.y = w.y + .85 * g; ofen.al = 1; ofen.fest = 'ofen_a2'; w.schein = [.62, .12, .32]; st.run(.2, (_, p) => { ofen.scale = g * (.1 + .9 * weich(p)); }); st.sparks(bx, by, 34, KRUME, { sp: [140, 760], ang: [-2.8, -.3], grav: 1500, w: 5 }); st.flash(bx, by - 70, 230, ZUCKER[1], 1.3, .4, 1.3); st.shake(9); st.stoss(.02, bx, by); });
  // Hochgeworfen, dann kopfüber in die offene Tür
  st.mod(w, .72, (p, _, o) => { const k = weich(clamp((p - .35) / .65)); o.z += 2.5 * Math.sin(Math.min(1, p * 1.02) * Math.PI) + .55 * k; o.rot += 2.6 * k; }, .36); st.run(.72, (_, p) => { w.scale = groesse * (1 - .66 * clamp((p - .55) / .45)); w.al = 1 - clamp((p - .92) / .08); }, .36);
  st.after(1.08, () => { const T = tuer(ofen); w.al = 0; w.schein = null; ofen.fest = 'ofen_0'; st.halt(.07); st.shake(10); st.flash(T[0], T[1], 240, ZUCKER[1], 1.5, .4, 1.5); st.sparks(T[0], T[1], 34, ZUCKER, { sp: [120, 760] }); st.mod(ofen, .22, (p, _, o) => { o.sq *= 1 - .16 * Math.sin(p * Math.PI); }); });
  st.after(1.26, () => { w.scale = groesse; st.run(.14, (_, p) => { ofen.scale = g * (1 - .92 * weich(p)); }); st.dust(ofen.x, ofen.y - .3, 0); });
  st.after(1.42, () => { ofen.x = heim.x; ofen.y = heim.y; ofen.scale = g; ofen.voll = true; ofen.klopft = st.t; waechst(st, ofen); const [x, y] = schlot(ofen); for (let i = 0; i < 4; i++) st.smoke(x, y, 1.8, DUNST, .34, 20 + 6 * i, 150 + 40 * i); });
}
/** Der Ofen birst, die Truppe springt heraus und läuft an ihren Platz zurück. */
export function geborsten(st: Stage, ofen: Actor, w: Actor | null, wieder: number): void {
  const T = tuer(ofen); ofen.voll = false; ofen.fest = 'ofen_4'; if (st.darfBlitzen()) st.flash(T[0], T[1], 320, ZUCKER[1], 1.6, .4, 2); st.zerreissen(T[0], T[1], ZUCKER[1]); st.halt(.12); st.stoss(.045, T[0], T[1]); st.welle(T[0], T[1], 640, 12, .5); st.shake(13);
  st.sparks(T[0], T[1], 46, ZUCKER, { sp: [200, 1200] }); st.sparks(T[0], T[1], 40, KRUME, { sp: [160, 900], grav: 1500, life: [.4, 1.1], w: 5 }); for (let i = 0; i < 3; i++) st.smoke(T[0], T[1] - 40 * i, 1.6, DUNST, .3, 40, 120);
  if (!w) return; const dx = ofen.x - .5 - w.x, dy = ofen.y - 1.0 - w.y; w.al = 1; w.scale = wieder; st.mod(w, .85, (p, _, o) => { const k = 1 - weich(p); o.x += dx * k; o.y += dy * k; o.z += 1.7 * Math.sin(Math.min(1, p * 1.05) * Math.PI) + .4 * k; o.rot -= .5 * Math.sin(p * Math.PI); });
  st.after(.85, () => { st.dust(w.x, w.y, 0); st.heal(w, .05); });
}
/** Nicht gerettet: Der Ofen geht auf, die Kraft der Truppe strömt in die Hexe. Einschlag nach vor Sekunden. */
export function frisst(st: Stage, hexe: Actor, ofen: Actor, vor: number): void { satt(st, hexe, ofen, vor, 1); }
/** Ohne Truppe isst sie nur, was sie für sich gebacken hat. */
export function ausgebacken(st: Stage, hexe: Actor, ofen: Actor, vor: number): void { satt(st, hexe, ofen, vor, .5); }
function satt(st: Stage, hexe: Actor, ofen: Actor, vor: number, k: number): void {
  const T = tuer(ofen), [x, y] = schlot(ofen); st.mod(ofen, .5, (p, _, o) => { o.sq *= 1 - .09 * Math.sin(p * Math.PI * 3) * (1 - p); }); st.act(hexe, vor * .6, .5, .4);
  st.flash(T[0], T[1], 190, k === 1 ? [1, .12, .22] : ZUCKER[1], .8 + .5 * k, .5, .8 + .6 * k); st.stream(T, () => hexe.at(1.7), ZUCKER, Math.round(28 * k), vor + .15); for (let i = 0; i < 5; i++) st.smoke(x, y, 2.2, k === 1 ? [.30, .06, .12] : DUNST, .5 * k, 26 + 7 * i, 200 + 40 * i);
  st.after(vor, () => { const h = hexe.at(1.6); st.flash(h[0], h[1], 230, ZUCKER[1], 1.4, .5, 1.5); st.ring(h[0], h[1], 130, 30, ZUCKER[1], .4, 1.2, 1); });
}
