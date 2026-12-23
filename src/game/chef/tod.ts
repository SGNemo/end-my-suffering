/** Gevatter Tod im Kampf: Figur (`tod3d.ts`), sechs Lebenslichter (`lichter.ts`) und seine eigenen Schritte. Alles bleibt still: keine Funken, kein Beben, kein Blitz. */
import type { TroopId } from '../../core/data.ts';
import { TROOPS } from '../../core/data.ts';
import { datei } from '../assets.ts';
import { sfx } from '../audio.ts';
import type { Fight } from '../fight.ts';
import { INTRO_TOD } from '../intro_tod.ts';
import { Lichter, ladeLichter } from '../lichter.ts';
import type { Stage } from '../stage.ts';
import { Tod3D } from '../tod3d.ts';
import type { Chefbild } from './art.ts';

let laedt: Promise<Tod3D> | null = null;
const lichter = new WeakMap<Fight, Lichter>(), erklaert = new WeakSet<Fight>();
/** Eine Truppe ohne Licht steht reglos im Dunkeln. */
const verdunkle = (st: Stage, id: TroopId, aus: boolean, delay: number): void => { const a = st.actors.get(id); if (!a) return; const von = aus ? 1 : .34, zu = aus ? .34 : 1; st.run(.6, (_, p) => { a.al = von + (zu - von) * p; }, delay); st.after(delay + .6, () => { a.al = zu; }); };

export const TOD_BILD: Chefbild = {
  look: { sprite: 'tod', size: 5.4, scale: 1.5, shadow: 96 }, platz: id => id === 'tod' ? [9.2, .8] : undefined, intro: INTRO_TOD,
  async lade(st) { laedt ??= (async () => { const h = new Tod3D(); await h.lade(datei('held.glb')); return h; })(); const [h] = await Promise.all([laedt, ladeLichter(st.wer.bild)]); st.tod = h; },
  aufbau(f) { const L = new Lichter(f.st, f.c.troops.filter(t => t.hp > 0).map(t => t.id), id => (f.hp.get(id)?.hp ?? 0) > 0); lichter.set(f, L); },
  /** Ein stiller weißer Ring zieht sich um das Ziel zusammen. */
  schlag(f, A, ziel, hit) { const p = ziel.at(1.2); f.st.act(A, hit, .5, .25); f.st.ring(p[0], p[1], 190, 16, [.78, .86, 1], hit + .1, .9, 1); sfx.loeschen(.6); },
  schritt(f, s, A, vor) {
    const L = lichter.get(f), st = f.st; if (!L) return;
    if (s.was === 'sechs') { L.reihe.forEach((_, i) => { const d = vor * .3 + i * .16; L.zuendeAn(i, d); st.after(d, () => sfx.zuenden(i)); }); return; }
    if (s.was === 'loescht') {
      const i = L.finde(s.wen, false); st.act(A, vor, .5, .5); if (i >= 0) L.loesche(i, vor); st.after(vor * .85, () => sfx.loeschen()); if (s.wen) verdunkle(st, s.wen, true, vor);
      st.after(vor, () => { st.krone = L.held(); if (!erklaert.has(f)) { erklaert.add(f); f.ui.banner(s.wen ? `${TROOPS[s.wen].name}: Licht aus` : 'Eine deiner Kerzen ist aus', 'Mit jedem Viertel, das er verliert, geht ein Licht wieder an.'); } }); return;
    }
    if (s.was === 'licht') {
      const i = L.finde(s.wen, true); L.zuendeAn(i, vor * .6); st.after(vor * .6, () => { st.krone = L.held(); sfx.zuenden(4); });
      if (s.wen) { const b = f.hp.get(s.wen); verdunkle(st, s.wen, false, vor * .6); if (b) b.hp = Math.max(b.hp, Math.round(b.max / 2)); const a = st.actors.get(s.wen); if (a) { if (a.dead) { /* auch Gefallene kehren zurück */ a.dead = 0; a.clip = null; a.born = st.t + vor * .6; } st.after(vor, () => st.heal(a, .1)); } } else st.after(vor, () => st.heal(st.hero, .1)); return;
    }
    if (s.was === 'finster') { st.act(A, vor, .6, .8); st.after(vor, () => { sfx.glocke(); st.dimTo = Math.max(st.dimTo, .35); f.ui.banner('Nur deine letzte Kerze brennt', 'Jetzt schlägt er härter zu.'); }); }
  },
};
