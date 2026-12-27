/**
 * Der Menschenfresser mit den Siebenmeilenstiefeln. Er ist zu groß für das Bild: Man kämpft immer nur gegen das Stück von ihm, das gerade da ist. Erst die Hand, dann der Stiefel, dann das Gesicht im aufgerissenen Haus. Nur dort tut ihm wirklich etwas weh.
 * Jede eigene Kette treibt das Stück, das gerade da ist, ein bisschen weiter hinaus. Länge und Wucht zählen beide. Ist die Hand vertrieben, tritt er selbst zu. Ist auch der Stiefel vertrieben, stolpert er, und sein Gesicht kommt herunter.
 * Dauert es zu lange, packt die Hand zu, und der Stiefel macht einen Siebenmeilenschritt: Er ist fort, steht woanders, tritt zu, und alles beginnt wieder bei der Hand. Mit jedem Mal wird er nachlässiger, so kommen auch schwache Builds ans Gesicht.
 */
import { B } from '../data.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

export const MENSCHENFRESSER: Chefart = {
  // In jedem Schritt steht in `von`, welches Stück von ihm danach da ist (0 Hand, 1 Stiefel, 2 Gesicht), und in `wert`, wie weit es schon vertrieben ist (0 bis 100).
  // teilweh: Hand oder Stiefel weicht sichtbar zurück. handweg: die Hand zieht sich zurück, der Stiefel kommt. stiefelweg: er stolpert, das Gesicht liegt im aufgerissenen Haus, der Schaden steht in `hits`. augezu: er richtet sich wieder auf, die Hand kommt zurück.
  // gepackt: die Hand packt zu. siebenmeilen: ein Schritt, und er steht woanders. Bei beiden ist der Treffer der Angriff direkt danach.
  takt: { teilweh: [.3, .1], handweg: [1.3, .35], stiefelweg: [1.9, .6], augezu: [1.2, .3], gepackt: [.8, .45], siebenmeilen: [1.3, .55] }, eigen: ['teilweh', 'handweg', 'stiefelweg'],
  text: s => s.was === 'teilweh' ? s.von ? `Der Stiefel gerät ins Rutschen (${s.wert} %)` : `Die Hand zuckt zurück (${s.wert} %)` : s.was === 'handweg' ? 'Die Hand ist vertrieben. Jetzt tritt er selbst zu' : s.was === 'stiefelweg' ? 'Er stolpert: Sein Gesicht liegt schutzlos im Haus' : s.was === 'augezu' ? 'Er richtet sich wieder auf' : s.was === 'gepackt' ? 'Seine Hand packt zu' : 'Ein Schritt, sieben Meilen. Er steht woanders',
  neu(c, er) {
    const K = B.menschenfresser; let teil = 0, druck = 0, stufe = 0, next: number = K.hand, runde = 0, mild = 0;
    const melde = (was: string, parent = -1) => { const ev = schritt(c, was, er, parent); ev.step.wert = Math.min(100, Math.round(druck)); ev.step.von = teil; return ev; };
    const da = (n: number, bis: number) => { teil = n; druck = 0; stufe = 0; next = c.t + bis; }, warte = (n: number) => { er.next = Math.max(er.next, c.t + n); };
    const hart = () => { const d = er.dmg; er.dmg *= K.wucht; c.attack(er); er.dmg = d; warte(K.danach); };
    /** So viel braucht es gerade: nach jedem Sturz mehr, nach jedem Fehlschlag weniger. */ const noetig = () => Math.max(.4, (1 + K.jeRunde * runde) * K.milder ** mild);
    return {
      zeit: () => next,
      tu() {
        if (teil === 2) { da(0, K.hand); runde++; c.push(melde('augezu')); warte(1.6); return; }
        mild++; if (teil === 1) { da(0, K.hand); c.push(melde('siebenmeilen')); } else { next = c.t + K.hand; c.push(melde('gepackt')); } hart();
      },
      angriff(e) { const d = e.dmg; e.dmg *= teil === 1 ? K.tritt : 1; c.attack(e); e.dmg = d; return true; },
      schaden: (e, dmg) => e !== er ? dmg : dmg * (teil === 2 ? K.gesicht : teil === 1 ? K.stiefelZu : K.handZu),
      kette(S, cause) {
        if (er.hp <= 0 || cause === 'chef' || teil === 2) return false;
        const eigen = S.filter(s => s.by !== 'gegner' && s.kind !== 'chef'), p = c.letzter(); if (!eigen.length) return false;
        const weh = eigen.reduce((a, s) => a + s.hits.reduce((b, h) => b + (h.uid === er.uid ? h.dmg : 0), 0), 0); druck += Math.min(K.jeKette, eigen.length * K.jeGlied + K.jeSchaden * 100 * weh / er.maxHp) / noetig();
        if (druck < 100) { const st = Math.floor(druck / 34); if (st > stufe) c.push(melde('teilweh', p)); stufe = Math.max(stufe, st); return false; }
        if (teil === 0) { da(1, K.stiefel); c.push(melde('handweg', p)); warte(1.8); return false; }
        da(2, K.baff); const ev = melde('stiefelweg', p); mild = 0; warte(K.baff + 1.4); c.hurt(ev, er, er.maxHp * K.sturz, false); c.push(ev); return true;
      },
    };
  },
};
