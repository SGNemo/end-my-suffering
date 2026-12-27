/** Die Knusperhexe. Regeln laut Entscheidung der Person: Sie mästet Truppen, die davon wirklich stärker werden, und zieht dann die stärkste in den Ofen. Der Ofen ist ein eigenes Ziel: Aufgebrochen befreit er die Truppe, und sie bleibt stark. Sonst nascht die Hexe ihr alles weg, was sie an Stärke gewonnen hat, und heilt sich. Danach steht die Truppe wieder bei dir. Ohne Truppen mästet sie sich selbst. */
import { B } from '../data.ts';
import type { EnemyState } from '../combat.ts';
import { TROOPS } from '../data.ts';
import type { Chefart } from './art.ts';
import { heilen, schritt } from './art.ts';

export const HEXE: Chefart = {
  // mast: `wen` frisst Lebkuchen und schlägt jetzt um `wert` Prozent härter zu. ofen: er geht an (`spawned`), `wen` steckt drin, ohne Truppe backt sie für sich.
  // ofenfrei: aufgebrochen, `wen` ist zurück, sie taumelt. frisst: zu spät, sie heilt sich, `wen` ist zurück, aber so schwach wie vor dem Mästen. Der Ofen verschwindet dabei (`fort`).
  takt: { mast: [1, .4], ofen: [1.6, .6], ofenfrei: [1.4, .35], frisst: [1.5, .5] }, eigen: ['ofenfrei'],
  text: s => { const w = s.wen && TROOPS[s.wen].name; return s.was === 'mast' ? `${w} wird gemästet, ${s.wert} % stärker` : s.was === 'ofen' ? w ? `${w} steckt im Ofen` : 'Sie heizt den Ofen für sich' : s.was === 'ofenfrei' ? w ? `Ofen auf, ${w} ist frei` : 'Ofen aufgebrochen' : w ? `Sie nascht an ${w} und heilt sich` : 'Sie isst selbst und wird stärker'; },
  neu(c, hexe) {
    const H = B.hexe; let next: number = H.erstes, mast = 0, taumelt = 0, ofen: EnemyState | null = null, drin: (typeof c.troops)[number] | undefined;
    const frei = () => c.troops.filter(t => !t.gelockt);
    return {
      zeit: () => next,
      tu() {
        if (ofen) { // Zu spät: Es ist gar.
          const ev = schritt(c, 'frisst', hexe); ev.step.fort = [ofen.uid]; ofen.hp = 0; if (drin) { delete drin.stark; drin.gelockt = false; drin.next = c.t + (TROOPS[drin.id].every ? 1.2 : Infinity); ev.step.wen = drin.id; }
          hexe.dmg *= H.zorn; heilen(c, ev, hexe, hexe.maxHp * (drin ? H.heilt : H.selbst)); c.push(ev); ofen = null; drin = undefined; mast = 0; next = c.t + H.pause; return;
        }
        const da = frei(); if (da.length && mast < H.gaenge) {
          const x = c.rng.pick(da); x.stark = (x.stark ?? 0) + H.stark; mast++;
          const ev = schritt(c, 'mast', hexe); ev.step.wen = x.id; ev.step.wert = Math.round(x.stark * 100); c.push(ev); next = c.t + H.abstand; return;
        }
        // Die stärkste kommt in den Ofen. Ohne Truppe backt sie für sich selbst.
        drin = da.sort((a, b) => (b.stark ?? 0) - (a.stark ?? 0))[0]; if (drin) { drin.gelockt = true; drin.next = Infinity; }
        ofen = c.spawn('ofen', 0); ofen.next = Infinity; const ev = schritt(c, 'ofen', hexe); ev.step.spawned = [{ ...ofen }]; if (drin) ev.step.wen = drin.id; c.push(ev); next = c.t + H.backzeit;
      },
      schaden: (e, dmg) => e === hexe ? dmg * (c.t < taumelt ? H.auf : ofen ? H.zu : 1) : dmg,
      ziel: () => ofen ?? undefined,
      kette() {
        if (!ofen || ofen.hp > 0 || hexe.hp <= 0) return false; const ev = schritt(c, 'ofenfrei', hexe, c.letzter()); ev.step.fort = [ofen.uid];
        if (drin) { drin.gelockt = false; drin.next = c.t + (TROOPS[drin.id].every ? 1.2 : Infinity); ev.step.wen = drin.id; } c.push(ev);
        ofen = null; drin = undefined; mast = 0; taumelt = c.t + H.benommen; hexe.next = Math.max(hexe.next, taumelt); next = c.t + H.pause; return false;
      },
    };
  },
};
