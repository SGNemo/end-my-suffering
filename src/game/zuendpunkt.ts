/**
 * Zündpunkte der Builds: der seltene, große Moment, auf den ein Build hinspielt (`zuend` im Schritt, vergeben in `combat.ts`).
 * Jeder hat hier sein eigenes Bild aus den Bausteinen von `natur.ts`, `blitz.ts` und `pinsel.ts`, damit man den Build auch ohne Lesen erkennt.
 * Er kommt zum normalen Effekt des Glieds dazu, bringt genau ein kräftiges Licht mit. Das Impact-Bild dazu plant `bildplan.ts`, es ist das der Waffe oder des Elements.
 * `ahnung()` läuft je Bild und zeigt vorher, dass es gleich so weit ist.
 */
import type { Zuend } from '../core/combat.ts';
import type { V3 } from './gl.ts';
import type { Actor, Pal, Stage } from './stage.ts';
import { GOLD, LEAF, RED, TEAL } from './stage.ts';
import { K } from './shaders.ts';
import * as N from './natur.ts';
import { entladung } from './blitz.ts';
import { schereZu } from './naht.ts';
import { GELB, grundwelle } from './trommel.ts';
import { BERNSTEIN, FELL, laub, wolfsblick } from './rachen.ts';
import { pinselhieb } from './pinsel.ts';
import { leuchte } from './schein.ts';
import { BLUT, DONNER, KRIT } from './fx.ts';

const ERDE: V3 = [.42, .36, .31];
/** Derselbe Zündpunkt kommt höchstens so oft (Sekunden), sonst nutzt er sich ab. */
const PAUSE = 2.2;
const zuletzt = new Map<Zuend, number>();

type Bild = (st: Stage, T: Actor[]) => void;
const mitte = (a: Actor): [number, number, number] => { const [x, y] = a.at(a.size * .5); return [x, y, a.at(0)[1]]; };

