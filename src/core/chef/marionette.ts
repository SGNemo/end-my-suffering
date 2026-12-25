/**
 * Die Marionette. Er hängt an fünf Fäden, oben ziehen unsichtbare Hände. Jede lange Kette schneidet genau einen Faden durch, und jeder Faden kostet ihn etwas: die Arme Wucht, die Beine Tempo, der letzte am Kopf hält ihn überhaupt aufrecht.
 * Die Fäden werden immer dicker: Für den ersten reicht eine kurze Kette, für den letzten braucht es eine lange. Alle paar Sekunden knüpfen die Hände den zuletzt durchtrennten wieder an. Mit jedem Knoten wird aber alles lockerer, und jede weitere Kette darf kürzer sein, damit auch Builds mit kurzen Ketten ihn irgendwann herunterholen.
 * Hängt er an keinem mehr, stürzt er und liegt kurz schutzlos da. Dann ziehen ihn die Hände an neuen Fäden hoch, und er schlägt härter zu.
 */
import { B } from '../data.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

/** In dieser Reihenfolge fallen die Fäden. Die Darstellung hängt an derselben Liste: Bei `n` Fäden sind die ersten `5 - n` durch. */
export const FAEDEN = ['am linken Arm', 'am linken Bein', 'am rechten Arm', 'am rechten Bein', 'am Kopf'] as const;
export const MARIONETTE: Chefart = {
  // fadenab: eine deiner Ketten schneidet einen Faden durch, `wert` halten danach noch. Bei 0 folgt sofort sturz.
  // knoten: die Hände knüpfen den zuletzt durchtrennten wieder an, `wert` halten danach.
  // sturz: kein Faden mehr, er liegt schutzlos am Boden. aufzug: neue Fäden ziehen ihn hoch, `wert` ist die Zahl der Fäden, `von` die wievielten es sind (ab 2).
  takt: { fadenab: [.75, .25], knoten: [.9, .4], sturz: [1.7, .45], aufzug: [1.5, .5] }, eigen: ['fadenab', 'sturz'],
  text: s => s.was === 'fadenab' ? `Faden ${FAEDEN[4 - s.wert!]} durchtrennt` : s.was === 'knoten' ? `Die Hände knüpfen den Faden ${FAEDEN[5 - s.wert!]} neu` : s.was === 'sturz' ? 'Kein Faden mehr: Sie stürzt' : 'Neue Fäden ziehen sie hoch',
  neu(c, er) {
    const M = B.marionette; let faeden = M.faeden, runde = 1, liegt = false, next = Infinity; let knoten = 0;
    /** So viele Glieder braucht die nächste Kette. */ const noetig = (): number => { const i = M.faeden - faeden; return Math.max(M.mindestens, M.kette[i]! - Math.floor(M.locker * knoten)); };
    /** Wie viele der ersten `n` durchtrennten Fäden an Armen (gerade Plätze) oder Beinen hängen, der Kopf zählt nicht. */
    const los = (bein: boolean): number => Math.min(2, Math.floor((M.faeden - faeden + (bein ? 0 : 1)) / 2));
    return {
      zeit: () => next,
      tu() {
        if (liegt) { liegt = false; faeden = M.faeden; runde++; knoten = 0; er.dmg *= M.zorn; next = Infinity; const ev = schritt(c, 'aufzug', er); ev.step.wert = faeden; ev.step.von = runde; c.push(ev); return; }
        faeden++; knoten++; next = faeden < M.faeden ? c.t + M.knoten : Infinity; const ev = schritt(c, 'knoten', er); ev.step.wert = faeden; c.push(ev);
      },
      angriff(e) { const d = e.dmg; e.next = c.t + (e.next - c.t) * M.lahm ** los(true); e.dmg *= M.schwach ** los(false); c.attack(e); e.dmg = d; return true; },
      schaden: (e, dmg) => e !== er ? dmg : dmg * (liegt ? M.auf : M.zu + M.jeFaden * (M.faeden - faeden)),
      kette(S) {
        const n = S.filter(s => s.by !== 'gegner').length; if (er.hp <= 0 || liegt || n < noetig()) return false;
        if (faeden-- === M.faeden) next = c.t + M.knoten; const ev = schritt(c, 'fadenab', er, c.letzter()); ev.step.wert = faeden; c.push(ev); if (faeden) return false;
        liegt = true; next = c.t + M.liegt; er.next = Math.max(er.next, next + 1.2); c.push(schritt(c, 'sturz', er, c.letzter())); return false;
      },
    };
  },
};
