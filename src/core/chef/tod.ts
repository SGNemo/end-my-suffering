/** Gevatter Tod. Regeln laut Entscheidung der Person: Sechs Lebenslichter: je Truppe eines, der Rest sind Kerzen des Helden und kosten einen Teil seines Lebens. Er löscht langsam eins nach dem anderen, die letzte Heldenkerze nie. Je Viertel seines Lebens, das er verliert, geht ein Licht wieder an. */
import { B, TROOPS } from '../data.ts';
import type { TroopId } from '../data.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

export const TOD: Chefart = {
  // lichter: am Anfang, `wert` Lichter brennen. loescht: das Licht von `wen` geht aus, ohne `wen` eine Kerze des Helden. licht: es geht wieder an.
  // finster: Es ist nur noch die letzte Kerze da, er schlägt härter zu. `wert` ist immer die Zahl der brennenden Lichter, `main.max` das Höchstleben danach.
  takt: { lichter: [1.6, .6], loescht: [1.4, .6], licht: [1.2, .4], finster: [1.2, .5] }, eigen: ['licht'],
  text: s => { const w = s.wen ? TROOPS[s.wen].name : ''; return s.was === 'lichter' ? 'Sechs Lebenslichter brennen' : s.was === 'finster' ? 'Nur deine letzte Kerze brennt' : s.was === 'licht' ? w ? `${w} ist zurück` : 'Eine Kerze brennt wieder' : w ? `Löscht das Licht: ${w}` : 'Löscht eine deiner Kerzen'; },
  neu(c, tod) {
    const T = B.tod, voll = c.maxHp, truppen = c.troops.filter(t => t.hp > 0).map(t => t.id), aus: (TroopId | 'held')[] = []; let next = 0, start = true, viertel = 3, kerzen = T.lichter - truppen.length;
    const brennt = () => kerzen + c.troops.filter(t => truppen.includes(t.id) && t.hp > 0 && !t.gelockt).length;
    const mach = (was: string, wen?: TroopId, parent = -1) => { const ev = schritt(c, was, tod, parent); ev.step.wert = brennt(); if (wen) ev.step.wen = wen; c.push(ev); };
    // Gefallene Truppen haben auch kein Licht mehr.
    const gefallen = () => { for (const t of c.troops) if (t.hp <= 0 && truppen.includes(t.id) && !aus.includes(t.id)) aus.push(t.id); };
    return {
      zeit: () => next,
      tu() {
        if (start) { start = false; next = c.t + T.erstes; mach('lichter'); return; }
        next = c.t + T.abstand; gefallen(); const da = c.troops.filter(t => t.hp > 0 && !t.gelockt), held = kerzen > 1;
        if (!da.length && !held) { tod.dmg *= T.zorn; mach('finster'); return; }
        // Abwechselnd eine Truppe und eine Kerze des Helden.
        if (da.length && (!held || aus.length % 2 === 0)) { const x = da[0]!; x.gelockt = true; x.next = Infinity; aus.push(x.id); mach('loescht', x.id); }
        else { kerzen--; aus.push('held'); c.maxHp = Math.round(c.maxHp - voll * T.kerze); c.hp = Math.min(c.hp, c.maxHp); mach('loescht'); }
      },
      kette() {
        if (tod.hp <= 0) return false;
        while (viertel > 0 && tod.hp <= tod.maxHp * viertel / 4) {
          viertel--; gefallen(); const w = aus.pop(); if (!w) { next += T.abstand; continue; }
          if (w === 'held') { kerzen++; c.maxHp = Math.round(c.maxHp + voll * T.kerze); c.hp = Math.min(c.maxHp, Math.round(c.hp + voll * T.kerze)); mach('licht', undefined, c.letzter()); }
          else { const x = c.troops.find(t => t.id === w)!; x.gelockt = false; x.hp = Math.max(x.hp, Math.round(x.maxHp / 2)); x.next = c.t + (TROOPS[w].every ? 1 : Infinity); mach('licht', w, c.letzter()); }
        }
        return false;
      },
    };
  },
};
