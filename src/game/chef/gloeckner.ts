/** Der Glöckner im Kampf: Sein Zeichen ist die Glocke. Schlägt er zu, schwingt eine riesige, fotorealistische Bronzeglocke an der Kette aus dem Dunkel und trifft ihr Opfer.
 *  Bilder der Glocke: `tools/art/quellen/glocke.py` (25 Winkel, das Licht bleibt beim Schwingen stehen). Regeln stehen in `combat.ts` (`call`, `finish`). */
import { BILD } from '../assets.ts';
import { sfx } from '../audio.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import { clamp, w2s } from '../stage.ts';
import type { Actor, Stage } from '../stage.ts';
import type { Chefbild } from './art.ts';

const BRONZE: V3 = [1, .56, .16], PLATZ = HB.n + 3, GRAD = Math.PI / 180;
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
  st.run(hit + 1.15, q => {
    const hoch = 1050 * clamp((q - hit - .35) / .8) ** 2.2, w = winkel(q), al = weich(q / Math.min(.1, hit * .4));
    if (q < hit && !st.calm) for (let i = 5; i > 0; i--) { const v = winkel(Math.max(0, q - i * .008 * hit / .36)); if (Math.abs(v - w) > .6) haengt(st, px, py, v, z - .5, .16 * al, false); }
    const [x, y] = haengt(st, px, py - hoch, w, z, al), nah = clamp(1 - hoch / 500), boden = w2s(0, ziel.y)[1];
    st.r.shadows.push([x, boden + 6, 190, .75 * nah * al * weich((y - 100) / 400)]); st.r.lights.push({ x: x - 150, y: y + 120, r: 620, s: .75 * nah, c: BRONZE });
  });
}
/** Mitte seiner eigenen Glocke auf dem Rücken. */
const ruecken = (A: Actor): [number, number] => { const [x, y] = A.at(3); return [x + 18, y]; };

export const GLOECKNER_BILD: Chefbild = {
  look: { sprite: 'gloeckner', size: 4.4, shadow: 104 },
  lade: () => laedt ??= lade(),
  schlag(f, A, ziel, hit) {
    const st = f.st; st.jab(A, hit * .8, .5); sfx.glocke(); if (st.tempo < 4) schwingt(st, ziel, hit);
    st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .55); st.shake(20); st.halt(.07); st.stoss(.05, x, y); st.welle(x + 60, y, 1100, 30, .7); });
  },
  ruf(f, A, phase) {
    const st = f.st, p = ruecken(A); sfx.glocke(); st.shake(phase ? 16 : 8); st.mod(A, .9, (q, _, o) => { o.rot += .1 * Math.sin(q * 19) * (1 - q); o.hi = 1; });
    for (let i = 0; i < (phase ? 3 : 2); i++) st.after(.12 + i * .3, () => st.welle(p[0], p[1], 1500, 24 - 5 * i, .9)); st.licht(p[0], p[1], 900, BRONZE, 1.4, 1.1, .1);
  },
};
