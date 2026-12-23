/** Der Glöckner im Kampf: Sein Zeichen ist die Glocke. Schlägt er zu, schwingt eine riesige, fotorealistische Bronzeglocke an der Kette aus dem Dunkel und trifft ihr Opfer.
 *  Bilder der Glocke: `tools/art/quellen/glocke.py` (25 Winkel, das Licht bleibt beim Schwingen stehen). Regeln stehen in `combat.ts` (`call`, `finish`). */
import { BILD } from '../assets.ts';
import { sfx } from '../audio.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import { INTRO_GLOCKE } from '../intro_glocke_spiegel.ts';
import * as N from '../natur.ts';
import { FIGUR, figur, ladeFigur, raeumeFigur, ort } from '../puppenspiel.ts';
import { clamp, w2s } from '../stage.ts';
import type { Actor, Pal, Stage } from '../stage.ts';
import type { Chefbild } from './art.ts';

const BRONZE: V3 = [1, .56, .16], GUSS: Pal = [[1, .94, .72], BRONZE, [.62, .20, .02]], MOOR: V3 = [.40, .38, .33], DUNST: V3 = [.50, .47, .42], PLATZ = HB.n + 35, GRAD = Math.PI / 180;
/** Pendellänge und Größe der Glocke in Bildpunkten, Winkel beim Loslassen und beim Aufprall. */
const LANG = 1240, GROSS = 1.12, LOS = 56, AUF = 7;
const weich = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };
let bild: HTMLImageElement | null = null, laedt: Promise<void> | undefined, blatt = -1; const flaeche = typeof document === 'undefined' ? null : document.createElement('canvas');
const hole = async (n: string) => { const i = new Image(); i.src = BILD[n]!; await i.decode(); return i; };
let kette: HTMLCanvasElement | null = null;
async function lade(): Promise<void> {
  const [g, k] = await Promise.all([hole('p_glocke'), hole('p_kette')]); bild = g; kette = document.createElement('canvas'); kette.width = 640; kette.height = 580; kette.getContext('2d')!.drawImage(k, 320 - 47, 0, 94, 580);
}
/** Glocke an der Kette. (px, py) Aufhängung über dem Bild, w Winkel in Grad, positiv nach rechts. */
function haengt(st: Stage, px: number, py: number, w: number, z: number, al: number, mitKette = true): [number, number] {
  const s = Math.sin(w * GRAD), c = Math.cos(w * GRAD), x = px + LANG * s, y = py + LANG * c, i = Math.round(clamp((w + 60) / 5, 0, 24)), rest = -(w - (i * 5 - 60)) * GRAD;
  if (mitKette && i !== blatt && bild && flaeche) { blatt = i; flaeche.width = 640; flaeche.height = 580; flaeche.getContext('2d')!.drawImage(bild, i % 5 * 640, Math.floor(i / 5) * 580, 640, 580, 0, 0, 640, 580); st.r.heroPic(PLATZ, flaeche); }
  // Bildmitte liegt 170 Punkte über dem Fußpunkt, um den der Zeichner dreht
  const setze = (f: number, mx: number, my: number, rot: number, tiefe: number) => { const u = 170 * GROSS; st.r.sprites.push({ atlas: 'hero', f: String(f), x: mx - Math.sin(rot) * u, y: my + Math.cos(rot) * u, z: z + tiefe, rot, sq: 1, scale: GROSS, flip: 1, al, hi: 0, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [0, 0, 0], left: false, ghost: 0 }); };
  if (mitKette) for (let k = 0; k < 2; k++) { const d = (247 + 290 + 578 * k) * GROSS; if (y - d * c > -330 * GROSS) setze(PLATZ + 1, x - d * s, y - d * c, -w * GRAD, 0); }
  setze(PLATZ, x, y, rest, .1); return [x, y];
}
/** Die Glocke schwingt aus dem Dunkel herein, prallt ab, pendelt aus und wird hochgezogen. */
function schwingt(st: Stage, ziel: Actor, hit: number): void {
  if (!bild || !kette) return; blatt = -1; st.r.heroPic(PLATZ + 1, kette);
  const [tx, ty] = ziel.at(ziel.size * .55), z = w2s(ziel.x, ziel.y)[1] + 2, px = tx + 168 - LANG * Math.sin(AUF * GRAD), py = ty - 66 - LANG * Math.cos(AUF * GRAD);
  const winkel = (q: number) => q < hit ? AUF + (LOS - AUF) * Math.cos(clamp(q / hit) ** 1.25 * Math.PI / 2) : AUF + 21 * Math.sin((q - hit) * 3.3) * Math.exp(-(q - hit) * .9);
  // Beim Loslassen rieselt Rost und Staub von der Kette
  N.rauch(st, tx + 1010, 40, { r: 120, weit: 120, steig: -90, al: .5, dur: 1.4, farbe: DUNST, zieht: -120 }); N.splitter(st, tx + 960, 30, ty + 260, 6, { stoff: 'blech', r: [4, 11], kraft: .5, winkel: [.6, 2.6] });
  st.run(hit + 1.0, q => {
    const hoch = 1150 * clamp((q - hit - .22) / .75) ** 2, w = winkel(q), al = weich(q / Math.min(.1, hit * .4));
    if (q < hit && !st.calm) for (let i = 5; i > 0; i--) { const v = winkel(Math.max(0, q - i * .008 * hit / .36)); if (Math.abs(v - w) > .6) haengt(st, px, py, v, z - .5, .16 * al, false); }
    const [x, y] = haengt(st, px, py - hoch, w, z, al), nah = clamp(1 - hoch / 500), boden = w2s(0, ziel.y)[1];
    st.r.shadows.push([x, boden + 6, 190, .75 * nah * al * weich((y - 100) / 400)]); st.r.lights.push({ x: x - 150, y: y + 120, r: 620, s: .75 * nah, c: BRONZE });
  });
}
/** Mitte seiner Handglocke, sie ist Keule und Geläut. */
const handglocke = (st: Stage, A: Actor): [number, number] => ort(st, 'gloeckner', A, 'haL', [134, 1110]);

