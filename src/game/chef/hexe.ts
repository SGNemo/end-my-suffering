/** Die Knusperhexe im Kampf: Was am Ofen zu sehen ist, steht in `ofen.ts`, ihr Angriff (sie bricht das Opfer als Lebkuchenfigur durch) in `lebkuchen.ts`, ihre Figur in `hexe3d.ts`. */
import { ladeDinge, legeDinge } from '../dinge.ts';
import { B, TROOPS } from '../../core/data.ts';
import type { TroopId } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { datei } from '../assets.ts';
import { sfx } from '../audio.ts';
import type { Fight } from '../fight.ts';
import { Hexe3D } from '../hexe3d.ts';
import { INTRO_HEXE } from '../intro_hexe.ts';
import { durchbrechen, vorbacken } from '../lebkuchen.ts';
import { ausgebacken, frisst, geborsten, maesten, ofenBild, schluckS, verschlucken, waechst } from '../ofen.ts';
import { Actor } from '../stage.ts';
import type { Stage } from '../stage.ts';
import type { Chefbild } from './art.ts';

let laedt: Promise<void> | undefined;
const lade = (st: Stage): Promise<void> => laedt ??= (async () => { const h = new Hexe3D(); await h.lade(datei('held.glb')); st.hexe = h; })();
/** Größe einer Truppe nach ihrer Stärke in Prozent. */
const dick = (wert: number) => 1 + .09 * Math.min(5, wert / 30);
/** Der Ofen dieses Kampfs und wie dick die Truppen schon sind. */
const stand = new WeakMap<Fight, { ofen: Actor | null; dick: Map<TroopId, number> }>();
/** Regeln nehmen den Ofen sofort weg. Auf dem Feld bleibt er als Rest noch kurz stehen. */
function rest(f: Fight, o: Actor, fest: string, s: number): Actor {
  const a = new Actor({ key: 'ofenrest', sprite: 'ofen', x: o.x, y: o.y, left: false, size: o.size, shadow: o.shadow }); a.fest = fest; f.st.actors.set(a.key, a); o.al = 0; o.voll = false; f.st.actors.delete(o.key); f.hp.delete(o.key);
  f.st.after(s, () => { if (f.st.actors.get(a.key) === a) f.st.die(a, 0); }); return a;
}

export const HEXE_BILD: Chefbild = {
  look: { sprite: 'hexe', size: 3.2, scale: 1.02, shadow: 70 }, platz: id => id === 'hexe' ? [8.2, -.6] : id === 'ofen' ? [4.7, 1.2] : undefined,
  intro: INTRO_HEXE, lade: async st => { await Promise.all([lade(st), ladeDinge('herz')]); },
  aufbau(f) { legeDinge(f.st, 'herz'); stand.set(f, { ofen: null, dick: new Map() }); void vorbacken(f.st, f.c.troops.map(t => t.id)); },
  schlag(f, A, ziel, hit) { sfx.figur(hit); durchbrechen(f.st, A, ziel, hit); },
  schritt(f, s, A, vor) {
    const st = f.st, M = stand.get(f)!, w = s.wen ? st.actor(s.wen) : null, name = s.wen ? TROOPS[s.wen].name : '';
    if (s.was === 'mast' && w) {
      M.dick.set(s.wen!, dick(s.wert!)); maesten(st, A, w, dick(s.wert!), vor); sfx.mast(vor); const b = f.hp.get(s.wen!); st.after(vor, () => { if (b && b.hp > 0) { b.max += B.hexe.leben; b.hp = Math.min(b.max, b.hp + 2 * B.hexe.leben); } });
      st.after(vor, () => f.ui.pop(w.at(w.size + .5), `+${s.wert} %`, { name: '', icon: 'getroffen', col: '#ff8fb8' }, false)); if (s.wert === Math.round(B.hexe.stark * 100)) f.ui.banner('Lebkuchen', `${name} wird stärker. Und dicker.`);
    }
    if (s.was === 'ofen') {
      const e = s.spawned![0]!, o = st.actor('e' + e.uid), key = o.key; M.ofen = o; o.mods = []; o.fest = 'ofen_0'; o.born = st.t - 1; let zu = false;
      if (w) { verschlucken(st, A, w, o); sfx.schluckt(.34); st.after(schluckS, () => { zu = true; }); sfx.ofenzu(1.08); f.ui.banner(`${name} steckt im Ofen`, 'Brich den Ofen auf, bevor es zu spät ist.'); }
      else { waechst(st, o); sfx.ofen(); st.act(A, vor, .5); st.after(vor, () => { o.voll = true; o.klopft = Infinity; zu = true; }); f.ui.banner('Der Ofen ist an', 'Sie backt für sich selbst. Brich ihn auf, bevor sie isst.'); }
      st.run(600, () => { const b = f.hp.get(key); if (zu && o.voll && !o.dead && b) ofenBild(o, b.hp / b.max); });
    }
    if (s.was === 'ofenfrei' && M.ofen) {
      const o = M.ofen; M.ofen = null; const bis = w ? M.dick.get(s.wen!) ?? 1 : 1; st.after(vor, () => { const r = rest(f, o, 'ofen_4', 2.4); geborsten(st, r, w, bis); A.benommen = st.t + B.hexe.benommen * WAIT; A.clip = null; st.flinch(A, 1.6); }); sfx.ofenauf(vor);
      f.ui.banner('Ofen aufgebrochen', w ? `${name} ist frei und bleibt stark. Die Hexe taumelt, jetzt trifft alles härter.` : 'Die Hexe taumelt, jetzt trifft alles härter.');
    }
    if (s.was === 'frisst') {
      const o = M.ofen; M.ofen = null; if (w) w.al = 0; sfx.frisst(vor); if (o) { const r = rest(f, o, 'ofen_a1', 1.6); if (w) frisst(st, A, r, vor); else ausgebacken(st, A, r, vor); }
      if (w) { w.dead = st.t - 9; const b = f.hp.get(s.wen!); if (b) b.hp = 0; } st.after(vor, () => { if (s.amount) f.ui.pop(A.at(3.6), `+${s.amount}`, { name: '', icon: 'herz', col: '#ff8fb8' }, true); });
      f.ui.banner(w ? `${name} ist weg` : 'Sie hat aufgegessen', w ? 'Aufgefressen. Die Hexe hat sich damit geheilt.' : 'Die Hexe heilt sich und wird stärker.');
    }
  },
};
