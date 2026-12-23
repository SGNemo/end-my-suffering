/** Das Irrlicht. Regeln laut Entscheidung der Person: Truppen (und ohne Truppen auch der Held) schlagen auf Köder. Ketten, die viele Lichter zugleich treffen, finden das echte. Dann ist es kurz schutzlos. */
import { B } from '../data.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

export const IRRLICHT: Chefart = {
  // echt: das echte Licht ist entdeckt und schutzlos. lichter: neue Köder gehen an (`spawned`), es versteckt sich wieder.
  takt: { echt: [1.2, .35], lichter: [1.1, .4] }, eigen: ['echt'],
  text: s => s.was === 'echt' ? 'Das echte Licht!' : 'Neue Lichter gehen an',
  neu(c, licht) {
    const I = B.irrchef; let ende = Infinity, start = true; const koeder = () => c.alive().filter(e => e.id === 'koeder');
    return {
      zeit: () => start ? 0 : ende,
      tu() {
        if (!start) licht.dmg *= I.zorn; start = false; ende = Infinity; const ev = schritt(c, 'lichter', licht), frei = c.rng.shuffle([0, 1, 2, 3, 4].filter(s => !c.alive().some(e => e !== licht && e.slot === s)));
        // Es wechselt den Platz, die Köder füllen den Rest auf.
        licht.slot = frei.pop() ?? licht.slot; ev.step.wert = licht.slot; ev.step.spawned = frei.slice(0, I.koeder - koeder().length).map(s => ({ ...c.spawn('koeder', s) })); c.push(ev);
      },
      schaden: (e, dmg) => e === licht ? dmg * (ende < Infinity ? I.auf : I.zu) : dmg,
      // Truppen folgen den Ködern, der Held nur manchmal, allein öfter.
      ziel(wer) { const k = koeder(); if (ende < Infinity || !k.length) return licht; if (wer !== 'main') return c.rng.pick(k); return c.rng.chance(c.troops.some(t => t.hp > 0) ? I.held : I.allein) ? licht : c.rng.pick(k); },
      kette(S) {
        if (ende < Infinity || licht.hp <= 0) return false; const da = koeder().length + 1, n = new Set(S.filter(s => s.by !== 'gegner').flatMap(s => s.hits.filter(h => h.dmg).map(h => h.uid))).size; if (da > 1 && n < I.treffer) return false;
        ende = c.t + I.offen; licht.next = Math.max(licht.next, ende); const ev = schritt(c, 'echt', licht, c.letzter()); ev.step.wert = licht.slot; c.push(ev); return false;
      },
    };
  },
};