export const GLOECKNER_BILD: Chefbild = {
  look: { sprite: 'gloeckner', size: 4.4, shadow: 104 }, intro: INTRO_GLOCKE,
  raeume: () => raeumeFigur('gloeckner'),
  lade: async () => { await Promise.all([laedt ??= lade(), ladeFigur('gloeckner')]); },
  schlag(f, A, ziel, hit) {
    const st = f.st; st.jab(A, hit * .8, .5); sfx.glocke(); if (st.tempo < 4) schwingt(st, ziel, hit);
    st.after(hit, () => {
      const [x, y] = ziel.at(ziel.size * .5), b = ziel.at(0)[1], voll = st.tempo < 4; st.shake(20); st.halt(.07); st.stoss(.05, x, y); st.welle(x + 60, y, 1100, 30, .7);
      N.einschlag(st, x + 40, y, b, { kraft: voll ? 1.35 : .7, pal: GUSS, staub: MOOR }); if (!voll) return;
      // Bronze auf Stein: Funkenregen vom Schlagring, Staubwand rollt übers Feld
      N.funken(st, x + 46, y + 40, 46, { pal: GUSS, boden: b, winkel: [-2.9, -.5], tempo: [300, 1700], leben: [.4, 1.3] }); N.rauch(st, x - 30, b - 60, { r: 130, weit: 230, n: 5, steig: 30, al: .8, dur: 2.3, farbe: MOOR, zieht: -60 }); N.staub(st, x + 260, b + 40, { r: 420, al: .6, dur: 1.9, farbe: MOOR, delay: .06 }); st.licht(x + 60, y - 30, 1000, BRONZE, 1.1, 1.3, .1);
    });
  },
  ruf(f, A, phase) {
    const st = f.st, p = handglocke(st, A), b = A.at(0)[1], n = phase ? 3 : 2; sfx.glocke(); FIGUR.gloeckner.ruf = { t0: st.t, dauer: phase ? 1.7 : 1.35 }; st.shake(phase ? 16 : 8); st.mod(A, .9, (_, __, o) => { o.hi = 1; });
    // Jeder Schlag ist zu sehen: Die Luft zittert, der Moorboden springt, aus den Bäumen rieselt es
    for (let i = 0; i < n; i++) st.after(.16 + i * .37, () => { const k = 1 - .25 * i, p = handglocke(st, A); st.welle(p[0], p[1], 1700, 30 * k, .95); st.world.druck(p[0], b, 1.8 * k, st.t); N.staub(st, p[0] - 30, b + 6, { r: 330 * k, al: .75, dur: 1.5, farbe: MOOR }); st.licht(p[0], p[1] + 60, 1050, BRONZE, 1.5 * k, .55); });
    if (st.tempo < 4) for (let i = 0; i < 5; i++) { const x = 620 + 300 * i + 90 * Math.random(); N.rauch(st, x, 60, { r: 120, weit: 70, n: 3, steig: -110, al: .2, dur: 2.1, farbe: DUNST, delay: .15 + .07 * Math.abs(3 - i), sanft: true }); }
    // Licht fällt aus der Glocke auf ihn und den Boden
    st.run(1.5, (_, q) => { const k = Math.sin(Math.PI * Math.min(1, q * 1.4 + .1)) * (1 - q); const p = handglocke(st, A); if (k > .02) N.kegel(st, p[0] + 6, p[1] - 90, p[0] - 40, b + 30, 150, BRONZE, .8 * k, .5); });
    N.funken(st, p[0] - 40, p[1], 26, { pal: GUSS, boden: b, winkel: [-2.8, -.3], leben: [.3, 1.1], delay: .12 }); N.glut(st, p[0], p[1] + 20, 16, { pal: GUSS, weit: 100, dur: 2.4 });
    if (phase) { glueht.add(A); FIGUR.gloeckner.wild = 1; FIGUR.gloeckner.seit = st.t + .9; st.after(1.15, () => { const q = A.at(0); st.shake(18); N.einschlag(st, q[0] - 40, q[1] - 60, q[1], { kraft: 1.05, pal: GUSS, staub: MOOR }); }); }
  },
  aufbau(f) {
    const st = f.st, A = [...st.actors.values()].find(a => a.sprite === 'gloeckner'); if (!A) return; const F = FIGUR.gloeckner; F.ruf = null; F.wild = 0; F.seit = -9; F.blatt = ''; A.zeichner = figur('gloeckner'); let naechst = 0, funke = 0;
    // Solange er lebt, liegt Moordunst um ihn. Kämpft er selbst, glüht seine Glocke von innen.
    st.run(1e9, () => {
      if (A.dead) return; const heiss = glueht.has(A), [x, y] = handglocke(st, A), b = A.at(0)[1], t = st.t;
      if (t > naechst) { naechst = t + 1.5; N.rauch(st, x - 60 + 160 * (Math.random() - .5), b - 30, { r: 165, weit: 170, n: 3, steig: 9, al: .17, dur: 4.2, farbe: DUNST, zieht: -16, sanft: true }); }
      const puls = st.calm ? 1 : .9 + .1 * Math.sin(t * 2.3); st.r.lights.push({ x: x - 60, y: y + 90, r: heiss ? 520 : 380, s: (heiss ? .62 : .30) * puls, c: BRONZE });
      if (heiss && t > funke) { funke = t + .4; N.glut(st, x, y - 20, 3, { pal: GUSS, weit: 80, dur: 2 }); N.rauch(st, x, y - 110, { r: 46, weit: 16, n: 1, steig: 70, al: .4, dur: 2, farbe: DUNST, sanft: true }); }
    });
  },
};
/** Bei wem die Glocke schon glüht (zweite Phase). */
const glueht = new WeakSet<Actor>();
