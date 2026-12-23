/**
 * Die Dreizehnte Fee. Regeln laut Auftrag der Person: Dreizehn Teller stehen auf der Tafel. Jede deiner Ketten deckt einen, egal wie lang sie ist, jeder ihrer Angriffe deckt auch welche. Wer den dreizehnten deckt, bestimmt, wen der Fluch trifft.
 * Als Kette zählt ein eigener Anstoß, der mindestens ein weiteres Glied auslöst. Einzelne Schläge und Gegenschläge auf ihre Angriffe decken nichts.
 */
import { B, CARDS } from '../data.ts';
import type { CardId } from '../data.ts';
import type { Chefart } from './art.ts';
import { aussetzen, einsetzen, schritt } from './art.ts';
import type { Pause } from './art.ts';

const name = (k: CardId | undefined): string => k ? CARDS[k].name : '';
export const FEE: Chefart = {
  // In `karten` stehen bei allen Schritten die schlafenden Karten danach, nur bei rueckfall die, die gerade aufwachen.
  // teller: deine Kette deckt einen, gedeck: sie deckt welche. `wert` ist jeweils, wie viele danach gedeckt sind (13 ist der letzte).
  // fluch: sie hatte den dreizehnten. `wert` 1: eine Karte schläft ein, sie steht zuletzt in `karten`. `wert` 0: es schlafen schon genug, sie wird nur zorniger.
  // rueckfall: du hattest den dreizehnten. `wert` Karten wachen auf, sie ist benommen. Danach folgt je Karte ihr Effekt als normales Glied, Dauerkarten wachen nur auf.
  // abraeumen: alle Teller sind wieder leer, `wert` ist, wie viele sie ab jetzt je Angriff deckt.
  takt: { teller: [.3, .08], gedeck: [.45, .15], fluch: [1.6, .5], rueckfall: [1.5, .4], abraeumen: [.6, .2] }, eigen: ['teller', 'rueckfall'],
  text: s => s.was === 'teller' ? `Du deckst Teller ${s.wert}` : s.was === 'gedeck' ? `Sie deckt Teller ${s.wert}` : s.was === 'fluch' ? s.wert ? `Eingeschlafen: ${name(s.karten?.at(-1))}` : 'Der Fluch macht sie zorniger' : s.was === 'rueckfall' ? s.wert ? `Der Fluch fällt zurück, wach: ${s.karten!.map(name).join(', ')}` : 'Der Fluch fällt auf sie zurück' : 'Die Teller werden abgeräumt',
  neu(c, fee) {
    const F = B.fee, schlaf: Pause[] = [], platz = c.cards.length > 1 ? Math.max(1, Math.floor(c.cards.length / 3)) : 0; let voll = 0, runde = 0, baff = 0;
    const liste = (): CardId[] => schlaf.map(w => w.c), je = (): number => F.je + Math.floor(runde * F.mehr);
    const leer = (): void => { voll = 0; runde++; const ev = schritt(c, 'abraeumen', fee, c.letzter()); ev.step.wert = je(); ev.step.karten = liste(); c.push(ev); };
    const decke = (was: string, n: number): boolean => { voll = Math.min(F.teller, voll + n); const ev = schritt(c, was, fee, c.letzter()); ev.step.wert = voll; ev.step.karten = liste(); c.push(ev); return voll === F.teller; };
    return {
      angriff(e) {
        c.attack(e); if (c.hp <= 0 || !decke('gedeck', je())) return true;
        const wach = c.cards.filter(k => CARDS[k].wenn), stark = wach.sort((a, b) => (c.damageBy[b] ?? 0) - (c.damageBy[a] ?? 0))[0], neu = schlaf.length < platz && stark;
        if (neu) aussetzen(c, schlaf, neu); fee.dmg *= F.zorn; const ev = schritt(c, 'fluch', fee, c.letzter()); ev.step.wert = neu ? 1 : 0; ev.step.karten = liste(); c.push(ev); leer(); return true;
      },
      schaden: (e, dmg) => e === fee && c.t < baff ? dmg * F.auf : dmg,
      kette(S, cause) {
        if (fee.hp <= 0 || cause === 'gegner' || cause === 'chef' || S.filter(s => s.by !== 'gegner').length < 2 || !decke('teller', 1)) return false;
        const wach = einsetzen(c, schlaf), ev = schritt(c, 'rueckfall', fee, c.letzter()); ev.step.wert = wach.length; ev.step.karten = wach; c.push(ev);
        const p = c.letzter(); baff = c.t + F.baff; fee.next = Math.max(fee.next, baff); leer(); for (const k of wach) if (CARDS[k].wenn) c.zuenden(k, p); return true;
      },
    };
  },
};
