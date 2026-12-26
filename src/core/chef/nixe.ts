/**
 * Die Nixe im Teich. Tauziehen: Sie wirft dem Helden ihren Haken an der Kette in den Mantel und zieht ihn Ruck für Ruck in den Teich. Jede eigene Kette zieht dagegen, längere mehr.
 * Hält der Held stand, reißt er sie an ihrer eigenen Kette aus dem Wasser: An Land ist sie eine Weile schutzlos. Reicht es nicht, geht er unter und sie trinkt sich an ihm satt.
 * Anders als Rattenfänger und Hexe nimmt sie niemanden weg, und anders als bei Frost geht es hin und her: Beide ziehen an derselben Kette.
 */
import { B } from '../data.ts';
import type { Chefart } from './art.ts';
import { heilen, schritt } from './art.ts';

export const NIXE: Chefart = {
  // In jedem Schritt steht in `wert`, wo der Held danach steht: 0 heißt, die Nixe liegt an Land, 100, er ist im Teich.
  // hakenwurf: der Haken sitzt, das Ziehen beginnt. zugruck: sie zieht. gegenzug: deine Kette zieht zurück.
  // anland: sie liegt auf dem Trockenen, der Haken ist los, `von` sagt, zum wievielten Mal. untergang: sie zieht ihn unter Wasser und trinkt (`amount`), danach folgt ihr Angriff, härter als sonst, und der Haken ist los.
  takt: { hakenwurf: [1.3, .5], zugruck: [.7, .25], gegenzug: [.4, .12], anland: [1.7, .45], untergang: [1.5, .7] }, eigen: ['gegenzug', 'anland'],
  text: s => s.was === 'hakenwurf' ? 'Ihr Haken sitzt in deinem Mantel' : s.was === 'zugruck' ? 'Zieht dich Richtung Teich' : s.was === 'gegenzug' ? 'Du ziehst dagegen' : s.was === 'anland' ? 'An Land gezogen: Sie ist schutzlos' : s.amount ? `Zieht dich unter Wasser und heilt ${s.amount}` : 'Zieht dich unter Wasser',
  neu(c, er) {
    const N = B.nixe; let next: number = N.erstes, wo = -1, baff = 0, runde = 0, land = 0;
    const melde = (was: string, parent = -1) => { const ev = schritt(c, was, er, parent); ev.step.wert = Math.max(0, Math.min(100, Math.round(wo))); return ev; };
    return {
      zeit: () => next,
      tu() {
        if (wo < 0) { wo = N.anfang; next = c.t + N.takt; c.push(melde('hakenwurf')); return; }
        wo += N.ruck * N.zorn ** runde; if (wo < 100) { next = c.t + N.takt; c.push(melde('zugruck')); return; }
        const ev = melde('untergang'); heilen(c, ev, er, er.maxHp * N.trinkt); c.push(ev); wo = -1; next = c.t + N.pause; runde++;
        const d = er.dmg; er.dmg *= N.unter; c.attack(er); er.dmg = d; er.next = Math.max(er.next, c.t + 1.5);
      },
      schaden: (e, dmg) => e !== er ? dmg : dmg * (c.t < baff ? N.auf : N.zu),
      kette(S, cause) {
        if (wo < 0 || er.hp <= 0 || cause === 'chef') return false;
        const n = S.filter(s => s.by !== 'gegner' && s.kind !== 'chef').length; if (n < 2) return false;
        wo -= Math.min(N.jeKette, (n - 1) * N.jeGlied); if (wo > 0) { c.push(melde('gegenzug', c.letzter())); return false; }
        const ev = melde('anland', c.letzter()); ev.step.von = ++land; wo = -1; runde++; baff = c.t + N.liegt; er.next = Math.max(er.next, baff + .5); next = baff + N.pause; c.push(ev); return false;
      },
    };
  },
};
