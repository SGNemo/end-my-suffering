/** Gegner und Truppen: wie schwer jeder ist, wie er angreift, zuckt und stirbt. Kennt keine Spielregeln.
 *  Je Figur ein Eintrag in `WESEN`. Wer keinen hat, bewegt sich wie bisher. */
import { GEGNER, gegnerName, ruheZeit } from './gegnerbild.ts';
import { farbe } from './schein.ts';
import type { V3 } from './gl.ts';
import { TINTE } from './tinte.ts';
import { druck, feuer, funken, glut, kugel, rauch, splitter, spritzer, staub } from './natur.ts';
import { ICE, LEAF, TEAL, w2s, type Actor, type Pal, type Pose, type Stage } from './stage.ts';

const klemm = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), weich = (t: number): number => t * t * (3 - 2 * t);
type Gang = 'wucht' | 'satz' | 'taumel' | 'fern';
export interface Wesen {
  gang: Gang;
  /** Sekunden bis zum Einschlag seines eigenen Angriffs bei Tempo 1. Höchstens .64, so lange reserviert `pace.ts` für einen Angriff. */ hit: number;
  /** 0 federleicht, 1 kaum zu bewegen. */ schwer: number;
  /** Was an seinem Rückweg anders ist als bei der Gangart. */ heim?: Partial<Heimweg>;
  /** Wie hoch der Anlauf bei `wucht` springt. */ hoch?: number;
  /** Doppelschritte auf dem Heimweg, ganze Zahl. */ schritte?: number;
  /** So viel früher bleibt er vor dem Opfer stehen: Langes trifft mit der Spitze. */ weit?: number;
  /** Farben seiner Kugel bei `fern`, Höhe, aus der sie kommt. */ schuss?: [() => Pal, number];
  /** Sekunden, die der Tote liegen bleibt, bevor er vergeht. */ liegt: number;
  /** Was wegfliegt, wenn er getroffen wird. (x, y) Mitte, `dir` weg vom Angreifer, k Stärke. */ ab(st: Stage, x: number, y: number, boden: number, dir: number, k: number): void;
  /** Sein Schlag trifft. (x, y) Mitte des Opfers. */ trifft(st: Stage, x: number, y: number, boden: number, dir: number, trocken: boolean): void;
  /** Er schlägt am Boden auf, `fall` Sekunden nach dem Tod. */ stirbt(st: Stage, x: number, boden: number, fall: number): void;
  /** Abstand der Atemzüge in Sekunden und Ort des Mauls: vor der Figur, über dem Boden (Bildpunkte). */ atem?: [number, number, number];
}
const WARM: V3 = [1, .60, .30], KALT: V3 = [.50, .66, 1], STROH: V3 = [.86, .70, .42], SAND: V3 = [.78, .68, .58], FELL: readonly [V3, V3] = [[.06, .06, .07], [.34, .33, .34]], HALM: readonly [V3, V3] = [[.05, .08, .03], [.26, .34, .16]];
const FEDER: readonly [V3, V3] = [[.02, .02, .03], [.20, .18, .24]];
/** Licht, das langsam verglimmt, damit Staub und Bruchstücke so lange zu sehen sind, wie sie fliegen. Eins je Effekt. */
const schein = (st: Stage, x: number, y: number, r: number, c: V3, s: number, dur: number, delay = 0): void => st.run(dur, (q, p) => { const k = s * Math.min(1, q * 30) * (.45 * Math.exp(-q * 9) + .55 * (1 - p) ** 1.3) * (st.calm ? .6 : 1); st.r.lights.push({ x, y, r: r * 1.5, s: k * 1.15, c: farbe(c) }); st.r.add.glow(x, y, r * .3, c, .16 * k); }, delay);
/** Figuren ohne Blut: ein Biss reißt nur ihren Stoff heraus. */ export const TROCKEN = new Set(['scheuche', 'kerze', 'ritter', 'lebmann', 'gummi', 'nussknacker', 'apfel', 'irrlichtG', 'irrlicht', 'ofen', 'spiegel', 'licht', 'knochen', 'ranke', 'maeher', 'zinn', 'falada', 'spindelspinne', 'butzemann', 'alraune', 'weidenkerl', 'torfmann', 'lehnstuhl', 'leermantel']);
/** Tritt oder Landung: Staubkranz, bei Schweren mit Erdbrocken und Beben. */
const tritt = (st: Stage, x: number, y: number, k: number, delay: number): void => { st.after(delay, () => { staub(st, x, y, { r: 210, k, al: .8, dur: 1, farbe: SAND }); if (k > .45) schein(st, x, y - 30, 300 * k + 80, [.72, .74, .86], .7 * k, .6); if (k > .6) splitter(st, x, y - 4, y, 5, { k, stoff: 'stein', kraft: .5, r: [4, 11], liegt: .5 }); }); };
/** Trockene Dornenranken brechen und fliegen weg. */
const ranken = (st: Stage, x: number, y: number, b: number, dir: number, k: number): void => { splitter(st, x, y, b, 9 * k, { stoff: 'holz', r: [3, 10], kraft: .75, winkel: dir > 0 ? [-1.5, .1] : [-3.2, -1.6], liegt: .9 }); staub(st, x, b, { r: 110, al: .35, farbe: SAND, k: .7 }); };
const wolf: Omit<Wesen, 'hit' | 'schwer'> = { gang: 'satz', liegt: .7, atem: [2.6, 46, 58],
  ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 7 * k, { stoff: 'fetzen', farbe: FELL, r: [4, 10], kraft: .7, winkel: dir > 0 ? [-1.3, .1] : [-3.2, -1.8], liegt: .6 }); },
  trifft: (st, x, y, b, dir, trocken) => { if (!trocken) spritzer(st, x, y, { r: 170, dir, boden: b }); splitter(st, x, y, b, 5, { stoff: 'fetzen', r: [4, 10], kraft: .7, liegt: .5 }); staub(st, x - dir * 50, b, { r: 190, al: .8, dur: 1, farbe: SAND }); schein(st, x, y, 529, [1, .46, .28], 1.71, 0.8); st.shake(6); },
  stirbt: (st, x, b, f) => { st.after(f * .8, () => { staub(st, x, b, { r: 210, al: .8, farbe: SAND }); splitter(st, x, b - 20, b, 6, { stoff: 'fetzen', farbe: FELL, r: [4, 10], kraft: .5 }); schein(st, x, b - 50, 436, KALT, 1.08, 1.05); }); } };
const VENOM: Pal = [[.93, .80, 1], [.66, .30, 1], [.30, .06, .62]], BLECH: Pal = [[1, .98, .92], [1, .72, .34], [.8, .28, .05]], MOOR: V3 = [.13, .20, .09], GRUEN: V3 = [.36, .95, .55], ROT: V3 = [1, .46, .28], weiss: readonly [V3, V3] = [[.40, .36, .36], [.95, .90, .90]];
/** Alles, was am Boden zerfällt: Bruchstücke nach allen Seiten, Staub, ein Licht. */
const auf = (st: Stage, x: number, b: number, c: V3, r: number, farbe: V3 = SAND): void => { staub(st, x, b, { r, al: .75, dur: 1, farbe }); schein(st, x, b - 60, r * 2.1, c, 1.3, 1.2); };
const seite = (dir: number): [number, number] => dir > 0 ? [-1.7, .1] : [-3.25, -1.45];
/** Biss oder Schnitt kleiner Tiere. */
const klein = (st: Stage, x: number, y: number, b: number, dir: number, trocken: boolean, r = 115): void => { if (!trocken) spritzer(st, x, y, { r, dir, boden: b }); staub(st, x - dir * 40, b, { r: 130, al: .7, dur: .8, farbe: SAND }); schein(st, x, y, 400, ROT, 1.3, .6); st.shake(5); };
/** Schwerer Schlag: Druckwelle, Steine, Staub, Beben. */
const schwer = (st: Stage, x: number, y: number, b: number, k: number, c: V3 = WARM): void => { druck(st, x, b, 560 * k, .42 * k, SAND); /* der Staub bleibt dünn, sonst steht der Gegner als Lehmklumpen da */ splitter(st, x, b - 10, b, 16 * k, { stoff: 'stein', r: [4, 13] }); schein(st, x, y + 20, 700 * k, c, 2.1, 1); st.stoss(.03 * k, x, y); st.halt(.04 * k); st.shake(13 * k); };
const ratte = (blech: boolean): Wesen => ({ gang: 'satz', hit: .38, schwer: .1, liegt: .35, heim: { weg: .7, hoch: .5, staub: .3 },
  ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 6 * k, { stoff: 'fetzen', farbe: FELL, r: [3, 8], kraft: .7, winkel: seite(dir), liegt: .5 }); if (blech) funken(st, x, y - 14, 9 * k, { pal: BLECH, boden: b, k: .7 }); },
  trifft: (st, x, y, b, dir, t) => klein(st, x, y, b, dir, t),
  stirbt: (st, x, b, f) => { splitter(st, x, b - 40, b, 6, { stoff: 'fetzen', farbe: FELL, r: [4, 10], kraft: .7 }); if (blech) splitter(st, x, b - 60, b, 3, { stoff: 'blech', r: [9, 15], kraft: .7, liegt: 1.2 }); else splitter(st, x, b - 50, b, 3, { stoff: 'holz', r: [4, 9], kraft: .7 }); st.after(f * .8, () => auf(st, x, b, WARM, 130)); } });