const BILD: Record<Zuend, Bild> = {
  // Donnerschlag: Die gesammelte Ladung fährt durch die Klinge in den Boden, die Erde bricht auf
  groll: (st, T) => {
    const [x, y, b] = mitte(T[0]!);
    entladung(st, x, y, b, 0, DONNER, 'rueck', 1.5); entladung(st, x, y, b, .05, DONNER, 'boden', 1.5);
    leuchte(st, 'blitz', x, y, DONNER, { r: 1900, s: 2.4, lang: 1.6, wetter: 1 });
    N.splitter(st, x, b - 10, b, 26, { kraft: 1.5, glut: [1, .6, .15], liegt: 1.6 }); N.druck(st, x, b, 900, 1.4, ERDE); N.funken(st, x, y, 50, { pal: DONNER, tempo: [300, 1700], winkel: [-2.9, -.2], leben: [.3, 1], boden: b });
    st.shake(18); st.stoss(.07, x, y);
  },
  // Henker: ein Hieb von oben, wie ein Fallbeil
  henker: (st, T) => {
    const [x, y, b] = mitte(T[0]!);
    st.run(.19, q => { const k = Math.min(1, q / .06), al = q < .06 ? 1 : Math.max(0, 1 - (q - .06) / .13) ** 2, yo = -60 + (b + 60) * k; st.r.lines.seg(K.LINE, x, -60, x, yo, 1 + 1.6 * al, 34 * al, [.9, .25, .2], BLUT[1], BLUT[2], 1.5 * al); });
    pinselhieb(st, x + 40, y - 120, b, 1.1, BLUT, 1.05, 'schwert', .05);
    for (const dir of [1, -1]) N.spritzer(st, x, y, { r: 170, farbe: [.36, .01, .02], dir, boden: b, dur: .8, delay: .06 });
    leuchte(st, 'blut', x, y, BLUT, { r: 1500, s: 2.2, lang: 1.6, delay: .05 }); st.after(.06, () => { st.r.arena.spur('blut', x, b, 95, 1.2); N.druck(st, x, b, 620, .9, [.30, .05, .06]); st.shake(14); });
  },
  // Gewitterrüstung: Der Schild geht nicht kaputt, er fliegt den Gegnern entgegen
  schild: (st, T) => {
    const [hx, hy] = st.hero.at(1.35), b = st.hero.at(0)[1];
    st.run(.55, q => { const k = 1 - Math.exp(-q * 7), al = (1 - q / .55) ** 1.4; st.r.add.box(K.DOME, hx + 40 * k, hy, 132 + 620 * k, 150 + 210 * k, 1.15, 1.15, [], TEAL[0], TEAL[1], TEAL[2], 1.5 * al); });
    N.splitter(st, hx + 60, hy, b, 22, { farbe: [[.02, .10, .12], [.35, .95, .92]], kraft: 1.7, winkel: [-.9, .15], r: [5, 17], glut: [.2, .9, .85], liegt: 1.4 });
    T.forEach((a, i) => { const [x, y, g] = mitte(a); st.after(.12 + .05 * i, () => { N.funken(st, x, y, 16, { pal: TEAL, tempo: [200, 1100], boden: g }); st.flinch(a, 1.2); }); });
    leuchte(st, 'schild', hx + 120, hy, TEAL, { r: 1700, s: 2.3, vx: 1500, lang: 1.3 }); N.druck(st, hx + 40, b, 760, 1, [.30, .36, .38]); st.shake(12);
  },
  // Meute: Alle stürmen los, hinter jedem reißt es den Boden auf, am Ziel drei Krallen übereinander
  meute: (st, T) => {
    const [x, y, b] = mitte(T[0]!);
    for (const a of st.actors.values()) if (a.left && !a.dead && a !== st.hero) { const [ax, ay] = a.at(0); N.staub(st, ax, ay, { r: 150, al: .6, farbe: ERDE }); st.stream(a.at(1), () => T[0]!.at(1), GOLD, 14, .22); }
    [-.75, -.2, .35].forEach((w, i) => pinselhieb(st, x + 26 * (i - 1), y + 18 * (i - 1), b, w, GOLD, 1.35, 'kralle', .1 + .07 * i));
    leuchte(st, 'schlag', x, y, GOLD, { r: 1500, s: 1.9, lang: 1.5, delay: .1 }); st.after(.12, () => { N.druck(st, x, b, 700, 1, ERDE); N.funken(st, x, y, 30, { pal: GOLD, tempo: [250, 1200], boden: b }); st.shake(12); });
  },
  // Klingen: ein einziger dünner Schnitt durch die ganze Reihe
  serie: (st, T) => {
    const P = T.map(mitte), x0 = Math.min(...P.map(p => p[0])) - 330, x1 = Math.max(...P.map(p => p[0])) + 330, y = P[0]![1], hoch = 70;
    st.run(.26, q => { const k = Math.min(1, q / .06), al = q < .08 ? 1 : (1 - (q - .08) / .18) ** 2, xa = x0 + (x1 - x0) * k, ya = y + hoch - 2 * hoch * k; st.r.lines.seg(K.LINE, x0, y + hoch, xa, ya, 1 + .8 * al, 22 * al, [1, .8, .92], KRIT[1], KRIT[2], 1.8 * al); });
    P.forEach(([x, py, b], i) => { if (i) pinselhieb(st, x, py, b, i % 2 ? .4 : -.4, KRIT, .9, null, .05 + .05 * i); N.funken(st, x, py, 18, { pal: KRIT, tempo: [300, 1500], winkel: [-.8, .3], boden: b, delay: .06 }); });
    leuchte(st, 'schlag', P[0]![0], y, KRIT, { r: 1500, s: 2, vx: 900, lang: 1.2, delay: .05 });
  },
  // Gewitter: Der ganze Himmel reißt auf
  sturm: (st, T) => {
    const P = T.map(mitte), x = P.reduce((a, p) => a + p[0], 0) / P.length, [, y, b] = P[0]!;
    entladung(st, x, y, b, .02, DONNER, 'netz', 1.3);
    leuchte(st, 'blitz', x, y - 160, DONNER, { r: 2200, s: 2.2, lang: 1.5, wetter: 1, h: 160 }); st.after(.06, () => { N.druck(st, x, b, 820, 1, ERDE); st.shake(14); });
  },
  // Seuche: `fx.seuche` malt den Schwall schon, hier kommt nur das Gas dazu, das danach übers Feld kriecht
  pest: (st, T) => { for (const a of T) { const [x, , b] = mitte(a); st.r.arena.qualm('gas', x, b - 30, 210, .5); } },
  // Brand: Aus dem Feuerstoß (`fx.feuerstoss`, bringt sein Licht selbst mit) läuft eine Feuerwand nach beiden Seiten über den Boden
  brand: (st, T) => {
    const [x, , b] = mitte(T[0]!), F = Array.from({ length: 14 }, (_, i) => { const d = Math.floor(i / 2) + 1, s = i % 2 ? 1 : -1; return { x: x + s * (58 * d + 14 * Math.random()), y: b + 16 * Math.sin(i * 2.7), t: .05 + .045 * d, h: (250 - 20 * d) * (.85 + .3 * Math.random()), s: Math.random(), n: s * .12, l: .75 + .3 * Math.random() }; }).sort((p, q) => p.y - q.y);
    st.run(1.5, q => { for (const f of F) { const p = (q - f.t) / f.l; if (p > 0 && p < 1) N.feuer(st, f.x, f.y, f.h * Math.min(1, p * 7) * (1 - .45 * p), { saat: f.s, neigung: f.n, amp: 1.05 * Math.min(1, (1 - p) * 2.6) }); } });
    st.after(.1, () => { for (const s of [-1, 1]) { st.r.arena.spur('glut', x + 230 * s, b, 150, .8); st.r.arena.spur('russ', x + 230 * s, b, 170, .5); } });
  },
  // Kerzenprinz: Aus der vollen Krone fällt das Licht auf alle, wo es landet, steht eine Kerzenflamme
  krone: (st, T) => {
    const [hx, hy] = st.hero.at(1.9), P = T.map(mitte); N.glut(st, hx, hy, 40, { pal: GOLD, weit: 90, steig: 320, dur: 1.6 });
    P.forEach(([x, , b], i) => { const t0 = .1 + .06 * i; st.stream(st.hero.at(1.9), () => T[i]!.at(1), GOLD, 12, .24); st.run(1.3, q => { const p = (q - t0) / 1.1; if (p > 0 && p < 1) N.feuer(st, x, b, 330 * Math.min(1, p * 6) * (1 - .4 * p), { saat: .2 * i, neigung: 0, amp: 1.1 * Math.min(1, (1 - p) * 2.4) }); }); });
    leuchte(st, 'feuer', hx, hy, GOLD, { r: 1800, s: 2, vx: 1400, lang: 1.7 }); st.shake(8);
  },
  // Massengrab: Drei Risse gehen auf, aus jedem schlägt kaltes Licht und Erde
  grab: (st, T) => {
    const [x, , b] = mitte(T[0]!), KALT: Pal = [[.9, .97, 1], [.3, .55, 1], [.06, .16, .6]];
    [-190, 0, 190].forEach((d, i) => { const t0 = .05 * i; st.run(.9, q => { const p = (q - t0) / .8; if (p > 0 && p < 1) N.kegel(st, x + d, b + 10, x + d * .7, b - 420, 90, [.3, .55, 1], 1.3 * Math.min(1, p * 9) * (1 - p) ** 1.5); }); st.after(t0, () => { N.splitter(st, x + d, b, b, 10, { farbe: [[.05, .04, .035], [.3, .26, .22]], kraft: 1.2, liegt: 1.4 }); N.staub(st, x + d, b, { r: 170, al: .6, farbe: ERDE }); }); });
    leuchte(st, 'blitz', x, b - 60, KALT, { r: 1500, s: 1.8, lang: 1.6 }); st.shake(12);
  },
  // Schneider: Alle Fäden stehen einen Augenblick straff, zwei Klingen schließen sich, dann springt jede Naht auf
  schere: (st, T) => {
    const P = T.map(mitte), x0 = Math.min(...P.map(p => p[0])) - 260, x1 = Math.max(...P.map(p => p[0])) + 260, y = P[0]![1];
    schereZu(st, (x0 + x1) / 2, y, .07, Math.min(1100, (x1 - x0) * 1.1), BLUT, .4);
    P.forEach(([x, py, b], i) => { for (const dir of [1, -1]) N.spritzer(st, x, py, { r: 120, farbe: [.36, .01, .02], dir, boden: b, dur: .7, delay: .08 + .03 * i }); N.funken(st, x, py, 14, { pal: BLUT, tempo: [260, 1200], boden: b, delay: .07 }); });
    leuchte(st, 'schlag', (x0 + x1) / 2, y, BLUT, { r: 1600, s: 2, lang: 1.3, delay: .05 }); st.shake(12);
  },
  // Marsch: Der Boden ist das Fell. Drei Schläge laufen durch das ganze Feld, bei jedem steht der Staub in Reihen, beim dritten springt alles
  marsch: (st, T) => {
    const [hx, hy] = st.heldOrt, [x, y] = mitte(T[0]!);
    [0, .15, .30].forEach((t, i) => st.after(t, () => { grundwelle(st, hx + 30, hy, 1 + .35 * i, 1500, .42); st.shake(9 + 6 * i); for (let j = 0; j < 7; j++) { const X = hx + 170 + 190 * j; if (X < 1890) N.kegel(st, X, hy + 20 - 14 * i, X, hy - 150 - 90 * i, 46, GELB[1], (.55 + .25 * i) * (1 - .07 * j), .12); } }));
    st.run(1.1, q => { const al = Math.min(1, q / .08) * Math.min(1, (1.1 - q) / .4); st.r.lights.push({ x: hx + 40, y: hy - 90, r: 1200, s: (.4 + .7 * Math.exp(-(q % .15) * 14)) * al, c: GELB[1] }); });
    leuchte(st, 'schlag', x, y, GELB, { r: 1800, s: 1.2, lang: 1.6, wetter: .55, delay: .30 }); N.funken(st, x, y, 40, { pal: GELB, tempo: [260, 1600], leben: [.2, .8], delay: .30 }); st.welle(x, y, 1500, 26, .7);
  },
  // Jagd: Hinter ihr wird es schwarz, der Wolf tritt riesig daraus hervor, seine Augen gehen auf
  wolf: (st, T) => {
    const [hx, hy] = st.heldOrt, [x, y] = mitte(T[0]!), X = hx + 60, Y = hy - 300;
    for (let i = 0; i < 9; i++) { const w = i / 9 * 6.28; N.rauch(st, X + 190 * Math.cos(w), Y + 40 + 105 * Math.sin(w), { r: 150, weit: 46, n: 1, al: .9, dur: 1.25, steig: 26, farbe: FELL, delay: .012 * i }); }
    st.run(1.05, q => { const auf = Math.min(1, q / .10), al = Math.min(1, (1.05 - q) / .3); wolfsblick(st, X, Y - 10 * q, .98 + .10 * q, auf, al); st.r.lights.push({ x: X, y: Y + 60, r: 1000, s: .4 * auf * al, c: BERNSTEIN[1] }); });
    for (let i = 0; i < 3; i++) st.after(.09 * i, () => st.welle(X, Y + 40, 1300, 20 - 4 * i, .7)); // das Heulen (TON)
    leuchte(st, 'schlag', X, Y, BERNSTEIN, { r: 1700, s: 1.0, lang: 1.7, vx: 5200, wetter: .5 }); laub(st, hx + 40, hy, 22, 1.7, [-2.4, -.3]); N.funken(st, x, y, 34, { pal: BERNSTEIN, tempo: [260, 1500], leben: [.2, .8], delay: .12 }); st.shake(16);
  },
  // Blutpanzer: Das Licht der Heilung bricht als Strahl von oben auf den Gegner
  licht: (st, T) => {
    const [x, y, b] = mitte(T[0]!);
    st.run(.85, q => { const al = Math.min(1, q / .08) * (1 - q / .85) ** 1.3; N.kegel(st, x - 120, -80, x, b, 150, [.55, 1, .45], 1.5 * al); });
    leuchte(st, 'heil', x, y, LEAF, { r: 1500, s: 2.1, lang: 1.6, delay: .04 }); N.glut(st, x, y, 34, { pal: LEAF, weit: 130, steig: 260, dur: 1.8 }); N.druck(st, x, b, 560, .8, [.30, .36, .28]); st.shake(10);
  },
};

