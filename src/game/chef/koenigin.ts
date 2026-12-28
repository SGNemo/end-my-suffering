/** Die Spiegelkönigin im Kampf: Ihr Zeichen ist zerbrochenes Spiegelglas. Große, echte Scherben schweben, schießen, zerspringen und finden zurück in den Rahmen. Regeln: `combat.ts` (`crack`, `mend`, `reflect`). */
import { zerfaellt } from '../zerfall.ts';
import { ding, ladeDinge, legeDinge, schiess, wirf } from '../dinge.ts';
import type { V3 } from '../gl.ts';
import { INTRO_SPIEGEL } from '../intro_glocke_spiegel.ts';
import * as N from '../natur.ts';
import { FIGUR, bossbild, figur, ladeFigur, neu, ort, raeumeFigur, spiele } from '../puppenspiel.ts';
import type { Takt } from '../puppenspiel.ts';
import { ladeSpiegel, raeumeSpiegel, spiegelbild } from '../spiegel.ts';
import { w2s } from '../stage.ts';
import type { Actor, Pal, Stage } from '../stage.ts';
import type { Chefbild } from './art.ts';

const EIS: Pal = [[1, .97, .98], [1, .42, .48], [.60, .05, .12]], ROT: V3 = [1, .16, .22], REIF: V3 = [.46, .42, .48], RAND: V3 = [.85, .12, .20];
const boden = (a: Actor): number => w2s(a.x, a.y)[1];
/** Glas bricht an (x, y): Splitter, Glasstaub, ein rotes Licht. */
const bricht = (st: Stage, x: number, y: number, b: number, k: number, licht = 1): void => { N.splitter(st, x, y, b, 16, { stoff: 'glas', k, r: [6, 26], liegt: 1.1 }); N.funken(st, x, y, 12, { pal: EIS, boden: b, k, leben: [.15, .6] }); if (licht) st.licht(x, y, 520 * Math.sqrt(k) + 200, ROT, 1.3 * licht, .4); };
/** Sie beschwört: Arme weit, Krone und Saum lösen sich. */
export const beschwoert = (st: Stage, dauer: number, /** Der Spiegel steht wieder, sie ist wütender. */ zorn = false): void => { const A = [...st.actors.values()].find(a => a.sprite === 'koenigin'); if (A && !A.dead) spiele(st, 'koenigin', A, zorn ? [{ bis: .12, b: 'tobt2', sq: 1.04, zittert: 1 }, { bis: Math.max(.6, dauer - .3), b: 'tobt', zittert: .4 }, { bis: dauer, b: 'faecher', z: .25 }] : [{ bis: .1, b: 'sammelt' }, { bis: Math.max(.3, dauer - .3), b: 'faecher', z: .35, sq: 1.05 }], [0, 0], .4); };
/** Sie wirft den Hieb zurück: hält dir den Handspiegel vor. */
export const spiegelt = (st: Stage, dauer: number): void => { const A = [...st.actors.values()].find(a => a.sprite === 'koenigin'); if (A && !A.dead) spiele(st, 'koenigin', A, [{ bis: .10, b: 'spiegelt', sq: 1.04 }, { bis: .22, b: 'haeltvor2', sq: 1.03 }, { bis: Math.max(.4, dauer), b: 'haeltvor' }], [0, 0], .3); };
/** Ihr Spiegel ist zerbrochen (schutzlos) oder wieder heil. */
export const schutzlos = (st: Stage, k: boolean): void => { const F = FIGUR.koenigin; if (!!F.wild === k) return; F.wild = k ? 1 : 0; F.seit = st.t; };
/** Ein neuer Riss im Spiegel. */
export function riss(st: Stage, m: Actor): void { const p = m.at(2.1); bricht(st, p[0] - 20, p[1], boden(m), 1.1); N.rauch(st, p[0], p[1] + 30, { r: 60, weit: 50, n: 2, al: .3, dur: 1.1, steig: -20, farbe: REIF }); if (st.tempo < 4) wirf(st, 'scherben', p[0] - 30, p[1], boden(m), 3, { kraft: .55, hoch: [50, 85], rand: RAND, liegt: .9 }); }
/** Der ganze Spiegel birst. Jede Scherbe, die ein Ziel hat, trifft nach `flug` Sekunden. */
export function birst(st: Stage, m: Actor, T: Actor[], flug: number): void {
  const p = m.at(2.1), b = boden(m), voll = st.tempo < 4; N.druck(st, p[0], b, 760, 1.1, REIF); N.splitter(st, p[0], p[1], b, 60, { stoff: 'glas', kraft: 1.35, r: [7, 34], winkel: [-3.3, .15], liegt: 1.7 }); N.funken(st, p[0], p[1], 20, { pal: EIS, boden: b, tempo: [300, 1700] }); N.rauch(st, p[0], p[1], { r: 130, weit: 170, n: 5, al: .5, dur: 1.9, steig: 12, farbe: REIF }); st.licht(p[0], p[1], 1200, ROT, 2, 1);
  for (const a of T) schiess(st, 'scherben', p, () => a.at(a.size * .5), voll ? 4 : 2, flug, { hoch: 150, weit: 60, bogen: 20, rand: RAND, an: (x, y, i) => bricht(st, x, y, boden(a), .8, i ? 0 : 1) });
  if (!voll) return; wirf(st, 'scherben', p[0], p[1], b, 13, { kraft: 1.1, hoch: [90, 210], rand: RAND, liegt: 1.8 });
  // Zwei Scherben fliegen dicht an der Kamera vorbei
  if (!st.calm) for (const [dx, dy, s] of [[-900, -330, 0], [-520, 420, 1], [560, -300, 2]] as const) st.run(.62, (_, u) => { const k = u * u * (.4 + .6 * u); ding(st, 'scherben', s, p[0] + dx * k, p[1] + dy * k, 130 + 760 * k, 1 + u * 4 + s, { rot: u * 3 + s, al: Math.min(1, (1 - u) / .3), rand: RAND }); });
}
/** Alle Scherben heben sich vom Boden und fliegen zurück in den Rahmen. */
export function heilt(st: Stage, m: Actor, dur: number): void {
  const p = m.at(2.1), b = boden(m), P = Array.from({ length: st.tempo < 4 ? 14 : 6 }, (_, i) => ({ x: p[0] + 520 * (Math.random() - .55), y: b - 10 + 70 * Math.random(), d: dur * .35 * Math.random(), h: 60 + 90 * Math.random(), w: Math.random() * 6, i }));
  st.run(dur, q => { for (const s of P) { const k = Math.min(1, Math.max(0, (q - s.d) / (dur - s.d))), e = k * k * k, hoch = 46 * Math.min(1, k * 3); if (k >= 1) continue; ding(st, 'scherben', s.i, s.x + (p[0] - s.x) * e, s.y - hoch * (1 - e) + (p[1] - s.y) * e, s.h, s.w + 7 * k, { rot: s.w + 5 * e, rand: RAND, al: Math.min(1, k * 8) }); } });
  st.after(dur, () => { st.licht(p[0], p[1], 900, ROT, 1.6, .6); N.funken(st, p[0], p[1], 24, { pal: EIS, boden: b, leben: [.2, .8] }); st.welle(p[0], p[1], 420, 10, .4); });
}
export const KOENIGIN_BILD: Chefbild = {
  look: { sprite: 'koenigin', size: 3.9, shadow: 112 }, intro: INTRO_SPIEGEL,
  raeume: () => { raeumeFigur('koenigin'); raeumeSpiegel(); },
  lade: async () => { await Promise.all([ladeDinge('scherben'), ladeFigur('koenigin'), ladeSpiegel()]); },
  aufbau(f) { const st = f.st; neu('koenigin'); legeDinge(st, 'scherben'); for (const a of st.actors.values()) if (a.sprite === 'koenigin') { a.geht = 3.2; a.zeichner = figur('koenigin', stirbt); } else if (a.sprite === 'spiegel') a.zeichner = spiegelbild; },
  hit: .5, abschied: 4.5,
  /** Drei Angriffe, nie zweimal derselbe: der Arm schnellt vor, der Saum steht als Fächer auf, oder sie geht durch den Spiegel. */
  schlag(f, A, ziel, hit) {
    const st = f.st, voll = st.tempo < 4, b = boden(ziel), s = hit / .5, T = (t: Takt[]) => t.map(x => ({ ...x, bis: x.bis * s })), hand = () => ort('koenigin', A, 'hand', [-110, -280]); art = voll && !st.calm ? (art + 1 + Math.floor(Math.random() * 2)) % 3 : 0;
    if (art === 2) spiegelschritt(st, A, ziel, hit, T);
    else {
      const los = .30 * s, F = art === 1; spiele(st, 'koenigin', A, T([{ bis: .28, b: F ? 'faecher' : 'sammelt', sq: 1.04, z: F ? .35 : .1 }, { bis: .35, b: F ? 'wirft' : 'peitscht', z: .1 }, { bis: .60, b: 'nach' }, { bis: .94, b: 'l2' }, { bis: 1.05, b: 'steht' }]), [0, 0], .4 * s);
      const p = A.at(2.2); st.licht(p[0] - 60, p[1], 460, ROT, 1.1, hit); if (F) N.splitter(st, p[0], boden(A) - 40, boden(A), 16, { stoff: 'glas', k: .8, winkel: [-2.4, -.7], liegt: .8 });
      st.after(los, () => { const h = hand(); st.shake(6); st.licht(h[0], h[1], 520, ROT, 1.2, .25); if (F) { for (let i = 0; i < 4; i++) schiess(st, 'scherben', [p[0] - 150 + 90 * i, p[1] - 70 - 60 * Math.sin(i * 1.05)], () => ziel.at(ziel.size * .55), 2, (hit - los) / .72 + .02 * i, { hoch: 150, weit: 50, bogen: 60 - 30 * i, rand: RAND, an: (x, y, j) => bricht(st, x, y, b, .8, j ? 0 : .6) }); } else schiess(st, 'scherben', [h[0] - 20, h[1]], () => ziel.at(ziel.size * .55), voll ? 6 : 3, (hit - los) / .72 + .06, { hoch: 150, weit: 70, bogen: 10, rand: RAND, an: (x, y, i) => bricht(st, x, y, b, .8, i ? 0 : .8) }); });
    }
    st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .5); bossbild(st, x, y, ROT, 'glas', art === 2 ? .3 : 2.9); st.welle(x, y, 420, 10, .35); N.staub(st, x, b, { r: 170, al: .5, dur: 1, farbe: REIF }); });
  },
};
/** Welcher Angriff zuletzt kam. */ let art = 0;
/** Sie zerspringt, setzt sich vor dem Opfer wieder zusammen und greift zu. Danach geht es auf demselben Weg zurück. */
function spiegelschritt(st: Stage, A: Actor, ziel: Actor, hit: number, T: (t: Takt[]) => Takt[]): void {
  const s = hit / .5, w = T([{ bis: .15, b: 'sammelt', glas: 'weg' }, { bis: .34, b: 'l1', weg: 1, glas: 'da' }, { bis: .40, b: 'zueckt', weg: 1 }, { bis: .47, b: 'stoesst', weg: 1.08 }, { bis: .98, b: 'greift', weg: 1.08, sq: .95 }, { bis: 1.18, b: 'greift', weg: 1.08, glas: 'weg' }, { bis: 1.40, b: 'steht', weg: 0, glas: 'da' }, { bis: 1.55, b: 'steht' }]), weg: [number, number] = [ziel.x + 2.75 - A.x, ziel.y - .2 - A.y], bei = () => { const p = w2s(A.x + weg[0], A.y + weg[1]); return [p[0], p[1] - 200, p[1]] as const; };
  spiele(st, 'koenigin', A, w, weg, .35 * s); const p = A.at(2), b = boden(A);
  bricht(st, p[0], p[1], b, 1, .8); st.after(.15 * s, () => { const [x, y, u] = bei(); st.licht(x, y, 620, ROT, 1.3, .5); N.rauch(st, x, y + 60, { r: 90, weit: 70, n: 2, al: .3, dur: .9, farbe: REIF }); N.staub(st, x, u, { r: 200, al: .5, dur: .9, farbe: REIF }); });
  // Eine große Scherbe ist ihre Klinge
  st.after(.40 * s, () => st.run(.34 * s, (_, q) => { const e = ziel.at(ziel.size * .55), h = ort('koenigin', A, 'hand', [-110, -280]), k = Math.min(1, q / .3), [x0] = bei(); void h; ding(st, 'scherben', 0, x0 - 120 + (e[0] - 30 - x0 + 120) * k, e[1] - 60 * (1 - k), 330, .4, { rot: .25, rand: RAND, al: Math.min(1, (1 - q) * 3) }); }));
  st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .5); bricht(st, x, y, boden(ziel), 1.4, 1.2); });
  st.after(.98 * s, () => { const [x, y, u] = bei(); bricht(st, x, y, u, 1, .8); }); st.after(1.18 * s, () => { const q = A.at(2); st.licht(q[0], q[1], 520, ROT, 1, .4); });
}
/** Das Ende: Sie sieht zum Spiegel hinauf, Risse laufen vom Herzen über sie, einen Moment ist es still. Dann vergeht sie vom Herzen her zu feinem Glasstaub, der sich dreht und das Licht durch den Saal wirft. */
function stirbt(st: Stage, A: Actor): void {
  spiele(st, 'koenigin', A, [{ bis: .16, b: 'treff1', zittert: 1.5 }, { bis: .34, b: 'treff2' }, { bis: 9, b: 'endet', glas: 'riss' }], [0, 0]);
  const p = A.at(1.95); st.run(.95, (_, q) => { st.r.lights.push({ x: p[0], y: p[1], r: 300 + 700 * q, s: 1.1 * q, c: ROT }); st.r.add.glow(p[0], p[1], 60 + 130 * q, ROT, .45 * q, 1); }, .34);
  zerfaellt(st, A, { stoff: 'glas', pal: [[1, .97, .97], [1, .46, .50], [.40, .06, .10]], ab: 1.2, dur: 2.3, zieht: [-.35, -.94], wind: [70, -70], schwer: 60, hell: 1.7, eigen: .5, n: 950 });
}