const kroete = (saft: V3): Omit<Wesen, 'hit'> => ({ gang: 'wucht', schwer: .7, liegt: .6, hoch: 1.9, heim: { hoch: 1.2, weg: .95, bild: ['a5', 'a2', 'a3', 'a6'], staub: .5, beben: 3 },
  ab: (st, x, y, b, dir, k) => { spritzer(st, x, y, { r: 125 * k, dir, farbe: saft, boden: b, glanz: 1 }); },
  trifft: (st, x, y, b, dir) => { schwer(st, x, y, b, .65); for (const d of [-1, 1]) spritzer(st, x, b - 14, { r: 190, dir: d, farbe: saft, boden: b, glanz: 1 }); },
  stirbt: (st, x, b, f) => st.after(f, () => { for (const d of [-1, 1]) spritzer(st, x, b - 24, { r: 210, dir: d, farbe: saft, boden: b, glanz: 1 }); auf(st, x, b, KALT, 180); st.shake(6); }) });
/** Farben als Funktion: `stage.ts` lädt diese Datei, bevor es seine Farben kennt. */
const licht = (pal: () => Pal): Omit<Wesen, 'hit' | 'schuss'> => ({ gang: 'fern', schwer: .05, liegt: 0,
  ab: (st, x, y, b, _d, k) => { funken(st, x, y, 14 * k, { pal: pal(), boden: b, k: .8 }); glut(st, x, y, 6 * k, { pal: pal(), weit: 40, steig: 70, dur: 1 }); },
  trifft: (st, x, y, b) => { funken(st, x, y, 34, { pal: pal(), boden: b }); rauch(st, x, y, { r: 62, weit: 55, n: 3, al: .4, farbe: pal()[1], steig: 60, dur: 1 }); glut(st, x, y, 12, { pal: pal(), weit: 60, steig: 90, dur: 1.2 }); schein(st, x, y, 620, pal()[1], 1.9, .8); st.shake(6); },
  stirbt: (st, x, b) => { funken(st, x, b - 80, 40, { pal: pal(), boden: b }); glut(st, x, b - 80, 30, { pal: pal(), weit: 60, steig: 130, dur: 1.8 }); rauch(st, x, b - 80, { r: 80, weit: 60, al: .4, farbe: pal()[1], steig: 90, dur: 1.6 }); schein(st, x, b - 80, 620, pal()[1], 1.8, 1.5); } });
/** Schwere in Rüstung, Holz oder Tuch: `teile` ist, was von ihnen abspringt. */
type Teile = (st: Stage, x: number, y: number, b: number, k: number, winkel?: [number, number]) => void;
const brocken = (teile: Teile, k: number, c: V3): Omit<Wesen, 'hit'> => ({ gang: 'wucht', schwer: .85, liegt: .75, hoch: 1.5, heim: { hoch: 1.05, weg: 1.05, beben: 5 },
  ab: (st, x, y, b, dir, j) => teile(st, x, y, b, .5 * j, seite(dir)),
  trifft: (st, x, y, b) => schwer(st, x, y, b, k, c),
  stirbt: (st, x, b, f) => { teile(st, x, b - 95, b, .8); st.after(f, () => { teile(st, x, b - 20, b, .9); druck(st, x, b, 440 * k, .6, SAND); schein(st, x, b - 60, 560, c, 1.7, 1.4); st.shake(10 * k); }); } });
