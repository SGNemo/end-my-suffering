/**
 * Die Frau des Fischers. Der Butt hat ihr jeden Wunsch erfüllt, und nie war es genug. Alles, was du ihr antust, macht sie nur gieriger: Mit jedem Glied jeder Kette und mit jedem eigenen Hieb wächst ihr nächster Wunsch.
 * Ist er groß genug, geht er in Erfüllung: erst Königin, dann Kaiserin, dann Päpstin, mit jeder Krone schlägt sie härter zu, und mit der dritten prallt vieles an ihr ab.
 * Danach will sie werden wie der liebe Gott. Das ist einer zu viel: Alles ist auf einen Schlag wieder weg, und sie sitzt schutzlos vor ihrem alten Eimer. Dann fängt sie von vorn an.
 * Anders als bei allen anderen nimmst du ihr nichts weg, du treibst sie über das Ziel hinaus. Wer viele Glieder schafft, kommt schnell durch ihre starke Zeit, wer wenige schafft, muss sie länger aushalten.
 */
import { B } from '../data.ts';
import type { Step } from '../combat.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

const TITEL = ['', 'Königin', 'Kaiserin', 'Päpstin'];
export const ILSEBILL: Chefart = {
  // In jedem Schritt steht in `von`, wie viele Kronen sie danach trägt (0 bis 3), und in `wert`, wie weit ihr nächster Wunsch gewachsen ist (0 bis 100).
  // giert: der Wunsch ist deutlich gewachsen. wunsch: er geht in Erfüllung, eine Krone mehr. zuviel: der vierte Wunsch, alles ist weg, der Schaden steht in `hits`, `tuer` sagt, zum wievielten Mal. vonvorn: sie steht wieder auf und ist gleich wieder Königin.
  takt: { giert: [.3, .1], wunsch: [1.3, .5], zuviel: [2.0, .6], vonvorn: [1.1, .4] }, eigen: ['giert', 'zuviel'],
  text: (s: Step) => s.was === 'giert' ? `Sie will mehr (${s.wert} %)` : s.was === 'wunsch' ? `Ihr Wunsch geht in Erfüllung: Sie ist ${TITEL[s.von ?? 1]}` : s.was === 'zuviel' ? 'Sie will sein wie der liebe Gott. Alles ist weg: Sie ist schutzlos' : 'Fängt von vorn an: Sie ist wieder Königin',
  neu(c, sie) {
    const I = B.ilsebill; let kronen = 1, gier = 0, stufe = 0, mal = 0, liegt = false, next: number = Infinity;
    const mach = (was: string, parent = -1) => { const ev = schritt(c, was, sie, parent); ev.step.von = kronen; ev.step.wert = Math.min(100, Math.round(gier)); ev.step.tuer = mal; return ev; };
    /** Der Wunsch wächst. Liefert true, wenn sie sich zu viel gewünscht hat. */
    const mehr = (n: number, parent: number): boolean => {
      if (liegt || sie.hp <= 0 || c.hp <= 0) return false; gier += n;
      if (gier < 100) { const s = Math.floor(gier / I.stufe); if (s > stufe) { stufe = s; c.push(mach('giert', parent)); } return false; }
      gier = 0; stufe = 0; if (kronen < 3) { kronen++; c.push(mach('wunsch', parent)); return false; }
      kronen = 0; mal++; liegt = true; next = c.t + I.liegt; sie.next = Math.max(sie.next, next + I.pause); const ev = mach('zuviel', parent); c.hurt(ev, sie, sie.maxHp * I.sturz, false); c.push(ev); return true;
    };
    return {
      zeit: () => next,
      tu() { next = Infinity; liegt = false; kronen = 1; sie.dmg *= I.zorn; sie.next = Math.max(sie.next, c.t + I.pause); c.push(mach('vonvorn')); },
      angriff(e) {
        if (liegt) { e.next = Math.max(e.next, next + I.pause); return true; } if (e !== sie) return false;
        const d = e.dmg; e.dmg = d * I.wucht[kronen]!; c.attack(e); e.dmg = d; mehr(I.jeHieb, -1); return true;
      },
      schaden: (e, dmg) => e !== sie ? dmg : dmg * I.nimmt[kronen]!,
      kette(S) { const n = S.filter(s => s.by !== 'gegner' && s.kind !== 'chef').length; return n > 0 && mehr(Math.min(I.jeKette, n * I.jeGlied), c.letzter()); },
    };
  },
};
