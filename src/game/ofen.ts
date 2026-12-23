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
/** Zuckerstange aus Licht vom Stock der Hexe bis zum Haken an der Truppe, rosa und weiß gestreift. */
function stange(st: Stage, a: [number, number], b: [number, number], k: number, al: number): void {
  const n = 34, P: [number, number][] = []; for (let i = 0; i <= n; i++) { const u = i / n * k, h = 120 * Math.sin(u * Math.PI); P.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - h]); }
  const e = P[n]!, H = 26; for (let i = 1; i <= 9; i++) { const w = -Math.PI / 2 - i * .38; P.push([e[0] + H * Math.cos(w), e[1] + H + H * Math.sin(w)]); }
  for (let i = 1; i < P.length; i++) { const [p, q] = [P[i - 1]!, P[i]!], hell = i % 4 < 2; st.r.lines.seg(K.LINE, p[0], p[1], q[0], q[1], 6, 9, hell ? [1, .97, .98] : [.95, .10, .38], hell ? [.8, .5, .62] : [.8, .06, .30], ZUCKER[2], al); }
}
/** Der Ofen schiebt sich aus dem Boden. */
export function waechst(st: Stage, o: Actor): void {
  const [x, y] = w2s(o.x, o.y); const g = o.scale; o.scale = .1; st.run(.30, (_, p) => { o.scale = g * (.1 + .9 * weich(p)); }); st.after(.31, () => { o.scale = g; }); st.mod(o, .6, (p, _, q) => { q.sq *= 1 + .07 * Math.sin(p * 9.4) * (1 - p); }); st.dust(o.x - .5, o.y - .3, 0); st.dust(o.x + .5, o.y - .3, .06); st.sparks(x, y, 20, KRUME, { sp: [80, 460], ang: [-2.6, -.5], grav: 1300 }); st.flash(x, y - 60, 190, ZUCKER[1], 1, .5, 1.1); st.shake(6);
}
/** Gewöhnlicher Angriff: Die Zuckerstange schnellt vor und schlägt zu. */
export function stangenhieb(st: Stage, hexe: Actor, z: Actor, hit: number): void {
  const a = hexe.at(1.7), b = z.at(z.size * .55); st.act(hexe, hit * .6, .35, .15); st.run(hit + .22, q => stange(st, a, [b[0] + 20, b[1]], weich(clamp(q / hit)), clamp((hit + .22 - q) / .16)));
}
/** Die Stange hakt die Truppe ein und zieht sie im Bogen in den Ofen. Danach ist sie verborgen, der Ofen voll. Dauert ziehenS. */
export const ziehenS = 1.75;
export function ziehen(st: Stage, hexe: Actor, w: Actor, ofen: Actor): void {
  const a = hexe.at(1.7), W = w.at(w.size * .7), T = tuer(ofen), groesse = w.scale, von = { x: w.x, y: w.y }; let los = false; hexe.clip = null; st.act(hexe, .3, .4, .9);
  st.after(.25, () => { ofen.fest = 'ofen_a1'; }); st.after(.36, () => { ofen.fest = 'ofen_a2'; });
  // Wurf der Stange, Haken, Zug
  st.run(1.5, q => { const wurf = clamp((q - .2) / .28), zug = weich(clamp((q - .62) / .72)); if (q < .2) return; const p: [number, number] = [W[0] + (T[0] - W[0]) * zug, W[1] + (T[1] - W[1]) * zug - 130 * Math.sin(zug * Math.PI)]; stange(st, a, p, wurf, clamp((1.42 - q) / .1)); });
  st.after(.48, () => { st.flash(W[0], W[1], 130, ZUCKER[1], 1.2, .3, 1.1); st.sparks(W[0], W[1], 14, ZUCKER, { sp: [80, 480] }); st.flinch(w, .8); st.shake(5); });
  st.after(.62, () => { los = true; w.schein = [.62, .12, .32]; });
  // Ziel in Weltmaßen vor der Tür, dabei schrumpft die Figur in den Ofen hinein
  st.mod(w, 1.4, (_, q, o) => { if (!los) return; const k = weich(clamp((q - .62) / .72)); o.x += (ofen.x - .32 - von.x) * k; o.y += (ofen.y - .9 - von.y) * k; o.z += .55 * k + 2.0 * Math.sin(k * Math.PI); o.rot += 1.5 * k; });
  st.run(1.4, q => { const k = clamp((q - 1.0) / .34); w.scale = groesse * (1 - .72 * k); w.al = 1 - clamp((q - 1.24) / .1); });
  st.after(1.34, () => { w.al = 0; w.schein = null; ofen.voll = true; ofen.klopft = st.t; ofen.fest = 'ofen_a1'; st.flash(T[0], T[1], 220, ZUCKER[1], 1.5, .4, 1.5); st.sparks(T[0], T[1], 34, ZUCKER, { sp: [120, 760] }); const [x, y] = schlot(ofen); for (let i = 0; i < 4; i++) st.smoke(x, y, 1.8, DUNST, .34, 20 + 6 * i, 150 + 40 * i); });
  st.after(1.44, () => { ofen.fest = 'ofen_0'; st.halt(.05); st.shake(8); st.mod(ofen, .35, (p, _, o) => { o.sq *= 1 + .06 * Math.sin(p * 9.4) * (1 - p); }); st.after(.1, () => { w.scale = groesse; }); });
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
