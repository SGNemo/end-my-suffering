/**
 * Der Froschkönig. Seine goldene Kugel rollt zwischen ihm und dem Helden hin und her und wird mit jedem Glied jeder Kette schwerer. Ist sie zu schwer für das Pflaster, bricht der Boden, und sie begräbt den, bei dem sie gerade liegt.
 * Liegt sie bei dir, stoßen deine Ketten sie zu ihm zurück, auch viele kurze nacheinander. Je schwerer sie ist, desto länger braucht er, um sie wieder loszuwerden, und desto härter schlägt er so lange mit ihr zu.
 * Anders als bei der Nixe zieht niemand am anderen: Hier zählt nur, wer sie im falschen Augenblick hat.
 */
import { B } from '../data.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

export const FROSCHKOENIG: Chefart = {
  // In jedem Schritt steht in `wert`, wie schwer die Kugel danach ist (0 bis 100), und in `von`, wo sie liegt: 1 bei ihm, 0 bei dir.
  // kugelzu: er rollt sie zu dir. kugelweg: deine Kette stößt sie zu ihm zurück. kugelschwer: sie ist deutlich schwerer geworden. kugelvoll: Unter ihr bricht der Boden, sie liegt bei dir, letzte Gelegenheit.
  // kugelsturz: sie begräbt ihn, der Schaden steht in `hits`, `tuer` sagt, zum wievielten Mal. kugelgrab: sie begräbt dich, der Treffer ist der Angriff direkt danach. Nach beidem liegt sie wieder leicht bei ihm.
  takt: { kugelzu: [1.0, .55], kugelweg: [.6, .15], kugelschwer: [.3, .1], kugelvoll: [.9, .3], kugelsturz: [1.8, .5], kugelgrab: [.9, .55] }, eigen: ['kugelweg', 'kugelschwer', 'kugelsturz'],
  text: s => s.was === 'kugelzu' ? 'Rollt dir seine goldene Kugel zu' : s.was === 'kugelweg' ? 'Du stößt die Kugel zu ihm zurück' : s.was === 'kugelschwer' ? `Die Kugel wird schwerer (${s.wert} %)` : s.was === 'kugelvoll' ? 'Der Boden unter der Kugel bricht. Sie liegt bei dir' : s.was === 'kugelsturz' ? 'Die Kugel begräbt ihn: Er ist schutzlos' : 'Die Kugel begräbt dich',
  neu(c, er) {
    const K = B.froschkoenig; let next: number = K.erstes, dort = true, voll = false, last = 0, stufe = 0, schub = 0, baff = 0, mal = 0;
    const melde = (was: string, parent = -1) => { const ev = schritt(c, was, er, parent); ev.step.wert = Math.min(100, Math.round(last)); ev.step.von = dort ? 1 : 0; return ev; };
    const leicht = () => { last = 0; stufe = 0; schub = 0; dort = true; voll = false; }, noetig = () => K.stoss + Math.floor(Math.min(100, last) / K.stufe);
    return {
      zeit: () => next,
      tu() {
        if (voll) { const ev = melde('kugelgrab'); ev.step.wert = 100; c.push(ev); leicht(); next = c.t + K.pause; const d = er.dmg; er.dmg *= K.wucht; c.attack(er); er.dmg = d; er.next = Math.max(er.next, c.t + K.danach); return; }
        // Von seinem eigenen Hieb kann sie bei ihm voll werden: Dann schafft er sie gerade noch zu dir.
        dort = false; schub = 0; voll = last >= 100; next = voll ? c.t + K.gnade : Infinity; er.next = Math.max(er.next, c.t + 1.2); c.push(melde(voll ? 'kugelvoll' : 'kugelzu'));
      },
      angriff(e) {
        const d = e.dmg; e.dmg *= dort ? 1 + K.rad * Math.min(100, last) / 100 : K.leer; c.attack(e); e.dmg = d; last = Math.min(100, last + K.jeHieb); stufe = Math.floor(last / K.stufe);
        if (!dort && !voll && last >= 100) { voll = true; next = c.t + K.gnade; c.push(melde('kugelvoll')); } return true;
      },
      schaden: (e, dmg) => e !== er ? dmg : dmg * (c.t < baff ? K.auf : K.zu),
      kette(S, cause) {
        if (er.hp <= 0 || cause === 'chef' || c.t < baff) return false;
        const n = S.filter(s => s.by !== 'gegner' && s.kind !== 'chef').length, p = c.letzter(); if (!n) return false; const braucht = noetig();
        last = Math.min(100, last + Math.min(K.jeKette, n * K.jeGlied)); schub += n;
        const weg = !dort && schub >= braucht; if (weg) { dort = true; voll = false; next = c.t + K.haelt + K.muehe * last / 100; c.push(melde('kugelweg', p)); }
        if (dort && last >= 100) {
          const ev = melde('kugelsturz', c.letzter()); ev.step.tuer = ++mal; baff = c.t + K.baff; er.next = Math.max(er.next, baff + .5); next = baff + K.pause; c.hurt(ev, er, er.maxHp * K.sturz, false); leicht(); c.push(ev); return true;
        }
        if (!dort && !voll && last >= 100) { voll = true; next = c.t + K.gnade; c.push(melde('kugelvoll', c.letzter())); return false; }
        const st = Math.floor(last / K.stufe); if (st > stufe && !weg) c.push(melde('kugelschwer', p)); stufe = st; return false;
      },
    };
  },
};
