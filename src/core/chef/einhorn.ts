/**
 * Das Schwarze Einhorn. Wie im Märchen vom tapferen Schneiderlein ist es nur zu fangen, wenn es sich mit dem Horn in einem Baum festrennt.
 * Es scharrt und nimmt Anlauf, dabei zielt seine Bahn auf den Helden. Jedes Glied jeder Kette drängt sie zur nächsten Birke hin, ob lange oder kurze Ketten, ist gleich: Es zählt, wie viel ihr in dieser Zeit zusammen schafft.
 * Jeder Sturm, der durchkommt, macht es müder: Beim nächsten reicht weniger (`muede`), damit auch schwache Builds es irgendwann fangen.
 * Reicht es, rennt es sich fest. Solange es steckt, treibt jede Kette einen der drei alten Jagdspeere in seinem Rücken tiefer, und jeder tiefe Speer macht es für den Rest des Kampfs verwundbarer. Dann reißt es sich los, und die Birke fällt.
 * Drei Birken stehen da. Sind alle gefallen, kann es sich nicht mehr festrennen: Es stürmt schneller, abgedrängt läuft es nur noch ins Leere.
 */
import { B } from '../data.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

export const EINHORN: Chefart = {
  // In jedem Schritt: `von` sagt, wie viele Birken danach noch stehen, `tuer`, wie viele Speere tief sitzen.
  // anlauf: es scharrt, seine Bahn zielt auf den Helden. abgedraengt: eine Kette drückt die Bahn weg, `wert` 0 bis 100, so weit ist sie bei der Birke. sturmlauf: es kommt durch, die Treffer sind die Angriffe direkt danach.
  // verrannt: es steckt mit dem Horn in der Birke. speertief: eine Kette treibt einen Speer tiefer (Schaden in `hits`). losgerissen: es ist wieder frei, die Birke fällt. vorbei: keine Birke mehr da, es rennt ins Leere und muss wenden.
  takt: { anlauf: [1.2, .45], abgedraengt: [.35, .1], sturmlauf: [.55, .35], verrannt: [1.7, .62], speertief: [1, .3], losgerissen: [1.4, .5], vorbei: [1.5, .55] }, eigen: ['abgedraengt', 'verrannt', 'speertief', 'vorbei'],
  text: s => s.was === 'anlauf' ? 'Scharrt und nimmt Anlauf' : s.was === 'abgedraengt' ? s.von ? 'Du drängst es zur Birke hin' : 'Du drängst es aus der Bahn' : s.was === 'sturmlauf' ? 'Stürmt mit dem Horn voran durch euch hindurch' : s.was === 'verrannt' ? 'Sein Horn steckt in der Birke' : s.was === 'speertief' ? `Speer tiefer getrieben (${s.tuer} von ${B.einhorn.speere})` : s.was === 'losgerissen' ? s.von ? 'Reißt sich los, die Birke fällt' : 'Reißt sich los, die letzte Birke fällt' : 'Rennt an euch vorbei ins Leere',
  neu(c, er) {
    const E = B.einhorn; let next: number = E.erstes, los = -1, bahn = 0, fest = -1, birken: number = E.birken, weg: number = E.weg, tief = 0, baff = -1;
    const melde = (was: string, parent = -1) => { const ev = schritt(c, was, er, parent); ev.step.wert = Math.min(100, Math.round(100 * bahn / weg)); ev.step.von = birken; ev.step.tuer = tief; return ev; };
    return {
      zeit: () => fest >= 0 ? fest : los >= 0 ? los : next,
      tu() {
        if (fest >= 0) { fest = -1; birken--; next = c.t + E.pause; er.next = c.t + E.pause * .5; if (!birken) er.dmg *= E.zorn; c.push(melde('losgerissen')); return; }
        if (los < 0) { bahn = 0; los = c.t + E.anlauf; er.next = Math.max(er.next, los + E.pause * .5); c.push(melde('anlauf')); return; }
        // Durchgekommen: erst der, auf den es zielt, dann noch einer, der im Weg steht
        los = -1; next = c.t + (birken ? E.abstand : E.eilig); er.next = Math.max(er.next, c.t + 2); c.push(melde('sturmlauf')); weg = Math.max(E.wegMin, weg - E.muede);
        const d = er.dmg; er.dmg = d * E.sturm; c.attack(er); if (c.hp > 0) { er.dmg = d * E.zweiter; c.attack(er); } er.dmg = d;
      },
      schaden: (e, dmg) => e !== er ? dmg : dmg * ((fest >= 0 || c.t < baff ? E.auf : E.zu) + E.jeSpeer * tief),
      kette(S, cause) {
        if (er.hp <= 0 || cause === 'chef') return false; const n = S.filter(s => s.by !== 'gegner' && s.kind !== 'chef').length; if (!n) return false;
        if (fest >= 0) { if (tief >= E.speere) return false; tief++; const ev = melde('speertief', c.letzter()); c.hurt(ev, er, E.stich * er.maxHp, false); c.push(ev); return true; }
        if (los < 0) return false;
        bahn += n; if (bahn < weg) { c.push(melde('abgedraengt', c.letzter())); return false; }
        bahn = weg; los = -1; if (birken) { fest = c.t + E.steckt; er.next = Math.max(er.next, fest + 1); c.push(melde('verrannt', c.letzter())); weg = E.weg; } else { baff = c.t + E.baff; next = c.t + E.eilig; er.next = Math.max(er.next, baff); c.push(melde('vorbei', c.letzter())); weg = E.weg; }
        return false;
      },
    };
  },
};
