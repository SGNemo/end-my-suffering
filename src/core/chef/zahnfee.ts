/** Die Zahnfee. Regeln laut Entscheidung der Person („Zahnlücke“): Ihre Zange zieht dir Karten und hängt sie ans Halsband, dort wirken sie nicht. Eigene Hiebe lockern es, Klicks am stärksten. Reißt es, kommen alle zurück und zünden zugleich. */
import { B, CARDS } from '../data.ts';
import type { CardId } from '../data.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

const namen = (k: CardId[] | undefined): string => (k ?? []).map(c => CARDS[c].name).join(', ');
export const ZAHNFEE: Chefart = {
  // Bei allen Schritten steht in `karten`, was danach am Halsband hängt, nur bei `perlen`, was gerade zurückkommt. `wen` bleibt leer.
  // zange: sie zieht eine Karte (die letzte in `karten`), `wert` ist der Halt des Halsbands. locker: dein Hieb zerrt daran, `wert` Halt ist noch übrig, `krit`: es war ein Klick. perlen: es reißt, `wert` Karten kommen zurück. Danach folgt je Karte ihr Effekt als normales Glied, Dauerkarten kommen nur zurück.
  takt: { zange: [1.4, .55], locker: [.35, .1], perlen: [1.4, .35] }, eigen: ['locker', 'perlen'],
  text: s => s.was === 'zange' ? `Zieht dir „${namen(s.karten?.slice(-1))}“` : s.was === 'locker' ? `Halsband lockert sich, noch ${s.wert}` : `Halsband reißt, zurück: ${namen(s.karten)}`,
  neu(c, fee) {
    const F = B.zahnfee, weg: { c: CardId; i: number }[] = [], platz = Math.min(F.karten, c.cards.length > 1 ? Math.max(1, Math.floor(c.cards.length / 3)) : 0); let next: number = platz ? F.erstes : Infinity, halt: number = F.halt, baff = 0;
    const liste = (): CardId[] => weg.map(w => w.c);
    return {
      zeit: () => next,
      tu() {
        const mit = c.cards.filter(k => CARDS[k].wenn), k = c.rng.pick(mit.length ? mit : c.cards), i = c.cards.indexOf(k);
        c.cards.splice(i, 1); weg.push({ c: k, i }); if (c.lastCard === k) c.lastCard = null; if (k === 'glocke') c.nextBell = Infinity;
        if (weg.length === 1) halt = F.halt; fee.dmg *= F.zorn; next = weg.length < platz ? c.t + F.abstand : Infinity;
        const ev = schritt(c, 'zange', fee); ev.step.wert = halt; ev.step.karten = liste(); c.push(ev);
      },
      schaden: (e, dmg) => e !== fee ? dmg : dmg * (c.t < baff ? F.auf : weg.length ? F.zu : 1),
      kette(S, cause) {
        if (!weg.length || fee.hp <= 0 || !S.some(s => s.kind === 'schlag' && s.by === 'main' && s.hits.length)) return false;
        const klick = cause === 'klick'; halt = Math.max(0, halt - (klick ? F.klick : F.hieb));
        if (halt) { const ev = schritt(c, 'locker', fee, c.letzter()); ev.step.wert = halt; ev.step.karten = liste(); if (klick) ev.step.krit = true; c.push(ev); return false; }
        const ev = schritt(c, 'perlen', fee, c.letzter()), zurueck = liste(); ev.step.wert = zurueck.length; ev.step.karten = zurueck;
        for (const w of weg.splice(0).reverse()) c.cards.splice(w.i, 0, w.c);
        if (zurueck.includes('glocke')) c.nextBell = c.t + B.glockeEvery / 2;
        baff = c.t + F.baff; fee.next = Math.max(fee.next, baff); next = c.t + F.baff + F.pause; c.push(ev); const p = c.letzter();
        for (const k of zurueck) if (CARDS[k].wenn) c.zuenden(k, p);
        return true;
      },
    };
  },
};
