/** Die Knusperhexe im Kampf: Was am Ofen zu sehen ist, steht in `ofen.ts`, ihr Angriff (sie bricht das Opfer als Lebkuchenfigur durch) in `lebkuchen.ts`, ihre Figur in `hexe3d.ts`. */
import { ladeDinge, legeDinge } from '../dinge.ts';
import { B, TROOPS } from '../../core/data.ts';
import type { TroopId } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { datei } from '../assets.ts';
import { sfx } from '../audio.ts';
import type { Fight } from '../fight.ts';
import { Hexe3D, H_POSEN as P } from '../hexe3d.ts';
import { INTRO_HEXE } from '../intro_hexe.ts';
import { backeFigur, durchbrechen, selbstBrechen, vorbacken } from '../lebkuchen.ts';
import * as N from '../natur.ts';
import { antreten, bewegt, bis, takte, zeige } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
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

const ROSA: V3 = [1, .34, .58], KRUME: V3 = [.55, .42, .32];
/** Welcher Angriff zuletzt kam: 0 bricht die Figur, 1 huscht hinüber. */ let art = 1;
/** Eben noch gebückt, dann ist sie da: hakt die Krücke ein und reißt das Opfer an sich, danach huscht sie rückwärts heim, ohne es aus den Augen zu lassen. */
function huschen(st: Stage, A: Actor, ziel: Actor, hit: number): void {
  const s = hit / .5, weg = bis(A, ziel, 1.75), fuss = (k: number) => { const [x, y] = A.at(0), [u, v] = ziel.at(0); return [x + (u + 120 - x) * k, y + (v - y) * k] as const; };
  zeige(st, A, takte([{ bis: .17, p: P.duckt, miene: 'lauer', sq: .86, zittert: .9 }, { bis: .33, p: P.huscht, weg: 1, fliegt: true, miene: 'wut', gross: 1.04 }, { bis: .43, p: P.hakt, weg: 1.02, miene: 'wut', gross: 1.12, sq: .96 }, { bis: .50, p: P.reisst, wisch: true, weg: .94, miene: 'wut', gross: 1.12 }, { bis: .86, p: P.reisst, weg: .94, miene: 'wut', gross: 1.12, zittert: 1 }, { bis: 1.0, p: P.kichert, weg: .94, miene: 'lauer', gross: 1.08 }, { bis: 1.26, p: P.duckt, weg: 0, fliegt: true, miene: 'lauer' }], hit), weg);
  for (let i = 0; i < 5; i++) st.after((.18 + .03 * i) * s, () => { const [x, y] = fuss(i / 4); N.staub(st, x, y + 4, { r: 120, al: .5, dur: .9, farbe: KRUME }); N.splitter(st, x, y - 6, y, 5, { stoff: 'krume', kraft: .4, r: [4, 11] }); });
  // Die Krücke zieht das Opfer ein Stück zu ihr
  st.mod(ziel, .5 * s, (p, _, o) => { o.x += .8 * Math.sin(Math.min(1, p * 3.2) * Math.PI / 2) * (1 - Math.max(0, p - .4) / .6); o.rot += .12 * Math.sin(p * Math.PI); }, .43 * s);
  st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .55), b = ziel.at(0)[1]; bossbild(st, x, y, ROSA, 'lebkuchen', .1); st.shake(12); N.splitter(st, x, y, b, 30, { stoff: 'krume', k: 1.1, r: [5, 20], winkel: [-2.2, .1] }); N.staub(st, x + 60, b, { r: 230, al: .6, dur: 1.2, farbe: KRUME }); st.licht(x, y, 620, ROSA, 1.3, .5); });
}
/** Das Ende: Sie erstarrt mitten in der Gebärde, wird zu Lebkuchen, Risse laufen durch sie, dann bricht sie wie ihre Opfer. */
bewegt('hexe', {
  treff: () => [{ bis: .12, p: P.treff1, miene: 'schmerz', sq: 1.06, zittert: 1 }, { bis: .32, p: P.treff2, miene: 'schmerz', sq: .92 }],
  geht: 2.0, augenAus: .5,
  stirbt(st, a) {
    zeige(st, a, [{ bis: .14, p: P.treff1, miene: 'schmerz', zittert: 1.5 }, { bis: .30, p: P.treff2, miene: 'schmerz' }, { bis: .62, p: P.starr, miene: 'schmerz', sq: 1.05 }, { bis: .84, p: P.starr, miene: 'schmerz', sicht: [1, 0] }, { bis: 9, p: P.starr, sicht: 0 }]);
    st.mod(a, .7, (p, _, o) => { o.tint = [.44, .22, .09, Math.min(1, p * 1.5)]; }, .30); selbstBrechen(st, a, .56, 1.42);
    const [x, b] = a.at(0), y = b - 140 * a.scale; st.run(1.1, (_, p) => { st.r.lights.push({ x, y: y + 40, r: 420, s: .9 * (1 - p), c: ROSA }); }, .3);
    st.after(1.42, () => { st.shake(9); bossbild(st, x, y, ROSA, 'lebkuchen', 1.6); st.licht(x, y, 760, ROSA, 1.3, .7); N.splitter(st, x, y, b, 40, { stoff: 'krume', k: 1.3, r: [6, 26], liegt: 2 }); N.rauch(st, x, y + 40, { r: 90, weit: 80, n: 3, al: .45, dur: 1.4, farbe: [.66, .54, .42] }); });
    st.after(1.82, () => { st.shake(7); for (const d of [-80, 80]) N.splitter(st, x + d, b - 30, b, 34, { stoff: 'krume', k: 1.4, r: [8, 34], liegt: 2.2 }); N.staub(st, x, b, { r: 320, al: .75, dur: 1.6, farbe: KRUME }); });
    // Der letzte Rest Ofenglut verlischt in den Krümeln
    st.run(1.5, (_, p) => { const g = (1 - p) ** 2 * (.8 + .2 * Math.sin(p * 60)); st.r.add.glow(x, b - 12, 70, [1, .30, .20], .5 * g, .4); st.r.lights.push({ x, y: b - 14, r: 300, s: .7 * g, c: [1, .34, .22] }); }, 1.8);
  },
});

