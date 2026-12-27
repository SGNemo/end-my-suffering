/**
 * Der Vogel vom Machandelbaum. Wie im Märchen singt er sein Lied, und am Ende fällt der Mühlstein.
 * Das Lied hat drei Strophen. Was er noch nicht gehört hat, bringt ihn aus der Melodie: Jede Art von Glied (dein Schlag, eine Karte, ein Gefährte) setzt je Strophe einmal eine seiner Schwungfedern in Brand.
 * Hier zählt also nicht, wie lang oder hart eine Kette ist, sondern wie verschieden ihre Glieder sind. Mit jeder Strophe zählt alles wieder neu, so schaffen es auch Builds mit wenigen Karten.
 * Brennen alle Federn, stürzt er ab: Das kostet ihn Leben, und er liegt schutzlos da. Singt er zu Ende, fällt der Stein auf euch, aber eine Feder glimmt danach weiter (`rest`), das nächste Lied ist leichter zu stören.
 */
import { B } from '../data.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

export const MACHANDEL: Chefart = {
  // In jedem Schritt: `von` sagt, wie viele Federn danach brennen, `tuer`, die wievielte Strophe läuft (0: kein Lied).
  // strophe: er singt die nächste Strophe. federbrand: eine Kette hat `wert` neue Federn entzündet. muehlstein: das Lied ist aus, die Treffer sind die Angriffe direkt danach. absturz: alle Federn brennen, er stürzt ab (Schaden in `hits`).
  takt: { strophe: [.7, .25], federbrand: [.35, .1], muehlstein: [.75, .4], absturz: [1.7, .6] }, eigen: ['federbrand', 'absturz'],
  text: s => s.was === 'strophe' ? s.wert === 1 ? 'Beginnt sein Lied' : s.wert === B.machandel.strophen ? 'Singt die letzte Strophe, der Mühlstein schwebt über euch' : 'Singt die nächste Strophe' : s.was === 'federbrand' ? `Neue Töne: ${s.von} von ${B.machandel.federn} Federn brennen` : s.was === 'muehlstein' ? 'Lässt den Mühlstein fallen' : 'Alle Federn brennen, er stürzt ab',
  neu(c, er) {
    const M = B.machandel; let next: number = M.erstes, strophe = 0, brennt = 0, rest = 0, unten = -1; const gehoert = new Set<string>();
    const melde = (was: string, wert = 0, parent = -1) => { const ev = schritt(c, was, er, parent); ev.step.wert = wert; ev.step.von = brennt; ev.step.tuer = strophe; return ev; };
    return {
      zeit: () => next,
      tu() {
        gehoert.clear();
        if (strophe < M.strophen) { if (!strophe) brennt = Math.max(brennt, rest); strophe++; next = c.t + M.dauer; if (strophe === M.strophen) er.next = Math.max(er.next, next + M.pause * .6); c.push(melde('strophe', strophe)); return; }
        strophe = 0; next = c.t + M.pause; er.next = Math.max(er.next, c.t + M.pause * .6); rest = Math.min(M.restMax, rest + 1); brennt = rest; c.push(melde('muehlstein'));
        const d = er.dmg; er.dmg = d * M.wucht; c.attack(er); if (c.hp > 0) { er.dmg = d * M.zweiter; c.attack(er); } er.dmg = d;
      },
      schaden: (e, dmg) => e !== er ? dmg : dmg * (c.t < unten ? M.auf : M.zu),
      kette(S, cause) {
        if (er.hp <= 0 || !strophe || cause === 'chef') return false; let n = 0;
        for (const s of S) if (s.by !== 'gegner' && s.kind !== 'chef' && gehoert.size < M.jeStrophe && !gehoert.has(s.by)) { gehoert.add(s.by); n++; }
        n = Math.min(n, M.federn - brennt); if (!n) return false; brennt += n;
        if (brennt < M.federn) { c.push(melde('federbrand', n, c.letzter())); return false; }
        strophe = 0; unten = c.t + M.liegt; next = unten + .4; er.next = Math.max(er.next, unten + 1); brennt = rest = 0; const ev = melde('absturz', n, c.letzter()); c.hurt(ev, er, M.sturz * er.maxHp, false); c.push(ev); return true;
      },
    };
  },
};
