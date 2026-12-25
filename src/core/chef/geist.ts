/**
 * Der Geist im Glas. Er wächst die ganze Zeit von selbst: Je größer, desto härter schlägt er zu, ganz groß rollt er als Woge über alle. Dafür ist ein großer Geist auch leichter zu treffen.
 * Jeder Schaden drückt ihn kleiner. Ist er klein genug, saugt ihn seine Flasche ein, der Korken sitzt, und er ist wehrlos, bis das Glas springt. Beim zweiten Mal zerbricht sie ganz: Er bricht riesig heraus, kann aber nirgends mehr hin und wächst nicht mehr nach.
 * Anders als bei den übrigen zählt keine Kettenlänge und keine einzelne starke Kette, sondern der Druck über die ganze Zeit.
 */
import { B } from '../data.ts';
import type { Step } from '../combat.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

/** Größe 1 (kaum aus der Flasche) bis 5 (füllt das Gewölbe). */ export const GROESSEN = 5;
const WIE = ['', 'klein', 'so groß wie du', 'größer als du', 'riesig', 'so groß wie das Gewölbe'];
export const GEIST: Chefart = {
  // `wert` ist bei waechst, schrumpft und woge seine Größe danach (1 bis 5). eingesaugt: er sitzt in der Flasche, `wert` sagt zum wievielten Mal, `von`, wie oft das Glas hält. entkorkt: er ist wieder draußen, `wert` wie eben, `tuer` seine Größe. zersprungen: die Flasche ist endgültig hin, `tuer` seine Größe.
  // woge: er schlägt ganz groß zu, die Treffer sind die Angriffe direkt danach.
  takt: { waechst: [.55, .2], schrumpft: [.4, .1], eingesaugt: [1.9, .75], entkorkt: [1.1, .35], zersprungen: [1.6, .5], woge: [.55, .35] }, eigen: ['schrumpft', 'eingesaugt'],
  text: (s: Step) => s.was === 'waechst' ? `Wächst: ${WIE[s.wert!]}` : s.was === 'schrumpft' ? `Dein Schaden drückt ihn zusammen: ${WIE[s.wert!]}` : s.was === 'eingesaugt' ? 'Die Flasche saugt ihn ein, der Korken sitzt' : s.was === 'entkorkt' ? 'Das Glas springt, er ist wieder frei' : s.was === 'zersprungen' ? 'Die Flasche ist zerbrochen, er kann nirgends mehr hin' : 'Rollt als Woge über alle hinweg',
  neu(c, er) {
    const G = B.geist, basis = er.dmg; let g: number = G.anfang, seit = c.t, mal = 0, drin = false, frei = 0, hin = false, zeigt = Math.floor(G.anfang * GROESSEN) + 1;
    const stufe = () => Math.min(GROESSEN, Math.floor(g * GROESSEN + 1e-6) + 1), stand = () => { if (!drin && !hin) g = Math.min(1, g + (c.t - seit) * G.waechst); seit = c.t; };
    const mach = (was: string, wert: number, parent = -1) => { const ev = schritt(c, was, er, parent); ev.step.wert = wert; ev.step.von = G.haelt; ev.step.tuer = zeigt; c.push(ev); };
    return {
      zeit: () => drin ? frei : hin || zeigt >= GROESSEN ? Infinity : seit + (zeigt / GROESSEN - g) / G.waechst + 1e-3,
      tu() {
        if (drin) { drin = false; g = G.heraus[mal - 1]!; seit = c.t; if (mal >= G.haelt) { hin = true; er.dmg = basis * G.zorn; } zeigt = stufe(); er.next = c.t + G.pause; mach(hin ? 'zersprungen' : 'entkorkt', mal); return; }
        stand(); const n = stufe(); if (n > zeigt) { zeigt = n; mach('waechst', n); }
      },
      angriff(e) {
        if (drin) { e.next = Math.max(e.next, frei + G.pause); return true; } stand(); const d = e.dmg, k = G.wucht[zeigt - 1]!;
        if (zeigt < GROESSEN) { e.dmg = d * k; c.attack(e); } else { mach('woge', zeigt); e.dmg = d * k * G.woge; c.attack(e); if (c.hp > 0) c.attack(e); }
        e.dmg = d; return true;
      },
      schaden: (e, dmg) => e !== er ? dmg : dmg * (drin ? G.auf : hin ? G.ohne : G.zu[zeigt - 1]!),
      kette(S) {
        if (drin || er.hp <= 0) return false; stand();
        const n = S.reduce((a, s) => a + s.hits.reduce((b, h) => b + (h.uid === er.uid ? h.dmg : 0), 0), 0); if (!n) return false;
        g -= Math.min(G.jeKette, n / er.maxHp * G.druck);
        if (hin) g = Math.max(G.rest, g);
        if (g <= 0) { g = 0; zeigt = 1; mal++; drin = true; frei = c.t + G.drin[mal - 1]!; er.next = Math.max(er.next, frei + G.pause); mach('eingesaugt', mal, c.letzter()); return false; }
        const k = stufe(); if (g < (zeigt - 1) / GROESSEN - G.spiel) { zeigt = k; mach('schrumpft', k, c.letzter()); } return false;
      },
    };
  },
};
