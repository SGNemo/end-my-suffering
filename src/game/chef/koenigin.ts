/** Die Spiegelkönigin im Kampf: Ihr Zeichen ist zerbrochenes Spiegelglas. Große, echte Scherben schweben, schießen, zerspringen und finden zurück in den Rahmen. Regeln: `combat.ts` (`crack`, `mend`, `reflect`). */
import { ding, ladeDinge, legeDinge, schiess, wirf } from '../dinge.ts';
import type { V3 } from '../gl.ts';
import { INTRO_SPIEGEL } from '../intro_glocke_spiegel.ts';
import * as N from '../natur.ts';
import { FIGUR, figur, ladeFigur, raeumeFigur, ort } from '../puppenspiel.ts';
import { ladeSpiegel, raeumeSpiegel, spiegelbild } from '../spiegel.ts';
import { w2s } from '../stage.ts';
import type { Actor, Pal, Stage } from '../stage.ts';
import type { Chefbild } from './art.ts';

const EIS: Pal = [[1, .97, .98], [1, .42, .48], [.60, .05, .12]], ROT: V3 = [1, .16, .22], REIF: V3 = [.46, .42, .48], RAND: V3 = [.85, .12, .20];
const boden = (a: Actor): number => w2s(a.x, a.y)[1];
/** Glas bricht an (x, y): Splitter, Glasstaub, ein rotes Licht. */
const bricht = (st: Stage, x: number, y: number, b: number, k: number, licht = 1): void => { N.splitter(st, x, y, b, 16, { stoff: 'glas', k, r: [6, 26], liegt: 1.1 }); N.funken(st, x, y, 12, { pal: EIS, boden: b, k, leben: [.15, .6] }); if (licht) st.licht(x, y, 520 * Math.sqrt(k) + 200, ROT, 1.3 * licht, .4); };
/** Sie beschwört: Arme weit, Krone und Saum lösen sich. */
export const beschwoert = (st: Stage, dauer: number): void => { FIGUR.koenigin.ruf = { t0: st.t, dauer }; };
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
  aufbau(f) { const st = f.st, F = FIGUR.koenigin; legeDinge(st, 'scherben'); F.ruf = null; F.wild = 0; F.seit = -9; F.blatt = ''; for (const a of st.actors.values()) if (a.sprite === 'koenigin') a.zeichner = figur('koenigin'); else if (a.sprite === 'spiegel') a.zeichner = spiegelbild; },
  /** Scherben lösen sich aus der Luft vor ihr und schießen ins Ziel. */
  schlag(f, A, ziel, hit) {
    const st = f.st, p = ort(st, 'koenigin', A, 'haL', [276, 340]), voll = st.tempo < 4, b = boden(ziel); st.jab(A, hit, .25); st.licht(p[0] - 60, p[1], 420, ROT, .9, hit);
    schiess(st, 'scherben', [p[0] - 50, p[1] - 20], () => ziel.at(ziel.size * .55), voll ? 6 : 3, hit + .16, { hoch: 150, weit: 120, bogen: 10, rand: RAND, an: (x, y, i) => bricht(st, x, y, b, .8, i ? 0 : .8) });
    st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .5); st.welle(x, y, 420, 10, .35); N.staub(st, x, b, { r: 170, al: .5, dur: 1, farbe: REIF }); });
  },
};
