/** Gevatter Tod im Kampf: Figur (seine gezeichneten Posen, `bossposen.ts`), sechs Lebenslichter (`lichter.ts`) und seine eigenen Schritte. Alles bleibt still: keine Funken, kein Beben, kein Blitz. */
import { zerfaellt } from '../zerfall.ts';
import type { TroopId } from '../../core/data.ts';
import { TROOPS } from '../../core/data.ts';
import { antreten, bewegt, takte, zeige } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import * as N from '../natur.ts';
import { sfx } from '../audio.ts';
import type { Fight } from '../fight.ts';
import { INTRO_TOD } from '../intro_tod.ts';
import { Lichter, ladeLichter } from '../lichter.ts';
import { w2s } from '../stage.ts';
import type { Actor, Stage } from '../stage.ts';
import { Blattfigur } from '../bossblatt.ts';
import { TOD_P } from '../bossposen.ts';
import type { Chefbild } from './art.ts';

let laedt: Promise<Blattfigur> | null = null;
const lichter = new WeakMap<Fight, Lichter>(), erklaert = new WeakSet<Fight>();
/** Eine Truppe ohne Licht steht reglos im Dunkeln. */
const verdunkle = (st: Stage, id: TroopId, aus: boolean, delay: number): void => { const a = st.actors.get(id); if (!a) return; const von = aus ? 1 : .34, zu = aus ? .34 : 1; st.run(.6, (_, p) => { a.al = von + (zu - von) * p; }, delay); st.after(delay + .6, () => { a.al = zu; }); };

/** Eine Flamme zwischen seinen Fingern: brennt `dauer` Sekunden ruhig, dann ist sie einfach weg. */
const flamme = (st: Stage, ort: () => [number, number], dauer: number, delay: number, k = 1): void => st.run(dauer, () => { const [x, y] = ort(); st.r.add.glow(x, y - 8 * k, 46 * k, [1, .56, .18], .4, 1); N.feuer(st, x, y + 3, 44 * k, { ruhig: true, breite: 15 * k, saat: .3, amp: 1.2 }); st.r.lights.push({ x, y: y - 6, r: 420, s: .8, c: [1, .62, .28] }); }, delay);
/** `weg`: wie weit er gerade von seinem Platz entfernt steht. */ const fingerspitze = (st: Stage, a: Actor, weg = [0, 0]) => (): [number, number] => { const [x, y] = w2s(a.x + weg[0]!, a.y + weg[1]!), q = st.tod?.ort('finger', [-76, -219]) ?? [-76, -219]; return [x + q[0] * a.scale, y + q[1] * a.scale]; };
/** Getroffen weicht er einen Schritt zurück. Am Ende hält er seine eigene Flamme in der Hand, sieht sie an und drückt sie aus, dann sinkt er an seinem Stab auf ein Knie. */
bewegt('tod', {
  geht: 3.6, augenAus: 2.1,
  treff: () => [{ bis: .16, p: TOD_P.treff1 }, { bis: .42, p: TOD_P.treff2 }],
  stirbt(st, a) { zeige(st, a, [{ bis: .18, p: TOD_P.treff1 }, { bis: .45, p: TOD_P.taumelt }, { bis: 2.1, p: TOD_P.haelt }, { bis: 9, p: TOD_P.kniet }]); flamme(st, fingerspitze(st, a), 1.55, .55, 1.15); zerfaellt(st, a, { stoff: 'licht', pal: [[1, 1, 1], [.72, .80, 1], [.2, .24, .34]], ab: 2.35, dur: 1.9, zieht: [0, 1], n: 0, hell: .7 }); /* keine Teilchen, kein Rauch: Er verlischt nur */ st.after(2.1, () => { sfx.loeschen(); st.dimTo = Math.max(st.dimTo, .5); st.run(1.4, () => { st.dimTo = Math.max(st.dimTo, .5); }); }); },
});
/** Stand er zuletzt über dem Opfer? */ let stand = false;
/** Er geht nicht hin. Im nächsten Bild steht er vor dem Opfer, über dessen Scheitel brennt eine Flamme, und er drückt sie aus. Im übernächsten ist er wieder an seinem Platz. */
function ueber(st: Stage, A: Actor, z: Actor, hit: number): void {
  const s = hit / .5, hand = 76 * A.scale / (w2s(1, 0)[0] - w2s(0, 0)[0]), W: [number, number] = [z.x + .10 + hand - A.x, z.y - .55 - A.y]; // seine Hand hält die Flamme genau über den Scheitel
  zeige(st, A, takte([{ bis: .12, p: TOD_P.neigt }, { bis: .50, p: TOD_P.ueber, weg: 1 }, { bis: 1.05, p: TOD_P.drueckt, weg: 1 }, { bis: 1.5, p: TOD_P.ruhe, weg: 0 }], hit), W, .01); flamme(st, fingerspitze(st, A, W), .38 * s, .12 * s);
}

