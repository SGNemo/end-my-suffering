/** Der Sandmann. Regeln laut Entscheidung der Person: Er stiehlt Augen, abwechselnd einer Truppe und dem Helden, jedem höchstens eins. Wem ein Auge fehlt, der trifft von selbst nur jedes zweite Mal. Jedes Auge im Sack macht ihn stärker. Eine Kette mit genug Schaden reißt den Sack auf. Es zählt der Schaden der ganzen Kette, nicht ihre Länge. */
import { B, TROOPS } from '../data.ts';
import type { TroopId } from '../data.ts';
import type { Ev } from '../combat.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

type Wer = 'main' | TroopId;
export const SANDMANN: Chefart = {
  // Bei allen Schritten steht in `augen`, wessen Augen danach im Sack liegen, das älteste zuerst ('main' ist der Held), und in `wert` wie viele. `wen` ist die betroffene Truppe, ohne `wen` ist es der Held.
  // augeweg: er stiehlt ein Auge. augeheim: ein Auge fällt von selbst heraus. sackriss: der Sack reißt, hier ist `wert` die Zahl der befreiten Augen und `augen` ihre Besitzer; er ist geblendet. sackzu: die Blendung ist vorbei.
  // Ein Schlag daneben ist ein normales Glied ohne Treffer mit `daneben: true`. Der erste nach dem Diebstahl geht daneben, der nächste sitzt.
  takt: { augeweg: [1.3, .5], augeheim: [.8, .25], sackriss: [1.5, .35], sackzu: [.7, .2] }, eigen: ['augeheim', 'sackriss'],
  text: s => { const w = s.wen ? TROOPS[s.wen].name : ''; return s.was === 'augeweg' ? w ? `Stiehlt ein Auge: ${w}` : 'Stiehlt dir ein Auge' : s.was === 'augeheim' ? w ? `${w} hat sein Auge zurück` : 'Du hast dein Auge zurück' : s.was === 'sackriss' ? `Sack reißt, ${s.wert} ${s.wert === 1 ? 'Auge' : 'Augen'} zurück` : 'Er sieht wieder'; },
  neu(c, er) {
    const S = B.sandmann, sack: { wer: Wer; bis: number }[] = [], fehl = new Map<Wer, boolean>(); let next: number = S.erstes, held = false, zu = Infinity;
    const raus = () => sack[0]?.bis ?? Infinity, eintrag = (ev: Ev, wer?: Wer) => { ev.step.augen = sack.map(a => a.wer); ev.step.wert = sack.length; if (wer && wer !== 'main') ev.step.wen = wer; c.push(ev); };
    return {
      zeit: () => Math.min(next, raus(), zu),
      tu() {
        if (zu <= c.t) { zu = Infinity; eintrag(schritt(c, 'sackzu', er)); return; }
        if (raus() <= c.t) { const a = sack.shift()!; fehl.delete(a.wer); eintrag(schritt(c, 'augeheim', er), a.wer); return; }
        next = c.t + S.abstand;
        // Truppen, die nie von selbst zuschlagen (Kröte), verlieren keins: Ihnen würde nichts fehlen.
        const trupp = c.troops.filter(t => t.hp > 0 && !t.gelockt && TROOPS[t.id].every && !fehl.has(t.id)), wer: Wer | undefined = (held || !trupp.length) && !fehl.has('main') ? 'main' : trupp.length ? c.rng.pick(trupp).id : undefined;
        if (!wer) return; held = wer !== 'main'; sack.push({ wer, bis: c.t + S.bleibt }); fehl.set(wer, false); eintrag(schritt(c, 'augeweg', er), wer);
      },
      daneben(wer) { const f = fehl.get(wer); if (f === undefined) return false; fehl.set(wer, !f); return !f; },
      angriff(e) { const d = e.dmg; e.dmg *= 1 + S.stark * sack.length; c.attack(e); e.dmg = d; return true; },
      schaden: (e, dmg) => e === er && zu < Infinity ? dmg * S.auf : dmg,
      kette(G) {
        if (!sack.length || er.hp <= 0 || G.reduce((a, s) => a + s.hits.reduce((b, h) => b + (h.uid === er.uid ? h.dmg : 0), 0), 0) < er.maxHp * S.riss) return false;
        const ev = schritt(c, 'sackriss', er, c.letzter()); ev.step.augen = sack.map(a => a.wer); ev.step.wert = sack.length; sack.length = 0; fehl.clear(); c.push(ev);
        zu = c.t + S.blind; er.next = Math.max(er.next, zu); next = zu + S.pause; return false;
      },
    };
  },
};
