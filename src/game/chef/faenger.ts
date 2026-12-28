/** Der Rattenfänger im Kampf: Sein Lied ist zu sehen. Noten aus angelaufenem Silber mit grün glühenden Rissen steigen aus der Flöte, ziehen Rauch hinter sich her und zerspringen. Figur: gezeichnete Posen (`FAENGER_P` in `bossposen.ts`), Regeln: `combat.ts`. */
import { zerfaellt } from '../zerfall.ts';
import { ding, ladeDinge, legeDinge, schiess, wirf } from '../dinge.ts';
import { sfx } from '../audio.ts';
import { gegnerBild } from '../gegnerbild.ts';
import type { V3 } from '../gl.ts';
import * as N from '../natur.ts';
import { LIED, w2s } from '../stage.ts';
import type { Actor, Stage } from '../stage.ts';
import { FAENGER_P as P } from '../bossposen.ts';
import { antreten, bewegt, bis, takte, zeige } from '../posen.ts';
import type { Satz } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import type { Chefbild } from './art.ts';

type P2 = readonly [number, number];
const GRUEN: V3 = [.10, .85, .42], RAUCH: V3 = [.20, .34, .27], SILBER = [[.03, .05, .045], [.42, .52, .47]] as const;
/** Ende der Flöte. */ export const floete = (A: Actor): [number, number] => { const [x, y] = A.at(0), m = A.scale; return [x - 80 * m, y - 172 * m]; };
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
  zeige(st, A, [{ bis: .16, p: P.treff1, zittert: 1.4, sq: 1.05 }, { bis: .44, p: P.treff2, sq: .92 }]); const p = floete(A), b = A.at(0)[1]; N.einschlag(st, p[0], p[1], b, { kraft: 1.1, pal: LIED, stoff: null, staub: RAUCH }); klirrt(st, p[0], p[1], b, 1.6); if (st.tempo < 4) wirf(st, 'noten', p[0], p[1], b, 9, { kraft: .95, hoch: [80, 125], rand: GRUEN, liegt: 1.2 });
}
/** Eine Pirouette ab `von` Sekunden, ein Viertel nach dem anderen. */
const wirbel = (von: number, je: number, runden = 1, mehr: Partial<Satz> = {}): Satz[] => Array.from({ length: 3 * runden }, (_, i) => ({ bis: von + je * (i + 1), p: [P.dreh1, P.dreh2, P.dreh3][i % 3]!, ...mehr }));
/** Welcher Angriff zuletzt kam: 0 Noten aus der Drehung, 1 Tanzschritt mit Stoß. */ let art = 1;
/** Er gleitet übers Feld, stößt mit der Flöte zu und tanzt in einer Drehung zurück, den Rücken schon zum Opfer. */
function tanzstoss(st: Stage, A: Actor, ziel: Actor, hit: number): void {
  const s = hit / .5, weg = bis(A, ziel, 2.95), [x0, y0] = A.at(1.4), W = wirbel(.84, .09, 1);
  zeige(st, A, takte([{ bis: .15, p: P.kreuzt, sq: 1.05 }, { bis: .21, p: P.l1, weg: .26, fliegt: true }, { bis: .28, p: P.l1b, weg: .52, z: .15, fliegt: true }, { bis: .37, p: P.gleitet, weg: .93, fliegt: true, gross: 1.03 }, { bis: .44, p: P.stich, wisch: true, weg: 1, gross: 1.08 }, { bis: .64, p: P.stich, weg: 1, gross: 1.08 }, { bis: .84, p: P.l2, weg: 1, gross: 1.08 }, ...W.map((w, i) => ({ ...w, weg: 1 - (i + 1) / 3, fliegt: true, z: i === 1 ? .5 : i ? 0 : .3 })), { bis: 1.45, p: P.aus }], hit), weg);
  // Ein Band aus grünem Rauch zeigt seine Spur
  for (let i = 0; i < 7; i++) st.after((.16 + .03 * i) * s, () => { const [u, v] = ziel.at(1.4), k = i / 7, x = x0 + (u + 150 - x0) * k, y = y0 + (v - y0) * k + 26 * Math.sin(i * 1.3); N.rauch(st, x, y, { r: 52, weit: 16, n: 1, al: .5, dur: 1.1, steig: 18, farbe: RAUCH, sanft: true }); st.licht(x, y, 300, GRUEN, .6, .4); });
  st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .55), b = ziel.at(0)[1]; bossbild(st, x, y, GRUEN, 'noten', 3.1); st.shake(11); klirrt(st, x, y, b, 1.3); wirf(st, 'noten', x, y, b, 5, { kraft: .8, hoch: [64, 100], rand: GRUEN, liegt: .8 }); st.licht(x, y, 760, GRUEN, 1.4, .5); st.welle(x, y, 520, 14, .4); });
}
bewegt('faenger', {
  treff: () => [{ bis: .13, p: P.treff1, zittert: 1, sq: 1.04 }, { bis: .33, p: P.treff2, sq: .94 }],
  geht: 3.1, augenAus: 1.5,
  /** Eine letzte Verbeugung, die Flöte verstummt, er löst sich in grünen Rauch. */
  stirbt(st, a) {
    zeige(st, a, [{ bis: .16, p: P.treff1, zittert: 1.5 }, { bis: .42, p: P.treff2 }, { bis: .62, p: P.wankt }, { bis: .95, p: P.weit, sq: 1.03 }, { bis: 9, p: P.verbeugt, sq: .95 }]);
    const [x, b] = a.at(0), y = b - 150; st.after(.86, () => { const p = floete(a); klirrt(st, p[0], p[1], b, 1); });
    // Der Wind nimmt ihn mit wie eine Melodie: grüne Lichter, die zum Lager hinüberziehen
    zerfaellt(st, a, { stoff: 'licht', pal: LIED, ab: 1.35, dur: 2.2, zieht: [-.8, -.6], wind: [-190, -64], rauch: RAUCH, hell: 1.2, n: 700 })
  },
});
/** Seine echten Ratten: Sie sitzen hinter ihm, laufen in kleinen Sätzen umher, ducken sich bei seinem Schlag und fliehen, wenn er fällt. Nur Umgebung, keine Gegner: klein, dunkel, ohne Leben. */
const RATTEN: readonly (readonly [number, number, number])[] = [[-118, -40, .64], [-196, -118, .46], [96, -132, .42], [168, -30, .70], [232, -96, .50], [-28, -150, .38], [52, -2, .70]];
function ratten(st: Stage, A: Actor): void {
  if (!st.r.hatGegner('ratte')) return; const [hx, hy] = w2s(A.x, A.y), zufall = (a: number, b: number): number => a + (b - a) * Math.random();
  const R = RATTEN.map(([x, y, s], i) => ({ x: hx + x, y: hy + y, s, von: hx + x, nach: hx + x, los: st.t + .4 + i * 1.1, blick: i % 3 === 1 ? 1 : -1, ph: i * .37 })); let weg = false;
  st.run(1e9, () => { const t = st.t; if (A.dead && !weg) { weg = true; for (const r of R) { r.von = r.x; r.nach = 2200; r.los = t + zufall(.1, .7); r.blick = 1; } }
    for (const [i, r] of R.entries()) { const weit = Math.abs(r.nach - r.von), saetze = Math.max(1, Math.round(weit / 95)), dauer = saetze * (weg ? .22 : .30), q = (t - r.los) / dauer; let hoch = 0, sprung: number | undefined;
      if (q >= 0 && q < 1 && weit > 1) { const n = q * saetze, k = n - Math.floor(n); r.x = r.von + (r.nach - r.von) * (Math.floor(n) + k * k * (3 - 2 * k)) / saetze; hoch = 22 * r.s * Math.sin(Math.PI * k); sprung = .2 + .62 * k; }
      else if (q >= 1) { r.x = r.von = r.nach; if (weg) continue; r.nach = Math.min(1840, Math.max(hx - 330, hx + RATTEN[i]![0] + zufall(-150, 150))); r.los = t + zufall(st.calm ? 9 : 2.6, st.calm ? 16 : 7); r.blick = r.nach > r.von ? 1 : -1; if (Math.abs(r.nach - r.von) < 50) r.nach = r.von; }
      const g = gegnerBild('ratte', t, r.ph, null, 0, sprung); if (!g || r.x > 2100) continue; const duckt = A.clip?.n === 'a' ? .94 : 1; st.r.shadows.push([r.x, r.y + 3, 62 * r.s, .7]);
      st.r.sprites.push({ atlas: 'geg', geg: g, f: '', x: r.x, y: r.y - hoch, z: r.y, rot: 0, sq: duckt, scale: r.s, flip: r.blick < 0 ? 1 : -1, al: 1, hi: 0, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [0, 0, 0], left: false, ghost: 0 }); } });
}
export const FAENGER_BILD: Chefbild = {
  look: { sprite: 'faenger', size: 3.6, scale: 1.3, shadow: 74 }, hit: .5, abschied: 4.3,
  lade: () => ladeDinge('noten'),
  aufbau(f) {
    const st = f.st; antreten(st, 'faenger'); art = 1; const A = [...st.actors.values()].find(a => a.sprite === 'faenger'); legeDinge(st, 'noten'); st.echteNote = (x, y, s, amp, rot, dreh) => { ding(st, 'noten', Math.floor(dreh) & 1, x, y - s, s * 7.6, st.t * 1.7 + dreh, { rot, al: amp, rand: GRUEN }); }; if (!A) return; ratten(st, A); let naechst = 0;
    // Solange er spielt, quillt fahler Rauch aus der Flöte und treibt zum Lager
    st.run(1e9, () => { if (A.dead || A.spielt <= st.t || st.t < naechst) return; naechst = st.t + .22; const p = floete(A); N.rauch(st, p[0], p[1], { r: 46, weit: 26, n: 2, steig: 34, al: .42, dur: 1.9, farbe: RAUCH, zieht: -95, sanft: true }); });
  },
  /** Fünf Noten schlagen nacheinander ein. */
  schlag(f, A, ziel, hit) {
    const st = f.st, p = floete(A), voll = st.tempo < 4, b = w2s(ziel.x, ziel.y)[1]; A.spielt = 0; sfx.pfiff(); art = voll && !st.calm ? 1 - art : 0; if (art) return tanzstoss(st, A, ziel, hit); const los = hit * .3; zeige(st, A, takte([...wirbel(0, .062, 2), { bis: .43, p: P.takt, wisch: true, gross: 1.05 }, { bis: .68, p: P.takt, gross: 1.05 }, { bis: .98, p: P.l2, gross: 1.05 }, { bis: 1.2, p: P.aus }], hit));
    st.after(los, () => schiess(st, 'noten', [p[0], p[1] - 40], () => ziel.at(ziel.size * .55), voll ? 7 : 3, (hit - los) / .72, { hoch: 118, weit: 110, bogen: 60, rand: GRUEN, schweif: zug(st, 1.2), an: (x, y, i) => { klirrt(st, x, y, b, i ? .7 : 1.1); if (i % 2 === 0) st.licht(x, y, 560, GRUEN, 1, .35); } }));
    st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .5); bossbild(st, x, y, GRUEN, 'noten', 2.9); N.einschlag(st, x, y, b, { kraft: voll ? .95 : .5, pal: LIED, stoff: null, staub: RAUCH }); });
  },
};