/** Zeigt den Zündpunkt. Gibt zurück, ob er wirklich zu sehen war, danach richtet sich der Ton. Ab Tempo 4× entfällt er. */
export function zuendet(st: Stage, z: Zuend, T: Actor[]): boolean {
  const t = zuletzt.get(z) ?? -9; if (!T.length || st.tempo >= 4 || st.t >= t && st.t - t < PAUSE * st.tempo) return false;
  zuletzt.set(z, st.t); BILD[z](st, T); return true;
}

/** Wie nah der Held seinem Zündpunkt ist, je Bild aufgerufen. `ladung` 0..1 (Donnergroll), `serie` kritische Treffer in Folge. (x, y) Mitte der Klinge. */
export function ahnung(st: Stage, x: number, y: number, ladung: number, serie: number): void {
  const A = st.r.add, t = st.calm ? 0 : st.t;
  if (ladung > 0) { const voll = ladung >= 1, k = voll ? 1.35 + .12 * Math.sin(t * 9) : ladung; A.glow(x, y, 46 + 74 * k, [1, .7, .2], .25 + .65 * k); if (voll) st.r.lights.push({ x, y, r: 420, s: .8, c: [1, .72, .25] }); }
  const n = serie % 3; for (let i = 0; i < n; i++) { const w = t * 3.4 + i * Math.PI, u = 74 * Math.cos(w), v = 24 * Math.sin(w); A.glow(x + u, y + v, 26, KRIT[1], .75); A.glow(x + u, y + v, 7, [1, .92, .97], 1.2); }
}
/** Der nächste Treffer auf diesen Gegner lässt seine Blutung platzen: Ein roter Strich steht über ihm. */
export function reif(st: Stage, a: Actor): void {
  const [x, y] = a.at(a.size + .55), k = st.calm ? .8 : .7 + .3 * Math.sin(st.t * 6), h = 34 + 10 * a.size;
  st.r.lines.seg(K.FUNKE, x, y - h * 1.7, x, y - h * .4, 5, 11, [1, .6, .5], RED[1], RED[2], 1.1 * k); st.r.add.glow(x, y - h * .4, 20, RED[1], .8 * k);
}
