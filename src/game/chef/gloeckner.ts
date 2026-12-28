/** Der Glöckner im Kampf: Sein Zeichen ist die Glocke. Schlägt er zu, schwingt eine riesige, fotorealistische Bronzeglocke an der Kette aus dem Dunkel und trifft ihr Opfer.
 *  Bilder der Glocke: `tools/art/quellen/glocke.py` (25 Winkel, das Licht bleibt beim Schwingen stehen). Regeln stehen in `combat.ts` (`call`, `finish`). */
import type { Zeichnung } from '../heldlicht.ts';
import { zerfaellt } from '../zerfall.ts';
import { BILD } from '../assets.ts';
import { sfx } from '../audio.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import { INTRO_GLOCKE } from '../intro_glocke_spiegel.ts';
import * as N from '../natur.ts';
import { FIGUR, bossbild, figur, ladeFigur, neu, ort, raeumeFigur, spiele } from '../puppenspiel.ts';
import type { Takt } from '../puppenspiel.ts';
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
  if (mitKette && i !== blatt && bild && flaeche) { blatt = i; flaeche.width = 640; flaeche.height = 580; flaeche.getContext('2d')!.drawImage(bild, i % 5 * 640, Math.floor(i / 5) * 580, 640, 580, 0, 0, 640, 580); (flaeche as Zeichnung).gemalt = true; st.r.heroPic(PLATZ, flaeche); }
  // Bildmitte liegt 170 Punkte über dem Fußpunkt, um den der Zeichner dreht
  const setze = (f: number, mx: number, my: number, rot: number, tiefe: number) => { const u = 170 * GROSS; st.r.sprites.push({ atlas: 'hero', f: String(f), x: mx - Math.sin(rot) * u, y: my + Math.cos(rot) * u, z: z + tiefe, rot, sq: 1, scale: GROSS, flip: 1, al, hi: 0, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [0, 0, 0], left: false, ghost: 0 }); };
  if (mitKette) for (let k = 0; k < 2; k++) { const d = (247 + 290 + 578 * k) * GROSS; if (y - d * c > -330 * GROSS) setze(PLATZ + 1, x - d * s, y - d * c, -w * GRAD, 0); }
  setze(PLATZ, x, y, rest, .1); return [x, y];
}
/** Die Glocke schwingt aus dem Dunkel herein, prallt ab, pendelt aus und wird hochgezogen. */
function schwingt(st: Stage, ziel: Actor, hit: number): void {
  if (!bild || !kette) return; unterwegs = st.t + hit + 1.5; (kette as Zeichnung).gemalt = true; blatt = -1; st.r.heroPic(PLATZ + 1, kette);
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
/** Seine große Glocke hängt den ganzen Kampf im Dunst hinter ihm und pendelt schwer. Jeder seiner Schläge stößt sie an, am Ende verstummt sie und bleibt hängen. */
const TURM = HB.n + 134, TURM_GROSS = .68; /** Bis dahin ist sie selbst auf dem Weg zum Opfer (`schwingt`). */ let unterwegs = 0;
function turmglocke(st: Stage, A: Actor): void {
  if (!bild || !kette) return; const c = document.createElement('canvas') as Zeichnung; c.width = 640; c.height = 580; c.gemalt = true; const g = c.getContext('2d')!; (kette as Zeichnung).gemalt = true; st.r.heroPic(TURM + 1, kette); unterwegs = 0; let da = 1, steht = -1, w = 5, v = 0, stoss = false, alt = st.t;
  const px = 1175, py = -665, lang = 860; // links über ihm, sein Kopf bleibt frei
  st.run(1e9, () => { const dt = Math.min(.05, st.t - alt); alt = st.t; da = clamp(da + (st.t < unterwegs ? -9 : 1.2) * dt); if (da <= 0) return; if (A.dead) v *= 1 - .9 * dt; else if (A.clip?.n === 'a') { if (!stoss) { stoss = true; v += st.calm ? 4 : 13; } } else stoss = false;
    // Pendel, das nie ganz einschläft, solange er lebt
    v += (-w * 2.3 - v * (A.dead ? .8 : .12) + (A.dead || Math.abs(w) > 6 ? 0 : Math.sign(v || 1) * 1.1)) * dt; w += v * dt; const W = Math.max(-16, Math.min(16, w)), i = Math.round((W + 60) / 5), s = Math.sin(W * GRAD), k = Math.cos(W * GRAD), x = px + lang * s, y = py + lang * k;
    if (i !== steht) { steht = i; g.clearRect(0, 0, 640, 580); g.drawImage(bild!, i % 5 * 640, Math.floor(i / 5) * 580, 640, 580, 0, 0, 640, 580); st.r.heroPic(TURM, c); }
    const setze = (f: number, mx: number, my: number, rot: number, z: number) => { const u = 170 * TURM_GROSS; st.r.sprites.push({ atlas: 'hero', f: String(f), x: mx - Math.sin(rot) * u, y: my + Math.cos(rot) * u, z, rot, sq: 1, scale: TURM_GROSS, flip: 1, al: da, hi: 0, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [0, 0, 0], left: false, ghost: 0 }); };
    const d = (247 + 290) * TURM_GROSS; setze(TURM + 1, x - d * s, y - d * k, -W * GRAD, 1); setze(TURM, x, y, -(W - (i * 5 - 60)) * GRAD, 2); st.r.lights.push({ x: x - 170, y: y + 90, r: 380, s: .20, c: BRONZE }); });
}
/** Mitte seiner Handglocke, sie ist Keule und Geläut. */
const handglocke = (_: Stage, A: Actor): [number, number] => ort('gloeckner', A, 'glocke', [-130, -70]);
/** Welcher Angriff zuletzt kam: 0 Kettenzug, 1 Sprungschlag. */ let art = 0;
/** Die Kette, an der er zieht: hängt aus dem Dunkel bis in seine Faust. */
function zugkette(st: Stage, A: Actor, bis: number): void {
  if (!kette) return; st.r.heroPic(PLATZ + 1, kette); st.run(bis + .22, q => { const p = ort('gloeckner', A, 'kette', [-120, -440]), los = clamp((q - bis) / .22), z = w2s(A.x, A.y)[1] - 1; for (let k = 0; k < 2; k++) st.r.sprites.push({ atlas: 'hero', f: String(PLATZ + 1), x: p[0], y: p[1] - 62 - 578 * .62 * k - 420 * los * los, z, rot: 0, sq: 1, scale: .62, flip: 1, al: clamp(q / .05) * (1 - los), hi: .3, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: BRONZE, left: false, ghost: 0 }); });
}
/** Er duckt sich, springt übers halbe Feld und schlägt die Handglocke vor dem Opfer in den Boden. Danach setzt er in einem Satz zurück. */
function springt(st: Stage, A: Actor, ziel: Actor, hit: number, T: (t: Takt[]) => Takt[]): void {
  const s = hit / .5, weg: [number, number] = [ziel.x + 2.95 - A.x, ziel.y - .25 - A.y], b = () => w2s(A.x, A.y);
  spiele(st, 'gloeckner', A, T([{ bis: .11, b: 'l1', weg: .10 }, { bis: .19, b: 'duckt', weg: .10, sq: .90, zittert: .8 }, { bis: .42, b: 'sprung', weg: .82, z: 1.7, rot: -.10, fliegt: true, sq: 1.12 }, { bis: .49, b: 'saust', weg: 1, z: .5, rot: -.06, fliegt: true }, { bis: .74, b: 'sitzt', weg: 1, zittert: 1.8, sq: .84 }, { bis: 1.02, b: 'l2', weg: 1 }, { bis: 1.10, b: 'duckt', weg: 1, sq: .92 }, { bis: 1.38, b: 'zurueck', weg: 0, z: .0, rot: .05, fliegt: true }, { bis: 1.56, b: 'duckt', sq: .86 }]), weg, .3 * s);
  st.mod(A, .28 * s, (p, _, o) => { o.z += 4 * 1.5 * p * (1 - p); }, 1.10 * s);
  st.after(.19 * s, () => { const [x, y] = b(); N.staub(st, x + 30, y + 4, { r: 330, al: .85, dur: 1.3, farbe: MOOR }); N.splitter(st, x, y - 8, y, 14, { k: .9, kraft: 1.1 }); N.druck(st, x, y, 420, .5, MOOR); st.shake(10); });
  st.after(1.38 * s, () => { const [x, y] = b(); st.shake(8); N.staub(st, x, y + 4, { r: 240, al: .7, dur: 1.1, farbe: MOOR }); });
}
/** Das Ende: Er taumelt, sinkt auf die Knie und stützt sich auf seine Handglocke. Die Augen gehen aus, ein letzter Schlag, dann verglüht er. */
function stirbt(st: Stage, A: Actor): void {
  spiele(st, 'gloeckner', A, [{ bis: .20, b: 'treff1', zittert: 2 }, { bis: .55, b: 'treff2', sq: .94 }, { bis: 1.35, b: 'kniet', zittert: .5, sq: .86 }, { bis: 9, b: 'sackt' }], [0, 0]);
  st.after(.55, () => { const [x, y] = A.at(0); st.shake(14); N.staub(st, x, y + 4, { r: 330, al: .8, dur: 1.5, farbe: MOOR }); N.druck(st, x, y, 420, .6, MOOR); });
  st.after(1.35, () => { const p = handglocke(st, A), [x, y] = A.at(0); sfx.glocke(); st.welle(p[0], p[1], 1500, 22, 1.1); st.licht(p[0], p[1], 900, BRONZE, 1.3, .9); N.staub(st, p[0], y + 6, { r: 260, al: .6, dur: 1.4, farbe: MOOR }); N.funken(st, p[0], p[1], 14, { pal: GUSS, boden: y, leben: [.3, .9] }); });
  // Mit dem letzten Klang verglüht er von den Füßen herauf wie Papier, die Asche steigt in den Himmel
  zerfaellt(st, A, { stoff: 'glut', pal: [[1, .92, .62], [1, .50, .12], [.42, .10, .02]], ab: 1.65, dur: 2.3, wind: [46, -170], rauch: [.20, .19, .17], hell: 1.7, eigen: .4 });
}

export const GLOECKNER_BILD: Chefbild = {
  look: { sprite: 'gloeckner', size: 4.4, shadow: 104 }, intro: INTRO_GLOCKE,
  raeume: () => raeumeFigur('gloeckner'),
  lade: async () => { await Promise.all([laedt ??= lade(), ladeFigur('gloeckner')]); },
  hit: .5, abschied: 4.7,
  schlag(f, A, ziel, hit) {
    const st = f.st, voll = st.tempo < 4, s = hit / .5, T = (t: Takt[]) => t.map(x => ({ ...x, bis: x.bis * s })); sfx.glocke(); art = voll && !st.calm ? 1 - art : 0;
    if (art) springt(st, A, ziel, hit, T);
    else { // Er greift in die Kette über sich und reißt sie herunter, die große Glocke kommt
      spiele(st, 'gloeckner', A, T([{ bis: .20, b: 'greift', sq: 1.06 }, { bis: .27, b: 'reisst' }, { bis: .62, b: 'zerrt', zittert: 1.3, sq: .92 }, { bis: 1.04, b: 'l2' }]), [0, 0], .32 * s);
      st.after(.06 * s, () => { const p = A.at(4.2); if (voll) zugkette(st, A, .21 * s); N.funken(st, p[0] + 40, p[1] - 60, 10, { pal: GUSS, boden: A.at(0)[1], leben: [.2, .6] }); });
      st.after(.27 * s, () => { const p = A.at(0); st.shake(9); N.staub(st, p[0], p[1] + 4, { r: 240, al: .7, dur: 1.1, farbe: MOOR }); N.splitter(st, p[0], p[1] - 10, p[1], 8, { k: .7 }); });
      if (voll) st.after(.10 * s, () => schwingt(st, ziel, hit - .10 * s));
    }
    st.after(hit, () => {
      const [x, y] = ziel.at(ziel.size * .5), b = ziel.at(0)[1]; bossbild(st, x, art ? b - 30 : y, BRONZE, 'glocke', art ? 1.57 : 2.9); st.shake(20); st.stoss(.05, x, y); st.welle(x + (art ? 0 : 60), y, 1100, 30, .7);
      N.einschlag(st, x + 40, y, b, { kraft: voll ? 1.35 : .7, pal: GUSS, staub: MOOR }); if (!voll) return;
      // Bronze auf Stein: Funkenregen vom Schlagring, Staubwand rollt übers Feld
      N.funken(st, x + 46, y + 40, 46, { pal: GUSS, boden: b, winkel: [-2.9, -.5], tempo: [300, 1700], leben: [.4, 1.3] }); N.rauch(st, x - 30, b - 60, { r: 130, weit: 230, n: 5, steig: 30, al: .8, dur: 2.3, farbe: MOOR, zieht: -60 }); N.staub(st, x + 260, b + 40, { r: 420, al: .6, dur: 1.9, farbe: MOOR, delay: .06 }); st.licht(x + 60, y - 30, 1000, BRONZE, 1.1, 1.3, .1);
    });
  },
  ruf(f, A, phase) {
    const st = f.st, p = handglocke(st, A), b = A.at(0)[1], n = phase ? 3 : 2; sfx.glocke(); { const T: Takt[] = [{ bis: .12, b: 'laeutetA', sq: 1.05 }]; for (let i = 0; i < n; i++) T.push({ bis: .16 + i * .37, b: i ? 'laeutetA' : 'laeutetA' }, { bis: .22 + i * .37, b: 'laeutetB' }, { bis: .36 + i * .37, b: 'laeutetB', zittert: 1.6 }); T.push({ bis: phase ? 1.55 : 1.0, b: phase ? 'wacht' : 'laeutetB', zittert: phase ? 2 : 0 }); spiele(st, 'gloeckner', A, T, [0, 0], .35); } st.shake(phase ? 16 : 8); st.mod(A, .9, (_, __, o) => { o.hi = 1; });
    // Jeder Schlag ist zu sehen: Die Luft zittert, der Moorboden springt, aus den Bäumen rieselt es
    for (let i = 0; i < n; i++) st.after(.16 + i * .37, () => { const k = 1 - .25 * i, p = handglocke(st, A); st.welle(p[0], p[1], 1700, 30 * k, .95); st.world.druck(p[0], b, 1.8 * k, st.t); N.staub(st, p[0] - 30, b + 6, { r: 330 * k, al: .75, dur: 1.5, farbe: MOOR }); st.licht(p[0], p[1] + 60, 1050, BRONZE, 1.5 * k, .55); });
    if (st.tempo < 4) for (let i = 0; i < 5; i++) { const x = 620 + 300 * i + 90 * Math.random(); N.rauch(st, x, 60, { r: 120, weit: 70, n: 3, steig: -110, al: .2, dur: 2.1, farbe: DUNST, delay: .15 + .07 * Math.abs(3 - i), sanft: true }); }
    // Licht fällt aus der Glocke auf ihn und den Boden
    st.run(1.5, (_, q) => { const k = Math.sin(Math.PI * Math.min(1, q * 1.4 + .1)) * (1 - q); const p = handglocke(st, A); if (k > .02) N.kegel(st, p[0] + 6, p[1] - 90, p[0] - 40, b + 30, 150, BRONZE, .8 * k, .5); });
    N.funken(st, p[0] - 40, p[1], 26, { pal: GUSS, boden: b, winkel: [-2.8, -.3], leben: [.3, 1.1], delay: .12 }); N.glut(st, p[0], p[1] + 20, 16, { pal: GUSS, weit: 100, dur: 2.4 });
    if (phase) { glueht.add(A); FIGUR.gloeckner.wild = 1; FIGUR.gloeckner.seit = st.t + .9; st.after(1.15, () => { const q = A.at(0); st.shake(18); N.einschlag(st, q[0] - 40, q[1] - 60, q[1], { kraft: 1.05, pal: GUSS, staub: MOOR }); }); }
  },
  aufbau(f) {
    const st = f.st, A = [...st.actors.values()].find(a => a.sprite === 'gloeckner'); if (!A) return; neu('gloeckner'); turmglocke(st, A); A.geht = 3; A.zeichner = figur('gloeckner', stirbt); let naechst = 0, funke = 0;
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