export const TOD_BILD: Chefbild = {
  hit: .5, abschied: 4.6,
  look: { sprite: 'tod', size: 5.4, scale: 1.5, shadow: 96 }, platz: id => id === 'tod' ? [9.2, .8] : undefined, intro: INTRO_TOD,
  async lade(st) { laedt ??= new Blattfigur('tod').lade(); const [h] = await Promise.all([laedt, ladeLichter(st.wer.bild)]); st.tod = h; },
  raeume() { void laedt?.then(h => h.frei()); },
  aufbau(f) { antreten(f.st, 'tod'); stand = Math.random() < .5; const L = new Lichter(f.st, f.c.troops.filter(t => t.hp > 0).map(t => t.id), id => (f.hp.get(id)?.hp ?? 0) > 0); lichter.set(f, L); },
  /** Ein stiller weißer Ring zieht sich um das Ziel zusammen. */
  schlag(f, A, ziel, hit) {
    const st = f.st, p = ziel.at(1.2); stand = st.tempo < 4 && !st.calm && !stand; sfx.loeschen(.6); if (stand) ueber(st, A, ziel, hit); else { zeige(st, A, takte([{ bis: .38, p: TOD_P.senkt }, { bis: .48, p: TOD_P.schwingt }, { bis: 1.0, p: TOD_P.loesch }], hit), [0, 0], .01); st.ring(p[0], p[1], 190, 16, [.78, .86, 1], hit + .1, .9, 1); }
    st.after(hit, () => bossbild(st, p[0], stand ? fingerspitze(st, A)()[1] : p[1], [.72, .80, 1], 'stille', 0, 0));
  },
  schritt(f, s, A, vor) {
    const L = lichter.get(f), st = f.st; if (!L) return;
    if (s.was === 'sechs') { zeige(st, A, [{ bis: vor * .3, p: TOD_P.neigt }, { bis: vor * .3 + .7, p: TOD_P.laeutet }, { bis: vor * .3 + 1.3, p: TOD_P.gebietet }], [0, 0], .01); L.reihe.forEach((_, i) => { const d = vor * .3 + i * .16; L.zuendeAn(i, d); st.after(d, () => sfx.zuenden(i)); }); return; }
    if (s.was === 'loescht') {
      const i = L.finde(s.wen, false); zeige(st, A, [{ bis: vor * .6, p: TOD_P.senkt }, { bis: vor + .7, p: TOD_P.loesch }], [0, 0], .01); if (i >= 0) L.loesche(i, vor); st.after(vor * .85, () => sfx.loeschen()); if (s.wen) verdunkle(st, s.wen, true, vor);
      st.after(vor, () => { st.krone = L.held(); if (!erklaert.has(f)) { erklaert.add(f); f.ui.banner(s.wen ? `${TROOPS[s.wen].name}: Licht aus` : 'Eine deiner Kerzen ist aus', 'Mit jedem Viertel, das er verliert, geht ein Licht wieder an.'); } }); return;
    }
    if (s.was === 'licht') {
      zeige(st, A, [{ bis: vor * .6, p: TOD_P.treff2 }, { bis: vor + .5, p: TOD_P.taumelt }], [0, 0], .01); const i = L.finde(s.wen, true); L.zuendeAn(i, vor * .6); st.after(vor * .6, () => { st.krone = L.held(); sfx.zuenden(4); });
      if (s.wen) { const b = f.hp.get(s.wen); verdunkle(st, s.wen, false, vor * .6); if (b) b.hp = Math.max(b.hp, Math.round(b.max / 2)); const a = st.actors.get(s.wen); if (a) { if (a.dead) { /* auch Gefallene kehren zurück */ a.dead = 0; a.clip = null; a.born = st.t + vor * .6; } st.after(vor, () => st.heal(a, .1)); } } else st.after(vor, () => st.heal(st.hero, .1)); return;
    }
    if (s.was === 'finster') { zeige(st, A, [{ bis: vor, p: TOD_P.haelt }, { bis: vor + .7, p: TOD_P.laeutet }, { bis: vor + 1.5, p: TOD_P.gebietet }], [0, 0], .01); flamme(st, fingerspitze(st, A), vor * .8, vor * .2); st.after(vor, () => { sfx.glocke(); st.dimTo = Math.max(st.dimTo, .35); f.ui.banner('Nur deine letzte Kerze brennt', 'Jetzt schlägt er härter zu.'); }); }
  },
};
