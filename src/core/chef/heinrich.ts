/**
 * Der Eiserne Heinrich. Drei Eisenbänder halten sein Herz zusammen. Solange noch eins sitzt, fängt es einen Teil deines Schadens auf und glüht davon.
 * Was im Eisen steckt, legt er mit jedem Angriff in sein Rad: Er schlägt um so viel härter zu, und das Eisen kühlt ab. Sammelst du zwischen zwei Hieben genug, springt ein Band, und alles Aufgefangene trifft ihn auf einmal. Heiß und kalt im Wechsel macht das Eisen spröde: Mit jedem Hieb braucht es etwas weniger, deshalb springt es irgendwann bei jedem.
 * Mit jedem Band atmet er freier und wird schneller. Ohne Bänder hält nichts mehr sein Herz: Er wütet, aber jeder Herzschlag kostet ihn selbst Leben.
 */
import { B } from '../data.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

export const HEINRICH: Chefart = {
  // In jedem Schritt steht in `von`, wie viele Bänder danach noch sitzen, und in `wert`, wie heiß das äußerste ist (0 bis 100, bei 100 springt es).
  // eisenglut: Das Band ist deutlich heißer geworden. radlast: Er legt die Glut ins Rad, der Treffer ist der Angriff direkt danach, `wert` ist die Hitze, die er mitnimmt.
  // bandbruch: Ein Band springt, `amount` trifft ihn auf einmal. herzbruch: Das letzte Band ist weg. herzschlag: Sein Herz bricht ein Stück weiter, `amount` verliert er.
  takt: { eisenglut: [.35, .1], radlast: [.7, .3], bandbruch: [1.6, .35], herzbruch: [1.4, .4], herzschlag: [.6, .2] }, eigen: ['eisenglut', 'bandbruch', 'herzschlag'],
  text: s => s.was === 'eisenglut' ? `Das Eisen fängt deinen Schaden auf und glüht (${s.wert} %)` : s.was === 'radlast' ? 'Legt deinen Schaden in sein Rad' : s.was === 'bandbruch' ? `Ein Eisenband springt: ${s.amount} auf einmal` : s.was === 'herzbruch' ? 'Das letzte Band ist ab, sein Herz bricht' : `Sein Herz bricht weiter: ${s.amount}`,
  neu(c, er) {
    const H = B.heinrich; let baender: number = H.baender, last = 0, stufe = 0, baff = 0, frei = false, next = Infinity, roh = false, sproede = 1;
    const voll = () => er.maxHp * H.band * sproede, hitze = () => Math.min(100, Math.round(100 * last / voll()));
    const mach = (was: string, wert: number, parent = -1) => { const ev = schritt(c, was, er, parent); ev.step.von = baender; ev.step.wert = wert; return ev; };
    /** Trifft ihn selbst, ohne dass Eisen oder Schutzlosigkeit mitrechnen. */
    const selbst = (ev: ReturnType<typeof mach>, n: number) => { roh = true; c.hurt(ev, er, n, false); roh = false; };
    return {
      zeit: () => next,
      tu() {
        if (!frei) { frei = true; er.dmg *= H.wut; er.next = Math.min(er.next, c.t + 1); next = c.t + H.puls; c.push(mach('herzbruch', 0)); return; }
        next = c.t + H.puls; const ev = mach('herzschlag', 0); selbst(ev, er.maxHp * H.bricht); c.push(ev);
      },
      angriff(e) {
        e.next = c.t + (e.next - c.t) * H.schnell ** (H.baender - baender); const w = hitze(); if (!baender || w < H.spuerbar) return false;
        last *= H.rest; sproede *= H.sproede; stufe = Math.floor(hitze() / H.stufe); const ev = mach('radlast', w); c.push(ev); const d = e.dmg; e.dmg *= 1 + H.rad * w / 100; c.attack(e); e.dmg = d; return true;
      },
      schaden(e, dmg) {
        if (e !== er || roh) return dmg; if (!baender) return dmg * (c.t < baff ? H.auf : H.ohne); if (c.t < baff) return dmg * H.auf;
        last += dmg * H.faengt; return dmg * (1 - H.faengt);
      },
      kette() {
        if (!baender || er.hp <= 0) return false; const w = hitze(), p = c.letzter();
        if (w < 100) { const n = Math.floor(w / H.stufe); if (n > stufe) c.push(mach('eisenglut', w, p)); stufe = n; return false; }
        baender--; const ev = mach('bandbruch', 0, p); selbst(ev, last * H.zurueck); last = 0; stufe = 0; sproede = 1; baff = c.t + H.baff; er.next = Math.max(er.next, baff); if (!baender) next = baff; c.push(ev); return true;
      },
    };
  },
};
