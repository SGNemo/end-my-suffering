/**
 * Die Tänzerin in den roten Schuhen. Sie kann nicht aufhören: Mit jeder Drehung wird sie schneller und schlägt öfter zu, ganz schnell tanzt sie als Reigen durch alle hindurch.
 * Zwischen zwei Drehungen steht sie kurz auf der Spitze eines Schuhs und muss das Gleichgewicht halten. Jedes Glied, das sie in diesem Augenblick trifft, bringt sie zum Wanken, auch über mehrere Ketten hinweg.
 * Je schneller sie war, desto weniger reicht und desto schwerer der Sturz. Danach liegt sie schutzlos da, bis die Schuhe sie wieder hochreißen, jedes Mal ein wenig wilder.
 * Wer stark ist, stürzt sie früh und sanft, wer schwach ist, spät und tief. Anders als bei allen anderen kommt ihre größte Schwäche aus ihrer eigenen Kraft.
 */
import { B } from '../data.ts';
import type { Step } from '../combat.ts';
import type { Chefart } from './art.ts';
import { schritt } from './art.ts';

export const TAENZERIN: Chefart = {
  // `von` ist überall ihr Tempo nach dem Schritt (0 bis B.taenzerin.max). dreht: eine Drehung mehr, sie ist schneller. aufspitze: sie balanciert, `wert` Glieder bringen sie zu Fall. strauchelt: `wert` fehlen noch, von `tuer`.
  // gestuerzt: sie fällt, `wert` war ihr Tempo, `tuer` sagt zum wievielten Mal, der Schaden steht in `hits`. hochgerissen: die Schuhe stellen sie wieder hin. wirbeltanz: die Treffer sind die Angriffe direkt danach.
  takt: { dreht: [.6, .2], aufspitze: [.7, .35], strauchelt: [.35, .1], gestuerzt: [1.8, .5], hochgerissen: [1.1, .4], wirbeltanz: [.6, .35] }, eigen: ['strauchelt', 'gestuerzt'],
  text: (s: Step) => s.was === 'dreht' ? (s.von === B.taenzerin.max ? 'Dreht sich so schnell, wie die Schuhe wollen' : `Dreht sich schneller, Tempo ${s.von}`) : s.was === 'aufspitze' ? `Steht auf der Spitze: ${s.wert === 1 ? 'ein Glied bringt' : `${s.wert} Glieder bringen`} sie zu Fall` : s.was === 'strauchelt' ? `Sie wankt: noch ${s.wert} ${s.wert === 1 ? 'Glied' : 'Glieder'}` : s.was === 'gestuerzt' ? `Gestürzt bei Tempo ${s.wert}: Sie ist schutzlos` : s.was === 'hochgerissen' ? 'Die Schuhe reißen sie wieder hoch' : 'Tanzt ihren Reigen durch alle hindurch',
  neu(c, sie) {
    const T = B.taenzerin; let v = 0, stuerze = 0, spitze = false, fehlt = 0, brauch = 0, liegt = false, next: number = c.t + T.erstes;
    const mach = (was: string, wert: number, parent = -1) => { const ev = schritt(c, was, sie, parent); ev.step.wert = wert; ev.step.von = v; ev.step.tuer = was === 'gestuerzt' ? stuerze : brauch; return ev; };
    return {
      zeit: () => next,
      tu() {
        if (liegt) { liegt = false; v = Math.min(T.max, stuerze); sie.dmg *= T.zorn; next = c.t + T.dreht; sie.next = Math.max(sie.next, c.t + T.pause); c.push(mach('hochgerissen', v)); return; }
        if (spitze) { spitze = false; v = Math.min(T.max, v + 1); next = c.t + T.dreht; c.push(mach('dreht', v)); return; }
        spitze = true; brauch = fehlt = Math.max(T.mindestens, Math.round(T.halt + stuerze * T.gewarnt - v * T.leichter)); next = c.t + T.steht; c.push(mach('aufspitze', fehlt));
      },
      angriff(e) {
        if (liegt) { e.next = Math.max(e.next, next + T.pause); return true; }
        e.next = c.t + (e.next - c.t) / (1 + v * T.schneller); if (v < T.max) return false;
        const d = e.dmg; c.push(mach('wirbeltanz', v)); e.dmg = d * T.reigen; c.attack(e); if (c.hp > 0) c.attack(e); e.dmg = d; return true;
      },
      schaden: (e, dmg) => e !== sie ? dmg : dmg * (liegt ? T.auf : T.zu),
      kette(S) {
        if (!spitze || sie.hp <= 0) return false; const n = S.filter(s => s.by !== 'gegner' && s.kind !== 'chef').length; if (!n) return false;
        fehlt -= n; if (fehlt > 0) { c.push(mach('strauchelt', fehlt, c.letzter())); return false; }
        const war = v; spitze = false; liegt = true; stuerze++; v = 0; next = c.t + T.liegt; sie.next = Math.max(sie.next, next + T.pause);
        const ev = mach('gestuerzt', war, c.letzter()); c.hurt(ev, sie, sie.maxHp * (T.sturz + war * T.jeTempo), false); c.push(ev); return true;
      },
    };
  },
};