const HALME: readonly [V3, V3] = [[.30, .20, .06], [.92, .74, .36]], LUMPEN: readonly [V3, V3] = [[.06, .05, .04], [.34, .29, .22]];
const holz: Teile = (st, x, y, b, k, winkel) => { splitter(st, x, y, b, 16 * k, { stoff: 'holz', r: [4, 13], winkel, liegt: 1.3 }); splitter(st, x, y, b, 5 * k, { stoff: 'holz', farbe: [[.22, .02, .03], [.72, .12, .12]], r: [6, 14], winkel, liegt: 1.3 }); };
const blech: Teile = (st, x, y, b, k, winkel) => { splitter(st, x, y, b, 10 * k, { stoff: 'blech', r: [8, 20], kraft: .85, winkel, liegt: 1.4 }); funken(st, x, y, 24 * k, { pal: BLECH, boden: b }); if (k > .75) rauch(st, x, y, { r: 80, weit: 50, al: .4, farbe: [.55, .66, .95], steig: 70, dur: 1.5 }); };
const tuch: Teile = (st, x, y, b, k, winkel) => { splitter(st, x, y, b, 11 * k, { stoff: 'fetzen', farbe: [[.03, .05, .05], [.20, .30, .28]], r: [6, 16], winkel, liegt: 1 }); splitter(st, x, y, b, 6 * k, { stoff: 'glas', r: [4, 9], winkel }); glut(st, x, y, 9 * k, { pal: LEAF, weit: 60, steig: 80, dur: 1.3 }); };
const feder: Teile = (st, x, y, b, k, winkel) => { splitter(st, x, y - 50, b, 15 * k, { stoff: 'fetzen', farbe: weiss, r: [4, 10], kraft: .8, winkel, liegt: 1.4 }); splitter(st, x, y - 50, b, 8 * k, { stoff: 'fetzen', farbe: [[.02, .12, .08], [.12, .55, .38]], r: [6, 14], kraft: .8, winkel, liegt: 1.4 }); splitter(st, x, y, b, 6 * k, { stoff: 'fetzen', farbe: FELL, r: [4, 11], kraft: .7, winkel }); };
const WACHS: V3 = [.92, .82, .60], GELEE: V3 = [.80, .07, .25], SAFT: V3 = [.55, .16, .10], ZUCKER: V3 = [.95, .82, .84];
const LIVREE: readonly [V3, V3] = [[.10, .02, .03], [.44, .10, .13]], LINNEN: readonly [V3, V3] = [[.14, .13, .11], [.62, .57, .48]], LEDER: readonly [V3, V3] = [[.05, .035, .025], [.30, .20, .13]], DAUNEN: readonly [V3, V3] = [[.16, .16, .18], [.70, .70, .72]];
const KLEINE: Record<string, Wesen> = {
  ratte0: ratte(true), ratte1: ratte(true), ratte2: ratte(true), pfeifratte: ratte(false),
  moorkroete: { ...kroete(MOOR), hit: .48 }, kroete: { ...kroete([.10, .22, .24]), hit: .38 },
  irrlichtG: { ...licht(() => LEAF), hit: .36, schuss: [() => LEAF, 1.5] }, irrlicht: { ...licht(() => LEAF), hit: .3 },
  // Der Apfel rollt: jeder Satz zurück ist ein Überschlag
  apfel: { gang: 'satz', hit: .4, schwer: .1, liegt: .4, heim: { n: 2, weg: .7, hoch: .8, um: false, salto: 0, staub: .3 },
    ab: (st, x, y, b, dir, k) => { spritzer(st, x, y, { r: 95 * k, dir, farbe: SAFT, boden: b, durch: .5 }); splitter(st, x, y, b, 6 * k, { stoff: 'krume', farbe: [[.45, .36, .18], [.96, .88, .62]], r: [4, 9], winkel: seite(dir) }); },
    trifft: (st, x, y, b, dir, t) => klein(st, x, y, b, dir, t, 135),
    stirbt: (st, x, b) => { for (const d of [-1, 1]) spritzer(st, x, b - 40, { r: 150, dir: d, farbe: SAFT, boden: b, durch: .5 }); splitter(st, x, b - 45, b, 12, { stoff: 'krume', farbe: [[.45, .36, .18], [.96, .88, .62]], r: [5, 14], liegt: 1.3 }); splitter(st, x, b - 45, b, 8, { stoff: 'krume', farbe: [[.25, .01, .03], [.80, .08, .12]], r: [6, 14], liegt: 1.3 }); rauch(st, x, b - 40, { r: 62, weit: 50, al: .4, farbe: [.55, .25, .90], steig: 50, dur: 1.3 }); schein(st, x, b - 40, 440, [.80, .45, .85], 1.5, 1); } },
  kerze: { gang: 'taumel', hit: .52, schwer: .35, liegt: .6, heim: { salto: undefined },
    ab: (st, x, y, b, dir, k) => { spritzer(st, x, y, { r: 110 * k, dir, farbe: WACHS, boden: b, glanz: .8, durch: .4 }); splitter(st, x, y, b, 8 * k, { stoff: 'wachs', r: [4, 11], winkel: seite(dir), liegt: 1.2 }); },
    trifft: (st, x, y, b) => { funken(st, x, y, 26, { boden: b }); splitter(st, x, y, b, 7, { stoff: 'wachs', r: [4, 9], kraft: .7 }); glut(st, x, y, 9, { weit: 50, steig: 80, dur: 1 }); schein(st, x, y, 560, [1, .56, .22], 1.8, .7); st.shake(7); },
    stirbt: (st, x, b, f) => { splitter(st, x, b - 90, b, 14, { stoff: 'wachs', r: [6, 16], liegt: 1.6 }); rauch(st, x, b - 150, { r: 40, n: 3, weit: 14, al: .6, farbe: [.62, .62, .70], steig: 95, dur: 2, sanft: true }); schein(st, x, b - 90, 480, [1, .60, .28], 1.5, 1.4); st.after(f, () => { for (const d of [-1, 1]) spritzer(st, x, b - 14, { r: 150, dir: d, farbe: WACHS, boden: b, glanz: .8, durch: .4 }); staub(st, x, b, { r: 140, al: .5, farbe: SAND }); }); } },
  ritter: { ...brocken(blech, .95, [.85, .84, 1]), hit: .6 },
  lebmann: { gang: 'taumel', hit: .52, schwer: .1, liegt: .4, heim: { n: 3, weg: .75, hoch: .6, staub: .28 },
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 14 * k, { stoff: 'krume', r: [3, 9], winkel: seite(dir) }); splitter(st, x, y, b, 3 * k, { stoff: 'krume', farbe: weiss, r: [3, 6], winkel: seite(dir) }); },
    trifft: (st, x, y, b, dir, t) => { klein(st, x, y, b, dir, t); splitter(st, x, y, b, 6, { stoff: 'krume', r: [3, 7], kraft: .6 }); },
    stirbt: (st, x, b, f) => { splitter(st, x, b - 50, b, 26, { stoff: 'krume', r: [5, 16], liegt: 1.5 }); splitter(st, x, b - 50, b, 6, { stoff: 'krume', farbe: [[.45, .05, .12], [.98, .30, .42]], r: [5, 9], liegt: 1.5 }); schein(st, x, b - 40, 430, WARM, 1.5, 1.1); st.after(f * .7, () => staub(st, x, b, { r: 150, al: .7, farbe: ZUCKER })); } },
  gummi: { gang: 'wucht', hit: .54, schwer: .5, liegt: .55, hoch: 1.9, heim: { n: 3, weg: 1.05, hoch: 1.0, bild: ['a5', 'a1', 'a2', 'a6'], staub: .4, beben: 2 },
    ab: (st, x, y, b, dir, k) => { spritzer(st, x, y, { r: 140 * k, dir, farbe: GELEE, boden: b, durch: .9 }); },
    trifft: (st, x, y, b) => { schwer(st, x, y, b, .65, [1, .50, .55]); for (const d of [-1, 1]) spritzer(st, x, b - 18, { r: 160, dir: d, farbe: GELEE, boden: b, durch: .9 }); },
    stirbt: (st, x, b, f) => { spritzer(st, x, b - 80, { r: 190, dir: 1, farbe: GELEE, boden: b, durch: .9 }); schein(st, x, b - 70, 480, [1, .50, .60], 1.5, 1.4); st.after(f, () => { for (const d of [-1, 1]) spritzer(st, x, b - 18, { r: 210, dir: d, farbe: GELEE, boden: b, durch: .9 }); }); } },
  nussknacker: { ...brocken(holz, .95, WARM), hit: .58 },
  waechter: { ...brocken(tuch, .8, GRUEN), hit: .58, atem: [4.2, 24, 150] },
  musikanten: { ...brocken(feder, 1.05, [.80, .92, .80]), hit: .6 },
  // Halme fliegen, ihre Krallen reißen von oben: Blut statt Druckwelle
  roggenmuhme: { ...brocken((st, x, y, b, k, winkel) => { splitter(st, x, y, b, 16 * k, { stoff: 'holz', farbe: HALME, r: [3, 10], kraft: .8, winkel, liegt: 1.4 }); splitter(st, x, y, b, 4 * k, { stoff: 'fetzen', farbe: LUMPEN, r: [4, 11], winkel }); }, .5, [1, .80, .46]), hit: .52, schwer: .45,
    trifft: (st, x, y, b, dir, t) => { klein(st, x, y, b, dir, t, 190); splitter(st, x, y, b, 10, { stoff: 'holz', farbe: HALME, r: [3, 8], kraft: .8, winkel: seite(dir) }); staub(st, x, b, { r: 150, al: .5, farbe: SAND }); schein(st, x, y, 560, [1, .74, .40], 1.7, .8); st.shake(4); } },
  // Holz auf Holz, und der Faden stäubt
  spindelspinne: { ...brocken((st, x, y, b, k, winkel) => { splitter(st, x, y, b, 14 * k, { stoff: 'holz', r: [4, 13], winkel, liegt: 1.3 }); splitter(st, x, y, b, 5 * k, { stoff: 'fetzen', farbe: weiss, r: [3, 7], kraft: .6, winkel }); }, .6, KALT), gang: 'satz', hit: .40, schwer: .35, heim: { weg: .7, hoch: .35, staub: .3 },
    trifft: (st, x, y, b, dir, t) => { if (!t) for (const d of [-26, 26]) spritzer(st, x + d, y, { r: 120, dir, boden: b }); splitter(st, x, b - 8, b, 9, { stoff: 'stein', r: [4, 11], kraft: .7 }); splitter(st, x, y, b, 6, { stoff: 'holz', r: [3, 9], kraft: .8 }); staub(st, x, b, { r: 170, al: .75, dur: 1, farbe: SAND }); schein(st, x, y, 560, KALT, 1.8, .8); st.shake(8); } },
  butzemann: { ...brocken((st, x, y, b, k, winkel) => { splitter(st, x, y, b, 15 * k, { stoff: 'fetzen', farbe: LUMPEN, r: [5, 14], kraft: .8, winkel, liegt: 1.4 }); staub(st, x, y, { r: 90, al: .4 * k, farbe: SAND }); }, .7, KALT), hit: .56, schwer: .7, atem: [3.4, 40, 150] },
  // Verkohlte Kruste springt ab, darunter glüht er. TON: Kruste bricht, Glut faucht
  koehler: { ...brocken((st, x, y, b, k, winkel) => { splitter(st, x, y, b, 13 * k, { stoff: 'stein', farbe: KRUSTE, r: [4, 13], kraft: .85, winkel, liegt: 1.5 }); glut(st, x, y, Math.round(8 * k), { weit: 34, steig: 110, dur: 1.3 }); funken(st, x, y, 7 * k, { boden: b, k: .7 }); }, .8, WARM), hit: .56, schwer: .75, atem: [3.8, 26, 178],
    trifft: (st, x, y, b) => { schwer(st, x, y, b, .8, WARM); funken(st, x, y, 22, { boden: b }); glut(st, x, y, 8, { weit: 40, steig: 90, dur: 1 }); } },
  egel: { gang: 'satz', hit: .22, schwer: .2, liegt: .4, heim: { n: 2, weg: .65, hoch: .75, um: false, bild: ['a5', 'a3', 'a4', 'a6'], staub: .3 },
    ab: (st, x, y, b, dir, k) => spritzer(st, x, y, { r: 110 * k, dir, boden: b, farbe: [.36, .01, .06] }),
    trifft: (st, x, y, b, dir, t) => klein(st, x, y, b, dir, t, 165),
    stirbt: (st, x, b) => { for (const d of [-1, 1]) spritzer(st, x, b - 20, { r: 180, dir: d, boden: b, farbe: [.42, .01, .05] }); schein(st, x, b - 30, 400, ROT, 1.4, 1); } },
  knecht: { ...brocken((st, x, y, b, k, winkel) => { splitter(st, x, y, b, 7 * k, { stoff: 'fetzen', farbe: [[.10, .05, .03], [.44, .27, .16]], r: [5, 13], winkel }); spritzer(st, x, y, { r: 130 * k, dir: winkel && winkel[0] < -2 ? -1 : 1, boden: b }); }, .6, WARM), hit: .30, hoch: 1.3 },
  kraehe: { gang: 'fern', hit: .3, schwer: .2, liegt: .7, schuss: [() => VENOM, 1.7],
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 9 * k, { stoff: 'fetzen', farbe: [[.02, .02, .03], [.16, .13, .22]], r: [4, 11], kraft: .8, winkel: seite(dir) }); },
    trifft: () => {},
    stirbt: (st, x, b, f) => { splitter(st, x, b - 90, b, 16, { stoff: 'fetzen', farbe: [[.02, .02, .03], [.16, .13, .22]], r: [5, 14], kraft: .8, liegt: 1.4 }); schein(st, x, b - 80, 480, [.62, .28, 1], 1.4, 1.4); st.after(f, () => staub(st, x, b, { r: 160, al: .7, farbe: SAND })); } },
  knochen: { ...brocken((st, x, y, b, k, winkel) => { splitter(st, x, y, b, 5 * k, { stoff: 'knochen', r: [4, 12], winkel }); splitter(st, x, y, b, 5 * k, { stoff: 'blech', r: [4, 11], winkel }); funken(st, x, y, 9 * k, { boden: b, k: .7 }); }, .7, WARM), hit: .32, hoch: 1.1 },
  schwan: { ...brocken((st, x, y, b, k, winkel) => splitter(st, x, y, b, 10 * k, { stoff: 'fetzen', farbe: FEDER, r: [5, 14], kraft: .8, winkel, liegt: 1.4 }), .5, WARM), hit: .30, hoch: 1.5 },
  reh: { gang: 'satz', hit: .28, schwer: .3, liegt: .7,
    ab: (st, x, y, b, dir, k) => splitter(st, x, y, b, 6 * k, { stoff: 'fetzen', farbe: FELL, r: [4, 10], kraft: .7, winkel: seite(dir) }),
    trifft: (st, x, y, b, dir, t) => { klein(st, x, y, b, dir, t, 150); staub(st, x, b, { r: 110, al: .5, farbe: SAND }); },
    stirbt: (st, x, b, f) => { splitter(st, x, b - 50, b, 8, { stoff: 'fetzen', farbe: FELL, r: [4, 11], kraft: .7 }); schein(st, x, b - 50, 420, [.24, .94, .62], 1.2, 1.3); st.after(f, () => staub(st, x, b, { r: 150, al: .7, farbe: SAND })); } },
  // Falada ist ein Geist: Sie fährt durch den Gegner hindurch, es bleibt kalter Rauch
  falada: { gang: 'taumel', hit: .32, schwer: .2, liegt: .7,
    ab: (st, x, y) => rauch(st, x, y, { r: 60, n: 3, weit: 40, al: .5, farbe: [.70, .74, .84], steig: 40, dur: 1.1 }),
    trifft: (st, x, y, b) => { rauch(st, x, y, { r: 90, n: 4, weit: 60, al: .55, farbe: [.72, .76, .86], steig: 45, dur: 1.4 }); splitter(st, x, y, b, 5, { stoff: 'knochen', r: [4, 9], kraft: .7 }); schein(st, x, y, 620, [.86, .92, 1], 1.8, .7); st.shake(8); },
    stirbt: (st, x, b) => { rauch(st, x, b - 70, { r: 90, n: 6, weit: 60, al: .6, farbe: [.60, .64, .74], steig: 60, dur: 1.8 }); schein(st, x, b - 70, 480, [.86, .92, 1], 1.4, 1.4); } },
  zinn: { ...brocken((st, x, y, b, k, winkel) => { splitter(st, x, y, b, 7 * k, { stoff: 'blech', r: [4, 11], winkel }); funken(st, x, y, 10 * k, { pal: ICE, boden: b, k: .7 }); }, .8, KALT), hit: .30, hoch: .9 },
  maeher: { ...brocken((st, x, y, b, k, winkel) => { splitter(st, x, y, b, 12 * k, { stoff: 'holz', farbe: [[.30, .20, .06], [.92, .74, .36]], r: [3, 9], winkel, liegt: 1.3 }); splitter(st, x, y, b, 4 * k, { stoff: 'fetzen', farbe: FEDER, r: [4, 11], winkel }); }, .5, WARM), hit: .34, hoch: 1.1 },
  ranke: { gang: 'fern', hit: .34, schwer: .8, liegt: .8,
    ab: (st, x, y, b, dir, k) => splitter(st, x, y, b, 10 * k, { stoff: 'holz', r: [4, 11], winkel: seite(dir) }),
    trifft: (st, x, y, b, dir, trocken) => { if (!trocken) spritzer(st, x, y, { r: 130, dir, boden: b }); splitter(st, x, b - 8, b, 10, { stoff: 'holz', kraft: .9, r: [4, 12], liegt: .8 }); splitter(st, x, b - 6, b, 5, { stoff: 'stein', kraft: .7, r: [4, 10] }); staub(st, x, b, { r: 170, al: .75, dur: 1, farbe: SAND }); schein(st, x, b - 50, 480, [.40, .95, .30], 1.4, .8); st.shake(6); },
    stirbt: (st, x, b, f) => { splitter(st, x, b - 60, b, 16, { stoff: 'holz', r: [5, 15], liegt: 1.6 }); schein(st, x, b - 50, 430, [.40, .95, .30], 1.2, 1.3); st.after(f * .7, () => staub(st, x, b, { r: 170, al: .7, farbe: SAND })); } },
  priesterin: { gang: 'fern', hit: .3, schwer: .2, liegt: .7,
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 8 * k, { stoff: 'fetzen', farbe: [[.03, .05, .14], [.24, .36, .72]], r: [5, 12], kraft: .8, winkel: seite(dir) }); funken(st, x, y, 8 * k, { pal: ICE, boden: b, k: .7 }); },
    trifft: () => {},
    stirbt: (st, x, b, f) => { splitter(st, x, b - 90, b, 12, { stoff: 'fetzen', farbe: [[.03, .05, .14], [.24, .36, .72]], r: [6, 15], kraft: .8, liegt: 1.4 }); funken(st, x, b - 110, 20, { pal: ICE, boden: b }); schein(st, x, b - 80, 480, [.40, .60, 1], 1.5, 1.4); st.after(f, () => staub(st, x, b, { r: 160, al: .7, farbe: SAND })); } },
};
/** Von der Tinte befallen: Aus der gezeichneten Hälfte spritzt Tinte, aus der echten fliegt, was sie ist. */
const BRAUN: readonly [V3, V3] = [[.03, .02, .012], [.24, .16, .09]], RINDE: readonly [V3, V3] = [[.05, .04, .03], [.34, .26, .17]], LAUB: readonly [V3, V3] = [[.04, .07, .02], [.26, .36, .12]];
const tusche = (st: Stage, x: number, y: number, b: number, r: number, dir: number): void => { spritzer(st, x, y, { r, dir, farbe: TINTE, boden: b, glanz: 1 }); };
const BEFALLEN: Record<string, Wesen> = {
  torfmann: { ...brocken((st, x, y, b, k, winkel) => { splitter(st, x, y, b, 11 * k, { stoff: 'krume', farbe: BRAUN, r: [4, 12], kraft: .8, winkel, liegt: 1.1 }); tusche(st, x, y, b, 120 * k, winkel && winkel[1] < 0 ? -1 : 1); }, .6, KALT), hit: .56, hoch: .7, liegt: 1, atem: [3.8, 26, 190],
    trifft: (st, x, y, b, dir) => { splitter(st, x, y, b, 9, { stoff: 'krume', farbe: BRAUN, r: [4, 11], kraft: .7, liegt: .8 }); tusche(st, x, y, b, 130, dir); staub(st, x, b, { r: 170, al: .6, dur: .9, farbe: SAND }); schein(st, x, y, 520, KALT, 1.5, .8); st.shake(7); } },
  // Der Hirsch hat Anlauf genommen: Sein Stoß ist der schwerste des ersten Akts
  tintenhirsch: { gang: 'satz', weit: .9, hit: .46, schwer: .7, liegt: .9, atem: [3.0, 92, 150],
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 7 * k, { stoff: 'fetzen', farbe: BRAUN, r: [4, 10], kraft: .7, winkel: seite(dir), liegt: .6 }); tusche(st, x, y, b, 125 * k, dir); },
    trifft: (st, x, y, b, dir, t) => { if (!t) spritzer(st, x, y, { r: 190, dir, boden: b }); schwer(st, x, y, b, .95, KALT); tusche(st, x + dir * 20, y, b, 170, dir); },
    stirbt: (st, x, b, f) => st.after(f, () => { staub(st, x, b, { r: 270, al: .85, dur: 1.2, farbe: SAND }); for (const d of [-1, 1]) tusche(st, x, b - 40, b, 170, d); schein(st, x, b - 70, 560, KALT, 1.4, 1.3); st.shake(9); }) },
  galgenrabe: { gang: 'satz', hit: .40, schwer: .08, liegt: .4, heim: { weg: .7, hoch: 1.1, staub: .2 },
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 9 * k, { stoff: 'fetzen', farbe: FEDER, r: [4, 11], kraft: .7, winkel: seite(dir), liegt: 1.2 }); tusche(st, x, y, b, 70 * k, dir); },
    trifft: (st, x, y, b, dir, t) => { klein(st, x, y, b, dir, t, 105); splitter(st, x, y, b, 5, { stoff: 'fetzen', farbe: FEDER, r: [4, 10], kraft: .6, liegt: 1 }); },
    stirbt: (st, x, b, f) => { splitter(st, x, b - 60, b, 18, { stoff: 'fetzen', farbe: FEDER, r: [5, 13], kraft: .8, liegt: 1.6 }); tusche(st, x, b - 50, b, 110, 1); st.after(f * .8, () => auf(st, x, b, KALT, 120)); } },
  alraune: { gang: 'taumel', hit: .5, schwer: .3, liegt: .6, heim: { salto: undefined, hoch: .4 },
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 7 * k, { stoff: 'krume', farbe: BRAUN, r: [3, 9], kraft: .7, winkel: seite(dir), liegt: .9 }); splitter(st, x, y - 40, b, 4 * k, { stoff: 'fetzen', farbe: LAUB, r: [5, 11], kraft: .6, winkel: seite(dir), liegt: 1 }); tusche(st, x, y, b, 80 * k, dir); },
    trifft: (st, x, y, b, dir, t) => { klein(st, x, y, b, dir, t, 120); splitter(st, x, y, b, 5, { stoff: 'krume', farbe: BRAUN, r: [3, 9], kraft: .7 }); },
    stirbt: (st, x, b, f) => { splitter(st, x, b - 70, b, 14, { stoff: 'krume', farbe: BRAUN, r: [4, 13], liegt: 1.2 }); splitter(st, x, b - 110, b, 9, { stoff: 'fetzen', farbe: LAUB, r: [6, 14], kraft: .7, liegt: 1.4 }); st.after(f, () => auf(st, x, b, KALT, 140)); } },
  // Akt 2, der Hofstaat. TON: Trompetenhieb, Haarnadeln, Richtbeil, Gänsebiss, Lehnstuhl, Sehne der Armbrust, leere Ärmel, Zinnkrug
  herold: { gang: 'taumel', hit: .56, schwer: .4, liegt: .7, heim: { salto: undefined, hoch: .4 },
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 7 * k, { stoff: 'fetzen', farbe: LIVREE, r: [5, 12], kraft: .6, winkel: seite(dir), liegt: 1 }); tusche(st, x, y, b, 85 * k, dir); },
    trifft: (st, x, y, b, dir, t) => { if (!t) spritzer(st, x, y, { r: 110, dir, boden: b }); splitter(st, x, y, b, 4, { stoff: 'blech', r: [4, 9], kraft: .6 }); schein(st, x, y, 480, WARM, 1.3, .7); st.shake(8); },
    stirbt: (st, x, b, f) => st.after(f, () => { splitter(st, x, b - 20, b, 6, { stoff: 'blech', r: [5, 12], kraft: .5, liegt: 1.3 }); tusche(st, x, b - 30, b, 120, 1); auf(st, x, b, KALT, 170); }) },
  zofe: { gang: 'taumel', hit: .50, schwer: .3, liegt: .7, heim: { salto: undefined, hoch: .4 },
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 6 * k, { stoff: 'fetzen', farbe: LINNEN, r: [5, 12], kraft: .6, winkel: seite(dir), liegt: 1.1 }); tusche(st, x, y + 30, b, 90 * k, dir); },
    trifft: (st, x, y, b, dir, t) => { klein(st, x, y, b, dir, t, 120); splitter(st, x, y, b, 3, { stoff: 'blech', r: [2, 5], kraft: .8 }); },
    stirbt: (st, x, b, f) => st.after(f, () => { splitter(st, x - 30, b - 14, b, 9, { stoff: 'knochen', r: [4, 11], kraft: .6, liegt: 1.6 }); tusche(st, x, b - 20, b, 120, -1); auf(st, x, b, KALT, 150); }) },
  henker: { ...brocken((st, x, y, b, k, winkel) => { splitter(st, x, y, b, 8 * k, { stoff: 'fetzen', farbe: LEDER, r: [5, 13], kraft: .7, winkel, liegt: 1.2 }); tusche(st, x, y, b, 110 * k, winkel && winkel[1] < 0 ? -1 : 1); }, 1, KALT), hit: .62, hoch: .4 },
  hofgans: { gang: 'satz', hit: .40, schwer: .1, liegt: .5, heim: { weg: .7, hoch: .8, staub: .3 },
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 10 * k, { stoff: 'fetzen', farbe: DAUNEN, r: [4, 11], kraft: .7, winkel: seite(dir), liegt: 1.3 }); tusche(st, x, y - 20, b, 60 * k, dir); },
    trifft: (st, x, y, b, dir, t) => { klein(st, x, y, b, dir, t, 100); splitter(st, x, y, b, 5, { stoff: 'fetzen', farbe: DAUNEN, r: [4, 9], kraft: .6, liegt: 1 }); },
    stirbt: (st, x, b, f) => { splitter(st, x, b - 60, b, 20, { stoff: 'fetzen', farbe: DAUNEN, r: [4, 12], kraft: .8, liegt: 1.8 }); tusche(st, x, b - 50, b, 100, -1); st.after(f * .8, () => auf(st, x, b, KALT, 120)); } },
  lehnstuhl: { ...brocken((st, x, y, b, k, winkel) => { splitter(st, x, y, b, 10 * k, { stoff: 'holz', r: [4, 13], winkel, liegt: 1.3 }); splitter(st, x, y, b, 7 * k, { stoff: 'fetzen', farbe: LIVREE, r: [5, 13], kraft: .6, winkel, liegt: 1.2 }); }, .95, WARM), hit: .58, hoch: .9 },
  leibjaeger: { gang: 'fern', hit: .50, schwer: .7, liegt: .8, atem: [3.2, 40, 190],
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 7 * k, { stoff: 'fetzen', farbe: LEDER, r: [5, 12], kraft: .7, winkel: seite(dir), liegt: 1 }); tusche(st, x, y, b, 110 * k, dir); },
    trifft: (st, x, y, b, dir, t) => { if (!t) spritzer(st, x, y, { r: 180, dir, boden: b }); splitter(st, x, y, b, 6, { stoff: 'holz', r: [3, 9], kraft: .9 }); schwer(st, x, y, b, .8, KALT); },
    stirbt: (st, x, b, f) => st.after(f, () => { staub(st, x, b, { r: 230, al: .8, dur: 1.1, farbe: SAND }); splitter(st, x - 60, b - 20, b, 8, { stoff: 'holz', r: [4, 12], kraft: .6, liegt: 1.4 }); tusche(st, x, b - 40, b, 150, 1); schein(st, x, b - 70, 520, KALT, 1.3, 1.2); st.shake(8); }) },
  leermantel: { gang: 'taumel', hit: .54, schwer: .15, liegt: .7, heim: { salto: undefined, hoch: .5 },
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 10 * k, { stoff: 'fetzen', farbe: LIVREE, r: [5, 14], kraft: .7, winkel: seite(dir), liegt: 1.2 }); staub(st, x, y + 40, { r: 110 * k, al: .5, dur: .8, farbe: SAND }); },
    trifft: (st, x, y, b, dir, t) => { klein(st, x, y, b, dir, t, 130); st.shake(4); },
    stirbt: (st, x, b, f) => { splitter(st, x, b - 100, b, 12, { stoff: 'fetzen', farbe: LIVREE, r: [6, 16], kraft: .6, liegt: 1.4 }); st.after(f, () => { rauch(st, x, b - 26, { r: 80, n: 4, weit: 90, al: .4, farbe: SAND, steig: 20, dur: 1.4 }); tusche(st, x, b - 10, b, 130, 1); }); } },
  mundschenk: { gang: 'taumel', hit: .58, schwer: .6, liegt: .7, heim: { salto: undefined, hoch: .3 },
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 5 * k, { stoff: 'fetzen', farbe: LIVREE, r: [5, 12], kraft: .6, winkel: seite(dir), liegt: 1 }); tusche(st, x, y, b, 100 * k, dir); },
    trifft: (st, x, y, b, dir, t) => { if (!t) spritzer(st, x, y, { r: 120, dir, boden: b }); splitter(st, x, y, b, 5, { stoff: 'blech', r: [4, 10], kraft: .7 }); schwer(st, x, y, b, .7, KALT); },
    stirbt: (st, x, b, f) => st.after(f, () => { splitter(st, x - 40, b - 30, b, 7, { stoff: 'blech', r: [4, 12], kraft: .6, liegt: 1.5 }); for (const d of [-1, 1]) tusche(st, x - 30, b - 20, b, 140, d); staub(st, x, b, { r: 210, al: .7, dur: 1, farbe: SAND }); schein(st, x, b - 60, 500, KALT, 1.2, 1.1); st.shake(7); }) },
  weidenkerl: { ...brocken((st, x, y, b, k, winkel) => { splitter(st, x, y, b, 14 * k, { stoff: 'holz', farbe: RINDE, r: [4, 14], winkel, liegt: 1.3 }); splitter(st, x, y - 60, b, 6 * k, { stoff: 'fetzen', farbe: LAUB, r: [4, 10], kraft: .6, winkel, liegt: 1.3 }); tusche(st, x, y, b, 110 * k, winkel && winkel[1] < 0 ? -1 : 1); }, .95, KALT), hit: .62, hoch: .5 },
};
const KRUSTE: readonly [V3, V3] = [[.02, .02, .025], [.19, .17, .17]];
/** Köhler: Der Hieb hat seine Kruste geöffnet, nach `hit` Sekunden schlägt die Hitze beim Helden ein. TON: Kruste platzt auf, Flamme faucht zurück */
export function verbrennt(st: Stage, A: Actor, ziel: Actor, hit: number): void {
  A.offen = st.t; const [x, y] = A.at(A.size * .56), [, b] = A.at(0); st.act(A, .12, .3); schein(st, x, y, 620, [1, .42, .12], 1.7, 1.1);
  splitter(st, x, y, b, 9, { stoff: 'stein', farbe: KRUSTE, r: [4, 12], kraft: .8, winkel: [2.4, 4.4], liegt: 1.4 }); funken(st, x, y, 16, { boden: b, winkel: [2.5, 4.1] }); glut(st, x, y, 10, { weit: 36, steig: 150, dur: 1.4 });
  // Eine Feuerzunge läuft flach über den Boden von ihm zum Helden und züngelt dort noch kurz an ihm hoch
  const [zx, zy] = ziel.at(0), dur = hit + .55; st.run(dur, q => { const p = Math.min(1, q / hit), e = p * p * (3 - 2 * p), aus = 1 - klemm((q - hit) / .55); for (let i = 0; i < 4; i++) { const u = Math.max(0, e - i * .13 * (1 - Math.max(0, (q - hit) / .55))), k = (1 - i * .2) * aus * Math.min(1, q * 14); if (k > .03) feuer(st, x + (zx + 20 - x) * u + i * 9, b + (zy + 6 - b) * u, (62 + 46 * u) * k, { saat: .21 + i * .23, amp: .95 * k, neigung: -.55 * (1 - p) }); } st.r.lights.push({ x: x + (zx - x) * e, y: b + (zy - b) * e - 60, r: 460, s: 1.25 * aus * Math.min(1, q * 14), c: farbe([1, .48, .16]) }); });
  st.after(hit, () => { funken(st, zx + 24, zy - 90, 12, { boden: zy, winkel: [2.6, 4.4], tempo: [120, 700] }); glut(st, zx, zy - 80, 7, { weit: 36, steig: 120, dur: 1.2 }); });
}
// Akt 3, das Amt. TON: Federkiele, Eisenhaken, Käferzangen, Kasten der Drehorgel, Truhendeckel, Waagschale, Faust aus Wachs, Mottenflügel
const PAPIERE: readonly [V3, V3] = [[.16, .15, .12], [.62, .57, .46]], PANZER: readonly [V3, V3] = [[.03, .02, .02], [.20, .12, .10]], SIEGELROT: readonly [V3, V3] = [[.07, .008, .008], [.36, .05, .04]], MOTTE: readonly [V3, V3] = [[.08, .05, .03], [.36, .25, .14]];
const AMT: Record<string, Wesen> = {
  schreiber: { gang: 'taumel', hit: .50, schwer: .25, liegt: .7, heim: { salto: undefined, hoch: .4 },
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 9 * k, { stoff: 'fetzen', farbe: PAPIERE, r: [5, 12], kraft: .7, winkel: seite(dir), liegt: 1.4 }); tusche(st, x, y, b, 110 * k, dir); },
    trifft: (st, x, y, b, dir, t) => { klein(st, x, y, b, dir, t, 140); tusche(st, x, y, b, 110, dir); },
    stirbt: (st, x, b, f) => { splitter(st, x, b - 120, b, 16, { stoff: 'fetzen', farbe: PAPIERE, r: [6, 14], kraft: .7, liegt: 2 }); st.after(f, () => { tusche(st, x - 20, b - 16, b, 140, -1); auf(st, x, b, KALT, 170); }); } },
  pfaender: { ...brocken((st, x, y, b, k, winkel) => { splitter(st, x, y, b, 7 * k, { stoff: 'fetzen', farbe: LEDER, r: [5, 13], kraft: .7, winkel, liegt: 1.2 }); splitter(st, x, y + 40, b, 4 * k, { stoff: 'blech', r: [3, 9], kraft: .7, winkel }); tusche(st, x, y - 40, b, 100 * k, winkel && winkel[1] < 0 ? -1 : 1); }, 1, WARM), hit: .60, hoch: .4 },
  siegelkaefer: { gang: 'satz', hit: .40, schwer: .15, liegt: .5, heim: { weg: .7, hoch: .3, staub: .3 },
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 7 * k, { stoff: 'holz', farbe: PANZER, r: [3, 9], kraft: .7, winkel: seite(dir), liegt: 1.1 }); splitter(st, x, y - 10, b, 3 * k, { stoff: 'krume', farbe: SIEGELROT, r: [3, 7], kraft: .5, liegt: 1 }); },
    trifft: (st, x, y, b, dir, t) => klein(st, x, y, b, dir, t, 110),
    stirbt: (st, x, b, f) => { splitter(st, x, b - 40, b, 9, { stoff: 'krume', farbe: SIEGELROT, r: [3, 9], kraft: .7, liegt: 1.4 }); st.after(f * .8, () => auf(st, x, b, KALT, 120)); } },
  leierkastenmann: { gang: 'taumel', hit: .56, schwer: .5, liegt: .7, heim: { salto: undefined, hoch: .3 },
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 7 * k, { stoff: 'fetzen', farbe: LEDER, r: [5, 12], kraft: .6, winkel: seite(dir), liegt: 1 }); splitter(st, x + dir * 20, y + 20, b, 3 * k, { stoff: 'holz', r: [3, 8], kraft: .6 }); tusche(st, x, y, b, 80 * k, dir); },
    trifft: (st, x, y, b, dir, t) => { if (!t) spritzer(st, x, y, { r: 120, dir, boden: b }); splitter(st, x, y, b, 5, { stoff: 'holz', r: [3, 9], kraft: .8 }); schwer(st, x, y, b, .6, WARM); },
    stirbt: (st, x, b, f) => st.after(f, () => { splitter(st, x - 40, b - 40, b, 10, { stoff: 'holz', r: [4, 11], kraft: .6, liegt: 1.6 }); splitter(st, x - 40, b - 50, b, 6, { stoff: 'fetzen', farbe: PAPIERE, r: [5, 11], kraft: .7, liegt: 1.6 }); auf(st, x, b, KALT, 190); st.shake(5); }) },
  schuldtruhe: { ...brocken((st, x, y, b, k, winkel) => { splitter(st, x, y, b, 11 * k, { stoff: 'holz', r: [4, 13], winkel, liegt: 1.3 }); splitter(st, x, y, b, 5 * k, { stoff: 'blech', r: [3, 8], kraft: .7, winkel }); }, .9, WARM), hit: .56, hoch: 1.1 },
  waeger: { gang: 'taumel', hit: .60, schwer: .8, liegt: .8, heim: { salto: undefined, hoch: .4 },
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 7 * k, { stoff: 'fetzen', farbe: PAPIERE, r: [5, 12], kraft: .6, winkel: seite(dir), liegt: 1 }); tusche(st, x, y - 20, b, 120 * k, dir); },
    trifft: (st, x, y, b, dir, t) => { if (!t) spritzer(st, x, y, { r: 170, dir, boden: b }); splitter(st, x, y, b, 7, { stoff: 'blech', r: [4, 10], kraft: .8 }); schwer(st, x, y, b, .9, KALT); },
    stirbt: (st, x, b, f) => st.after(f, () => { for (const d of [-1, 1]) { splitter(st, x + d * 80, b - 16, b, 6, { stoff: 'blech', r: [5, 13], kraft: .6, liegt: 1.8 }); tusche(st, x + d * 30, b - 30, b, 150, d); } staub(st, x, b, { r: 240, al: .8, dur: 1.1, farbe: SAND }); schein(st, x, b - 70, 540, KALT, 1.3, 1.2); st.shake(8); }) },
  wachsmann: { ...brocken((st, x, y, b, k, winkel) => { splitter(st, x, y, b, 11 * k, { stoff: 'krume', farbe: SIEGELROT, r: [4, 13], kraft: .6, winkel, liegt: 1.5 }); tusche(st, x, y - 60, b, 70 * k, winkel && winkel[1] < 0 ? -1 : 1); }, .95, WARM), hit: .62, hoch: .4 },
  aktenmotte: { gang: 'satz', hit: .40, schwer: .02, liegt: .4, heim: { weg: .7, hoch: 1.2, staub: .15 },
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 9 * k, { stoff: 'fetzen', farbe: MOTTE, r: [3, 9], kraft: .6, winkel: seite(dir), liegt: 1.3 }); staub(st, x, y + 20, { r: 80 * k, al: .4, dur: .8, farbe: SAND }); },
    trifft: (st, x, y, b, dir, t) => { klein(st, x, y, b, dir, t, 90); splitter(st, x, y, b, 5, { stoff: 'fetzen', farbe: MOTTE, r: [3, 8], kraft: .5, liegt: 1 }); },
    stirbt: (st, x, b, f) => { splitter(st, x, b - 60, b, 16, { stoff: 'fetzen', farbe: MOTTE, r: [4, 11], kraft: .7, liegt: 1.8 }); st.after(f * .8, () => auf(st, x, b, KALT, 110)); } },
};
export const WESEN: Record<string, Wesen> = {
  ...AMT,
  riese: { gang: 'wucht', hit: .62, schwer: 1, liegt: .75, atem: [3.4, 34, 205],
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y - 30, b, 4 * k, { stoff: 'fetzen', farbe: [[.09, .05, .03], [.42, .28, .17]], r: [6, 15], kraft: .7 }); staub(st, x + dir * 20, b, { r: 210 * k, al: .75, dur: 1, farbe: SAND }); },
    trifft: (st, x, y, b, dir) => { druck(st, x + dir * 10, b, 640, 1, SAND); splitter(st, x, b - 10, b, 24, { stoff: 'stein', kraft: 1.05, r: [4, 15] }); splitter(st, x, y, b, 7, { stoff: 'holz', kraft: .8, r: [5, 12] }); rauch(st, x, b - 30, { r: 110, weit: 170, n: 4, al: .36, farbe: SAND, steig: 50, dur: 1.3 }); schein(st, x, y + 20, 736, WARM, 2.33, 1.05); st.stoss(.035, x, y); st.halt(.05); st.shake(16); },
    stirbt: (st, x, b, f) => { st.after(f, () => { druck(st, x, b, 620, .8, SAND); rauch(st, x, b - 20, { r: 120, weit: 170, n: 4, al: .5, farbe: SAND, steig: 34, dur: 1.5 }); splitter(st, x, b - 8, b, 16, { stoff: 'stein', kraft: .6, r: [5, 15] }); splitter(st, x - 70, b - 40, b, 6, { stoff: 'holz', kraft: .7, r: [5, 13] }); schein(st, x, b - 70, 713, WARM, 1.71, 1.47); st.shake(13); }); } },
  scheuche: { gang: 'taumel', hit: .54, schwer: .25, liegt: .5,
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 30 * k, { stoff: 'stroh', r: [5, 12], kraft: .95, winkel: dir > 0 ? [-1.9, .2] : [-3.3, -1.2], liegt: 1.6 }); staub(st, x, b, { r: 120, farbe: STROH, al: .45, dur: .9 }); rauch(st, x + dir * 20, y, { r: 62, weit: 70, al: .28, farbe: STROH, steig: 12, zieht: dir * 70, dur: .9 }); },
    trifft: (st, x, y, b) => { splitter(st, x, y, b, 24, { stoff: 'stroh', r: [5, 12], kraft: .9, liegt: 1.4 }); splitter(st, x, y, b, 4, { stoff: 'holz', r: [4, 9], kraft: .7 }); rauch(st, x, y, { r: 62, weit: 70, al: .28, farbe: STROH, steig: 20, dur: .9 }); schein(st, x, y, 552, WARM, 1.71, 0.84); st.shake(6); },
    stirbt: (st, x, b, f) => { splitter(st, x, b - 85, b, 70, { stoff: 'stroh', r: [6, 14], kraft: 1.2, winkel: [-3, -.14], liegt: 2.2 }); splitter(st, x, b - 90, b, 8, { stoff: 'fetzen', r: [7, 17], kraft: .7, liegt: 1.4 }); rauch(st, x, b - 80, { r: 78, weit: 120, n: 5, al: .26, farbe: STROH, steig: 26, dur: 1.1 }); schein(st, x, b - 80, 575, WARM, 1.55, 1.26); st.after(f, () => { splitter(st, x, b - 14, b, 7, { stoff: 'holz', r: [5, 12], kraft: .5, liegt: 1.4 }); staub(st, x, b, { r: 170, farbe: STROH, al: .6 }); st.shake(5); }); } },
  ...KLEINE, ...BEFALLEN,
  wolf: { ...wolf, hit: .26, schwer: .45 },
  wolfG: { ...wolf, hit: .28, schwer: .5 },
  // Schlafendes Schloss: Sie schlagen im Schlaf zu, getroffen brechen die Dornen, die sie halten
  wachhund: { ...wolf, hit: .44, schwer: .6, atem: [3.4, 60, 66], ab: (st, x, y, b, dir, k) => { wolf.ab(st, x, y, b, dir, k * .6); ranken(st, x, y, b, dir, k); } },
  kuechenjunge: { gang: 'taumel', hit: .56, schwer: .3, heim: { salto: undefined, hoch: .5 }, liegt: .9, ab: (st, x, y, b, dir, k) => ranken(st, x, y, b, dir, k),
    trifft: (st, x, y, b) => { funken(st, x, y, 12, { pal: BLECH, boden: b, tempo: [160, 700], k: .8 }); staub(st, x, b, { r: 160, al: .6, dur: .9, farbe: SAND }); schein(st, x, y, 470, WARM, 1.5, .7); st.shake(5); },
    stirbt: (st, x, b, f) => { ranken(st, x, b - 80, b, 1, 1); st.after(f, () => { staub(st, x, b, { r: 170, al: .6, farbe: SAND }); schein(st, x, b - 40, 400, WARM, .9, .9); }); } },
  koch: { gang: 'wucht', hit: .6, schwer: .85, hoch: .5, heim: { hoch: .6, weg: 1.3 }, liegt: 1.0, atem: [4.2, 40, 150], ab: (st, x, y, b, dir, k) => ranken(st, x, y, b, dir, k * 1.3),
    trifft: (st, x, y, b) => { druck(st, x, b, 330, .9, SAND); staub(st, x, b, { r: 250, al: .8, dur: 1.1, farbe: SAND }); schein(st, x, y, 600, WARM, 1.8, .85); st.shake(11); },
    stirbt: (st, x, b, f) => { ranken(st, x, b - 130, b, 1, 1.6); st.after(f, () => { druck(st, x, b, 380, 1, SAND); staub(st, x, b, { r: 300, al: .8, farbe: SAND }); schein(st, x, b - 60, 560, WARM, 1.2, 1.1); st.shake(12); }); } },
};

