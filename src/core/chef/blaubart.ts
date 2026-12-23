/**
 * Blaubart. Regeln laut Auftrag der Person: Drei Türen mit je fünf Riegeln schützen ihn. Jede deiner Karten und jede Truppe öffnet je Tür nur einen Riegel, Vielfalt zählt also, nicht Wiederholung.
 * Hinter Tür eins und zwei steht je ein Schatten, der einmal je Kette für dich zuschlägt. Hinter der dritten ist nichts, da verliert er die Beherrschung.
 */
import { B, CARDS, TROOPS } from '../data.ts';
import type { CardId, TroopId } from '../data.ts';
import type { Combat } from '../combat.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

type Wer = CardId | TroopId;
/** Karten und Truppen, die im Kampf gegen ihn allein überhaupt etwas auslösen. Wer auf einen Tod wartet oder nur dauernd wirkt, öffnet nichts. */
const helfer = (c: Combat): number => c.cards.filter(k => CARDS[k].wenn && !CARDS[k].on.includes('tod')).length + c.troops.filter(t => t.hp > 0 && TROOPS[t.id].every).length;
export const BLAUBART: Chefart = {
  // tuerzu: er ist geschützt, die nächste Tür hat `wert` Riegel. Kommt gleich zu Beginn und nach jeder Tür außer der letzten.
  // riegel: ein Riegel springt auf, `wert` halten noch. Geöffnet hat ihn `karten[0]` oder die Truppe `wen`. Fehlt beides, ist er von selbst durchgerostet.
  // tuer: Tür `wert` (1 bis 3) ist offen, er ist kurz schutzlos und ab jetzt schneller. Bei 3 verliert er Schutz und Beherrschung für immer.
  // schatten: der Schatten in Tür `wert` (1 oder 2) schlägt zu, der Treffer steht in `hits`.
  takt: { tuerzu: [.7, .2], riegel: [.28, .08], tuer: [1.6, .45], schatten: [.55, .2] }, eigen: ['riegel', 'tuer', 'schatten'],
  text: s => s.was === 'tuerzu' ? `Die nächste Tür hat ${s.wert} Riegel` : s.was === 'riegel' ? `Riegel auf: ${s.karten ? CARDS[s.karten[0]!].name : s.wen ? TROOPS[s.wen].name : 'durchgerostet'}` : s.was === 'tuer' ? s.wert === 3 ? 'Dritte Tür offen, dahinter ist nichts' : `Tür ${s.wert} offen` : 'Ein Schatten schlägt für dich zu',
  neu(c, er) {
    const L = B.blaubart, war = new Set<Wer>(); let offen = 0, riegel = 0, alle = 0, zu = false, next = .1;
    const auf = (parent: number, wer?: Wer): void => {
      riegel--; next = c.t + L.rost; const ev = schritt(c, 'riegel', er, parent); ev.step.wert = riegel; ev.step.tuer = offen + 1; ev.step.von = alle; if (wer) { war.add(wer); if (wer in TROOPS) ev.step.wen = wer as TroopId; else ev.step.karten = [wer as CardId]; } c.push(ev); if (riegel) return;
      offen++; zu = false; next = offen < 3 ? c.t + L.schutzlos : Infinity; if (offen === 3) er.dmg *= L.zorn; const t = schritt(c, 'tuer', er, c.letzter()); t.step.wert = t.step.tuer = offen; c.push(t);
    };
    return {
      zeit: () => next,
      tu() {
        if (zu) { auf(-1); return; } // Lange kein neuer Riegel: einer rostet durch, damit kein Build feststeckt.
        zu = true; war.clear(); riegel = alle = Math.max(1, Math.min(L.riegel, helfer(c))); next = c.t + L.rost; const ev = schritt(c, 'tuerzu', er); ev.step.wert = ev.step.von = riegel; ev.step.tuer = offen + 1; c.push(ev);
      },
      angriff(e) { e.next = c.t + (e.next - c.t) * L.schnell ** offen; c.attack(e); return true; },
      schaden: (e, dmg) => e !== er ? dmg : dmg * (zu ? L.zu : offen === 3 ? L.ohne : offen ? L.auf : 1),
      kette(S) {
        const p = c.letzter(), eigen = S.filter(s => s.by !== 'gegner'); if (er.hp <= 0 || !eigen.length) return false;
        if (eigen.length > 1) for (let t = 1; t <= Math.min(2, offen) && er.hp > 0; t++) { const ev = schritt(c, 'schatten', er, p); ev.step.wert = ev.step.tuer = t; c.hurt(ev, er, L.schatten, false); c.push(ev); }
        let n = 0; if (er.hp > 0) for (const s of eigen) for (const w of [s.by, ...s.mods]) if (n < L.jeKette && zu && (w in CARDS || w in TROOPS) && !war.has(w as Wer)) { n++; auf(s.i, w as Wer); }
        return false;
      },
    };
  },
};
