/**
 * Der Gestiefelte Kater. Er wettet: Mit einer Verbeugung ritzt er so viele Striche in die Luft, wie die längste deiner letzten Ketten Glieder hatte („das schaffst du kein zweites Mal“).
 * Hält eine deiner Ketten mit, hat er verspielt: Der Hut fliegt, alle Striche schlagen in ihn ein und er ist kurz schutzlos. Sonst kassiert er: ein Ausfall, der für jeden offenen Strich härter trifft. Auch eine knappe Kette lohnt sich also.
 * Einmal im Kampf stellt er sich tot. Wer weiter draufhält, erwischt ihn, sonst springt er mit neuem Leben auf und sticht zu.
 * Anders als bei Königin und Marionette zählt keine feste Länge: Er misst dich immer an dir selbst.
 */
import { B } from '../data.ts';
import type { Chefart } from './art.ts';
import { heilen, schritt } from './art.ts';

const striche = (n: number) => n === 1 ? 'ein Strich' : `${n} Striche`;
export const KATER: Chefart = {
  // `von` ist überall die Höhe der Wette. wette: er verbeugt sich, `wert` Striche stehen. mitgehalten: deine Kette war länger als alle davor, aber zu kurz, `wert` Striche bleiben. verspielt: Kette lang genug, der Schaden steht in `hits`.
  // kassiert: Zeit um, `wert` Striche waren offen, der Treffer ist der Angriff direkt danach. totgestellt: er liegt da. aufgesprungen: er heilt sich (`amount`), der Treffer ist der Angriff direkt danach.
  takt: { wette: [1.6, .7], mitgehalten: [.35, .1], verspielt: [1.7, .4], kassiert: [.6, .3], totgestellt: [1.6, .5], aufgesprungen: [1, .45] }, eigen: ['mitgehalten', 'verspielt'],
  text: s => s.was === 'wette' ? `Er wettet: Keine deiner Ketten schafft ${s.wert} Glieder` : s.was === 'mitgehalten' ? `Fast: Noch ${striche(s.wert!)} offen` : s.was === 'verspielt' ? 'Wette gewonnen: Er ist schutzlos' : s.was === 'kassiert' ? `Er kassiert für ${striche(s.wert!)}` : s.was === 'totgestellt' ? 'Er rührt sich nicht mehr. Wirklich?' : `Er hat sich nur tot gestellt und heilt ${s.amount}`,
  neu(c, er) {
    const K = B.kater, ketten: { t: number; n: number }[] = []; let next: number = K.erstes, wette = 0, beste = 0, baff = 0, tot: 'nie' | 'gleich' | 'liegt' | 'war' = 'nie';
    const melde = (was: string, wert: number, parent = -1) => { const ev = schritt(c, was, er, parent); ev.step.wert = wert; ev.step.von = wette; return ev; };
    const hieb = (k: number) => { const d = er.dmg; er.dmg *= k; c.attack(er); er.dmg = d; er.next = Math.max(er.next, c.t + K.danach); };
    return {
      zeit: () => next,
      tu() {
        if (tot === 'liegt') { tot = 'war'; const ev = melde('aufgesprungen', 0); heilen(c, ev, er, er.maxHp * K.lebt); er.dmg *= K.zorn; c.push(ev); next = c.t + K.pause; hieb(1); return; }
        if (wette) { const offen = wette - beste; c.push(melde('kassiert', offen)); wette = 0; next = c.t + K.pause; hieb(1 + Math.min(K.hoechstens, offen * K.jeStrich)); return; }
        // Die längste deiner letzten Ketten ist sein Maß, mindestens aber drei Glieder.
        while (ketten.length && ketten[0]!.t < c.t - K.merkt) ketten.shift();
        wette = Math.max(K.mindestens, Math.min(K.meistens, ketten.reduce((a, k) => Math.max(a, k.n), 0))); beste = 0; next = c.t + K.dauer; er.next = Math.max(er.next, c.t + 1.5); c.push(melde('wette', wette));
      },
      angriff() { return tot === 'liegt'; },
      schaden(e, dmg) {
        if (e !== er) return dmg; dmg *= c.t < baff ? K.auf : K.zu; if (tot === 'war' || tot === 'liegt') return dmg;
        const rest = Math.ceil(er.maxHp * K.rest); if (tot === 'nie' && dmg < er.hp - rest) return dmg; tot = 'gleich'; return Math.max(0, er.hp - rest);
      },
      kette(S) {
        if (er.hp <= 0) return false;
        if (tot === 'gleich') { tot = 'liegt'; wette = 0; next = c.t + K.liegt; er.next = next + 1; c.push(melde('totgestellt', 0, c.letzter())); return false; }
        const n = S.filter(s => s.by !== 'gegner' && s.kind !== 'chef').length; if (!n) return false; ketten.push({ t: c.t, n });
        if (!wette || n <= beste) return false; beste = n;
        if (n < wette) { c.push(melde('mitgehalten', wette - n, c.letzter())); return false; }
        const ev = melde('verspielt', wette, c.letzter()); baff = c.t + K.baff; er.next = Math.max(er.next, baff); next = baff + K.pause; c.hurt(ev, er, er.maxHp * Math.min(K.meistSchaden, K.strich * wette), false); wette = 0; c.push(ev); return true;
      },
    };
  },
};
