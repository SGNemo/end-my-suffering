/** Kampfplatz: Wald, Moor, Scherbenschloss und stille Stadt. Baeume im Wind, Gras, Nebel, Augen im Dunkeln, Kraehen, pendelnde Laternen. Bleibt schwarz, bis Licht faellt. */
import { KULISSEN } from './gl.ts';
import FLAMMEN from './flammen.json' with { type: 'json' };
import PLATZFLAMMEN from './platzflammen.json' with { type: 'json' };
import { SCHATTENWERTE } from './schatten.ts';
import type { Atlas, Renderer, V3 } from './gl.ts';
import { K } from './shaders.ts';

export type Ort = 'wald' | 'kueste' | 'moor' | 'schloss' | 'stadt' | 'lebkuchen' | 'hoehle' | 'schlaf' | 'gang' | 'dach' | 'theater' | 'hoelle' | 'winter' | 'teich' | 'dorn' | 'hohlweg' | 'gruft' | 'birken' | 'rosen' | 'brunnen' | 'machandel' | 'dorf' | 'speicher' | 'thronsaal' | 'ballsaal';
/** Anordnung hinter und vor den Figuren. f Bild, x/y Ort auf dem Boden, s Groesse, w Wind, d Helligkeit. */
interface Ding { f: string; x: number; y: number; s: number; flip: number; w: number; d: number; }
type W2S = (x: number, y: number, z?: number) => [number, number];
interface Kraehe { x: number; y: number; z: number; flip: number; weg: number; ruhe: number; }
interface Auge { x: number; y: number; g: number; o: number; c: V3; zu: number; }

