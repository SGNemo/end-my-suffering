/** Gegner und Truppen: wie schwer jeder ist, wie er angreift, zuckt und stirbt. Kennt keine Spielregeln.
 *  Je Figur ein Eintrag in `WESEN`. Wer keinen hat, bewegt sich wie bisher. */
import type { V3 } from './gl.ts';
import { druck, funken, glut, rauch, splitter, spritzer, staub } from './natur.ts';
import { TEAL, w2s, type Actor, type Pose, type Stage } from './stage.ts';

const klemm = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), weich = (t: number): number => t * t * (3 - 2 * t);
type Gang = 'wucht' | 'satz' | 'taumel';
export interface Wesen {
  gang: Gang;
  /** Sekunden bis zum Einschlag seines eigenen Angriffs bei Tempo 1. Höchstens .5, so lange reserviert `pace.ts` für einen Angriff. */ hit: number;
  /** 0 federleicht, 1 kaum zu bewegen. */ schwer: number;
  /** Sekunden, die der Tote liegen bleibt, bevor er vergeht. */ liegt: number;
  /** Was wegfliegt, wenn er getroffen wird. (x, y) Mitte, `dir` weg vom Angreifer, k Stärke. */ ab(st: Stage, x: number, y: number, boden: number, dir: number, k: number): void;
  /** Sein Schlag trifft. (x, y) Mitte des Opfers. */ trifft(st: Stage, x: number, y: number, boden: number, dir: number, trocken: boolean): void;
  /** Er schlägt am Boden auf, `fall` Sekunden nach dem Tod. */ stirbt(st: Stage, x: number, boden: number, fall: number): void;
  /** Abstand der Atemzüge in Sekunden und Ort des Mauls: vor der Figur, über dem Boden (Bildpunkte). */ atem?: [number, number, number];
}
const WARM: V3 = [1, .60, .30], KALT: V3 = [.50, .66, 1], STROH: V3 = [.86, .70, .42], SAND: V3 = [.78, .68, .58], FELL: readonly [V3, V3] = [[.06, .06, .07], [.34, .33, .34]], HALM: readonly [V3, V3] = [[.05, .08, .03], [.26, .34, .16]];
/** Licht, das langsam verglimmt, damit Staub und Bruchstücke so lange zu sehen sind, wie sie fliegen. Eins je Effekt. */
const schein = (st: Stage, x: number, y: number, r: number, c: V3, s: number, dur: number, delay = 0): void => st.run(dur, (q, p) => { const k = s * Math.min(1, q * 30) * (.45 * Math.exp(-q * 9) + .55 * (1 - p) ** 1.3) * (st.calm ? .6 : 1); st.r.lights.push({ x, y, r, s: k, c }); st.r.add.glow(x, y, r * .3, c, .16 * k); }, delay);
/** Figuren ohne Blut: ein Biss reißt nur ihren Stoff heraus. */ export const TROCKEN = new Set(['scheuche', 'kerze', 'ritter', 'lebmann', 'gummi', 'nussknacker', 'apfel', 'irrlichtG', 'irrlicht', 'ofen', 'spiegel', 'licht']);
/** Tritt oder Landung: Staubkranz, bei Schweren mit Erdbrocken und Beben. */
const tritt = (st: Stage, x: number, y: number, k: number, delay: number): void => { st.after(delay, () => { staub(st, x, y, { r: 210, k, al: .8, dur: 1, farbe: SAND }); if (k > .45) schein(st, x, y - 30, 300 * k + 80, [.72, .74, .86], .7 * k, .6); if (k > .6) splitter(st, x, y - 4, y, 5, { k, stoff: 'stein', kraft: .5, r: [4, 11], liegt: .5 }); }); };
const wolf: Omit<Wesen, 'hit' | 'schwer'> = { gang: 'satz', liegt: .7, atem: [2.6, 46, 58],
  ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 7 * k, { stoff: 'fetzen', farbe: FELL, r: [4, 10], kraft: .7, winkel: dir > 0 ? [-1.3, .1] : [-3.2, -1.8], liegt: .6 }); },
  trifft: (st, x, y, b, dir, trocken) => { if (!trocken) spritzer(st, x, y, { r: 170, dir, boden: b }); splitter(st, x, y, b, 5, { stoff: 'fetzen', r: [4, 10], kraft: .7, liegt: .5 }); staub(st, x - dir * 50, b, { r: 190, al: .8, dur: 1, farbe: SAND }); schein(st, x, y, 529, [1, .46, .28], 1.71, 0.8); st.shake(6); },
  stirbt: (st, x, b, f) => { st.after(f * .8, () => { staub(st, x, b, { r: 210, al: .8, farbe: SAND }); splitter(st, x, b - 20, b, 6, { stoff: 'fetzen', farbe: FELL, r: [4, 10], kraft: .5 }); schein(st, x, b - 50, 436, KALT, 1.08, 1.05); }); } };
