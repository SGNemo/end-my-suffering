/** Der Rattenfänger im Kampf: Sein Lied ist zu sehen. Noten aus angelaufenem Silber mit grün glühenden Rissen steigen aus der Flöte, ziehen Rauch hinter sich her und zerspringen. Figur: `faenger3d.ts`, Regeln: `combat.ts`. */
import { ding, ladeDinge, legeDinge, schiess, wirf } from '../dinge.ts';
import { sfx } from '../audio.ts';
import type { V3 } from '../gl.ts';
import * as N from '../natur.ts';
import { LIED, w2s } from '../stage.ts';
import type { Actor, Stage } from '../stage.ts';
import { F_POSEN as P } from '../faenger3d.ts';
import { antreten, bewegt, bis, takte, zeige } from '../posen.ts';
import type { Satz } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import type { Chefbild } from './art.ts';

type P2 = readonly [number, number];
const GRUEN: V3 = [.10, .85, .42], RAUCH: V3 = [.20, .34, .27], SILBER = [[.03, .05, .045], [.42, .52, .47]] as const;
/** Ende der Flöte. */ export const floete = (A: Actor): [number, number] => { const [x, y] = A.at(2.2); return [x - 70, y]; };
const klirrt = (st: Stage, x: number, y: number, b: number, k: number): void => { N.splitter(st, x, y, b, 9, { stoff: 'blech', farbe: SILBER, glut: GRUEN, k, liegt: .7 }); N.funken(st, x, y, 9, { pal: LIED, boden: b, k, leben: [.2, .7] }); };
const zug = (st: Stage, k = 1) => (x: number, y: number, i: number): void => { if (i % 2 === 0 || k > 1) N.rauch(st, x, y, { r: 24 * k, weit: 8, n: 1, al: .5, dur: .8, steig: 26, farbe: RAUCH, sanft: true }); };
/** Das Lied beginnt: Noten kreisen aus der Flöte und ziehen zur gelockten Truppe, ohne Truppe über das ganze Feld. */
export function lied(st: Stage, A: Actor, ziel: (() => P2) | null, vor: number): void {
  zeige(st, A, wirbel(0, .09)); const p = floete(A), b = A.at(0)[1], e = ziel ?? (() => [p[0] - 640, p[1] - 40] as const);
  schiess(st, 'noten', p, e, st.tempo < 4 ? 8 : 4, vor + .75, { hoch: 104, weit: 150, bogen: 130, rand: GRUEN, schweif: zug(st) }); N.glut(st, p[0], p[1], 22, { pal: LIED, weit: 130, steig: 70, zieht: -60, dur: 2.2 });
  st.after(vor * .6, () => { N.druck(st, p[0], b, 640, .8, RAUCH); st.licht(p[0], p[1], 900, GRUEN, 1.5, 1.1); N.rauch(st, p[0], p[1] + 40, { r: 120, weit: 170, n: 5, steig: 22, al: .5, dur: 2.2, farbe: RAUCH, zieht: -70 }); });
}
/** Eine Note über der Truppe zerspringt. */
export function ton(st: Stage, w: Actor): void { const p = w.at(w.size + .5), b = w.at(0)[1]; klirrt(st, p[0], p[1], b, .8); st.licht(p[0], p[1], 520, GRUEN, 1.3, .4); }
/** Alle Noten fallen aus der Luft: Das Lied ist gebrochen. */
export function gebrochen(st: Stage, A: Actor): void {
  zeige(st, A, [{ bis: .16, p: P.treff1, miene: 'schmerz', zittert: 1.4, sq: 1.05 }, { bis: .44, p: P.treff2, miene: 'schmerz', sq: .92 }]); const p = floete(A), b = A.at(0)[1]; N.einschlag(st, p[0], p[1], b, { kraft: 1.1, pal: LIED, stoff: null, staub: RAUCH }); klirrt(st, p[0], p[1], b, 1.6); if (st.tempo < 4) wirf(st, 'noten', p[0], p[1], b, 9, { kraft: .95, hoch: [80, 125], rand: GRUEN, liegt: 1.2 });
}
/** Eine Pirouette ab `von` Sekunden, ein Viertel nach dem anderen. */
const wirbel = (von: number, je: number, runden = 1, mehr: Partial<Satz> = {}): Satz[] => Array.from({ length: 3 * runden }, (_, i) => ({ bis: von + je * (i + 1), p: [P.dreh1, P.dreh2, P.dreh3][i % 3]!, miene: 'grins', ...mehr }));
/** Welcher Angriff zuletzt kam: 0 Noten aus der Drehung, 1 Tanzschritt mit Stoß. */ let art = 1;
/** Er gleitet übers Feld, stößt mit der Flöte zu und tanzt in einer Drehung zurück, den Rücken schon zum Opfer. */
function tanzstoss(st: Stage, A: Actor, ziel: Actor, hit: number): void {
  const s = hit / .5, weg = bis(A, ziel, 2.35), [x0, y0] = A.at(1.4), W = wirbel(.84, .09, 1);
  zeige(st, A, takte([{ bis: .15, p: P.kreuzt, miene: 'grins', sq: 1.05 }, { bis: .37, p: P.gleitet, weg: .93, fliegt: true, miene: 'ernst', gross: 1.03 }, { bis: .44, p: P.stich, wisch: true, weg: 1, miene: 'wut', gross: 1.08 }, { bis: .84, p: P.stich, weg: 1, miene: 'wut', gross: 1.08 }, ...W.map((w, i) => ({ ...w, weg: 1 - (i + 1) / 3, fliegt: true, z: i === 1 ? .5 : i ? 0 : .3 })), { bis: 1.45, p: P.aus, miene: 'grins' }], hit), weg);
  // Ein Band aus grünem Rauch zeigt seine Spur
  for (let i = 0; i < 7; i++) st.after((.16 + .03 * i) * s, () => { const [u, v] = ziel.at(1.4), k = i / 7, x = x0 + (u + 150 - x0) * k, y = y0 + (v - y0) * k + 26 * Math.sin(i * 1.3); N.rauch(st, x, y, { r: 52, weit: 16, n: 1, al: .5, dur: 1.1, steig: 18, farbe: RAUCH, sanft: true }); st.licht(x, y, 300, GRUEN, .6, .4); });
  st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .55), b = ziel.at(0)[1]; bossbild(st, x, y, GRUEN, 'noten', 3.1); st.shake(11); klirrt(st, x, y, b, 1.3); wirf(st, 'noten', x, y, b, 5, { kraft: .8, hoch: [64, 100], rand: GRUEN, liegt: .8 }); st.licht(x, y, 760, GRUEN, 1.4, .5); st.welle(x, y, 520, 14, .4); });
}
bewegt('faenger', {
  treff: () => [{ bis: .13, p: P.treff1, miene: 'schmerz', zittert: 1, sq: 1.04 }, { bis: .33, p: P.treff2, miene: 'schmerz', sq: .94 }],
  geht: 3.1, augenAus: 1.5,
  /** Eine letzte Verbeugung, die Flöte verstummt, er löst sich in grünen Rauch. */
  stirbt(st, a) {
    zeige(st, a, [{ bis: .16, p: P.treff1, miene: 'schmerz', zittert: 1.5 }, { bis: .42, p: P.treff2, miene: 'schmerz' }, { bis: .86, p: P.weit, miene: 'grins', sq: 1.05 }, { bis: 1.6, p: P.verbeugt, miene: 'grins', sq: .95 }, { bis: 2.7, p: P.verbeugt, miene: 'grins', sicht: [1, 0] }, { bis: 9, p: P.verbeugt, sicht: 0 }]);
    const [x, b] = a.at(0), y = b - 150; st.after(.86, () => { const p = floete(a); klirrt(st, p[0], p[1], b, 1); });
    for (let i = 0; i < 7; i++) st.after(1.5 + .14 * i, () => N.rauch(st, x - 70 + 140 * ((i * .618) % 1), b - 40 - 26 * i, { r: 120, weit: 70, n: 2, al: .55, dur: 2, steig: 46, farbe: RAUCH, zieht: -40, sanft: true }));
    st.after(1.6, () => { st.licht(x, y, 900, GRUEN, 1.4, 1.6); N.glut(st, x, y, 34, { pal: LIED, weit: 110, steig: 80, zieht: -60, dur: 2 }); wirf(st, 'noten', x, y - 40, b, 11, { kraft: .7, hoch: [70, 118], rand: GRUEN, liegt: 1.2 }); });
  },
});
export const FAENGER_BILD: Chefbild = {
  look: { sprite: 'faenger', size: 3.6, scale: 1.16, shadow: 74 }, hit: .5, abschied: 2.8,
  lade: () => ladeDinge('noten'),
  aufbau(f) {
    const st = f.st; antreten(st, 'faenger'); art = 1; const A = [...st.actors.values()].find(a => a.sprite === 'faenger'); legeDinge(st, 'noten'); st.echteNote = (x, y, s, amp, rot, dreh) => { ding(st, 'noten', Math.floor(dreh) & 1, x, y - s, s * 7.6, st.t * 1.7 + dreh, { rot, al: amp, rand: GRUEN }); }; if (!A) return; let naechst = 0;
    // Solange er spielt, quillt fahler Rauch aus der Flöte und treibt zum Lager
    st.run(1e9, () => { if (A.dead || A.spielt <= st.t || st.t < naechst) return; naechst = st.t + .22; const p = floete(A); N.rauch(st, p[0], p[1], { r: 46, weit: 26, n: 2, steig: 34, al: .42, dur: 1.9, farbe: RAUCH, zieht: -95, sanft: true }); });
  },
  /** Fünf Noten schlagen nacheinander ein. */
  schlag(f, A, ziel, hit) {
    const st = f.st, p = floete(A), voll = st.tempo < 4, b = w2s(ziel.x, ziel.y)[1]; A.spielt = 0; sfx.pfiff(); art = voll && !st.calm ? 1 - art : 0; if (art) return tanzstoss(st, A, ziel, hit); const los = hit * .3; zeige(st, A, takte([...wirbel(0, .062, 2), { bis: .43, p: P.takt, wisch: true, miene: 'wut', gross: 1.05 }, { bis: .92, p: P.takt, miene: 'wut', gross: 1.05 }, { bis: 1.2, p: P.aus, miene: 'grins' }], hit));
    st.after(los, () => schiess(st, 'noten', [p[0], p[1] - 40], () => ziel.at(ziel.size * .55), voll ? 7 : 3, (hit - los) / .72, { hoch: 118, weit: 110, bogen: 60, rand: GRUEN, schweif: zug(st, 1.2), an: (x, y, i) => { klirrt(st, x, y, b, i ? .7 : 1.1); if (i % 2 === 0) st.licht(x, y, 560, GRUEN, 1, .35); } }));
    st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .5); bossbild(st, x, y, GRUEN, 'noten', 2.9); N.einschlag(st, x, y, b, { kraft: voll ? .95 : .5, pal: LIED, stoff: null, staub: RAUCH }); });
  },
};
