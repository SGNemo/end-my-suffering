/** Der Lahme Wolf. Regeln laut Entscheidung der Person: Er hinkt und beißt schwer. Treffer reißen seine Naht auf. Ist sie offen, steckt er mehr ein, wird aber schneller. */
import { B } from '../data.ts';
import type { Chefart } from './art.ts';
import { heilen, schritt } from './art.ts';

export const WOLF: Chefart = {
  // naht: ein Stich reißt, `wert` Stiche halten noch. offen: die Naht ist auf. leckt: er flickt sie, heilt sich dabei etwas.
  takt: { naht: [.35, .1], offen: [1.3, .35], leckt: [1.1, .4] }, eigen: ['naht', 'offen'],
  text: s => s.was === 'naht' ? `Naht reißt, noch ${s.wert}` : s.was === 'offen' ? 'Naht ist offen' : 'Der Wolf leckt seine Wunde',
  neu(c, wolf) {
    const W = B.wolfchef; let stiche: number = W.stiche, zu = Infinity;
    return {
      zeit: () => zu,
      tu() { zu = Infinity; stiche = W.stiche; const ev = schritt(c, 'leckt', wolf); ev.step.wert = stiche; heilen(c, ev, wolf, wolf.maxHp * W.heilt); c.push(ev); },
      // Er hinkt: selten und schwer. Offen hetzt er, jeder Biss ist dann schwächer.
      angriff(e) { const offen = zu < Infinity; if (offen) e.next = c.t + (e.next - c.t) * W.schnell; const d = e.dmg; if (offen) e.dmg *= W.biss; c.attack(e); e.dmg = d; return true; },
      schaden: (e, dmg) => e === wolf ? dmg * (zu < Infinity ? W.auf : W.zu) : dmg,
      kette(S) {
        const n = Math.min(W.jeKette, S.filter(s => s.by !== 'gegner' && s.hits.some(h => h.uid === wolf.uid && h.dmg)).length); if (!n || zu < Infinity || wolf.hp <= 0) return false;
        stiche = Math.max(0, stiche - n); const ev = schritt(c, 'naht', wolf, c.letzter()); ev.step.wert = stiche; c.push(ev); if (stiche) return false;
        zu = c.t + W.offen; wolf.next = Math.min(wolf.next, c.t + 2.2); c.push(schritt(c, 'offen', wolf, c.letzter())); return false;
      },
    };
  },
};