/** Fester Zufall, damit jeder Ort immer gleich aussieht. */
function wuerfel(n: number): () => number { let a = n; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
const D = (f: string, x: number, y: number, s = 1, flip = 1, w = 0, d = 1): Ding => ({ f, x, y, s, flip, w, d });
const ROSE: V3 = [.46, .07, .15];
const frei = (x: number, y: number) => (x / 11.4) ** 2 + ((y + .5) / 4.6) ** 2 > 1.05;

/** Thronsaal: Fenster und Spiegel an der Wand, Säulen, Rosen, die durch den Boden wachsen. Die Mitte bleibt frei. */
function saal(): Ding[][] {
  const R = wuerfel(31), r = (a: number, b: number) => a + (b - a) * R(), L: Ding[][] = [[], [], [], []], pick = (a: string[]) => a[Math.floor(R() * a.length)]!;
  [-12.6, -5.4, 1.8, 9.0].forEach((x, i) => L[0]!.push(D(`fenster${i % 3}`, x, 10.1, .8, 1, 0, .85)));
  for (const [x, w] of [[-9.0, 0], [-1.8, 1], [5.4, 0], [12.6, 1]] as const) L[0]!.push(D(`wandspiegel${w}`, x + .9, 10.0, .82, 1, 0, .75));
  for (const x of [-10.2, -3.0, 4.2, 11.4]) L[1]!.push(D('saeule0', x, 9.2, .92, x < 0 ? 1 : -1, 0, .8));
  L[0]!.push(D('vorhang0', -15.0, 9.9, 1.2, 1, 5, .9), D('vorhang1', 11.0, 9.9, 1.2, -1, 5, .9));
  L[1]!.push(D('thron', 12.6, 6.7, 1.08, 1, 0, .95), D('balustrade0', -6.7, 8.6, .9, 1, 0, .8), D('balustrade1', .7, 8.8, .9, -1, 0, .8));
  L[2]!.push(D('saeule1', -13.6, 4.8, 1.05), D('saeule1', 6.7, 7.0, .95, -1), D('stuhl', -12.2, 1.4, 1.05), D('feuerstelle', -10.2, 2.6), D('kandelaber', -6.5, 5.3, 1.05), D('kandelaber', 12.3, 5.9, 1.05));
  for (const [x, y, k] of [[-14.2, 7.4, 2], [-3.9, 7.2, 0], [2.9, 7.6, 1], [14.6, 4.0, 2], [8.0, 6.4, 1]] as const) L[2]!.push(D(`rosen${k}`, x, y, 1.05, R() < .5 ? 1 : -1, 6));
  for (let i = 0; i < 20; i++) { const x = r(-14.5, 14.5), oben = i % 2 > 0, y = oben ? r(4.6, 8) : r(-6.3, -4.9); if (oben && x < -6 && y < 6.4) continue; L[2]!.push(i % 3 ? D(pick(['splitter0', 'splitter1']), x, y, r(.6, .95), R() < .5 ? 1 : -1) : D(pick(['rosen0', 'rosen1']), x, y, r(.7, 1), R() < .5 ? 1 : -1, 7)); }
  for (let i = 0; i < 13; i++) { const x = -14.6 + i * 2.4 + r(-.6, .6); L[3]!.push(i % 3 === 1 ? D('splitter2', x, r(-9.4, -8.2), r(.9, 1.2), 1, 0, .8) : D(pick(['rosen0', 'rosen2']), x, r(-9.8, -8.4), r(1.1, 1.4), R() < .5 ? 1 : -1, 8, .8)); }
  for (const l of L) l.sort((a, b) => b.y - a.y); return L;
}
/** Marktplatz bei Nacht: Häuserzeile mit Stadttor, Brunnen, verlassener Stand, Wimpel vom Fest. Die Mitte bleibt frei. */
function markt(): Ding[][] {
  const R = wuerfel(41), r = (a: number, b: number) => a + (b - a) * R(), L: Ding[][] = [[], [], [], []], pick = (a: string[]) => a[Math.floor(R() * a.length)]!;
  ([['haus2', -12.9, .96], ['haus0', -8.0, .94], ['haus1', -3.7, .92], ['haus3', -.9, .66], ['haus1', 3.0, .66], ['haus3', 5.9, .94], ['haus0', 10.3, .98], ['haus2', 15.0, .96]] as const).forEach(([f, x, s], i) => L[0]!.push(D(f, x, s < .7 ? 12.6 : 10.0 + .25 * Math.sin(i * 2.3), s, 1, 0, .85)));
  L[1]!.push(D('laternenpfahl', -5.7, 8.7, 1.0, 1, 0, .9), D('laternenpfahl', 7.7, 8.9, 1.0, -1, 0, .9), D('fass0', -11.1, 8.5, 1), D('kisten0', 12.3, 8.6, 1.05), D('wimpel0', -5.6, 9.0, 1.05, 1, 7, .9), D('wimpel1', 7.4, 9.2, 1.05, -1, 7, .9));
  L[2]!.push(D('stand', 12.9, 5.2, 1.12, -1), D('brunnen', 7.2, 7.4, .95), D('karren', -13.4, 5.6, 1), D('fass1', -14.2, 1.2, 1), D('feuerstelle', -10.2, 2.6), D('pfahl', -6.2, 5.3, 1), D('kisten0', -3.0, 7.9, .8, -1), D('fass1', 14.8, 1.4, .95));
  for (let i = 0; i < 13; i++) { const x = r(-14.5, 14.5), oben = i % 2 > 0, y = oben ? r(6.4, 8.6) : r(-6.3, -5.1); if (oben && x > 4 && x < 10) continue; L[2]!.push(D(pick(['gras1', 'gras3', 'gras3', 'stein1']), x, y, r(.6, .85), R() < .5 ? 1 : -1, 7)); }
  L[3]!.push(D('fass0', -13.6, -9.3, 1.35, 1, 0, .8), D('kisten0', 13.8, -9.2, 1.35, 1, 0, .8), D('gras1', -5.2, -9.4, 1.3, 1, 8, .8), D('gras1', 3.6, -9.6, 1.4, -1, 8, .8), D('fass1', 8.8, -10.2, 1.3, 1, 0, .8));
  for (const l of L) l.sort((a, b) => b.y - a.y); return L;
}
/** Lebkuchenwald: das Knusperhaus hinten rechts, Zuckerstangen zwischen den Tannen, Kekszaun, Lebkuchenmänner als Grabsteine. */
function naschwald(): Ding[][] {
  const R = wuerfel(53), r = (a: number, b: number) => a + (b - a) * R(), L: Ding[][] = [[], [], [], []], pick = (a: string[]) => a[Math.floor(R() * a.length)]!, F = () => R() < .5 ? 1 : -1;
  for (let i = 0; i < 13; i++) L[0]!.push(D(i % 3 ? pick(['guss0', 'guss1']) : pick(['baum0', 'baum2']), -15.5 + 2.58 * i + r(-.5, .5), r(12, 15.5), r(.74, .92), F(), i % 3 ? 7 : 9, .42));
  for (const [f, x, y, s, k] of [['guss0', -14.6, 10, .95, 1], ['stange1', -11.4, 9.4, .95, 1], ['guss1', -8.3, 10.2, .9, -1], ['stange0', -4.4, 10.1, .8, 1], ['guss1', -1.4, 11, .8, 1], ['stange1', 1.6, 10.6, .82, -1], ['guss0', 4.0, 10.6, .86, -1], ['guss1', 13.9, 10.4, .92, 1]] as const) L[1]!.push(D(f, x, y, s, k, f.startsWith('stange') ? 2 : 8, .72));
  L[1]!.push(D('haus', 9.6, 7.9, .84, 1, 0, .92));
  L[2]!.push(D('stange2', 14.3, 5.4, 1, 1, 2), D('baum3', -14.8, 6.8, 1, 1, 8), D('karren', -11.2, 5.5), D('feuerstelle', -10.2, 2.6), D('pfahl', -6.6, 5.3), D('zaun0', 1.4, 7.5, 1), D('zaun1', 4.1, 7.2, 1), D('grab0', -3.3, 7.2, .95), D('grab1', -1.6, 6.8, .9, -1), D('lutscher0', 6.2, 6.3, .95), D('lutscher1', 13.0, 5.9, 1), D('tropfen0', 11.4, 5.2, 1.1), D('tropfen1', -8.0, 7.2, 1));
  for (let i = 0; i < 40; i++) {
    let x = r(-15, 15), y = r(-6.2, 9); if (!frei(x, y)) { if (Math.abs(x) < 11) continue; } if (Math.abs(x + 10.6) < 3.2 && y > 1.2 && y < 5.6) y = r(6.4, 8); if (x > 6 && x < 13 && y > 5) continue;
    const f = i % 6 === 0 ? pick(['tropfen0', 'tropfen1']) : i % 11 === 3 && y > 4.5 ? pick(['lutscher0', 'lutscher1']) : i % 9 === 4 ? 'farn0' : i % 13 === 5 ? 'stein1' : pick(['gras0', 'gras3', 'gras3']); L[2]!.push(D(f, x, y, r(.75, 1.05), F(), f.startsWith('gras') ? 15 : f === 'farn0' ? 6 : f.startsWith('lut') ? 3 : 0, .9));
  }
  for (let i = 0; i < 16; i++) { const x = -15 + i * 1.95 + r(-.5, .5), f = i % 5 === 2 ? pick(['tropfen0', 'tropfen1']) : i % 7 === 5 ? 'farn0' : pick(['gras0', 'gras3']); L[3]!.push(D(f, x, r(-9.6, -7.4), r(1.1, 1.4), F(), f.startsWith('trop') ? 0 : 16, .8)); }
  L[3]!.push(D('stange0', -14.7, -7.8, .72, 1, 2, .8), D('guss1', 14.9, -7.8, .76, -1, 9, .8));
  for (const l of L) l.sort((a, b) => b.y - a.y); return L;
}
/** Kerzenhöhle: Tropfsteinsäulen, Felsabsätze voller Lebenslichter, hinten Terrassen bis ins Dunkel. Keine Pflanzen, kein Wind, nichts bewegt sich außer den Flammen. */
function kerzenhoehle(): Ding[][] {
  const R = wuerfel(61), r = (a: number, b: number) => a + (b - a) * R(), L: Ding[][] = [[], [], [], []], pick = (a: string[]) => a[Math.floor(R() * a.length)]!, F = () => R() < .5 ? 1 : -1;
  L[0]!.push(D('gewoelbe', -7.6, 14.2, .92, 1, 0, .5), D('gewoelbe', 2.2, 14.6, 1, -1, 0, .5), D('gewoelbe', 11.8, 14.2, .94, 1, 0, .5), D('terrasse0', -8.4, 12, .9, 1, 0, .6), D('terrasse1', 1.4, 12.6, .92, 1, 0, .55), D('terrasse0', 11.2, 12, .9, -1, 0, .6));
  L[1]!.push(D('saeule0', -14.0, 9.2, .98, 1, 0, .8), D('saeule1', -4.8, 10.2, .86, 1, 0, .72), D('saeule1', 5.6, 10.4, .84, -1, 0, .72), D('saeule0', 13.6, 9.0, 1, -1, 0, .8), D('decke0', -9.4, 8.6, .95, 1, 0, .75), D('decke1', .4, 9.6, .9, 1, 0, .7), D('decke0', 9.6, 8.8, .95, -1, 0, .75), D('sims1', -10.4, 9.0, .9, 1, 0, .85), D('sims2', -.6, 9.6, .85, 1, 0, .8), D('sims1', 9.4, 9.2, .92, -1, 0, .85));
  L[2]!.push(D('sims0', -14.2, 5.6, 1.05), D('feuerstelle', -10.2, 2.6), D('stalagmit0', -6.9, 7.2, 1), D('sims2', 6.8, 7.4, .92, -1), D('stalagmit1', 2.9, 7.6, .95), D('sims0', 13.6, 5.2, 1.08, -1), D('stalagmit0', 11.2, 6.9, .9, -1), D('kerzen2', -8.0, 5.6, 1), D('kerzen0', -3.6, 6.9, .9), D('kerzen1', 9.7, 5.7, 1), D('kerzen3', -14.6, 1.6, 1), D('kerzen0', 14.6, 1.8, 1, -1));
  for (let i = 0; i < 18; i++) { const x = r(-14.5, 14.5), oben = i % 2 > 0, y = oben ? r(4.9, 7.6) : r(-6.3, -5.0); if (oben && x < -8 && y < 6.6) continue; L[2]!.push(D(i % 3 ? pick(['brocken0', 'brocken1']) : pick(['kerzen1', 'kerzen3']), x, y, r(.6, .95), F())); }
  L[3]!.push(D('kerzen2', -13.6, -8.6, 1.5, 1, 0, .85), D('brocken0', -10.4, -9.4, 1.5, 1, 0, .8), D('kerzen3', -7.4, -9.8, 1.4, 1, 0, .8), D('brocken1', 5.4, -9.9, 1.4, 1, 0, .8), D('kerzen1', 9.6, -9.6, 1.45, 1, 0, .85), D('kerzen0', 13.6, -8.7, 1.6, -1, 0, .85));
  for (const l of L) l.sort((a, b) => b.y - a.y); return L;
}
/** Das schlafende Schloss: Festsaal mit Fenstern voller Abend, die lange Tafel mit dreizehn Tellern, überall Dornen. Kein Feuer, der Abend ist das einzige Licht. */
export const TAFEL = { x: 1.2, y: 6.3, l: 9.2, h: 1.08 }, FENSTER = [-13.6, -8.2, -2.8, 2.6, 8.0, 13.4];
function festsaal(): Ding[][] {
  const R = wuerfel(71), r = (a: number, b: number) => a + (b - a) * R(), L: Ding[][] = [[], [], [], []], F = () => R() < .5 ? 1 : -1;
  FENSTER.forEach((x, i) => L[0]!.push(D(`fenster${i % 2}`, x, 10.2, 1, i % 3 === 1 ? -1 : 1, 0, 1)));
  [-10.9, -5.5, -.1, 5.3, 10.7].forEach((x, i) => L[1]!.push(D(`pfeiler${i % 2}`, x, 9.5, 1, i % 2 ? -1 : 1, 0, .8)));
  L[1]!.push(D('vorhang0', -14.6, 9.4, 1.15, 1, 3, .85), D('vorhang1', 14.7, 9.4, 1.15, -1, 3, .85));
  for (const x of [-6.2, -3.4, -.4, 2.6, 5.6, 8.6]) L[1]!.push(D(`stuhl${Math.abs(Math.round(x)) % 2}`, x, 7.7, .95, F(), 0, .85));
  L[2]!.push(D('tafel', TAFEL.x, TAFEL.y, 1), D('pfeiler2', -13.9, 5.2, 1), D('stuhl2', -11.6, 6.0, 1, 1), D('stuhl2', 13.6, 5.2, 1, -1), D('dickicht2', 12.4, 7.2, 1, 1, 2), D('dickicht2', -9.8, 7.4, .9, -1, 2), D('dickicht0', -15.0, 1.6, 1, 1, 2), D('dickicht0', 15.0, 1.4, 1, -1, 2));
  for (let i = 0; i < 9; i++) L[2]!.push(D(i % 2 ? 'dickicht3' : 'dickicht1', -14 + 3.5 * i + r(-.8, .8), i % 2 ? r(-6.2, -5.2) : r(4.7, 5.3), r(.6, .85), F(), 2));
  L[3]!.push(D('dickicht2', -14.0, -8.8, 1.4, 1, 3, .8), D('dickicht0', -8.6, -9.6, 1.4, -1, 3, .8), D('dickicht1', -2.2, -10.2, 1.3, 1, 3, .8), D('dickicht1', 4.4, -10.1, 1.35, -1, 3, .8), D('dickicht0', 9.4, -9.5, 1.45, 1, 3, .8), D('dickicht2', 14.2, -8.7, 1.45, -1, 3, .8));
  for (const l of L) l.sort((a, b) => b.y - a.y); return L;
}
const FLAMMENFARBE: V3[] = [[1, .62, .24], [.60, .34, 1], [.26, .50, 1], [1, .22, .20], [.24, .86, .36]];
/** Die drei Türen im Gang: `riegel` sind alle Riegel, `los` die Zeitpunkte, zu denen einer aufsprang, `auf` der Türflügel (0 zu, 1 offen), `licht` der Schein unter dem Spalt. */
export interface Tuer { riegel: number; los: number[]; auf: number; licht: number; }
export const TUER_X = [1.7, 6.94, 12.18] as const, TUER_Y = 6.7;
/** Riegel sitzen rechts, wo der Flügel auf den Rahmen trifft. */ export const RIEGEL_X = .84;
/** Wo Riegel i von n auf der Tür sitzt, von unten nach oben. */
export const riegelHoehe = (i: number, n: number): number => n < 2 ? 1.75 : .60 + 2.7 * i / (n - 1);
/** Gang im Scherbenschloss: Mauer mit Nischen, drei hohe Türen, keine Spiegel. Die Türflügel zeichnet `gangTueren`. */
function gang(): Ding[][] {
  const L: Ding[][] = [[], [], [], []];
  [-14.02, -8.78, -3.54].forEach((x, i) => L[0]!.push(D(`wand${i % 2}`, x, TUER_Y, 1, 1, 0, .8))); TUER_X.forEach((x, i) => L[0]!.push(D(`tuerwand${i % 2}`, x, TUER_Y, 1, 1, 0, .85)));
  L[2]!.push(D('saeule1', -13.6, 4.8, 1.05), D('feuerstelle', -10.2, 2.6), D('kandelaber', -6.5, 5.3, 1.05)); L[3]!.push(D('saeule0', -15.4, -8.8, 1.1, 1, 0, .6), D('saeule0', 15.4, -8.8, 1.1, -1, 0, .6));
  return L;
}
/** Dächer des Scherbenschlosses: hinten Türme und Mondsichel, davor First und Zinnen, am Rand Gauben, Schornsteine und Wasserspeier. Keine Spiegel, alles schläft. */
function daecher(): Ding[][] {
  const R = wuerfel(71), r = (a: number, b: number) => a + (b - a) * R(), L: Ding[][] = [[], [], [], []];
  L[0]!.push(D('turm2', -13.6, 10.6, .50, 1, 0, .8), D('turm1', -10.6, 11.0, .44, 1, 0, .7), D('turm0', -8.0, 10.7, .47, 1, 0, .75), D('turm0', .9, 10.8, .46, -1, 0, .75), D('turm1', 2.9, 11.2, .40, 1, 0, .65), D('turm2', 8.3, 10.7, .46, -1, 0, .75), D('turm1', 11.4, 11.0, .46, -1, 0, .7), D('turm0', 16.0, 10.6, .50, 1, 0, .75), D('first1', -11.6, 9.9, .8, 1, 0, .6), D('first1', 6.0, 10.0, .85, -1, 0, .6));
  [-12.9, -9.6, -3.0, .3, 6.9, 10.2].forEach((x, i) => L[1]!.push(D(i % 3 === 1 ? 'zinne1' : 'zinne0', x, 9.3, 1, i % 2 ? -1 : 1, 0, .82)));
  L[1]!.push(D('giebel0', -6.3, 9.1, 1.06, 1, 0, .85), D('giebel1', 3.6, 9.2, 1.04, -1, 0, .85), D('giebel0', 13.7, 9.0, 1.1, -1, 0, .85), D('speier1', -15.2, 8.4, 1.05, 1, 0, .9));
  L[2]!.push(D('schornstein0', -13.6, 5.6, 1.12), D('feuerstelle', -10.2, 2.6), D('haken', -6.6, 5.3), D('speier0', -2.0, 7.4, .95, -1), D('schornstein1', 6.6, 7.6, 1), D('schornstein0', 14.4, 5.0, 1.12, -1), D('fahne', 11.0, 7.0, 1.05), D('speier0', 14.9, 1.4, 1.02));
  for (let i = 0; i < 13; i++) { const x = r(-14.5, 14.5), y = i % 2 ? r(5.6, 8) : r(-6.4, -5.2); if (Math.abs(x + 10.2) < 2.4 && y < 6.6 && y > 0) continue; L[2]!.push(D(i % 3 ? 'bruch1' : 'bruch0', x, y, r(.7, 1.05), R() < .5 ? 1 : -1, 0, .9)); }
  L[3]!.push(D('schornstein1', -14.4, -10.4, 1.2, 1, 0, .8), D('bruch0', -8.6, -8.6, 1.4, 1, 0, .8), D('bruch1', 7.4, -8.8, 1.4, 1, 0, .8), D('speier1', 14.6, -9.4, 1.25, 1, 0, .8));
  for (const l of L) l.sort((a, b) => b.y - a.y); return L;
}
function bauen(ort: Ort): Ding[][] {
  if (ort === 'lebkuchen') return naschwald(); if (ort === 'hoehle' || ort === 'hoelle' || ort === 'gruft' || ort === 'thronsaal') return kerzenhoehle(); if (ort === 'gang') return gang(); if (ort === 'schlaf') return festsaal();
  if (ort === 'schloss') return saal(); if (ort === 'stadt') return markt(); if (ort === 'dach') return daecher();
  const R = wuerfel(ort === 'wald' ? 7 : 23), r = (a: number, b: number) => a + (b - a) * R(), L: Ding[][] = [[], [], [], []], moor = ort === 'moor', baeume = ['baum0', 'baum1', 'baum2', 'baum3'], tannen = ['tanne0', 'tanne1', 'tanne2'];
  const pick = (a: string[]) => a[Math.floor(R() * a.length)]!;
  // Hintere Reihen
  for (let i = 0; i < 13; i++) L[0]!.push(D(!moor && i % 3 ? pick(tannen) : pick(baeume), -15.5 + 2.58 * i + r(-.5, .5), r(12, 15.5), r(.72, .92), R() < .5 ? 1 : -1, i % 3 ? 7 : 9, .42));
  for (let i = 0; i < 9; i++) { const x = -15 + 3.7 * i + r(-.7, .7); L[1]!.push(D(moor ? pick(baeume) : i % 2 ? pick(tannen) : pick(baeume), x, r(9.2, 11.2), r(.82, 1.0) * (Math.abs(x) < 6 ? .82 : 1), R() < .5 ? 1 : -1, 9, .7)); }
  // Markante Stellen
  L[2]!.push(D('karren', -11.2, 5.5), D('feuerstelle', -10.2, 2.6), D('pfahl', -6.6, 5.3));
  if (moor) L[2]!.push(D('bogen', 9.6, 6.2, 1.12), D('baum3', 13.2, 4.6, 1, -1, 7), D('baum2', -14.8, 6.8, .9, 1, 8), D('grab1', 5.2, 6.6), D('grab2', 12.0, 3.4, .9), D('stein0', -2.6, 7.6, 1.1));
  else L[2]!.push(D('baum2', 12.6, 5.6, 1, -1, 8), D('baum1', -14.6, 7.4, 1, 1, 8), D('grab0', 7.0, 6.3), D('grab1', 8.5, 6.8, 1.05), D('grab2', 9.9, 6.0), D('zaun0', 4.4, 7.0), D('zaun1', 1.7, 7.4, .95), D('stein0', -2.9, 7.0));
  for (let i = 0; i < 9; i++) { const x = r(-14, 14), y = r(6, 9.5); L[2]!.push(D(i % 2 ? 'strauch0' : 'strauch1', x, y, r(.8, 1.15), R() < .5 ? 1 : -1, 8, .8)); }
  for (let i = 0; i < 64; i++) {
    let x = r(-15, 15), y = r(-6.2, 9); if (!frei(x, y)) { if (i % 4) { x *= 1.1; y = y < 0 ? -r(4.7, 6.4) : r(4.2, 6); } else if (Math.abs(x) < 10) continue; }
    if (Math.abs(x + 10.6) < 3.2 && y > 1.2 && y < 5.6) y = r(6.4, 8);
    const f = i % 9 === 0 ? pick(['farn0', 'farn1']) : i % 13 === 5 ? pick(['pilze0', 'pilze1']) : moor && i % 3 === 0 ? pick(['schilf0', 'schilf1']) : i % 17 === 3 ? 'stein1' : pick(['gras0', 'gras1', 'gras2', 'gras3']);
    L[2]!.push(D(f, x, y, r(.8, 1.2), R() < .5 ? 1 : -1, f.startsWith('stein') || f.startsWith('pilz') ? 0 : f.startsWith('gras') ? 15 : f.startsWith('schilf') ? 13 : 6));
  }
  // Vorne nur Raender: niedrig, damit nichts die Figuren verdeckt
  for (let i = 0; i < 30; i++) { const x = -15 + i * 1.03 + r(-.4, .4), y = r(-9.6, -6.6); const f = i % 7 === 2 ? 'farn0' : i % 7 === 5 ? 'farn1' : moor && i % 4 === 1 ? pick(['schilf0', 'schilf1']) : i % 11 === 4 ? 'pilze0' : pick(['gras2', 'gras0', 'gras2']); L[3]!.push(D(f, x, y, r(1.1, 1.5), R() < .5 ? 1 : -1, f.startsWith('pilz') ? 0 : 16, .8)); }
  L[3]!.push(D(moor ? 'baum1' : 'tanne1', -14.6, -7.6, moor ? .72 : .82, 1, 9, .8), D(moor ? 'baum0' : 'tanne0', 14.8, -7.8, moor ? .66 : .74, -1, 9, .8), D('strauch0', -12.2, -7.4, 1.1, 1, 9), D('strauch1', 12.6, -7.0, 1.2, -1, 9));
  for (const l of L) l.sort((a, b) => b.y - a.y); return L;
}

/** Fernes Wetterleuchten hinter fotorealistischen Plätzen: wie hell, ohne Eintrag keins. */
const WETTER: Partial<Record<Ort, number>> = { kueste: .20, wald: .16, machandel: .15, moor: .16, schloss: .24, dach: .14, winter: .10, rosen: .12, teich: .14, dorn: .14, birken: .14, brunnen: .14, dorf: .14, hohlweg: .14 }, LEER: Ding[][] = [[], [], [], []];

/** Lampen der fotorealistischen Plätze: Ort x, y, Höhe, Reichweite, Stärke, Farbe. Ihr Schein auf der Kulisse ist schon gerechnet, hier stehen Flamme und Licht für die Figuren. Gleiche Zahlen wie in tools/art/platz/<ort>.py. */
const KERZE: V3 = [1, .60, .24], LAMPEN: Partial<Record<Ort, [number, number, number, number, number, V3][]>> = {
  wald: [[-5.92, 5.25, 2.12, 300, .42, KERZE]],
  moor: [[-5.92, 5.25, 2.12, 300, .42, KERZE]],
  stadt: [[-6.55, 5.95, 2.95, 340, .34, [.45, 1, .66]], [8.75, 5.95, 2.95, 340, .34, [.45, 1, .66]]],
  lebkuchen: [[-5.92, 5.0, 2.05, 280, .36, KERZE]],
  dach: [[-5.92, 4.9, 2.35, 280, .36, KERZE]],
  // Muschellichter an der Rampe (drei sind aus) und das Lager in der umgedrehten Muschel
  theater: [...[-12.6, -9.9, -4.6, -2.1, .7, 6.1, 8.6, 13.4].map((x): [number, number, number, number, number, V3] => [x, -6.81 - .55 * Math.cos(x / 17 * Math.PI / 2), .42, 210, .15, KERZE]), [-7.6, 5.0, .55, 330, .34, KERZE]],
  // Am Rastplatz der Jäger, am Pfahl neben der Spur und im Zelt
  // Die offene Küchentür und zwei Kerzen auf dem gedeckten Tisch
  machandel: [[-8.3, 7.6, 1.5, 420, .40, [1, .54, .20]], [-11.5, 5.45, 1.5, 240, .26, KERZE], [-10.5, 5.75, 1.4, 240, .24, KERZE]],
  birken: [[-6.4, 5.2, .92, 300, .38, KERZE], [6.55, 7.05, 1.65, 240, .24, KERZE], [-8.5, 6.6, .75, 300, .26, KERZE]],
  // Das Fenster über der offenen Tür und der Spalt daneben: Drinnen sitzen sie noch beim Essen
  brunnen: [[-6.75, 9.3, 1.3, 330, .34, KERZE], [-11.6, 8.55, 2.85, 300, .26, KERZE]],
  teich: [[-3.55, 5.60, 1.36, 320, .46, KERZE]],
  // Die Kutschenlampen, eine diesseits, eine jenseits, und das letzte Licht im Wagen
  // Puppenhaus: zwei Reihen Fenster
  kueste: [[-10.2, 2.6, .42, 420, .62, [1, .46, .16]], [-8.95, 6.95, 2.9, 400, .46, KERZE]],
  speicher: [[-12.2, 5.2, 1.9, 380, .50, KERZE]],
  hohlweg: [[-1.19, 4.38, 2.52, 340, .42, [1, .50, .18]], [.32, 7.76, 3.15, 240, .28, [1, .50, .18]]],
  // Die Laterne am Tor und das Fenster der Mutter
  rosen: [[5.95, 4.75, 2.75, 270, .32, [1, .42, .30]], [-3.0, 8.7, 1.9, 330, .34, [1, .38, .24]]],
  winter: [[-7.35, 3.95, 2.9, 260, .30, [.30, .64, 1]], [7.6, 5.55, 2.9, 260, .30, [.30, .64, 1]], [-4.0, 9.6, 1.5, 300, .34, KERZE]],
  // Laternen der Verirrten: im Tunnel, im Dickicht und eine am Boden
  dorn: [[4.15, 5.95, 2.75, 230, .22, KERZE], [5.75, 6.2, 2.2, 230, .22, KERZE], [4.9, 8.3, 3.2, 200, .16, KERZE], [6.6, 10.4, 3.6, 170, .12, KERZE], [.6, 8.0, 2.2, 220, .18, KERZE], [-3.6, 8.9, 2.5, 200, .16, KERZE], [2.55, 4.75, .55, 260, .26, KERZE]],
  schloss: [[-5.6, 5.5, 2.78, 260, .30, KERZE], [12.5, 4.9, 2.78, 260, .30, KERZE], [2.95, 7.1, .75, 240, .24, KERZE], [-1.9, 7.0, .75, 240, .24, KERZE]],
};

/** Kerzen in Des Teufels Stube: Ort und Höhe der Flamme, wie in `platz/hoelle.py`. */ const KERZEN_HOELLE = [[-12.0, 4.55, .40], [-12.3, 4.35, .26], [-7.0, 5.75, .32], [-6.7, 5.6, .20], [12.9, 3.6, .38], [13.15, 3.4, .24], [7.3, 6.2, .28], [3.95, 5.95, .36], [4.15, 5.8, .22]] as const;

/** Alter Speicher: Augenpaare in den Mauselöchern und Ecken (Ort, Höhe, halber Abstand), wie in `platz/speicher.py`. */ const MAEUSE = [[3.0, 9.3, .32, 5], [-2.7, 9.3, .24, 4], [9.0, 9.3, .40, 6], [12.8, 9.3, .28, 4], [-8.0, 9.3, .26, 4], [6.9, 9.0, 3.6, 4], [-5.4, 8.8, 3.9, 4]];
/** Der Ballsaal: Kerzenstümpfe und die Mitten der Kreise, die sie ins Parkett getanzt hat (Ort, Größe), wie in `platz/ballsaal.py`. */ const KERZEN_BALL = [[-8.75, 4.05, .48], [-8.42, 3.85, .32], [-6.0, 3.95, .40], [-12.3, 3.55, .56], [-12.65, 3.3, .34], [7.6, 5.0, .50], [7.95, 4.75, .34], [8.2, 5.15, .66], [12.9, 2.95, .44]] as const, KREISE_BALL = [[3.7, -.55, 2.7], [-3.9, -1.9, 2.0], [9.6, -3.4, 1.7], [-10.4, -3.9, 1.8], [.3, -6.6, 1.5]] as const;
/** Der Saal des Zauberers: Kerzen, Fenster und die zerkratzten Pfeiler, wie in `platz/thronsaal.py`. */ const KERZEN_SAAL = [[-10.54, 5.23, 2.78], [-10.42, 6.18, 3.11], [-12.69, 5.25, 2.66], [-.18, 5.56, 1.08], [.05, 5.18, .80], [-.53, 5.89, .58], [4.47, 4.37, .96], [4.91, 4.53, 1.02], [4.68, 4.07, .42], [8.4, 5.35, .69], [8.75, 5.1, .44]] as const, PFEILER_SAAL = [[-8.3, 5.9], [-.55, 6.95], [6.9, 6.4], [13.6, 3.8]] as const;
/** Der Bootsschuppen: drei Kronleuchter, je sechs Kerzen (Ort, Höhe), wie sie `platz/kueste.py` ausgibt. */ const LEUCHTER = [[-5.42, 7.1, 3.27], [-5.98, 7.67, 3.16], [-6.76, 7.47, 3.34], [-6.98, 6.7, 3.27], [-6.42, 6.13, 3.34], [-5.64, 6.33, 3.18], [-1.01, 7.33, 3.55], [-1.65, 7.99, 3.59], [-2.54, 7.76, 3.59], [-2.79, 6.87, 3.67], [-2.15, 6.21, 3.57], [-1.26, 6.44, 3.68], [3.38, 7.0, 3.25], [2.82, 7.57, 3.09], [2.04, 7.37, 3.15], [1.82, 6.6, 3.29], [2.38, 6.03, 3.13], [3.16, 6.23, 3.19]] as const;
/** Flaschengruft: Kerzen (Ort, Höhe) und bewohnte Flaschen (Ort, Höhe, Farbe), wie in `platz/gruft.py`. */ const KERZEN_GRUFT = [[-5.85, 5.33, 1.58], [-5.68, 5.45, 1.42], [-9.0, 5.55, .37], [-9.25, 5.4, .27]] as const, SEELEN = [[-12.2, 5.15, 1.39, 0], [-7.35, 6.55, 1.96, 1], [-5.35, 6.95, 2.67, 0], [-2.35, 7.35, 1.29, 2], [-.55, 7.45, 2.99, 0], [12.3, 5.35, 2.19, 0], [3.1, 5.35, .36, 2], [9.1, 3.9, .3, 0]] as const, SEELENFARBE: V3[] = [[.46, .20, 1], [.18, .78, .46], [.60, .28, 1]];
/** Das geduckte Dorf: die Fenster, in denen am Ende wieder Licht angeht (Mitte, halbe Breite, halbe Höhe). */ const DORFFENSTER = [[487, 157, 13, 14], [411, 174, 13, 14], [976, 135, 10, 17], [562, 143, 13, 14], [141, 176, 13, 14], [450, 68, 13, 17], [70, 195, 13, 14], [976, 59, 10, 17], [36, 102, 12, 16]] as const;
type Put = (n: number, name: string, x: number, y: number, s: number, flip: number, rot: number, d?: number) => void;

export class World {
  /** Fliegende Krähen für genau dieses Bild (Schwarm der Krähenhexe): Ort, Größe, Flügelschlag 2 bis 5. */ readonly flug: { x: number; y: number; s: number; n: number }[] = [];
  ort: Ort = 'wald'; private lay: Record<Ort, Ding[][]>; private kr: Kraehe[] = []; private augen: Auge[] = []; private atl: Record<string, Atlas>; private get at(): Atlas['f'] { return this.atl[KULISSEN[this.ort]]!.f; } private p: W2S; stoss: [number, number, number, number][] = []; private blatt: { x: number; y: number; v: number; s: number; c: V3 }[];
  constructor(at: Record<string, Atlas>, p: W2S) {
    this.atl = at; this.p = p; this.lay = { kueste: bauen('wald'), wald: bauen('wald'), moor: bauen('moor'), schloss: bauen('schloss'), stadt: bauen('stadt'), lebkuchen: bauen('lebkuchen'), hoehle: bauen('hoehle'), schlaf: bauen('schlaf'), gang: bauen('gang'), dach: bauen('dach'), theater: bauen('wald'), hoelle: bauen('hoelle'), winter: bauen('wald'), rosen: bauen('wald'), teich: bauen('moor'), dorn: bauen('wald'), birken: bauen('wald'), brunnen: bauen('wald'), dorf: bauen('wald'), machandel: bauen('wald'), hohlweg: bauen('wald'), gruft: bauen('gruft'), speicher: bauen('wald'), thronsaal: bauen('hoehle'), ballsaal: bauen('hoehle') }; this.setze('wald'); const R = wuerfel(3);
    this.blatt = Array.from({ length: 13 }, () => ({ x: R() * 2100, y: R() * 1000, v: 26 + 34 * R(), s: R() * 6.28, c: ([[.30, .20, .14], [.24, .16, .18], [.27, .25, .15]] as V3[])[Math.floor(R() * 3)]! }));
  }
  /** Nur im geduckten Dorf: wie hell das letzte Fenster brennt (1 = Ruhe, 0 = jemand hat das Licht ausgemacht) und wie viele der anderen wieder angehen (0 bis 1). `chef/menschenfresser.ts` stellt es ein. */ fenster = 1; wach = 0;
  /** Nur in der Hölle: wie hoch der Kamin gerade brennt (1 = Ruhe), `chef/teufel.ts` stellt es ein. */ kamin = 1;
  /** Nur im Brunnengarten: wie hell es aus dem Brunnen leuchtet (1 = Ruhe, 0 = aus), `chef/froschkoenig.ts` stellt es ein. */ brunnen = 1;
  /** Nur im Saal des Zauberers: wie sehr die Strichlisten in den Pfeilern glimmen (0 = Ruhe), `chef/kater.ts` stellt es ein. */ striche = 0;
  /** Nur im Ballsaal: wie sehr die alten Kreise im Parkett glühen (0 = Ruhe), `chef/taenzerin.ts` stellt es ein. */ kreise = 0;
  /** Nur auf dem Speicher: welche der sieben Augenpaare im Dunkeln offen sind (0 bis 1), `chef/maus.ts` stellt sie ein. */ maeuse: number[] = [0, 0, 0, 0, 0, 0, 0];
  /** Nur im Bootsschuppen: wie weit jeder der drei Kronleuchter brennt (0 bis 1), `chef/ilsebill.ts` stellt es ein. */ kronen = [.7, 0, 0];
  /** Nur in der Flaschengruft: wie wach die Geister in den Regalen sind (1 = Ruhe), `chef/geist.ts` stellt es ein. */ seelen = 1;
  /** Wo auf dem Schirm die bewohnten Flaschen stehen. */ frei(): [number, number][] { return SEELEN.map(([x, y, z]) => this.p(x, y, z)); }
  /** Nur im Gang: Stand der drei Türen, `chef/blaubart.ts` stellt sie ein. */
  tueren: Tuer[] = [];
  setze(o: Ort): void {
    this.kamin = 1; this.fenster = 1; this.wach = 0; this.seelen = 1; this.kronen = [.7, 0, 0]; this.maeuse = [.55, 0, .45, 0, .5, 0, .4]; this.striche = 0; this.kreise = 0; this.brunnen = 1; this.tueren = o === 'gang' ? TUER_X.map(() => ({ riegel: 5, los: [], auf: 0, licht: .35 })) : [];
    this.ort = o; this.kr = (o === 'hoehle' || o === 'gang' || o === 'hoelle' || o === 'gruft' ? [] as number[][] : o === 'kueste' ? [[-9.0, 7.8, 7.52, 1], [8.52, 6.8, 2.0, -1], [13.4, 5.0, 1.58, -1]] : o === 'thronsaal' ? [[-6.6, 6.2, 0, 1], [11.7, 5.2, .67, -1]] : o === 'ballsaal' ? [[9.4, 5.9, .96, -1], [-13.6, 3.7, .96, 1]] : o === 'speicher' ? [[-7.8, 8.0, 4.07, 1], [9.6, 7.75, 4.53, -1]] : o === 'theater' ? [[-13.6, 3.5, 1.91, 1], [9.6, 4.9, .55, -1]] : o === 'schlaf' ? [[-12.9, 4.8, .90, 1], [-1.7, 4.9, .91, -1]] : o === 'machandel' ? [[1.0, 10.2, 2.13, 1], [-1.6, 9.7, 1.38, -1]] : o === 'birken' ? [[-12.6, 3.4, .72, 1], [11.9, 4.3, .98, -1]] : o === 'dorn' ? [[-3.0, 6.7, 1.1, 1], [-1.9, 6.6, 1.1, -1]] : o === 'hohlweg' ? [[-2.6, 7.0, 4.46, 1], [8.3, 4.9, 1.8, -1], [-5.3, 5.5, 1.06, 1]] : o === 'brunnen' ? [[8.9, 8.1, 1.24, -1], [.15, 6.25, .98, 1]] : o === 'dorf' ? [[-7.6, 7.4, 6.21, 1], [-11.2, 3.4, 1.01, 1]] : o === 'teich' ? [[4.75, 7.6, 5.95, -1], [-3.0, 5.9, .62, 1]] : o === 'rosen' ? [[-7.6, 5.4, 3.24, 1], [12.4, 4.9, 2.97, -1]] : o === 'winter' ? [[4.9, 5.7, 2.84, -1], [-5.2, 5.6, .59, 1]] : o === 'dach' ? [[13.0, 4.4, 2.70, -1], [9.3, 4.6, 2.27, -1], [-8.3, 4.7, 2.25, 1]] : o === 'lebkuchen' ? [[10.6, 6.1, 1.48, -1], [-3.5, 5.4, 1.34, 1]] : o === 'stadt' ? [[3.7, 6.3, 3.26, -1], [12.6, 5.6, 2.30, -1], [-3.0, 5.5, 1.20, 1]] : o === 'schloss' ? [[9.7, 5.7, .87, -1], [5.0, 4.75, .66, 1]] : o === 'wald' ? [[8.4, 8.0, 1.62, -1], [2.2, 5.0, 1.22, -1], [-6.45, 5.27, 2.87, 1]] : [[6.3, 5.6, .73, -1], [-6.45, 5.27, 2.58, 1]]).map(([x, y, z, f]) => ({ x: x!, y: y!, z: z!, flip: f!, weg: -99, ruhe: Math.abs(x! * 1.7) % 5 }));
    const R = wuerfel(o === 'wald' ? 5 : 11); this.augen = Array.from({ length: 6 }, (_, i) => ({ x: 420 + 250 * i + 90 * R(), y: 150 + 90 * R(), g: .8 + .5 * R(), o: R() * 20, c: i % 3 ? [1, .62, .16] : [.62, 1, .30], zu: -99 }));
  }
  /** Druckwelle: Gras und Zweige weichen aus, Kraehen fliegen auf, Augen schliessen sich. */
  druck(x: number, y: number, kraft: number, t: number): void {
    this.stoss.push([x, y, t, kraft]); if (this.stoss.length > 3) this.stoss.shift();
    if (kraft >= .9) { for (const k of this.kr) { const [kx] = this.p(k.x, k.y, k.z); if (t - k.weg > 13 && (Math.abs(kx - x) < 420 || kraft > 1.4)) k.weg = t + Math.random() * .25; } for (const a of this.augen) a.zu = t; }
  }
  /** Licht im Schloss: Kerzen am Leuchter und an den Ständern, farbiger Schein unter den Fenstern. */
  private saalLicht(r: Renderer, t: number, dim: number, put: Put): void {
    const k = 1 - .45 * dim, fl = (i: number) => 1 + .06 * Math.sin(t * 13 + i * 2) + .04 * Math.sin(t * 29 + i), WARM: V3 = [1, .64, .28];
    const sw = .025 * Math.sin(t * .8) + this.stoss.reduce((a, s) => a + s[3] * .05 * Math.exp(-(t - s[2]) * 1.1) * Math.sin((t - s[2]) * 5), 0), [x, y] = this.p(-1.2, 7.6, 6.9); put(2, 'leuchter', x, y, 1.12, 1, sw, .95);
    const lx = x - Math.sin(sw) * 90, ly = y + 82; r.lights.push({ x: lx, y: ly + 60, r: 430, s: .5 * fl(0) * k, c: WARM }); r.add.glow(lx, ly, 150, WARM, .28 * fl(0), .5);
    for (const [i, a, b] of [[1, -6.5, 5.3], [2, 12.3, 5.9]] as const) { const [u, v] = this.p(a, b, 2.5); r.lights.push({ x: u, y: v + 20, r: 330, s: .55 * fl(i) * k, c: WARM }); r.add.glow(u, v, 70, WARM, .42 * fl(i), .7); }
    [[-12.6, [.55, .16, .34]], [-5.4, [.62, .42, .18]], [1.8, [.24, .42, .70]], [9.0, [.55, .16, .34]]].forEach(([a, c]) => { const [u, v] = this.p(a as number, 8.2), C = c as unknown as V3; r.add.glow(u, v - 150, 120, C, .22 * k, 1.1); r.add.glow(u + 30, v + 40, 170, C, .20 * k, .34); });
  }
  /** Türflügel, Riegel, Schein unter den Spalten und die Kerzen dazwischen. Ein offener Flügel steht vor der Mauer. */
  private gangTueren(r: Renderer, t: number, dim: number, put: Put, platz: boolean): void {
    const k = 1 - .45 * dim, WARM: V3 = [1, .62, .27], BLAU: V3 = [.10, .22, 1];
    this.tueren.forEach((q, i) => {
      const x = TUER_X[i]!, [u, v] = this.p(x, TUER_Y), f = Math.min(5, Math.round(q.auf * 5)); if (q.licht > .5 && f < 3) put(0, 'spalt', u, v, 1, 1, 0); put(f > 1 ? 1 : 0, `tuer${f}`, u, v, 1, 1, 0, .95);
      if (q.licht > .02) { r.lights.push({ x: u, y: v + 26, r: 170 + 190 * q.auf, s: (.40 + .5 * q.auf) * q.licht * k * (1 + .05 * Math.sin(t * 1.3 + i * 2)), c: BLAU, h: 20 }); }
      r.lights.push({ x: u, y: v - 130, r: 235, s: (.34 + .16 * Math.min(1, q.licht)) * k, c: [.52, .58, 1], fest: true });
      if (q.auf > .02) return;
      for (let j = 0; j < q.riegel; j++) {
        const [a, b] = this.p(x + RIEGEL_X, TUER_Y, riegelHoehe(j, q.riegel)), l = q.los[j], w = l === undefined ? -1 : t - l; put(0, 'klammer', a, b, 1, 1, 0);
        // Aufgesprungen: rutscht nach rechts aus den Halterungen und fällt
        if (w < 0) put(0, 'riegel', a, b, 1, 1, 0); else if (w < .75) { const g = Math.max(0, w - .16); put(1, 'riegel', a + 34 * Math.min(1, w / .16) + 60 * g, Math.min(v + 14, b + 900 * g * g), 1, 1, Math.min(.5, 2.4 * g)); }
      }
    });
    for (const [i, x] of [-11.4, -6.16, -.92, 4.32, 9.56].entries()) { const [u, v] = this.p(x, TUER_Y - .3, 3.3), fl = 1 + .06 * Math.sin(t * 13 + i * 2) + .04 * Math.sin(t * 29 + i); put(0, 'leuchte', u, v, 1, 1, 0); if (i > 1) r.lights.push({ x: u, y: v - 14, r: 200, s: .30 * fl * k, c: WARM }); r.add.glow(u, v - 20, 58, WARM, .30 * fl * k); }
    if (platz) return; const [u, v] = this.p(-6.5, 5.3, 2.5); r.lights.push({ x: u, y: v + 20, r: 300, s: .45 * k, c: WARM }); r.add.glow(u, v, 60, WARM, .36 * k, .7);
  }
  /** Licht in der Stadt: zwei Straßenlaternen, und hinter manchen Fenstern pulst das Grün des Lieds. */
  private stadtLicht(r: Renderer, t: number, dim: number): void {
    const k = 1 - .45 * dim, WARM: V3 = [.36, .90, .60], LIED: V3 = [.16, .84, .44], DUNST: V3 = [.20, .62, .44];
    for (const [i, a, b] of [[0, -4.84, 8.7], [1, 6.84, 8.9]] as const) { const fl = 1 + .05 * Math.sin(t * 11 + i * 2) + (Math.sin(t * .9 + i * 3) > .96 ? -.5 : 0), [u, v] = this.p(a, b, 2.2); r.lights.push({ x: u, y: v + 40, r: 360, s: .32 * fl * k, c: WARM }); r.add.glow(u, v, 16, [.76, 1, .86], .9 * fl); r.add.glow(u, v, 80, WARM, .42 * fl); }
    // Fenster: Der Schein liegt auf dem Fachwerk ringsum
    [[-8.0, 3.2], [-14.4, 3.2], [-11.9, 1.1], [10.3, 3.3], [16.1, 1.1], [5.9, 3.2], [-9.4, 3.2]].forEach(([a, z], i) => { const h = (.7 + .3 * Math.sin(t * .8 + i * 1.9)) * k, [u, v] = this.p(a!, 9.7, z!); r.add.glow(u, v, 78, LIED, .22 * h, .9); if (i < 4) r.lights.push({ x: u, y: v + 70, r: 330, s: .30 * h, c: DUNST, fest: true }); });
    // Aus der offenen Gasse in der Mitte quillt der Nebel, dahinter glimmt es
    { const [u, v] = this.p(1.0, 11.4, .4), h = (.9 + .1 * Math.sin(t * .7)) * k; r.lights.push({ x: u, y: v + 60, r: 520, s: .42 * h, c: DUNST, fest: true }); for (const [dx, dy, q, a] of [[0, -40, 150, .20], [-30, 10, 230, .15], [40, 50, 320, .11]] as const) r.add.glow(u + dx + 10 * Math.sin(t * .3 + q), v + dy, q, DUNST, a * h, .55); }
    // Grüner Nebel zieht tief über das Pflaster, breite flache Schwaden
    for (let i = 0; i < 12; i++) { const x = ((i * 233 + t * (8 + i % 3 * 5)) % 2500) - 290, y = 300 + 62 * (i % 4) + 9 * Math.sin(t * .35 + i * 2), b = .075 * k * (1 - .16 * (i % 4)) * (.75 + .25 * Math.sin(t * .4 + i * 1.7)); r.add.glow(x, y, 300 + 50 * (i % 3), DUNST, b, .17); r.add.glow(x + 130, y + 12, 210, DUNST, b * .8, .13); }
    // Funken des Lieds, wenige
    for (let i = 0; i < 10; i++) { const h = Math.max(0, Math.sin(t * .5 + i * 2.3)) ** 2 * k; if (h < .03) continue; const x = 560 + 137 * i + 50 * Math.sin(t * .21 + i * 1.7), y = 210 + (i * 97) % 260 - 14 * Math.sin(t * .3 + i); r.add.glow(x, y, 11, LIED, .5 * h); r.add.glow(x, y, 2.6, [.8, 1, .88], 1.1 * h); }
  }
  /** Licht über den Dächern: die Mondsichel, wenige wache Fenster, feiner Sand in der Luft. */
  private dachLicht(r: Renderer, t: number, dim: number): void {
    const k = 1 - .45 * dim, MOND: V3 = [.62, .80, .98], WACH: V3 = [1, .62, .26], x = 730, y = 82;
    r.add.glow(x, y, 300, MOND, .10 * k); r.add.glow(x - 14, y, 110, MOND, .20 * k); r.lights.push({ x, y: 210, r: 640, s: .34 * k, c: MOND, fest: true }, { x: 1180, y: 200, r: 620, s: .20 * k, c: MOND, fest: true });
    for (const [i, a, b, z] of [[0, -6.3, 9.1, .7], [1, 13.7, 9.0, .7]] as const) { const fl = 1 + .04 * Math.sin(t * 7 + i * 2), [u, v] = this.p(a, b, z); r.lights.push({ x: u, y: v + 50, r: 300, s: .34 * fl * k, c: WACH }); r.add.glow(u, v, 64, WACH, .30 * fl * k); }
    for (let i = 0; i < 22; i++) { const u = (i * 91 + t * (16 + i % 5 * 6)) % 2040 - 60, v = 170 + (i * 173) % 700 + 26 * Math.sin(t * .5 + i * 1.7), h = .5 + .5 * Math.sin(t * .8 + i * 2.1); r.add.glow(u, v, 2.6, [1, .86, .58], .5 * h * k); }
  }
  /** Knusperhaus: Das rosa Fenster ist die einzige Wärme im Wald, und sie ist nicht freundlich gemeint. */
  private naschLicht(r: Renderer, t: number, dim: number): void {
    const k = 1 - .45 * dim, ROSA: V3 = [1, .26, .52], TIEF: V3 = [.80, .16, .40], h = (.92 + .05 * Math.sin(t * 1.3) + .03 * Math.sin(t * 7.1)) * k, [u, v] = this.p(9.6, 7.8, 1.47), [, w] = this.p(9.6, 6.9, 0);
    r.lights.push({ x: u, y: v + 120, r: 520, s: .52 * h, c: ROSA, fest: true }); for (const s of [-1, 1]) r.add.glow(u + s * 42, v, 78, ROSA, .30 * h, .8); r.add.glow(u, v + 10, 220, TIEF, .15 * h, .7); r.add.glow(u, w + 14, 300, TIEF, .16 * h, .22);
    // Rauch aus dem Schornstein, rosa von unten
    const [cx, cy] = this.p(10.57, 8.9, 4.7); for (let i = 0; i < 5; i++) { const q = (t * .11 + i / 5) % 1; r.add.glow(cx + 40 * q * q + 9 * Math.sin(t * .6 + i * 2), cy - 130 * q, 16 + 44 * q, TIEF, .10 * k * Math.sin(Math.PI * q), .8); }
  }
  /** Gedeckte Teller auf der langen Tafel: `du` von links, `sie` von rechts, jeweils die Zeit des Deckens. `leer`: seit wann abgeräumt wird. Der dreizehnte ist die letzte Lücke dazwischen. */
  gedeck: { du: number[]; sie: number[]; leer: number } = { du: [], sie: [], leer: -9 };
  /** Ort des Tellers i auf dem Bildschirm. */ teller(i: number): [number, number] { return this.p(TAFEL.x + (i - 6) * TAFEL.l / 13.6, TAFEL.y - .45, TAFEL.h); }
  /** Abend im schlafenden Schloss: Er steht seit hundert Jahren still. Sechs Fenster, ihr Schein liegt lang auf dem Boden, darin fast unbewegter Staub. */
  private schlafLicht(r: Renderer, t: number, dim: number, put: Put): void {
    const k = 1 - .45 * dim, ABEND: V3 = [1, .47, .15], TIEF: V3 = [.86, .27, .13];
    FENSTER.forEach((a, i) => {
      const [u, v] = this.p(a, 10.1, 2.6), h = k * (.96 + .04 * Math.sin(t * .23 + i));
      r.add.glow(u, v, 150, ABEND, .30 * h, 1.35); r.add.glow(u, v + 10, 300, TIEF, .12 * h, 1);
      // Schein im Staub und auf dem Boden: lang und schräg nach vorn, drei Bahnen wie die Scheiben
      const [x, y] = this.p(a - 1.4, 4.4, 0); r.lights.push({ x, y, r: 460, s: .34 * h, c: ABEND, fest: true });
      for (const b of [-.74, 0, .74]) { const P: [[number, number], [number, number]][] = []; for (let j = 0; j <= 6; j++) { const q = j / 6, m = a + b * (1 + .4 * q) - 3.6 * q, w = .33 + .22 * q, z = 10 - 9.5 * q, o = 3.2 * (1 - q); P.push([this.p(m - w, z, o), this.p(m + w, z, o)]); } r.add.band(K.GLOW, P, [], ABEND, ABEND, ABEND, .21 * h); }
    });
    this.tafelLicht(r, t, k, put);
  }
  /** Dreizehn leere Teller, einer mehr als eingeladen, und der Staub darüber. */
  private tafelLicht(r: Renderer, t: number, k: number, put: Put): void {
    const ABEND: V3 = [1, .47, .15], TIEF: V3 = [.86, .27, .13];
    const G = this.gedeck, n = G.du.length + G.sie.length, aus = G.leer > 0 ? Math.max(0, 1 - (t - G.leer) / .7) : 1;
    for (let i = 0; i < 13; i++) {
      const [x, y] = this.teller(i), da = i < G.du.length ? G.du[i]! : 12 - i < G.sie.length ? G.sie[12 - i]! : Infinity, q = t - da, ihr = i >= G.du.length, h = q < 0 ? 0 : Math.min(1, q / .12) * aus, neu = q < 0 ? 0 : Math.exp(-q * 3.2) * aus, C = ihr ? TIEF : ABEND;
      if (!r.hatPlatz('schlaf')) put(2, 'teller', x, y, 1, 1, 0); r.add.glow(x, y - 9, 23, ABEND, .26 * k * (1 - h), .2);
      // Gedeckt: Glut liegt im Teller. Der letzte freie wartet dunkel und pulsiert, sobald zwölf stehen
      if (h) { r.add.glow(x, y - 9, 38 + 20 * neu, C, (1.9 + 1.6 * neu) * h, .34); r.add.glow(x, y - 10, 19, [1, .74, .36], (2 + 1.4 * neu) * h, .34); r.add.glow(x, y - 34, 62 + 60 * neu, C, (.5 + .6 * neu) * h, 1.1); }
      else if (n === 12 && aus === 1) { const p = .5 + .5 * Math.sin(t * 2.4); r.add.glow(x, y - 9, 30 + 5 * p, [1, .30, .10], .35 + .45 * p, .3); r.add.glow(x, y - 60, 70, TIEF, .10 + .12 * p, 1.8); }
    }
    if (n) { const [x, y] = this.p(TAFEL.x, TAFEL.y - .6, .9); r.lights.push({ x, y, r: 640, s: .034 * n * aus, c: ABEND }); }
    { const [x, y] = this.p(TAFEL.x, TAFEL.y + .3, TAFEL.h); r.add.glow(x, y, 380, ABEND, .13 * k, .11); }
    for (let i = 0; i < 46; i++) { const h = .5 + .5 * Math.sin(t * .35 + i * 2.1), x = 60 + (i * 197) % 1800 + 14 * Math.sin(t * .09 + i), y = 90 + (i * 131) % 560 + 10 * Math.sin(t * .07 + i * 1.3); r.add.glow(x, y, 2 + i % 3, [1, .68, .36], (.25 + .4 * h) * k); }
  }
  /** Jede Flamme der Kerzenhöhle, an ihrer Stelle aus flammen.json. Kein Pulsieren: Jede flackert nur für sich. */
  private hoehlenLicht(r: Renderer, t: number, dim: number): void {
    const k = 1 - .4 * dim;
    // Was hinter den Säulen liegt, leuchtet nicht durch sie hindurch.
    const davor = this.lay.hoehle[1]!.filter(d => /saeule|sims/.test(d.f)).map(d => { const f = this.at[d.f]!, [x, y] = this.p(d.x, d.y); return [x, f[2] * d.s * (d.f[1] === 'a' ? .33 : .46), y - f[3] * d.s * .9] as const; });
    this.lay.hoehle.forEach((ebene, e) => { for (const d of ebene) {
      const fl = (FLAMMEN as unknown as Record<string, [number, number, number, number][]>)[d.f]; if (!fl) continue; const [x, y] = this.p(d.x, d.y), nah = e > 1; let sx = 0, sy = 0;
      fl.forEach(([dx, dy, h, c], i) => {
        const o = i * 1.7 + d.x * 3.1, f = .86 + .09 * Math.sin(t * 9 + o) + .05 * Math.sin(t * 23 + o * 2), u = x + dx * d.s * d.flip + 1.2 * d.s * Math.sin(t * 2.3 + o), v = y + dy * d.s, g = Math.max(5, h * d.s), C = FLAMMENFARBE[c]!; sx += u; sy += v; if (!e && davor.some(([a, b, oben]) => Math.abs(u - a) < b && v > oben)) return;
        r.add.glow(u, v, g * .62, [C[0] * .5 + .5, C[1] * .5 + .5, C[2] * .5 + .5], .75 * f * k * d.d, 1.35); r.add.glow(u, v, g * (nah ? 2.3 : 2.0), C, .26 * f * k * d.d);
      });
      if (nah) r.lights.push({ x: sx / fl.length, y: sy / fl.length + 24, r: 230 * d.s, s: (.30 + .02 * Math.sin(t * 8 + d.x)) * k, c: [1, .66, .36] });
    } });
    // Der ferne Lichterteppich hebt die Terrassen ein wenig aus dem Schwarz
    for (const x of [300, 960, 1640]) r.lights.push({ x, y: 190, r: 420, s: .34 * k, c: [1, .64, .38], fest: true });
  }
  /** Fuellt die vier Tiefenebenen und die kleinen Lichter fuer dieses Bild. */
  draw(r: Renderer, t: number, dim: number, blitz: number): void {
    const ab = r.lights.length, platz = r.hatPlatz(this.ort); this.malen(r, t, dim, blitz, platz); for (const l of r.lights.slice(ab)) l.ort = true;
    if (platz && WETTER[this.ort]) { const n = Math.floor(t / 13), q = t - n * 13 - 3 - 7 * wuerfel(n * 7 + 3)(), k = (q < 0 ? 0 : Math.exp(-q * 5) + .75 * (q > .22 ? Math.exp(-(q - .22) * 2.6) : 0)) * WETTER[this.ort]! * (1 - .7 * dim); r.wetter[0] += .72 * k; r.wetter[1] += .82 * k; r.wetter[2] += k; }
  }
  /** Fotorealistischer Platz: Nur was lebt, kommt noch von hier (Flammen, Türen, Teller). Der Rest ist gerechnet. */
  /** Wer groß vor den Kerzen steht (Fuß x, y, halbe Breite, Höhe): Ihr Schein leuchtet nicht durch ihn hindurch. Gilt bis zum nächsten Bild. */ steht: [number, number, number, number] | null = null;
  private platzLicht(r: Renderer, t: number, dim: number, put: Put): void {
    const k = 1 - .45 * dim;
    if (this.ort === 'gang') this.gangTueren(r, t, dim, put, true);
    if (this.ort === 'schlaf') { this.tafelLicht(r, t, k, put); for (const a of FENSTER) { const [x, y] = this.p(a - 1.4, 4.4, 0); r.lights.push({ x, y, r: 460, s: .30 * k, c: [1, .47, .15], fest: true }); } }
    if (this.ort === 'lebkuchen') for (const x of [2.8, 5.0]) { const [u, v] = this.p(x, 6.5, 1.2); r.lights.push({ x: u, y: v + 60, r: 380, s: .30 * k * (1 + .04 * Math.sin(t * 1.3 + x)), c: [1, .22, .40] }); r.add.glow(u, v, 90, [1, .20, .40], .16 * k); }
    if (this.ort === 'dach') { for (const [x, y] of [[664, 108], [678, 72], [712, 48], [672, 142]] as const) r.add.glow(x, y, 34, [.80, .90, 1], .50 * k, 1); r.add.glow(730, 110, 250, [.40, .58, 1], .20 * k, .8); }
    if (this.ort === 'hoehle') { r.mond = [.012, .013, .018]; (PLATZFLAMMEN as unknown as number[][]).forEach(([x, y, z, g], i) => { const o = i * 1.7, f = .86 + .09 * Math.sin(t * 9 + o) + .05 * Math.sin(t * 23 + o * 2), [u, v] = this.p(x!, y!, z!), h = 9 + 60 * g!, S = this.steht; if (S && ((u - S[0]) / S[2]) ** 2 + ((v - S[1] + S[3] * .46) / (S[3] * .52)) ** 2 < 1) return; r.add.glow(u + 1.1 * Math.sin(t * 2.3 + o), v - h * .3, h * .55, [1, .86, .62], .75 * f * k, 1.45); r.add.glow(u, v - h * .3, h * 2, [1, .52, .18], .22 * f * k); if (i % 12 === 0) r.lights.push({ x: u, y: v + 24, r: 230, s: .24 * f * k, c: [1, .62, .32] }); }); }
    if (this.ort === 'hoelle') this.hoellenLicht(r, t, k); if (this.ort === 'gruft') this.seelenLicht(r, t, k); if (this.ort === 'kueste') this.kronenLicht(r, t, k); if (this.ort === 'speicher') this.maeuseLicht(r, t, k); if (this.ort === 'thronsaal') this.zauberLicht(r, t, k); if (this.ort === 'ballsaal') this.ballLicht(r, t, k);
    if (this.ort === 'dorn') this.meilerLicht(r, t, k); if (this.ort === 'brunnen') this.brunnenLicht(r, t, k); r.lampen = 1; if (this.ort === 'dorf') this.dorfLicht(r, t, k);
    (LAMPEN[this.ort] ?? []).forEach(([x, y, z, reich, s, c], i) => { const aus = this.ort === 'stadt' && Math.sin(t * .9 + i * 3) > .96 ? .5 : 1, fl = (1 + .06 * Math.sin(t * 13 + i * 2) + .04 * Math.sin(t * 31 + i)) * aus, [u, v] = this.p(x, y, z); r.lights.push({ x: u, y: v, r: reich, s: s * fl * (1 - .4 * dim), c }); r.add.glow(u, v, 52, c, .42 * fl); r.add.glow(u, v, 9, [1, .9, .7], .8 * fl); });
  }
  /** Das geduckte Dorf: ein Fenster brennt noch, die anderen sind dunkel, bis er fort ist. Orte in Bildpunkten wie im gerechneten Bild. */
  private dorfLicht(r: Renderer, t: number, k: number): void {
    const f = Math.max(0, this.fenster) * (1 + .05 * Math.sin(t * 11) + .03 * Math.sin(t * 27 + 1)); r.lampen = f; r.lights.push({ x: 508, y: 260, r: 380, s: .42 * f * k, c: [1, .52, .19], fest: true }); r.add.glow(508, 240, 70, [1, .52, .19], .30 * f); r.add.glow(508, 240, 20, [1, .80, .50], .35 * f);
    if (this.wach) DORFFENSTER.forEach(([x, y, b, h], i) => { const a = Math.min(1, Math.max(0, this.wach * (DORFFENSTER.length + 1.5) - i)), g = a * (1 + .05 * Math.sin(t * 9 + i * 2.3)); if (!a) return; for (const u of [-1, 1]) for (const v of [-1, 1]) r.add.glow(x + u * b * .5, y + v * h * .5 - u * 2, b * .75, [1, .66, .30], .85 * g, 1.1); r.add.glow(x, y, 74, [1, .50, .17], .34 * g); if (i % 3 === 0) r.lights.push({ x, y: y + 60, r: 330, s: .32 * g * k, c: [1, .52, .19] }); });
  }
  private meilerZug = 0;
  /** Brunnengarten: Tief im Schacht leuchtet das Wasser moosgrün, sein Schein kriecht über den Rand, einzelne Lichtpunkte steigen heraus. Orte wie in `platz/brunnen.py`. */
  private brunnenLicht(r: Renderer, t: number, k: number): void {
    const B = this.brunnen, f = .88 + .08 * Math.sin(t * 1.3) + .04 * Math.sin(t * 3.1 + 1), s = B * f * k, [x, y] = this.p(2.3, 5.95, .3); if (s < .01) return;
    r.add.glow(x, y, 190, [.30, .92, .26], .20 * s, .5); r.add.glow(x, y + 4, 92, [.62, 1, .46], .16 * s, .42); r.lights.push({ x, y: y + 70, r: 520, s: .34 * s, c: [.38, 1, .34], fest: true });
    for (let i = 0; i < 7; i++) { const q = (t * (.07 + .012 * (i % 3)) + i * .37) % 1, a = i * 2.4 + t * .11; r.add.glow(x + 96 * Math.cos(a) * (1 - .3 * q), y + 26 * Math.sin(a) - 190 * q, 3.2, [.72, 1, .52], .9 * Math.sin(Math.PI * q) * s); }
  }
  /** Dornenwald: Im Kohlenmeiler glimmt es langsam auf und ab, oben zieht dünner Rauch heraus. Orte wie in `platz/dorn.py`. */
  private meilerLicht(r: Renderer, t: number, k: number): void {
    const g = .82 + .13 * Math.sin(t * .7) + .05 * Math.sin(t * 5.3 + 1), [x, y] = this.p(-8.6, 4.4, .6), [a, b] = this.p(-9, 6.6, 2.7); r.lights.push({ x, y: y + 30, r: 640, s: .46 * g * k, c: [1, .42, .12], fest: true });
    r.add.glow(x, y - 30, 190, [1, .30, .06], .15 * g * k); r.add.glow(a, b, 60, [1, .36, .08], .30 * g * k); if (t < this.meilerZug - 1) this.meilerZug = 0; if (t > this.meilerZug) { this.meilerZug = t + .22; r.arena.qualm('rauch', a + 10 * Math.sin(t * 1.3), b - 50, 52, .13); }
    for (let i = 0; i < 7; i++) { const u = (t * (.10 + .013 * i) + i * .37) % 1; r.add.glow(a + 46 * Math.sin(i * 2.1 + t * .5) * u + 60 * u, b - 210 * u, 2.6, [1, .46, .12], 1.2 * (1 - u) * Math.min(1, u * 8) * k, 1.2); }
  }
  /** Alter Speicher: In den Mauselöchern und dunklen Ecken schauen sieben Augenpaare heraus, für jeden wachen Kopf des Mausekönigs eins. Orte wie in `platz/speicher.py`. */
  private maeuseLicht(r: Renderer, t: number, k: number): void {
    MAEUSE.forEach(([a, b, h, w], i) => { const an = this.maeuse[i] ?? 0, zu = (t * .9 + i * 2.7) % (5.2 + i * .7) < .14 ? 0 : 1; if (an < .02) return; const [u, v] = this.p(a, b, h), s = Math.floor((t + i * 1.7) / (2.1 + .4 * i)) % 3 - 1, x = u + 3 * s; for (const d of [-w!, w!]) { r.add.glow(x + d, v, 13, [1, .78, .20], .50 * an * k); r.add.glow(x + d, v, 2.6 + 1.4 * zu, [1, .95, .62], 1.2 * an * zu * k, .6); } });
  }
  /** Der Saal des Zauberers: Kerzen flackern, hinter dem trüben Glas zieht Dunst, und wenn der Kater wettet, glimmen seine alten Strichlisten in den Pfeilern mit. Orte wie in `platz/thronsaal.py`. */
  private zauberLicht(r: Renderer, t: number, k: number): void {
    const f = .85 + .15 * Math.sin(t * .31) * Math.sin(t * .17 + 1), [fx, fy] = this.p(-4.1, 8.1, 3.1); r.add.glow(fx, fy, 210, [1, .62, .22], .20 * f * k, .8); r.lights.push({ x: fx + 60, y: fy + 120, r: 620, s: .22 * f * k, c: [1, .62, .24], fest: true });
    KERZEN_SAAL.forEach(([a, b, h], i) => { const [u, v] = this.p(a, b, h), o = i * 1.7, g = .88 + .09 * Math.sin(t * 9 + o) + .04 * Math.sin(t * 23 + o * 2); r.add.glow(u + Math.sin(t * 2.3 + o), v - 5, 15, [1, .82, .54], .7 * g * k, 1.4); r.add.glow(u, v - 5, 60, [1, .52, .18], .22 * g * k); if (i === 0 || i === 3 || i === 7) r.lights.push({ x: u, y: v, r: 320, s: .26 * g * k, c: KERZE, fest: true }); });
    if (this.striche > .02) PFEILER_SAAL.forEach(([a, b], i) => { for (const h of [1.2, 1.95, 2.7, 3.4]) { const [u, v] = this.p(a, b, h), s = this.striche * (.75 + .25 * Math.sin(t * 3 + i * 2 + h * 5)); r.add.glow(u, v, 34, [1, .62, .16], .34 * s); r.add.glow(u, v, 12, [1, .86, .5], .22 * s); } });
  }
  /** Der Ballsaal: Kerzenstümpfe flackern. Tanzt sie schnell oder endet ihr Tanz, glühen die alten Kreise im Parkett mit. Orte wie in `platz/ballsaal.py`. */
  private ballLicht(r: Renderer, t: number, k: number): void {
    KERZEN_BALL.forEach(([a, b, h], i) => { const [u, v] = this.p(a, b, h), o = i * 1.7, g = .88 + .09 * Math.sin(t * 9 + o) + .04 * Math.sin(t * 23 + o * 2); r.add.glow(u + Math.sin(t * 2.3 + o), v - 4, 13, [1, .82, .54], .7 * g * k, 1.4); r.add.glow(u, v - 4, 54, [1, .52, .18], .24 * g * k); if (i === 0 || i === 3 || i === 5) r.lights.push({ x: u, y: v, r: 340, s: .30 * g * k, c: KERZE, fest: true }); });
    if (this.kreise > .02) KREISE_BALL.forEach(([a, b, g], i) => { if (!i) return; for (const f of [.66, 1]) { const n = 30, s = this.kreise * (.7 + .3 * Math.sin(t * 4 + i * 2)); for (let j = 0; j < n; j++) { const w = j / n * 6.2832, e = (j + 1) / n * 6.2832, P = this.p(a + g * f * Math.cos(w), b + g * f * Math.sin(w)), Q = this.p(a + g * f * Math.cos(e), b + g * f * Math.sin(e)), z = .5 + .5 * Math.sin(w * 3 + i * 2 + f * 9 - t * 1.5); r.add.seg(K.LINE, ...P, ...Q, 2.4, 13, [1, .30, .20], [.9, .05, .05], [.4, 0, .02], .55 * s * z); } } });
  }
  /** Der Bootsschuppen: Je Krone, die sie trägt, brennt ein Leuchter. Beim Angehen läuft das Feuer von Kerze zu Kerze, beim Ausgehen bleibt kurz die Glut am Docht. */
  private kronenLicht(r: Renderer, t: number, k: number): void {
    for (let n = 0; n < 3; n++) { const an = this.kronen[n]!; if (an <= .003) continue; let mx = 0, my = 0; for (let i = 0; i < 6; i++) { const [a, b, h] = LEUCHTER[n * 6 + i]!, [u, v] = this.p(a, b, h), o = i * 1.9 + n * 2.7, e = Math.max(0, Math.min(1, an * 6 - i)), g = e * (.86 + .10 * Math.sin(t * 8.3 + o) + .06 * Math.sin(t * 21 + o * 2)); mx += u / 6; my += v / 6; r.add.glow(u + 1.6 * Math.sin(t * 2.6 + o), v - 6, 11, [1, .84, .54], .95 * g * k, 1.5); r.add.glow(u, v - 5, 42, [1, .54, .18], .26 * g * k); }
      r.lights.push({ x: mx, y: my + 30, r: 640, s: .50 * an * k * (.96 + .04 * Math.sin(t * 7 + n)), c: [1, .62, .26], h: 260 }); }
  }
  /** Flaschengruft: In manchen Flaschen wohnt noch jemand. Sie glimmen, jede in ihrem eigenen Atem, und werden wach, wenn er wächst. Orte wie in `platz/gruft.py`. */
  private seelenLicht(r: Renderer, t: number, k: number): void {
    SEELEN.forEach(([a, b, h, art], i) => { const [u, v] = this.p(a, b, h), s = .62 + .28 * Math.sin(t * (.5 + .13 * (i % 3)) + i * 2.1) + .5 * (this.seelen - 1), c = SEELENFARBE[art]!; r.add.glow(u, v, 60, c, .30 * s * k); r.add.glow(u + 3 * Math.sin(t * .9 + i * 1.7), v + 3 * Math.cos(t * .7 + i), 10, [.86, .80, 1], .42 * s * k); if (i % 2 === 0) r.lights.push({ x: u, y: v, r: 250, s: .22 * s * k, c, fest: true }); });
    KERZEN_GRUFT.forEach(([a, b, h], i) => { const [u, v] = this.p(a, b, h), o = i * 1.7, g = .88 + .09 * Math.sin(t * 9 + o) + .04 * Math.sin(t * 23 + o * 2); r.add.glow(u + Math.sin(t * 2.3 + o), v - 5, 13, [1, .80, .52], .7 * g * k, 1.4); r.add.glow(u, v - 5, 52, [1, .50, .18], .24 * g * k); if (!i) r.lights.push({ x: u, y: v, r: 330, s: .34 * g * k, c: KERZE }); });
  }
  /** Des Teufels Stube: Der Riesenkamin brennt wirklich, in den Rissen im Boden glüht es langsam auf und ab. Orte wie in `platz/hoelle.py`. */
  private hoellenLicht(r: Renderer, t: number, k: number): void {
    const K_ = this.kamin, f = 1 + .08 * Math.sin(t * 11) + .05 * Math.sin(t * 23 + 1), [x, y] = this.p(1.1, 6.75, .15), pal: [V3, V3, V3] = [[1, .84, .52], [1, .36, .06], [.52, .06, .01]];
    [[-62, .74, .3], [58, .82, .85], [0, 1, .62], [-24, .62, .12]].forEach(([dx, h, s], i) => { const H = 118 * h! * (.72 + .28 * K_), B = (t * 32 + s! * 640) % 64; r.add.box(K.BUCH, x + dx!, y - H * .86, H * .74, H, s! > .5 ? 1 : -1, 1, [Math.min(63.9, B), 1, 1, s!], ...pal, .62 * Math.min(1.5, K_) * (i === 3 ? .7 : 1)); });
    r.lights.push({ x, y: y + 40, r: 620 + 160 * (K_ - 1), s: .42 * k * f * K_, c: [1, .34, .09], fest: true }); r.add.glow(x, y - 60, 230, [1, .26, .05], .16 * k * f * K_);
    for (const [a, b, s] of [[-13.6, 3.55, 0], [-6.6, 4.35, 1.4], [6.7, 4.5, 2.9], [11.6, 3.9, 4.1], [14.2, .6, 5.3]] as const) { const [u, v] = this.p(a, b, 0), g = .75 + .25 * Math.sin(t * .8 + s); r.add.glow(u, v, 120, [1, .16, .03], .13 * g * k * (.6 + .4 * K_)); if (s > 1 && s < 3) r.lights.push({ x: u, y: v + 20, r: 300, s: .22 * g * k, c: [1, .22, .05], fest: true }); }
    KERZEN_HOELLE.forEach(([a, b, h], i) => { const [u, v] = this.p(a, b, h), o = i * 1.7, g = .88 + .09 * Math.sin(t * 9 + o) + .04 * Math.sin(t * 23 + o * 2); r.add.glow(u + Math.sin(t * 2.3 + o), v - 5, 13, [1, .80, .52], .7 * g * k, 1.4); r.add.glow(u, v - 5, 46, [1, .50, .18], .22 * g * k); });
  }
  private malen(r: Renderer, t: number, dim: number, blitz: number, platz: boolean): void {
    r.ort = this.ort; const L = platz ? LEER : this.lay[this.ort]; if (blitz > 1.6) for (const a of this.augen) a.zu = t;
    for (let i = 0; i < 4; i++) { const b = r.kul[i]!; b.length = 0; for (const d of L[i]!) { const f = this.at[d.f]!, [x, y] = this.p(d.x, d.y); b.push(x, y, f[0], f[1], f[2], f[3], f[4], f[5], d.s * d.flip, d.s, d.w * d.s, 0, d.d); } }
    r.stoss = this.stoss.filter(s => t - s[2] < 1.6).map(s => [s[0], s[1], t - s[2], s[3]]);
    const put = (n: number, name: string, x: number, y: number, s: number, flip: number, rot: number, d = 1) => { if (platz && !/^(klammer|riegel|tuer\d|spalt|teller)/.test(name)) return; const f = this.at[name]!; r.kul[n]!.push(x, y, f[0], f[1], f[2], f[3], f[4], f[5], s * flip, s, 0, rot, d); };
    // Mond: kaltes Gegenlicht über den Gegnern, Gegenstück zum warmen Lager
    const M: V3 = this.ort === 'kueste' ? [.38, .78, .74] : this.ort === 'brunnen' ? [.42, .74, .66] : this.ort === 'dorf' ? [.48, .64, .94] : this.ort === 'teich' ? [.36, .78, .78] : this.ort === 'moor' ? [.44, .72, .80] : this.ort === 'schloss' || this.ort === 'gang' ? [.60, .58, 1] : this.ort === 'theater' ? [.40, .74, .78] : this.ort === 'dach' || this.ort === 'winter' ? [.50, .66, .96] : this.ort === 'speicher' ? [.52, .70, .94] : this.ort === 'ballsaal' ? [.54, .66, 1] : this.ort === 'stadt' ? [.36, .74, .60] : this.ort === 'lebkuchen' ? [.62, .58, .92] : this.ort === 'hoehle' ? [.50, .54, .72] : this.ort === 'schlaf' ? [1, .50, .24] : this.ort === 'hoelle' ? [.62, .50, .74] : this.ort === 'rosen' ? [.70, .58, .92] : this.ort === 'machandel' ? [.52, .68, .98] : this.ort === 'birken' ? [.86, .66, .86] : this.ort === 'dorn' ? [.50, .60, .92] : this.ort === 'hohlweg' ? [.56, .62, .92] : this.ort === 'gruft' ? [.60, .50, .96] : (SCHATTENWERTE.mondkante as unknown as V3); r.mond = [M[0] * .09, M[1] * .09, M[2] * .09]; r.lights.push({ x: 1450, y: 300, r: 1250, s: .40 * (1 - .5 * dim), c: M, fest: true });
    const schloss = this.ort === 'schloss' || this.ort === 'gang', stadt = this.ort === 'stadt'; const schlaf = this.ort === 'schlaf', hoehle = this.ort === 'hoehle' || this.ort === 'hoelle' || this.ort === 'gruft' || schlaf, dach = this.ort === 'dach' || this.ort === 'kueste' || this.ort === 'theater' || this.ort === 'winter' || this.ort === 'rosen' || this.ort === 'hohlweg' || this.ort === 'teich' || this.ort === 'brunnen' || this.ort === 'dorf' || this.ort === 'speicher' || this.ort === 'ballsaal'; if (platz) this.platzLicht(r, t, dim, put); else { if (this.ort === 'dach') { this.dachLicht(r, t, dim); put(0, 'mond', 730, 82, .80, 1, -.35, 1.25); } if (schlaf) this.schlafLicht(r, t, dim, put); else if (hoehle) { this.hoehlenLicht(r, t, dim); r.mond = [.012, .013, .018]; } if (this.ort === 'lebkuchen') this.naschLicht(r, t, dim); if (stadt) this.stadtLicht(r, t, dim); if (hoehle) { /* nur Flammen */ } else if (this.ort === 'gang') this.gangTueren(r, t, dim, put, false); else if (schloss) this.saalLicht(r, t, dim, put); else {
    // Laterne am Pfahl im Lager
    const sw = .13 * Math.sin(t * 1.7) + .06 * Math.sin(t * 2.9 + 1) + this.stoss.reduce((a, s) => a + s[3] * .22 * Math.exp(-(t - s[2]) * 1.6) * Math.sin((t - s[2]) * 9), 0), [lx, ly] = this.p(-5.92, 5.3, 2.36), fl = 1 + .06 * Math.sin(t * 13) + .04 * Math.sin(t * 31); put(2, 'laterne', lx, ly, 1.15, 1, sw);
    const gx = lx - Math.sin(sw) * 30, gy = ly + Math.cos(sw) * 30; r.lights.push({ x: gx, y: gy, r: 300, s: .42 * fl * (1 - .4 * dim), c: [1, .62, .24] }); r.add.glow(gx, gy, 58, [1, .58, .2], .55 * fl); } }
    // Kraehen
    r.vogel[0]!.length = r.vogel[1]!.length = 0; for (const v of this.flug) r.vogel[1]!.push(v.x, v.y, v.n % 3 * 325, Math.floor(v.n / 3) * 260, 325, 260, 162, 136, v.s, v.s, 0, 0, 1); this.flug.length = 0;
    for (const k of this.kr) {
      const q = t - k.weg; let x: number, y: number, f = Math.sin(t * .37 + k.ruhe) > .55 ? 'kraehe1' : 'kraehe0', fp = k.flip;
      if (q >= 0 && q < 13) { if (q > 2.6 && q < 10.4) continue; const u = q <= 2.6 ? q : 13 - q, dir = q <= 2.6 ? -k.flip : k.flip; [x, y] = this.p(k.x, k.y, k.z); x += -k.flip * -1 * (170 * u + 60 * u * u); y -= 190 * u + 30 * Math.sin(u * 5); f = `kraehe${2 + Math.floor(t * 13 + k.ruhe) % 4}`; fp = -dir; } else [x, y] = this.p(k.x, k.y, k.z);
      if (platz) { const n = +f[6]!, s = n < 2 ? .27 : .41; r.vogel[n < 2 ? 0 : 1]!.push(x, y + (n < 2 ? 4 : 0), n % 3 * 325, Math.floor(n / 3) * 260, 325, 260, n < 2 ? 181 : 162, n < 2 ? 216 : 136, s * fp, s, 0, 0, 1); continue; }
      put(q >= 0 && q < 13 ? 3 : 2, f, x, y + 2 * Math.max(0, Math.sin(t * 2.1 + k.ruhe)), 1.05, fp, 0, 1.1);
    }
    // Augen im Wald, im Schloss Staub im Kerzenlicht und Rosenblätter
    if (schloss) { for (let i = 0; i < 16; i++) { const h = .5 + .5 * Math.sin(t * .6 + i * 2.1); r.add.glow(90 + 118 * i + 60 * Math.sin(t * .11 + i), 190 + (i * 137) % 620 + 40 * Math.sin(t * .17 + i * 1.3), 3.2, [1, .8, .5], .5 * h); } }
    else if (!stadt && !hoehle && !dach) for (const a of this.augen) { const off = t - a.zu < 2.6 ? 0 : 1, zy = (t + a.o) % 19, da = Math.min(1, Math.max(0, Math.min(zy - 2, 11 - zy) * 1.5)), bl = Math.abs((t * .9 + a.o) % 4.3 - 2) < .07 ? .1 : 1, k = da * off * (1 - .6 * dim); if (k < .02) continue; const dx = 3 * Math.sin(t * .5 + a.o); for (const s of [-1, 1]) { r.add.box(K.GLOW, a.x + dx + s * 8 * a.g, a.y, 7 * a.g, 5 * a.g * bl, 1, 1, [], a.c, undefined, undefined, 1.25 * k); r.add.glow(a.x + dx + s * 8 * a.g, a.y, 20 * a.g, a.c, .13 * k); } }
    // Glühwuermchen, wenige, nur hinten und am Rand
    for (let i = 0; i < 9 && !schloss && !stadt && !hoehle && !dach; i++) { const h = Math.max(0, Math.sin(t * (.7 + .07 * i) + i * 2.3)) ** 2; if (h < .03) continue; const x = 130 + 215 * i + 70 * Math.sin(t * .23 + i * 1.7), y = (i % 3 === 0 ? 820 : 300) + 45 * Math.sin(t * .31 + i * 2.9); r.add.glow(x, y, 15, [.62, 1, .34], .75 * h); r.add.glow(x, y, 4, [.95, 1, .8], 1.4 * h); }
    // Laub im Wind
    if (!hoehle && this.ort !== 'gang' && !dach) for (const b of this.blatt) { const x = (b.x + t * b.v * 1.5 + 34 * Math.sin(t * .8 + b.s)) % 2060 - 70, y = (b.y + t * b.v) % 1140 - 30, a = t * 1.8 + b.s, l = 5 + 3 * Math.abs(Math.sin(a * 1.3)); r.front.seg(K.SHARD, x - l * Math.cos(a), y - l * .6 * Math.sin(a), x + l * Math.cos(a), y + l * .6 * Math.sin(a), 5, 4, schloss ? ROSE : b.c, schloss ? ROSE : b.c, schloss ? ROSE : b.c, .75 * (1 - .5 * dim)); }
  }
}
