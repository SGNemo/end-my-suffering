/**
 * Der Mausekönig. Auf seinen Schultern sitzen sieben Totenköpfe, und solange sie wach sind, haben sie Hunger. Jeder wache Kopf schnappt sich ein Glied deiner Kette: Davon kommt kaum etwas an, dafür ist er satt und schläft ein.
 * So kostet dich jede Kette erst einmal ihre ersten Glieder, und was danach kommt, trifft voll. Nach und nach wachen die Köpfe wieder auf. Je mehr wach sind, desto härter schlägt er zu, und sind genug wach, schickt er seine Mäuse über alle hinweg.
 * Schlafen alle auf einmal, verliert er die Krone und kniet schutzlos am Boden. Danach setzt er sie wieder auf, aber ein Kopf wacht nie mehr auf. Er wird mit jedem Mal wütender, und die übrigen Köpfe brauchen mehr, bis sie satt sind.
 * Anders als bei den übrigen zählt nicht, wie lang oder wie stark eine Kette ist, sondern was hinter ihren ersten Gliedern noch kommt und wie dicht deine Ketten aufeinander folgen.
 */
import { B } from '../data.ts';
import type { Step } from '../combat.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

const koepfe = (n: number) => n === 1 ? 'ein Kopf' : `${['', '', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben'][n] ?? n} Köpfe`, gross = (s: string) => s[0]!.toUpperCase() + s.slice(1);
/** Was still weiterwirkt, ohne dass du zuschlägst, macht keinen Kopf satt. */ const GEDULDIG: ReadonlySet<string> = new Set(['takt', 'gifttakt', 'feuertakt']);
export const MAUS: Chefart = {
  // In jedem Schritt steht in `wert`, wie viele Köpfe danach wach sind, und in `von`, wie viele überhaupt noch leben.
  // satt: `tuer` Köpfe haben sich an deiner Kette satt gefressen und schlafen. erwacht: `tuer` Köpfe sind wieder wach. rudel: Er schickt die Mäuse, die Treffer sind die Angriffe direkt danach.
  // entthront: alle schlafen, die Krone fällt, er ist schutzlos. gekroent: Er setzt sie wieder auf, ein Kopf ist für immer still.
  takt: { satt: [.35, .12], erwacht: [.35, .15], rudel: [.6, .4], entthront: [1.7, .5], gekroent: [1.5, .5] }, eigen: ['satt', 'entthront'],
  text: (s: Step) => s.was === 'satt' ? `${gross(koepfe(s.tuer!))} ${s.tuer === 1 ? 'schläft' : 'schlafen'} satt ein, ${s.wert ? `${koepfe(s.wert)} noch wach` : 'keiner ist mehr wach'}` : s.was === 'erwacht' ? `${gross(koepfe(s.tuer!))} ${s.tuer === 1 ? 'wacht' : 'wachen'} hungrig auf: ${koepfe(s.wert!)} wach` : s.was === 'rudel' ? 'Schickt seine Mäuse über euch hinweg'
    : s.was === 'entthront' ? 'Alle Köpfe schlafen: Die Krone fällt, er ist schutzlos' : 'Er setzt die Krone wieder auf, ein Kopf bleibt für immer still',
  neu(c, er) {
    const M = B.maus; let leben: number = M.koepfe, wach: number = M.koepfe, weckt: number = M.weckt, kniet = 0, hiebe = 0, mal = 0, voll = 0; const satt = new Set<Step>();
    /** So viele Glieder braucht ein Kopf, bis er satt ist: Nach jedem Kniefall ist er hungriger. */ const hunger = () => Math.min(M.hunger, 1 + mal);
    const melde = (was: string, parent = -1, tuer?: number) => { const ev = schritt(c, was, er, parent); ev.step.wert = wach; ev.step.von = leben; if (tuer !== undefined) ev.step.tuer = tuer; c.push(ev); };
    return {
      zeit: () => kniet || (wach < leben ? weckt : Infinity),
      tu() {
        if (kniet) { kniet = 0; mal++; voll = 0; leben = Math.max(M.bleiben, leben - 1); wach = leben; er.dmg *= M.zorn; weckt = c.t + M.weckt; er.next = c.t + M.pause; melde('gekroent'); return; }
        const n = Math.min(M.jeWecken, leben - wach); wach += n; weckt = c.t + M.weckt; melde('erwacht', -1, n);
      },
      angriff(e) {
        if (kniet) { e.next = Math.max(e.next, kniet + M.pause); return true; } const d = e.dmg, k = M.grund + M.jeKopf * wach;
        if (++hiebe % M.rudelJeder === 0 && wach >= M.rudelAb) { melde('rudel'); e.dmg = d * k * M.rudel; c.attack(e); if (c.hp > 0) c.attack(e); } else { e.dmg = d * k; c.attack(e); }
        e.dmg = d; return true;
      },
      // Ein Glied, das mehrere Schläge austeilt, sättigt nur einen Kopf. `satt` merkt sich die Glieder dieser Kette.
      schaden(e, dmg, step) {
        if (e !== er) return dmg; if (kniet) return dmg * M.auf; if (GEDULDIG.has(step.kind)) return dmg * M.zu; if (satt.has(step) || satt.size < Math.min(wach * hunger() - voll, M.jeKette)) { satt.add(step); return dmg * M.bissen; } return dmg * M.zu;
      },
      kette() {
        const g = satt.size; satt.clear(); if (er.hp <= 0 || kniet || !g) return false; voll += g; const n = Math.min(wach, Math.floor(voll / hunger())); if (!n) return false;
        voll -= n * hunger(); if (wach === leben) weckt = c.t + M.weckt; wach -= n; melde('satt', c.letzter(), n);
        if (!wach) { kniet = c.t + M.kniet; er.next = Math.max(er.next, kniet + M.pause); melde('entthront', c.letzter()); } return false;
      },
    };
  },
};
