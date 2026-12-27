/**
 * Schneeweißchen und Rosenrot. Zwei Schwestern, ein Leben, eine Rosenranke zwischen ihren Handgelenken. Vorn steht immer nur eine, und nur sie steckt ein. Aus dem Rücken schlägt die andere zu: Schneeweißchen sticht zweimal schnell, Rosenrot einmal schwer.
 * Eine Kette, die lang genug ist, wirft die Vordere aus dem Stand und zwingt die beiden zum Tausch. Reicht sie nicht, wankt sie wenigstens, und die nächste Kette darf kürzer sein.
 * Jeder erzwungene Tausch wickelt die Ranke enger um beide. Beim dritten reißt sie: Getrennt sind sie schutzlos, bis sie einander wieder gefunden haben. Wartest du zu lange, tauschen sie von selbst, die Ranke lockert sich, und im Vorbeidrehen schlagen beide zu.
 * Anders als bei Königin, Marionette und Kater zählt nicht eine feste Länge, sondern dass du sie im Takt hältst: Es muss immer wieder eine Kette sitzen, bevor sie sich von selbst drehen.
 */
import { B } from '../data.ts';
import type { Step } from '../combat.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

const NAME = ['Schneeweißchen', 'Rosenrot'];
export const SCHWESTERN: Chefart = {
  // In jedem Schritt steht in `von`, wer danach vorn steht (0 Schneeweißchen, 1 Rosenrot), und in `tuer`, wie oft die Ranke danach um sie gewickelt ist.
  // wankt: Kette zu kurz, die nächste braucht noch `wert` Glieder. getauscht: Kette lang genug, erzwungener Tausch. reigen: Sie tauschen von selbst, die Treffer sind die Angriffe direkt danach.
  // rankeriss: dritter erzwungener Tausch, sie sind getrennt und schutzlos. verbunden: Sie haben sich wieder, zorniger als zuvor.
  takt: { wankt: [.3, .1], getauscht: [1.0, .35], reigen: [.7, .4], rankeriss: [1.8, .5], verbunden: [1.3, .5] }, eigen: ['wankt', 'getauscht', 'rankeriss'],
  text: (s: Step) => s.was === 'wankt' ? `${NAME[s.von!]} wankt: Noch eine Kette mit ${s.wert} Gliedern` : s.was === 'getauscht' ? `Zum Tausch gezwungen: ${NAME[s.von!]} steht vorn` : s.was === 'reigen' ? 'Die Schwestern tauschen von selbst und schlagen beide zu'
    : s.was === 'rankeriss' ? 'Die Ranke reißt: Getrennt sind sie schutzlos' : 'Sie halten sich wieder an den Händen, zorniger als zuvor',
  neu(c, sie) {
    const S = B.schwestern; let vorn = 0, wickel = 0, halt: number = S.kette, dreht: number = S.erstes, offen = 0, los = 0;
    const melde = (was: string, wert: number, parent = -1) => { const ev = schritt(c, was, sie, parent); ev.step.wert = wert; ev.step.von = vorn; ev.step.tuer = wickel; c.push(ev); };
    const hieb = (k: number) => { const d = sie.dmg; sie.dmg = d * k; c.attack(sie); sie.dmg = d; };
    return {
      zeit: () => los || dreht,
      tu() {
        if (los) { los = 0; wickel = 0; vorn = 1 - vorn; halt = S.kette; dreht = c.t + S.dauer; sie.dmg *= S.zorn; sie.next = c.t + S.pause; melde('verbunden', halt); return; }
        vorn = 1 - vorn; wickel = Math.max(0, wickel - 1); halt = Math.min(S.kette, halt + S.faengt) /* ganz erholen sie sich nicht, so kommen auch kurze Ketten einmal durch */; dreht = c.t + S.dauer; sie.next = Math.max(sie.next, c.t + S.danach); melde('reigen', halt); hieb(S.reigen); if (c.hp > 0) hieb(S.reigen);
      },
      angriff(e) {
        if (los) { e.next = Math.max(e.next, los + S.pause); return true; }
        if (vorn) { hieb(S.nadel); if (c.hp > 0) hieb(S.nadel); } else hieb(S.sichel); return true;
      },
      schaden: (e, dmg) => e === sie ? dmg * (los ? S.los : c.t < offen ? S.auf : S.zu) : dmg,
      kette(K) {
        if (sie.hp <= 0 || los) return false; const n = K.filter(s => s.by !== 'gegner' && s.kind !== 'chef').length; if (n < 2 /* ein einzelner Schlag ist keine Kette */) return false;
        if (n < halt) { if (halt > S.mindestens) { halt--; melde('wankt', halt, c.letzter()); } return false; }
        vorn = 1 - vorn; wickel++; halt = S.kette; dreht = c.t + S.dauer; sie.next = Math.max(sie.next, c.t + S.atem);
        if (wickel >= S.wickel) { los = c.t + S.getrennt; sie.next = Math.max(sie.next, los + S.pause); melde('rankeriss', 0, c.letzter()); } else { offen = c.t + S.offen; melde('getauscht', halt, c.letzter()); }
        return false;
      },
    };
  },
};