export const WESEN: Record<string, Wesen> = {
  riese: { gang: 'wucht', hit: .48, schwer: 1, liegt: .75, atem: [3.4, 34, 205],
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y - 30, b, 4 * k, { stoff: 'fetzen', farbe: [[.09, .05, .03], [.42, .28, .17]], r: [6, 15], kraft: .7 }); staub(st, x + dir * 20, b, { r: 210 * k, al: .75, dur: 1, farbe: SAND }); },
    trifft: (st, x, y, b, dir) => { druck(st, x + dir * 10, b, 640, 1, SAND); splitter(st, x, b - 10, b, 24, { stoff: 'stein', kraft: 1.05, r: [4, 15] }); splitter(st, x, y, b, 7, { stoff: 'holz', kraft: .8, r: [5, 12] }); rauch(st, x, b - 30, { r: 110, weit: 170, n: 4, al: .36, farbe: SAND, steig: 50, dur: 1.3 }); schein(st, x, y + 20, 736, WARM, 2.33, 1.05); st.stoss(.035, x, y); st.halt(.05); st.shake(16); },
    stirbt: (st, x, b, f) => { st.after(f, () => { druck(st, x, b, 620, .8, SAND); rauch(st, x, b - 20, { r: 120, weit: 170, n: 4, al: .5, farbe: SAND, steig: 34, dur: 1.5 }); splitter(st, x, b - 8, b, 16, { stoff: 'stein', kraft: .6, r: [5, 15] }); splitter(st, x - 70, b - 40, b, 6, { stoff: 'holz', kraft: .7, r: [5, 13] }); schein(st, x, b - 70, 713, WARM, 1.71, 1.47); st.shake(13); }); } },
  scheuche: { gang: 'taumel', hit: .40, schwer: .25, liegt: .5,
    ab: (st, x, y, b, dir, k) => { splitter(st, x, y, b, 30 * k, { stoff: 'stroh', r: [5, 12], kraft: .95, winkel: dir > 0 ? [-1.9, .2] : [-3.3, -1.2], liegt: 1.6 }); staub(st, x, b, { r: 120, farbe: STROH, al: .45, dur: .9 }); rauch(st, x + dir * 20, y, { r: 62, weit: 70, al: .28, farbe: STROH, steig: 12, zieht: dir * 70, dur: .9 }); },
    trifft: (st, x, y, b) => { splitter(st, x, y, b, 24, { stoff: 'stroh', r: [5, 12], kraft: .9, liegt: 1.4 }); splitter(st, x, y, b, 4, { stoff: 'holz', r: [4, 9], kraft: .7 }); rauch(st, x, y, { r: 62, weit: 70, al: .28, farbe: STROH, steig: 20, dur: .9 }); schein(st, x, y, 552, WARM, 1.71, 0.84); st.shake(6); },
    stirbt: (st, x, b, f) => { splitter(st, x, b - 85, b, 70, { stoff: 'stroh', r: [6, 14], kraft: 1.2, winkel: [-3, -.14], liegt: 2.2 }); splitter(st, x, b - 90, b, 8, { stoff: 'fetzen', r: [7, 17], kraft: .7, liegt: 1.4 }); rauch(st, x, b - 80, { r: 78, weit: 120, n: 5, al: .26, farbe: STROH, steig: 26, dur: 1.1 }); schein(st, x, b - 80, 575, WARM, 1.55, 1.26); st.after(f, () => { splitter(st, x, b - 14, b, 7, { stoff: 'holz', r: [5, 12], kraft: .5, liegt: 1.4 }); staub(st, x, b, { r: 170, farbe: STROH, al: .6 }); st.shake(5); }); } },
  wolf: { ...wolf, hit: .26, schwer: .45 },
  wolfG: { ...wolf, hit: .28, schwer: .5 },
};

