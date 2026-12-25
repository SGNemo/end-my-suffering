/**
 * Der Teufel mit den drei goldenen Haaren. In jedem Haar steckt eine Kraft, reihum glüht immer nur eins, dann wirkt sie. Eine starke Kette reißt genau das Haar aus, das gerade glüht:
 * Er schreit auf, ist kurz schutzlos und hat diese Kraft für immer verloren. Dafür wird er mit jedem Haar zorniger. Schwächere Ketten lockern das Haar, irgendwann reißt es deshalb jeder.
 */
import { B } from '../data.ts';
import type { Step } from '../combat.ts';
import type { Chefart } from './art.ts';
import { heilen, schritt } from './art.ts';

/** Die drei Kräfte, ihr Platz ist die Nummer des Haars (1 bis 3, in `tuer`). */
export const HAARE = ['hoellenfeuer', 'hochmut', 'zins'] as const;
const NAME: Record<typeof HAARE[number], string> = { hoellenfeuer: 'Höllenfeuer', hochmut: 'Hochmut', zins: 'Zins' }, haar = (s: Step) => NAME[HAARE[s.tuer! - 1]!];
export const TEUFEL: Chefart = {
  // In jedem Schritt steht in `tuer`, um welches Haar es geht, und in `von`, wie viele Haare er danach noch hat.
  // hoellenfeuer, hochmut, zins: das Haar glüht auf, die Kraft wirkt. flamme: das Feuer schlägt aus dem Boden, der Treffer ist der Angriff direkt danach. zinsen: er holt sich zurück, was du ihm genommen hast (`amount`).
  // haarlocker: `wert` Prozent hält es noch. haarriss: es ist aus. kahl: das letzte ist weg, jetzt steht er wirklich auf.
  takt: { hoellenfeuer: [1.1, .4], hochmut: [1.1, .4], zins: [1.1, .4], flamme: [.45, .2], zinsen: [1, .4], haarlocker: [.4, .1], haarriss: [1.6, .35], kahl: [1.2, .4] }, eigen: ['haarlocker', 'haarriss'],
  text: s => s.was === 'hoellenfeuer' ? 'Höllenfeuer: Flammen schlagen aus dem Boden' : s.was === 'hochmut' ? 'Hochmut: Er steckt viel weniger ein' : s.was === 'zins' ? 'Zins: Er holt sich deinen Schaden zurück' : s.was === 'flamme' ? 'Feuer aus dem Boden'
    : s.was === 'zinsen' ? `Treibt Zinsen ein, heilt ${s.amount}` : s.was === 'haarlocker' ? 'Das goldene Haar gibt nach' : s.was === 'haarriss' ? `Goldenes Haar ausgerissen: kein ${haar(s)} mehr` : 'Kein Haar mehr, nur noch Zorn',
  neu(c, er) {
    const T = B.teufel, da = [0, 1, 2]; let i = c.rng.int(3), glueht = -1, ende: number = T.erstes, flamme = Infinity, schuld = 0, fest = 1, baff = 0, kahl = false;
    const mach = (was: string, h: number, parent = -1) => { const ev = schritt(c, was, er, parent); ev.step.tuer = h + 1; ev.step.von = da.length; return ev; };
    return {
      zeit: () => Math.min(ende, flamme),
      tu() {
        if (flamme < ende) { flamme = c.t + T.flammen; c.push(mach('flamme', 0)); const d = er.dmg; er.dmg *= T.glut; c.attack(er); er.dmg = d; return; }
        flamme = ende = Infinity;
        if (!da.length) { if (!kahl) { kahl = true; er.dmg *= T.kahl; er.next = Math.min(er.next, c.t + 1); c.push(mach('kahl', 0)); } return; }
        // Der Zins wird fällig, bevor das nächste Haar aufglüht.
        if (glueht === 2 && schuld > 0) { const ev = mach('zinsen', 2); heilen(c, ev, er, Math.min(schuld * T.zins, er.maxHp * T.hoechstens)); schuld = 0; glueht = -1; ende = c.t + .6; if (ev.step.amount) c.push(ev); return; }
        i = (i + 1) % 3; while (!da.includes(i)) i = (i + 1) % 3;
        glueht = i; schuld = 0; ende = c.t + T.dauer; if (i === 0) flamme = c.t + 1.2; c.push(mach(HAARE[i]!, i));
      },
      angriff(e) { e.next = c.t + (e.next - c.t) * T.schnell ** (3 - da.length); c.attack(e); return true; },
      schaden: (e, dmg) => e !== er ? dmg : c.t < baff ? dmg * T.auf : glueht === 1 ? dmg * T.zu : dmg,
      kette(S) {
        if (glueht < 0 || er.hp <= 0) return false;
        const n = S.reduce((a, s) => a + s.hits.reduce((b, h) => b + (h.uid === er.uid ? h.dmg : 0), 0), 0); if (!n) return false; schuld += n;
        // Hochmut dämpft den Schaden, aber nicht den Griff ins Haar.
        const zug = n / (glueht === 1 ? T.zu : 1) / (er.maxHp * T.riss);
        if (zug < fest) { const vor = Math.ceil(fest * 4); fest = Math.max(.02, fest - Math.max(T.zupf, zug * T.locker)); if (zug >= T.spuerbar || Math.ceil(fest * 4) < vor) { const ev = mach('haarlocker', glueht, c.letzter()); ev.step.wert = Math.round(100 * fest); c.push(ev); } return false; }
        const h = glueht; da.splice(da.indexOf(h), 1); glueht = -1; fest = 1; schuld = 0; flamme = Infinity; baff = c.t + T.baff; ende = baff + (da.length ? T.pause : 0); er.next = Math.max(er.next, baff); er.dmg *= T.zorn; c.push(mach('haarriss', h, c.letzter())); return false;
      },
    };
  },
};