// Die acht ältesten Gegner tragen seit dem Umbau auf Fotos auch Tinte: Zu dem, was ohnehin aus ihnen fliegt, spritzt sie mit
for (const n of ['riese', 'scheuche', 'ritter', 'kerze', 'lebmann', 'waechter', 'koch', 'kuechenjunge']) { const w = WESEN[n]!, ab = w.ab; w.ab = (st, x, y, b, dir, k) => { ab(st, x, y, b, dir, k); tusche(st, x, y - 30, b, 80 * k, dir < 0 ? -1 : 1); }; }

/** So kommt eine Figur zurück: `n` Sätze in `weg` Sekunden, `hoch` hoch. */
interface Heimweg { n: number; weg: number; hoch: number; /** dreht sich um und läuft heim, sonst springt sie rückwärts und behält den Gegner im Blick */ um?: boolean; /** Neigung im Flug */ kipp: number; /** dieser Satz ist ein Überschlag */ salto?: number; /** Bilder: ducken, hoch, fallen, landen */ bild: [string, string, string, string]; /** Staub beim Landen */ staub: number; beben: number; }
const HEIM: Record<Exclude<Gang, 'fern'>, Heimweg> = {
  wucht: { n: 2, weg: 1.15, hoch: 1.55, kipp: .16, bild: ['a5', 'a0', 'a2', 'a6'], staub: .85, beben: 7 },
  satz: { n: 3, weg: .80, hoch: .62, um: true, kipp: .30, bild: ['a1', 'a3', 'a4', 'a2'], staub: .42, beben: 0 },
  taumel: { n: 3, weg: 1.05, hoch: .95, kipp: .30, salto: 1, bild: ['a4', 'a0', 'a3', 'a4'], staub: .36, beben: 0 },
};
/** Ein Satz: ducken, abstoßen, fliegen, abfedern. In der Luft kommt er voran, am Boden steht er. */
const DUCK = .20, LAND = .82;
/** Haltung auf dem Heimweg. s 0..1 über alle Sätze. Gibt zurück, wie weit der Weg geschafft ist. */
function satz(h: Heimweg, a: Actor, s: number, d: number, o: Pose): number {
  const z = Math.min(h.n - 1e-6, s * h.n), i = Math.floor(z), u = z - i, f = klemm((u - DUCK) / (LAND - DUCK)), k = i === h.n - 1 ? .8 : 1, um = h.um ? -1 : 1;
  o.sprung = u; if (u < DUCK) { o.bild = h.bild[0]; o.sq -= .15 * Math.sin(Math.PI * .5 * u / DUCK) * (i ? .8 : 1); o.rot += d * um * .07 * u / DUCK; }
  else if (u < LAND) {
    o.bild = h.bild[f < .5 ? 1 : 2]; o.z += h.hoch * k * 4 * f * (1 - f); o.sq += .10 * Math.cos(Math.PI * f) ** 2 * (f < .5 ? 1 : .5);
    if (h.salto === i && !GEGNER[gegnerName(a.sprite)]) { const w = -d * 2 * Math.PI * weich(f), c = a.size * .5; o.rot += w; o.x -= c * .84 * Math.sin(w); o.z += c * (1 - Math.cos(w)); } // um die Mitte, nicht um die Füße
    else o.rot += d * (h.um ? 1 : -1) * h.kipp * Math.cos(Math.PI * f);
  } else { const n = (u - LAND) / (1 - LAND); o.bild = h.bild[3]; o.sq -= .17 * k * (1 - n) * Math.cos(n * 4); o.rot += d * um * .05 * (1 - n); }
  o.dreh = h.um && s < .97 ? -1 : 1; o.hi = .45 * Math.min(1, (1 - s) * 6); o.mit = .75 * Math.min(1, (1 - s) * 5); return (i + f) / h.n;
}
/** Staub und Beben zu den Sätzen, ab `t0` Sekunden. */
function spuren(st: Stage, h: Heimweg, weg: number, t0: number, ort: (p: number) => [number, number]): void {
  for (let i = 0; i < h.n; i++) { const L = weg / h.n, A = ort(i / h.n), B = ort((i + 1) / h.n); tritt(st, A[0], A[1], h.staub * .6, t0 + L * (i + DUCK)); tritt(st, B[0], B[1], h.staub, t0 + L * (i + LAND)); if (h.beben) st.shake(h.beben, t0 + L * (i + LAND)); }
}