/** So kommt eine Figur zurück: `n` Sätze in `weg` Sekunden, `hoch` hoch. */
interface Heimweg { n: number; weg: number; hoch: number; /** dreht sich um und läuft heim, sonst springt sie rückwärts und behält den Gegner im Blick */ um?: boolean; /** Neigung im Flug */ kipp: number; /** dieser Satz ist ein Überschlag */ salto?: number; /** Bilder: ducken, hoch, fallen, landen */ bild: [string, string, string, string]; /** Staub beim Landen */ staub: number; beben: number; }
const HEIM: Record<Gang, Heimweg> = {
  wucht: { n: 2, weg: 1.15, hoch: 1.55, kipp: .16, bild: ['a5', 'a0', 'a2', 'a6'], staub: .85, beben: 7 },
  satz: { n: 3, weg: .80, hoch: .62, um: true, kipp: .30, bild: ['a1', 'a3', 'a4', 'a2'], staub: .42, beben: 0 },
  taumel: { n: 3, weg: 1.05, hoch: .95, kipp: .30, salto: 1, bild: ['a4', 'a0', 'a3', 'a4'], staub: .36, beben: 0 },
};
/** Ein Satz: ducken, abstoßen, fliegen, abfedern. In der Luft kommt er voran, am Boden steht er. */
const DUCK = .20, LAND = .82;
/** Haltung auf dem Heimweg. s 0..1 über alle Sätze. Gibt zurück, wie weit der Weg geschafft ist. */
function satz(h: Heimweg, a: Actor, s: number, d: number, o: Pose): number {
  const z = Math.min(h.n - 1e-6, s * h.n), i = Math.floor(z), u = z - i, f = klemm((u - DUCK) / (LAND - DUCK)), k = i === h.n - 1 ? .8 : 1, um = h.um ? -1 : 1;
  if (u < DUCK) { o.bild = h.bild[0]; o.sq -= .15 * Math.sin(Math.PI * .5 * u / DUCK) * (i ? .8 : 1); o.rot += d * um * .07 * u / DUCK; }
  else if (u < LAND) {
    o.bild = h.bild[f < .5 ? 1 : 2]; o.z += h.hoch * k * 4 * f * (1 - f); o.sq += .10 * Math.cos(Math.PI * f) ** 2 * (f < .5 ? 1 : .5);
    if (h.salto === i) { const w = -d * 2 * Math.PI * weich(f), c = a.size * .5; o.rot += w; o.x -= c * .84 * Math.sin(w); o.z += c * (1 - Math.cos(w)); } // um die Mitte, nicht um die Füße
    else o.rot += d * (h.um ? 1 : -1) * h.kipp * Math.cos(Math.PI * f);
  } else { const n = (u - LAND) / (1 - LAND); o.bild = h.bild[3]; o.sq -= .17 * k * (1 - n) * Math.cos(n * 4); o.rot += d * um * .05 * (1 - n); }
  o.dreh = h.um && s < .97 ? -1 : 1; o.hi = .45 * Math.min(1, (1 - s) * 6); o.mit = .75 * Math.min(1, (1 - s) * 5); return (i + f) / h.n;
}
/** Staub und Beben zu den Sätzen, ab `t0` Sekunden. */
function spuren(st: Stage, h: Heimweg, weg: number, t0: number, ort: (p: number) => [number, number]): void {
  for (let i = 0; i < h.n; i++) { const L = weg / h.n, A = ort(i / h.n), B = ort((i + 1) / h.n); tritt(st, A[0], A[1], h.staub * .6, t0 + L * (i + DUCK)); tritt(st, B[0], B[1], h.staub, t0 + L * (i + LAND)); if (h.beben) st.shake(h.beben, t0 + L * (i + LAND)); }
}

