/**
 * Väterchen Frost. Seine Laterne friert Karten ein. Was sie auslösen würden, verpufft nicht, sondern bleibt als Eiszapfen in der Luft hängen.
 * Jede Kette taut, längere mehr. Ist das Eis weg, sind alle Karten zurück und alle Zapfen stürzen auf ihn. Bis dahin bricht er sich für jeden Angriff einen Zapfen ab und schlägt mit deinem eigenen Treffer zu.
 * Anders als Zahnfee (Hiebe zerren am Halsband) und Dreizehnte Fee (Wettlauf um Teller): Eine eingefrorene Karte sammelt weiter, was sie getan hätte.
 */
import { B, CARDS, TROOPS } from '../data.ts';
import type { CardId, Sig } from '../data.ts';
import type { Impulse, Step } from '../combat.ts';
import type { Chefart } from './art.ts';
import { aussetzen, einsetzen, schritt } from './art.ts';
import type { Pause } from './art.ts';

const ART: Partial<Record<Step['kind'], Sig>> = { schlag: 'treffer', biss: 'treffer', blutung: 'blutung', takt: 'blutung', platzen: 'blutung', blitz: 'blitz', schild: 'schild', heilung: 'heilung', gift: 'gift', gifttakt: 'gift', seuche: 'gift', feuer: 'feuer', feuertakt: 'feuer', feuerstoss: 'feuer' };
/** Was in einer Kette vorkam. Danach richtet sich, welche eingefrorenen Karten ausgelöst hätten. */
function signale(S: Step[]): Set<Sig> {
  const m = new Set<Sig>(); for (const s of S) { const a = ART[s.kind]; if (a && !s.daneben) m.add(a); if (s.krit) m.add('krit'); if (s.by in TROOPS) m.add('trupp'); if (s.hits.some(h => h.dead)) m.add('tod'); } return m;
}
/** Karten ohne Signal warten darauf, dass du getroffen wirst. */
const haette = (k: CardId, m: Set<Sig>, cause: Impulse['cause']): boolean => CARDS[k].on.length ? CARDS[k].on.some(s => m.has(s)) : cause === 'gegner';
const name = (k: CardId | undefined): string => k ? CARDS[k].name : '';

export const FROST: Chefart = {
  // Bei allen Schritten steht in `eis`, welche Karten danach eingefroren sind, in `karten`, von welchen Karten die Zapfen stammen, die danach hängen (der jüngste zuletzt), und in `wert`, wie viel Eis noch zu tauen ist.
  // einfrieren: seine Laterne friert eine Karte ein, sie steht zuletzt in `eis`. `von` ist das ganze Eis.
  // erstarrt: eine eingefrorene Karte hätte ausgelöst, ihr Effekt bleibt als Zapfen hängen, er steht zuletzt in `karten`. tauen: deine Kette taut.
  // zapfenhieb: er bricht den ältesten Zapfen ab, `wen` ist leer, `beute` ist die Karte, von der er stammt. Danach folgt sein Angriff, härter als sonst.
  // eissturz: das Eis ist weg. Hier nennt `eis` die Karten, die zurück sind, `karten` die Zapfen, die auf ihn und sein Gefolge stürzen, die Treffer stehen in `hits`.
  takt: { einfrieren: [1.4, .5], erstarrt: [.34, .1], tauen: [.34, .1], zapfenhieb: [.55, .3], eissturz: [1.7, .5] }, eigen: ['erstarrt', 'tauen', 'eissturz'],
  text: s => s.was === 'einfrieren' ? `Eingefroren: ${name(s.eis?.at(-1))}` : s.was === 'erstarrt' ? `Erstarrt in der Luft: ${name(s.karten?.at(-1))}` : s.was === 'tauen' ? `Das Eis taut, noch ${s.wert}` : s.was === 'zapfenhieb' ? `Bricht deinen Zapfen ab: ${name(s.beute)}` : `Das Eis bricht, zurück: ${s.eis!.map(name).join(', ')}`,
  neu(c, er) {
    const F = B.frost, weg: Pause[] = [], zapfen: CardId[] = [], platz = Math.min(F.karten, c.cards.length > 1 ? Math.max(1, Math.floor(c.cards.length / 3)) : 0); let next: number = platz ? F.erstes : Infinity, eis = 0, ganz = 0, baff = 0;
    const melde = (was: string, parent = -1, mach?: (s: Step) => void) => { const ev = schritt(c, was, er, parent); ev.step.wert = eis; ev.step.von = ganz; ev.step.eis = weg.map(w => w.c); ev.step.karten = [...zapfen]; mach?.(ev.step); return ev; };
    return {
      zeit: () => next,
      tu() {
        const mit = c.cards.filter(k => CARDS[k].wenn && k !== 'zweites'); if (!mit.length) { next = Infinity; return; }
        aussetzen(c, weg, c.rng.pick(mit)); eis += F.eis; ganz = Math.max(eis, weg.length > 1 ? ganz : 0); next = weg.length < platz ? c.t + F.abstand : Infinity; c.push(melde('einfrieren'));
      },
      schaden: (e, dmg) => e !== er ? dmg : dmg * (c.t < baff ? F.auf : weg.length ? F.zu : 1),
      angriff(e) {
        const beute = zapfen.shift(); if (!beute) return false;
        c.push(melde('zapfenhieb', -1, s => { s.beute = beute; })); const d = e.dmg; e.dmg *= F.hieb; c.attack(e); e.dmg = d; return true;
      },
      kette(S, cause) {
        if (!weg.length || er.hp <= 0 || cause === 'chef') return false;
        const eigen = S.filter(s => s.by !== 'gegner'), m = signale(eigen);
        for (const w of weg) if (zapfen.length < F.zapfen && haette(w.c, m, cause)) { zapfen.push(w.c); c.push(melde('erstarrt', c.letzter())); }
        if (cause === 'gegner' || eigen.length < 2) return false;
        eis = Math.max(0, eis - Math.min(F.jeKette, eigen.length - 1)); if (eis) { c.push(melde('tauen', c.letzter())); return false; }
        const ev = melde('eissturz', c.letzter()), n = zapfen.length; einsetzen(c, weg); zapfen.length = 0; ganz = 0; baff = c.t + F.baff; er.next = Math.max(er.next, baff); next = c.t + F.baff + F.pause;
        if (n) for (const e of c.targets()) c.hurt(ev, e, F.sturz * n, false);
        c.push(ev); return true;
      },
    };
  },
};