export const HEXE_BILD: Chefbild = {
  look: { sprite: 'hexe', size: 3.2, scale: 1.02, shadow: 70 }, platz: id => id === 'hexe' ? [8.2, -.6] : id === 'ofen' ? [4.7, 1.2] : undefined,
  intro: INTRO_HEXE, lade: async st => { await Promise.all([lade(st), ladeDinge('herz')]); },
  aufbau(f) { antreten(f.st, 'hexe'); art = 1; { const h = f.st.hexe; if (h) { for (let i = 0; i < 4; i++) h.male(P.starr, 0, 0, 1 / 12, 1, .2, HB, 0); backeFigur('hexe', h.male(P.starr, 0, 0, 1 / 60, 1, 1, HB, 0)); } } legeDinge(f.st, 'herz'); stand.set(f, { ofen: null, dick: new Map() }); void vorbacken(f.st, f.c.troops.map(t => t.id)); },
  hit: .5, abschied: 2.7,
  schlag(f, A, ziel, hit) {
    const st = f.st; sfx.figur(hit); art = st.tempo < 4 && !st.calm ? 1 - art : 0; if (art) return huschen(st, A, ziel, hit);
    zeige(st, A, takte([{ bis: .12, p: P.beschwoert, miene: 'lauer', sq: .94 }, { bis: .41, p: P.hebt, miene: 'lauer', sq: 1.10, zittert: .7 }, { bis: .48, p: P.bricht, wisch: true, miene: 'wut' }, { bis: .62, p: P.bricht, miene: 'wut', sq: .88, zittert: 1 }, { bis: 1.0, p: P.bricht, miene: 'wut' }, { bis: 1.45, p: P.kichert, miene: 'lauer', sq: 1.03 }], hit));
    durchbrechen(st, A, ziel, hit); st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .5); bossbild(st, x, y, ROSA, 'lebkuchen', 1.45); });
  },
  schritt(f, s, A, vor) {
    const st = f.st, M = stand.get(f)!, w = s.wen ? st.actor(s.wen) : null, name = s.wen ? TROOPS[s.wen].name : '';
    if (s.was === 'mast' && w) {
      M.dick.set(s.wen!, dick(s.wert!)); zeige(st, A, [{ bis: vor * .35, p: P.schlingt, miene: 'mild' }, { bis: vor * .5, p: P.wirft, wisch: true, miene: 'mild' }, { bis: vor + .3, p: P.wirft, miene: 'lauer' }]); maesten(st, A, w, dick(s.wert!), vor); sfx.mast(vor); const b = f.hp.get(s.wen!); st.after(vor, () => { if (b && b.hp > 0) { b.max += B.hexe.leben; b.hp = Math.min(b.max, b.hp + 2 * B.hexe.leben); } });
      st.after(vor, () => f.ui.pop(w.at(w.size + .5), `+${s.wert} %`, { name: '', icon: 'getroffen', col: '#ff8fb8' }, false)); if (s.wert === Math.round(B.hexe.stark * 100)) f.ui.banner('Lebkuchen', `${name} wird stärker. Und dicker.`);
    }
    if (s.was === 'ofen') {
      const e = s.spawned![0]!, o = st.actor('e' + e.uid), key = o.key; zeige(st, A, [{ bis: .16, p: P.duckt, miene: 'lauer', sq: .94 }, { bis: .24, p: P.beschwoert, wisch: true, miene: 'wut' }, { bis: w ? 1.1 : vor + .5, p: P.beschwoert, miene: 'wut', sq: 1.08, zittert: .5 }, { bis: w ? 1.6 : vor + .8, p: P.kichert, miene: 'lauer' }]); M.ofen = o; o.mods = []; o.fest = 'ofen_0'; o.born = st.t - 1; let zu = false;
      if (w) { verschlucken(st, A, w, o); sfx.schluckt(.34); st.after(schluckS, () => { zu = true; }); sfx.ofenzu(1.08); f.ui.banner(`${name} steckt im Ofen`, 'Brich den Ofen auf, bevor es zu spät ist.'); }
      else { waechst(st, o); sfx.ofen(); st.act(A, vor, .5); st.after(vor, () => { o.voll = true; o.klopft = Infinity; zu = true; }); f.ui.banner('Der Ofen ist an', 'Sie backt für sich selbst. Brich ihn auf, bevor sie isst.'); }
      st.run(600, () => { const b = f.hp.get(key); if (zu && o.voll && !o.dead && b) ofenBild(o, b.hp / b.max); });
    }
    if (s.was === 'ofenfrei' && M.ofen) {
      const o = M.ofen; M.ofen = null; const bis = w ? M.dick.get(s.wen!) ?? 1 : 1; st.after(vor, () => { const r = rest(f, o, 'ofen_4', 2.4); geborsten(st, r, w, bis); A.benommen = st.t + B.hexe.benommen * WAIT; A.clip = null; st.flinch(A, 1.6); }); sfx.ofenauf(vor);
      f.ui.banner('Ofen aufgebrochen', w ? `${name} ist frei und bleibt stark. Die Hexe taumelt, jetzt trifft alles härter.` : 'Die Hexe taumelt, jetzt trifft alles härter.');
    }
    if (s.was === 'frisst') {
      const o = M.ofen; M.ofen = null; zeige(st, A, [{ bis: vor * .5, p: P.duckt, miene: 'lauer' }, { bis: vor + .55, p: P.schlingt, miene: 'wut', zittert: 1 }, { bis: vor + 1.0, p: P.kichert, miene: 'lauer', sq: 1.05 }]); if (w) w.al = 0; sfx.frisst(vor); if (o) { const r = rest(f, o, 'ofen_a1', 1.6); if (w) frisst(st, A, r, vor); else ausgebacken(st, A, r, vor); }
      if (w) { w.dead = st.t - 9; const b = f.hp.get(s.wen!); if (b) b.hp = 0; } st.after(vor, () => { if (s.amount) f.ui.pop(A.at(3.6), `+${s.amount}`, { name: '', icon: 'herz', col: '#ff8fb8' }, true); });
      f.ui.banner(w ? `${name} ist weg` : 'Sie hat aufgegessen', w ? 'Aufgefressen. Die Hexe hat sich damit geheilt.' : 'Die Hexe heilt sich und wird stärker.');
    }
  },
};