/** Wer noch unterwegs ist: Nummer des Laufs und wo er gerade gegen seinen Platz steht. */
const UNTERWEGS = new WeakMap<Actor, { nr: number; x: number; y: number }>();
/** Zweibeiner mit eigenen Gangbildern (`g` im Atlas): Sie rennen mit echten Schritten hin, stehen nach dem Schlag mit ihrem Gewicht da und gehen Schritt für Schritt rückwärts heim, den Helden im Blick. Der Hund (`um`) springt am Ende und trabt rückwärts heim, die Zähne zum Helden.
 *  Ein Treffer hält sie auf, stirbt einer unterwegs, wirft ihn der Schlag bis an seinen Platz. */
function laeuft(st: Stage, a: Actor, hit: number, sp: number, tx: number, ty: number, d: number, w: Wesen, h: Heimweg, ort: (p: number) => [number, number]): true {
  const L = UNTERWEGS.get(a) ?? { nr: 0, x: 0, y: 0 }, nr = ++L.nr, x0 = L.x, y0 = L.y, halt = (.12 + .14 * w.schwer) / sp, back = (.62 + .14 * w.schwer) / sp, stand = back * .3, weg = (1.15 + .55 * w.schwer) / sp, kreise = w.schritte ?? 3, ab = hit * .7; UNTERWEGS.set(a, L);
  st.act(a, hit, back, halt); const [vx, vy] = ort(1); tritt(st, vx, vy, .35 + .3 * w.schwer, hit * .08); { const [x, y] = ort(.45); tritt(st, x, y, .25 + .25 * w.schwer, hit * .45); }
  let p = 0, los = -1, zuletzt = 0, fuss = 0, tx1 = 0, ty1 = 0, seitTod = -1;
  st.mod(a, hit + halt + stand + weg + 3, (_, q, o) => {
    if (L.nr !== nr) return; const dt = Math.max(0, q - zuletzt); zuletzt = q;
    if (a.dead) { if (seitTod < 0) { seitTod = q; tx1 = L.x; ty1 = L.y; } const k = (1 - klemm((q - seitTod) / .34)) ** 2; o.x += L.x = tx1 * k; o.y += L.y = ty1 * k; return; }
    if (q < hit) { // zwei, drei schnelle Schritte, dann trägt der Schlag das Gewicht hinein
      const u = q / hit, k = .25 * u + .75 * u ** 2.1; L.x = x0 + (tx - x0) * k; L.y = y0 + (ty - y0) * k; o.x += L.x; o.y += L.y; if (q > ab) o.z += (h.um ? .55 : .10) * Math.sin(Math.PI * (q - ab) / (hit - ab));   // die Schritte stecken in den Bildern des Angriffs
      o.hi = .5; o.mit = .75; return; }
    const n = q - hit;
    if (n < halt + stand) { const v = weich(klemm((n - halt) / stand)) * .06; o.x += L.x = tx * (1 - v); o.y += L.y = ty * (1 - v); o.sq -= .05 * w.schwer * Math.exp(-n * 12) * Math.cos(n * 26); o.mit = .7; p = v; return; }
    if (p >= 1) { L.x = L.y = 0; return; }
    if (a.clip?.n !== 't') p = Math.min(1, p + dt / weg * Math.min(1, .35 + 9 * (p - .05), .32 + 5 * (1 - p)));
    L.x = tx * (1 - p); L.y = ty * (1 - p); o.x += L.x; o.y += L.y; o.mit = .7 * Math.min(1, (1 - p) * 5);
    if (p < 1) { if (!a.clip && los < 0) los = p; const g = 20 + kreise * (los < 0 ? 1 : 1 - (p - los) / (1 - los)); if (!a.clip) o.gang = g; /* der erste Schritt gehört noch zum Schlag, sein letztes Bild ist das erste des Gangs */ const f = Math.floor(g * 2); if (f !== fuss) { if (fuss) { const [x, y] = ort(p); tritt(st, x, y, .16 + .26 * w.schwer, 0); if (h.beben) st.shake(h.beben * .28); } fuss = f; } }
    else a.phase = -st.t / ruheZeit(a.sprite); // Die Ruhe beginnt dort, wo der letzte Schritt endet
  });
  return true;
}
/** Anlauf, Einschlag, Rückweg. `hit` ist der Einschlag, `zurueck` wird nach dem Nachschwingen gerechnet. */
export function anlauf(st: Stage, a: Actor, ziel: Actor, hit: number, sp: number): boolean {
  const w = WESEN[a.sprite]; if (!w) return false;
  const tx = ziel.x + (ziel.left ? 1 : -1) * (.9 + ziel.size * .28 + (w.weit ?? 0)) - a.x, ty = ziel.y - a.y - .05, d = a.left ? 1 : -1, von = w2s(a.x, a.y), an = w2s(a.x + tx, a.y + ty), weg_ = (p: number): [number, number] => [an[0] + (von[0] - an[0]) * p, an[1] + (von[1] - an[1]) * p];
  if (w.gang === 'fern') { if (!w.schuss) return false; const los = hit * .3; st.jab(a, hit, .4); st.after(los, () => { const u = a.at(w.schuss![1]), v = ziel.at(ziel.size * .5); kugel(st, u, v, hit - los, { pal: w.schuss![0](), licht: true, r: 30, bogen: 70 }); }); return true; }
  const h = { ...HEIM[w.gang], ...w.heim }, weg = h.weg / sp;
  if (GEGNER[gegnerName(a.sprite)]?.zu.g) return laeuft(st, a, hit, sp, tx, ty, d, w, h, weg_);
  if (w.gang === 'wucht') {
    // In die Knie, ein schwerer Satz, Landung mit dem ganzen Gewicht, dann mit zwei Sprüngen rückwärts heim.
    const halt = .22 / sp; st.act(a, hit, .3 / sp, halt); tritt(st, von[0], von[1], .75, hit * .34); spuren(st, h, weg, hit + halt, weg_);
    st.mod(a, hit + halt + weg, (_, q, o) => {
      if (q < hit) { const k = klemm(q / (hit * .34)), u = klemm((q - hit * .34) / (hit * .66)), p = u ** 1.15; o.x += tx * p - d * .55 * weich(k) * (1 - u); o.y += ty * p; o.z += (w.hoch ?? 2.1) * 4 * u * (1 - u); o.sq += -.13 * weich(k) * (1 - klemm(u * 5)) + .05 * Math.sin(Math.PI * u); o.rot += d * (-.13 * weich(k) * (1 - u) + .12 * u * u); o.hi = .5; o.mit = .75; return; }
      const n = q - hit, p = n > halt ? satz(h, a, (n - halt) / weg, d, o) : 0; o.x += tx * (1 - p); o.y += ty * (1 - p); if (n < halt) { o.sq += -.17 * Math.exp(-n * 11) * Math.cos(n * 24); o.rot += d * .12 * Math.exp(-n * 6); }
    });
    return true;
  }
  if (w.gang === 'satz') {
    // Flacher Sprung, Biss, drei gestreckte Sätze zurück mit dem Kopf voran.
    const halt = .10 / sp; st.act(a, hit, .3 / sp, halt); tritt(st, von[0], von[1], .5, hit * .2); spuren(st, h, weg, hit + halt, weg_); st.after(hit * .2, () => splitter(st, von[0], von[1] - 4, von[1], 5, { stoff: 'fetzen', farbe: HALM, r: [3, 7], kraft: .45, winkel: d > 0 ? [-2.9, -1.9] : [-1.2, -.2], liegt: .4 }));
    st.mod(a, hit + halt + weg, (_, q, o) => {
      if (q < hit) { const u = klemm((q / hit - .22) / .78), k = klemm(q / hit / .22); o.x += tx * u ** 1.2 - d * .4 * weich(k) * (1 - u); o.y += ty * u; o.z += .85 * 4 * u * (1 - u); o.sq -= .12 * weich(k) * (1 - klemm(u * 4)); o.rot += d * .24 * Math.cos(Math.PI * u) * weich(k); o.hi = .5; o.mit = .75; return; }
      const n = q - hit, p = n > halt ? satz(h, a, (n - halt) / weg, d, o) : 0; o.x += tx * (1 - p); o.y += ty * (1 - p);
      if (n < halt) o.rot += d * .16 * Math.sin(n * 70); // reißt am Opfer
    });
    return true;
  }
  // Lose Glieder: holt weit aus, kippt über den Schlag hinaus und hüpft rückwärts heim, in der Mitte mit Überschlag.
  const halt = .14 / sp; st.act(a, hit, .3 / sp, halt); for (const u of [.25, .6, .9]) st.after(hit * u, () => { const [x, y] = weg_(1 - weich(u)); splitter(st, x, y - 70, y, 4, { stoff: 'stroh', r: [3, 6], kraft: .35, liegt: .9 }); }); spuren(st, h, weg, hit + halt, weg_); st.after(hit + halt + weg * .5, () => { const [x, y] = weg_(.5); splitter(st, x, y - 130, y, 9, { stoff: 'stroh', r: [4, 9], kraft: .5, liegt: 1 }); });
  st.mod(a, hit + halt + weg, (_, q, o) => {
    if (q < hit) { const u = q / hit; o.x += tx * weich(u) ** 1.2; o.y += ty * weich(u); o.z += .75 * Math.abs(Math.sin(2 * Math.PI * u ** .9)); o.rot += d * (-.42 * Math.sin(Math.PI * klemm(u / .8)) + .30 * klemm((u - .7) / .3)); o.hi = .5; o.mit = .75; return; }
    const n = q - hit, p = n > halt ? satz(h, a, (n - halt) / weg, d, o) : 0; o.x += tx * (1 - p); o.y += ty * (1 - p); if (n < halt) o.rot += d * .30 * Math.exp(-n * 5) * Math.cos(n * 19);
  });
  return true;
}
/** Rückstoß nach Gewicht: Schwere erzittern, Leichte pendeln. false, wenn die Figur keinen eigenen Eintrag hat. */
export function zucken(st: Stage, a: Actor, k: number): boolean {
  const w = WESEN[a.sprite]; if (!w) return false; const d = a.left ? -1 : 1, L = 1 - w.schwer, dur = .5 + .6 * L; /* Echte Körper werden geschoben und fangen sich, das Kippen steckt in ihren Trefferbildern */ const echt = !!GEGNER[gegnerName(a.sprite)], sx = echt ? 1.5 : 1, ab = echt ? 3.6 : 5.5, sr = echt ? .4 : 1;
  if (k >= .5) { const [x, y] = a.at(a.size * .5); w.ab(st, x, y, a.at(0)[1], d, Math.min(1.4, .45 + .5 * k)); }
  st.mod(a, dur, (p, q, o) => { const aus = 1 - p; o.x += d * sx * (.34 + .62 * L) * k * Math.exp(-q * ab) * aus * Math.min(1, q * 40); o.rot += d * sr * (.10 + .26 * L) * k * Math.exp(-q * (9 - 5 * L)) * Math.cos(q * (30 - 14 * L)) * aus; o.sq -= .08 * k * w.schwer * Math.exp(-q * 12) * Math.cos(q * 34); if (q < .05 && !st.calm) o.wh = .12; });
  return true;
}
/** Der eigene Angriff trifft. false, wenn die Figur keinen Eintrag hat. */
export function trifft(st: Stage, a: Actor, ziel: Actor, block = false): boolean {
  const w = WESEN[a.sprite]; if (!w) return false; const [x, y] = ziel.at(ziel.size * .5), b = ziel.at(0)[1], dir = a.left ? 1 : -1; w.trifft(st, x, y, b, dir, TROCKEN.has(ziel.sprite));
  if (block) { funken(st, x - dir * 24, y, 30, { pal: TEAL, boden: b }); schein(st, x, y, 482, TEAL[1], 1.71, 0.73); } return true;
}
/** Fällt, wirbelt auf, bleibt liegen und vergeht als dunkler Rauch mit etwas Glut. `fall`: Sekunden bis zum Boden. */
export function sterben(st: Stage, a: Actor, fall: number): boolean {
  const w = WESEN[a.sprite]; if (!w) return false; const [x, y] = a.at(0), k = a.size / 3; w.stirbt(st, x, y, fall); if (a.wartet) return true; // steht gleich wieder auf, vergeht also nicht
  st.after(fall + w.liegt, () => { rauch(st, x, y - 26 * a.size * .5, { r: 115, n: 5, weit: 110, al: .6, farbe: [.44, .42, .50], steig: 62, zieht: 14, dur: 1.7, sanft: true, k }); glut(st, x, y - 20, 16 * k, { weit: 75 * k, steig: 90, dur: 1.4 }); schein(st, x, y - 40, 413, WARM, 0.78, 2.31); }); return true;
}
/** Atem in der kalten Luft, je Bild aufgerufen. */
export function atmen(st: Stage, a: Actor, x: number, y: number, dt: number): void {
  const m = WESEN[a.sprite]?.atem; if (!m || a.dead || a.clip || st.tempo > 2.5) return; const z = (st.t + a.phase) / m[0]; if (Math.floor(z) === Math.floor(z - dt / m[0])) return;
  const d = a.left ? 1 : -1; rauch(st, x + d * m[1], y - m[2] * (GEGNER[a.sprite] ? .9 : 1), { r: 26, n: 2, weit: 12, al: GEGNER[a.sprite] ? .2 : .5, farbe: [.62, .68, .80], steig: 14, zieht: d * 34, dur: 1.5, sanft: true, k: .7 + a.size * .12 });
}
/** Truppen, die nicht zuschlagen: Die Kröte stampft für den Schild auf, das Irrlicht sprüht. */
export function wirkt(st: Stage, a: Actor): void {
  const [x, y] = a.at(0);
  if (a.sprite === 'kroete') st.after(.16, () => { staub(st, x, y, { r: 170, al: .75, dur: .9, farbe: SAND }); for (const d of [-1, 1]) spritzer(st, x, y - 12, { r: 120, dir: d, farbe: [.10, .32, .34], glanz: 1, boden: y }); schein(st, x, y - 40, 420, TEAL[1], 1.3, .7); st.shake(3); });
  if (a.sprite === 'irrlicht') { const [u, v] = a.at(1.6); glut(st, u, v, 14, { pal: LEAF, weit: 50, steig: 80, dur: 1.1 }); funken(st, u, v, 12, { pal: LEAF, boden: y, k: .7 }); }
}
