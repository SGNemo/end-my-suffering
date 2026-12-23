/** Rumpelstilzchen. Regeln laut Entscheidung der Person: Er klaut Zähne (`c.zaehne`) und spinnt sie zu Gold, das ihn heilt. Kritische Treffer reißen den Faden. Beim Sieg gibt es alle Zähne zurück. */
import { B } from '../data.ts';
import type { Chefart } from './art.ts';
import { heilen, schritt } from './art.ts';

export const RUMPEL: Chefart = {
  // klau: er nimmt `wert` Zähne und spinnt (0: nur Stroh). fadenriss: genug kritische Treffer, `wert` Zähne kommen zurück, er ist kurz baff. gold: fertig gesponnen, er heilt sich um `amount`.
  takt: { klau: [1.1, .4], fadenriss: [1.2, .3], gold: [1.2, .45] }, eigen: ['fadenriss'],
  text: s => s.was === 'klau' ? s.wert ? `Klaut dir ${s.wert} ${s.wert === 1 ? 'Zahn' : 'Zähne'}` : 'Spinnt Stroh, du hast keine Zähne' : s.was === 'fadenriss' ? 'Goldfaden gerissen' : `Spinnt Gold, heilt ${s.amount}`,
  neu(c, er) {
    const R = B.rumpel; let next: number = R.erstes, spinnt = false, beute = 0, baff = 0, faden = 0;
    return {
      krit: R.krit, zeit: () => next,
      tu() {
        if (!spinnt) { beute = Math.min(c.zaehne, Math.max(R.mindestens, Math.round(c.zaehne * R.anteil))); c.zaehne -= beute; spinnt = true; faden = R.faden; const ev = schritt(c, 'klau', er); ev.step.wert = beute; c.push(ev); next = c.t + R.dauer; return; }
        spinnt = false; next = c.t + R.pause; const ev = schritt(c, 'gold', er); ev.step.wert = beute; heilen(c, ev, er, er.maxHp * Math.min(R.hoechstens, R.stroh + R.jeZahn * beute)); c.push(ev);
      },
      schaden: (e, dmg) => e === er && c.t < baff ? dmg * R.auf : dmg,
      kette(S) {
        if (!spinnt || er.hp <= 0) return false; faden -= S.filter(s => s.krit && s.hits.some(h => h.uid === er.uid)).length; if (faden > 0) return false;
        spinnt = false; next = c.t + R.pause; baff = c.t + R.baff; er.next = Math.max(er.next, baff); c.zaehne += beute; const ev = schritt(c, 'fadenriss', er, c.letzter()); ev.step.wert = beute; c.push(ev); return false;
      },
    };
  },
};