/** Anlauf, Einschlag, Rückweg. `hit` ist der Einschlag, `zurueck` wird nach dem Nachschwingen gerechnet. */
export function anlauf(st: Stage, a: Actor, ziel: Actor, hit: number, sp: number): boolean {
  const w = WESEN[a.sprite]; if (!w) return false;
  const tx = ziel.x + (ziel.left ? 1 : -1) * (.9 + ziel.size * .28) - a.x, ty = ziel.y - a.y - .05, d = a.left ? 1 : -1, von = w2s(a.x, a.y), an = w2s(a.x + tx, a.y + ty), weg_ = (p: number): [number, number] => [an[0] + (von[0] - an[0]) * p, an[1] + (von[1] - an[1]) * p];
  const h = HEIM[w.gang], weg = h.weg / sp;
  if (w.gang === 'wucht') {
    // In die Knie, ein schwerer Satz, Landung mit dem ganzen Gewicht, dann mit zwei Sprüngen rückwärts heim.
    const halt = .22 / sp; st.act(a, hit, .3 / sp, halt); tritt(st, von[0], von[1], .75, hit * .34); spuren(st, h, weg, hit + halt, weg_);
    st.mod(a, hit + halt + weg, (_, q, o) => {
      if (q < hit) { const k = klemm(q / (hit * .34)), u = klemm((q - hit * .34) / (hit * .66)), p = u ** 1.15; o.x += tx * p - d * .55 * weich(k) * (1 - u); o.y += ty * p; o.z += 2.1 * 4 * u * (1 - u); o.sq += -.13 * weich(k) * (1 - klemm(u * 5)) + .05 * Math.sin(Math.PI * u); o.rot += d * (-.13 * weich(k) * (1 - u) + .12 * u * u); o.hi = .5; o.mit = .75; return; }
      const n = q - hit, p = n > halt ? satz(h, a, (n - halt) / weg, d, o) : 0; o.x += tx * (1 - p); o.y += ty * (1 - p); if (n < halt) { o.sq += -.17 * Math.exp(-n * 11) * Math.cos(n * 24); o.rot += d * .12 * Math.exp(-n * 6); }
    });
    return true;
  }
  if (w.gang === 'satz') {
    // Flacher Sprung, Biss, drei gestreckte Sätze zurück mit dem Kopf voran.
    const halt = .10 / sp; st.act(a, hit, .3 / sp, halt); tritt(st, von[0], von[1], .5, hit * .2); spuren(st, h, weg, hit + halt, weg_); st.after(hit * .2, () => splitter(st, von[0], von[1] - 4, von[1], 5, { stoff: 'fetzen', farbe: HALM, r: [3, 7], kraft: .45, winkel: d > 0 ? [-2.9, -1.9] : [-1.2, -.2], liegt: .4 }));
    st.mod(a, hit + halt + weg, (_, q, o) => {
      if (q < hit) { const u = klemm((q / hit - .22) / .78), k = klemm(q / hit / .22); o.x += tx * u ** 1.2 - d * .4 * weich(k) * (1 - u); o.y += ty * u; o.z += .85 * 4 * u * (1 - u); o.sq -= .12 * weich(k) * (1 - klemm(u * 4)); o.rot += d * .24 * Math.cos(Math.PI * u) * weich(k); o.hi = .5; o.mit = .75; return; }
      const n = q - hit, p = n > halt ? satz(h, a, (n - halt) / weg, d, o) : 0; o.x += tx * (1 - p); o.y += ty * (1 - p);
      if (n < halt) o.rot += d * .16 * Math.sin(n * 70); // reißt am Opfer
    });
    return true;
  }
  // Lose Glieder: holt weit aus, kippt über den Schlag hinaus und hüpft rückwärts heim, in der Mitte mit Überschlag.
  const halt = .14 / sp; st.act(a, hit, .3 / sp, halt); for (const u of [.25, .6, .9]) st.after(hit * u, () => { const [x, y] = weg_(1 - weich(u)); splitter(st, x, y - 70, y, 4, { stoff: 'stroh', r: [3, 6], kraft: .35, liegt: .9 }); }); spuren(st, h, weg, hit + halt, weg_); st.after(hit + halt + weg * .5, () => { const [x, y] = weg_(.5); splitter(st, x, y - 130, y, 9, { stoff: 'stroh', r: [4, 9], kraft: .5, liegt: 1 }); });
  st.mod(a, hit + halt + weg, (_, q, o) => {
    if (q < hit) { const u = q / hit; o.x += tx * weich(u) ** 1.2; o.y += ty * weich(u); o.z += .75 * Math.abs(Math.sin(2 * Math.PI * u ** .9)); o.rot += d * (-.42 * Math.sin(Math.PI * klemm(u / .8)) + .30 * klemm((u - .7) / .3)); o.hi = .5; o.mit = .75; return; }
    const n = q - hit, p = n > halt ? satz(h, a, (n - halt) / weg, d, o) : 0; o.x += tx * (1 - p); o.y += ty * (1 - p); if (n < halt) o.rot += d * .30 * Math.exp(-n * 5) * Math.cos(n * 19);
  });
  return true;
}
/** Rückstoß nach Gewicht: Schwere erzittern, Leichte pendeln. false, wenn die Figur keinen eigenen Eintrag hat. */
export function zucken(st: Stage, a: Actor, k: number): boolean {
  const w = WESEN[a.sprite]; if (!w) return false; const d = a.left ? -1 : 1, L = 1 - w.schwer, dur = .5 + .6 * L;
  if (k >= .5) { const [x, y] = a.at(a.size * .5); w.ab(st, x, y, a.at(0)[1], d, Math.min(1.4, .45 + .5 * k)); }
  st.mod(a, dur, (p, q, o) => { const aus = 1 - p; o.x += d * (.34 + .62 * L) * k * Math.exp(-q * 5.5) * Math.min(1, q * 40); o.rot += d * (.10 + .26 * L) * k * Math.exp(-q * (9 - 5 * L)) * Math.cos(q * (30 - 14 * L)) * aus; o.sq -= .08 * k * w.schwer * Math.exp(-q * 12) * Math.cos(q * 34); if (q < .05 && !st.calm) o.wh = .38; });
  return true;
}
/** Der eigene Angriff trifft. false, wenn die Figur keinen Eintrag hat. */
export function trifft(st: Stage, a: Actor, ziel: Actor, block = false): boolean {
  const w = WESEN[a.sprite]; if (!w) return false; const [x, y] = ziel.at(ziel.size * .5), b = ziel.at(0)[1], dir = a.left ? 1 : -1; w.trifft(st, x, y, b, dir, TROCKEN.has(ziel.sprite));
  if (block) { funken(st, x - dir * 24, y, 30, { pal: TEAL, boden: b }); schein(st, x, y, 482, TEAL[1], 1.71, 0.73); } return true;
}
/** Fällt, wirbelt auf, bleibt liegen und vergeht als dunkler Rauch mit etwas Glut. `fall`: Sekunden bis zum Boden. */
export function sterben(st: Stage, a: Actor, fall: number): boolean {
  const w = WESEN[a.sprite]; if (!w) return false; const [x, y] = a.at(0), k = a.size / 3; w.stirbt(st, x, y, fall);
  st.after(fall + w.liegt, () => { rauch(st, x, y - 26 * a.size * .5, { r: 115, n: 5, weit: 110, al: .6, farbe: [.44, .42, .50], steig: 62, zieht: 14, dur: 1.7, sanft: true, k }); glut(st, x, y - 20, 16 * k, { weit: 75 * k, steig: 90, dur: 1.4 }); schein(st, x, y - 40, 413, WARM, 0.78, 2.31); }); return true;
}
/** Atem in der kalten Luft, je Bild aufgerufen. */
export function atmen(st: Stage, a: Actor, x: number, y: number, dt: number): void {
  const m = WESEN[a.sprite]?.atem; if (!m || a.dead || a.clip || st.tempo > 2.5) return; const z = (st.t + a.phase) / m[0]; if (Math.floor(z) === Math.floor(z - dt / m[0])) return;
  const d = a.left ? 1 : -1; rauch(st, x + d * m[1], y - m[2], { r: 26, n: 2, weit: 12, al: .5, farbe: [.62, .68, .80], steig: 14, zieht: d * 34, dur: 1.5, sanft: true, k: .7 + a.size * .12 });
}
