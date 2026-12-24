/** Haltungen von Glöckner und Spiegelkönigin (Figuren aus den Bildern des Auftraggebers, `puppe.ts`). Nur Zahlen und Zeit, gezeichnet wird in `figur()`.
 *  Drehung in Grad, plus dreht im Uhrzeigersinn. L ist die linke Bildseite, dort steht der Held. */
import G from './puppe_gloeckner.json' with { type: 'json' };
import Q from './puppe_koenigin.json' with { type: 'json' };
import { BILD } from './assets.ts';
import { HB } from './gl.ts';
import type { V3 } from './gl.ts';
import type { Bild } from './impact.ts';
import { K } from './shaders.ts';
import { Glasbruch } from './glasbruch.ts';
import { Puppe, dazu, misch, stufe } from './puppe.ts';
import type { Extra, Haltung, P, Puppennetz } from './puppe.ts';
import { GLOECKNER, GRIFF, KEULE, KOENIGIN } from './puppenblatt.ts';
import type { Blatt } from './puppenblatt.ts';
import type { Actor, Stage } from './stage.ts';

/** Was eine Figur gerade tut. Alles andere sind Blätter (`puppenblatt.ts`). wild: zweite Phase oder schutzlos. */
export interface Lage { t: number; ruhig: boolean; wild: number }
const KETTEN: [string, string[]][] = [['kL', ['uaL', 'oaL', 'rumpf']], ['kR', ['uaR', 'oaR', 'rumpf']], ['kR2', ['haR', 'uaR', 'oaR', 'rumpf']]];

// ---------- Glöckner
/** Seine Ruhe: Er steht nie gerade, sondern lauert, tief und schief, die Handglocke halb vorgestreckt. */
const LAUERT: Haltung = { becken: { x: 22, y: 50 }, saum: { sx: 1.18, sy: .88 }, rumpf: { r: 6, x: 10, y: 12, sx: 1.05, sy: .95 }, kopf: { r: -17, x: -18, y: 26 }, oaL: { r: 16, y: 14 }, uaL: { r: -44 }, haL: { r: 12 }, oaR: { r: -26, x: -4, y: 14 }, uaR: { r: 46 }, haR: { r: 16 }, fL: { x: -16, r: 5 }, fR: { x: 26, r: -4 } };
/** Alle paar Sekunden reißt er den Kopf hoch und lässt die Handglocke schwer auspendeln. */
const HORCHT: Haltung = { becken: { y: -14 }, rumpf: { r: -5, y: -12 }, kopf: { r: 26, x: 8, y: -20 }, oaL: { r: 24 }, uaL: { r: -26 }, haL: { r: -20 } };
const mal = (H: Haltung, k: number): Haltung => Object.fromEntries(Object.entries(H).map(([n, g]) => [n, { ...(g.x ? { x: g.x * k } : {}), ...(g.y ? { y: g.y * k } : {}), ...(g.r ? { r: g.r * k } : {}), ...(g.sx ? { sx: 1 + (g.sx - 1) * k } : {}), ...(g.sy ? { sy: 1 + (g.sy - 1) * k } : {}) }]));
export function gloeckner(L: Lage): Haltung {
  const { t } = L, w = L.wild, tempo = 1.5 + .9 * w, at = Math.sin(t * tempo), nach = Math.sin(t * tempo - .9);
  let H: Haltung = { becken: { y: 1.5 * at }, rumpf: { y: 5 * at + 10 * w, r: .8 * Math.sin(t * .7) - 3 * w, x: -8 * w, sx: 1 + .008 * at }, kopf: { r: 2.2 * Math.sin(t * .7 - .6), y: 2 * nach + 8 * w }, oaL: { r: 2 + 2.4 * nach + 9 * w, y: -3 * at }, uaL: { r: 1.6 * Math.sin(t * tempo - 1.3) }, haL: { r: 2.5 * Math.sin(t * .9) }, oaR: { r: -2 - 2.2 * nach - 9 * w, y: -3 * at }, uaR: { r: -1.6 * Math.sin(t * tempo - 1.4) }, haR: { r: 1.5 * Math.sin(t * 1.1) }, saum: { r: .9 * Math.sin(t * 1.1), sx: 1 + .012 * Math.sin(t * 1.7) }, seil: { r: 2.4 * Math.sin(t * 1.3 - .5) } };
  let schwung = 5 * Math.sin(t * 1.4);
  const u = (t % 7.3) - 5.6, reckt = L.ruhig || u < 0 ? 0 : u < .10 ? u / .10 : 1 - stufe(.75, 1.5, u); H = dazu(H, LAUERT); if (reckt) { H = dazu(H, mal(HORCHT, reckt)); H.haL = { ...H.haL, r: (H.haL?.r ?? 0) + 18 * reckt * Math.sin(u * 13) * Math.exp(-u * 1.6) }; }
  H = { ...H }; // Lose Ketten hängen immer nach unten und pendeln nach
  for (const [n, e] of KETTEN) H[n] = { r: -e.reduce((s, k) => s + (H[k]?.r ?? 0), 0) + schwung * (n === 'kR' ? .8 : 1) };
  return H;
}

// ---------- Spiegelkönigin
const SAUM = Object.keys(Q.knochen).filter(n => /^s\d/.test(n)), KRONE = Object.keys(Q.knochen).filter(n => /^z\d/.test(n)), FUSS = Q.fuss as P;
/** Krone und Saum: jede Scherbe schwebt für sich. auf: wie weit sie sich lösen, vor: wie weit sie nach vorn schießen. */
function scherben(t: number, auf: number, vor = 0): Haltung {
  const H: Haltung = {}; KRONE.forEach((n, i) => { const [, x] = Q.knochen[n as 'z0'] as [string, number, number], r = (x - 407) / 62; H[n] = { x: 12 * auf * r - 14 * vor * r * r, y: 3.4 * Math.sin(t * 1.5 + i * 1.7) - 20 * auf * (1 - .4 * Math.abs(r)), r: 3 * Math.sin(t * 1.1 + i * 2.1) + 10 * auf * r }; });
  SAUM.forEach((n, i) => { const [, x] = Q.knochen[n as 's1'] as [string, number, number], dx = (x - FUSS[0]) / 330, a = Math.min(1, auf), z = Math.max(0, auf - .7), hoch = (.5 + .5 * Math.sin(i * 2.4)) * a; H[n] = { x: 3 * Math.sin(t * .9 + i * 1.9) + dx * (46 * a + 260 * z) - 70 * vor * hoch, y: 4 * Math.sin(t * 1.2 + i * 1.3) - 3 - 90 * hoch - z * (420 + 330 * Math.sin(i * 1.7)), r: 2.6 * Math.sin(t + i * 2.2) + 24 * a * Math.sin(i * 3.1) + z * 60 * dx }; });
  return H;
}
export function koenigin(L: Lage): { H: Haltung; sicht: Record<string, number> } {
  const { t } = L, w = L.wild, at = Math.sin(t * 1.25), wind = L.ruhig ? .3 : 1; let H: Haltung = { rumpf: { y: 2.4 * at, r: .7 * Math.sin(t * .6) + 5 * w, sx: 1 + .005 * at }, kopf: { r: 1.8 * Math.sin(t * .6 - .7) + 7 * w, y: at + 5 * w }, oaL: { r: 1.5 * Math.sin(t * .9) + 12 * w }, uaL: { r: 3 * Math.sin(t * .9 - .5) + 16 * w }, haL: { r: 5 * Math.sin(t * .9 - 1) + 10 * w }, oaR: { r: -1.5 - 1.4 * at }, uaR: { r: -2 - 1.6 * Math.sin(t * 1.25 - .6) }, haR: { r: 2 * Math.sin(t * .8) }, saum: { r: 1.1 * wind * Math.sin(t * .9), sx: 1 + .012 * Math.sin(t * 1.3) }, hL: { r: 2 * wind * Math.sin(t * 1.1) + 2 }, hL2: { r: 6 * wind * Math.sin(t * 1.1 - .9) + 3 }, hR: { r: 1.6 * wind * Math.sin(t * 1.1 + .5) - 1 }, hR2: { r: 5 * wind * Math.sin(t * 1.1 - .5) - 2 } };
  // Das Haar schwingt den Bewegungen nach
  const zug = -(H.rumpf?.r ?? 0) * 1.1 - (H.kopf?.r ?? 0) * .8; H = { ...H }; for (const n of ['hL', 'hR']) H[n] = { ...H[n], r: (H[n]?.r ?? 0) + zug * .8 };
  return { H: { ...H, ...scherben(t, .25 * w) }, sicht: {} };
}

// ---------- Zeichnen
/** Ein Blatt in der Zeit: steht bis `bis` (Sekunden). `weg`: wie weit am Weg zum Ziel (0 bis 1), `z` Höhe, `fliegt`: Weg und Höhe laufen über das ganze Blatt, sonst sitzt er sofort. */
export interface Takt { bis: number; b: string; weg?: number; z?: number; rot?: number; sq?: number; fliegt?: boolean; zittert?: number; /** Königin: zerspringt (von 0 bis 1) oder setzt sich zusammen. */ glas?: 'weg' | 'da' | /** Ende: Risse laufen über sie */ 'riss' | /** und die Scherben fliegen. */ 'flieg' }
export interface Akt { t0: number; T: Takt[]; nach: number }
export interface Figur { /** Maßstab des gezeigten Bilds. */ fern: number; p: Puppe; blatt: string; ruf: { t0: number; dauer: number } | null; wild: number; seit: number; akt: Akt | null; ruht: number; spur: [number, number, number][][]; bruch: Glasbruch | null; bruchVon: string }
const macht = (N: unknown, klein: number): Figur => ({ fern: 1, p: new Puppe(N as Puppennetz, klein), blatt: '', ruf: null, wild: 0, seit: -9, akt: null, ruht: 0, spur: [], bruch: null, bruchVon: '' });
export const FIGUR = { gloeckner: macht(G, .285), koenigin: macht(Q, .345) };
const laedt: Partial<Record<keyof typeof FIGUR, Promise<void>>> = {};
export const ladeFigur = (n: keyof typeof FIGUR): Promise<void> => laedt[n] ??= FIGUR[n].p.lade(BILD[`p_puppe_${n}`]!);
export const raeumeFigur = (n: keyof typeof FIGUR): void => { if (!laedt[n]) return; delete laedt[n]; FIGUR[n].blatt = ''; FIGUR[n].bruch = null; FIGUR[n].p.frei(); };
/** Vor jedem Kampf: alles auf Anfang. */
export const neu = (n: keyof typeof FIGUR): void => { const F = FIGUR[n]; F.ruf = F.akt = null; F.wild = 0; F.seit = -9; F.blatt = ''; F.ruht = 0; F.spur = []; F.bruchVon = ''; };
export const BLAETTER: Record<keyof typeof FIGUR, Record<string, Blatt>> = { gloeckner: GLOECKNER, koenigin: KOENIGIN };
/** Alles, was `Puppe.male` für ein Blatt braucht. `l`: Leben darüber (Zittern, Haar), S Schärfe. */
export function blattBild(n: keyof typeof FIGUR, name: string, S: number, t = 1, l: Haltung = {}, ohne = false): [Haltung, number, typeof HB, Record<string, number>, Extra] {
  const T = BLAETTER[n], b = T[name]!, haengt = (h: Haltung): Haltung => { if (n !== 'gloeckner') return h; h = { ...h }; for (const [k, e] of KETTEN) h[k] = { r: (h[k]?.r ?? 0) - e.reduce((s, j) => s + (h[j]?.r ?? 0), 0) }; return h; };
  if (n === 'koenigin') l = { ...l, ...scherben(t, b.auf ?? 0, b.vor) };
  const h = haengt(dazu(b.h, l)), aus = b.wisch && T[b.wisch[0]] ? haengt(dazu(T[b.wisch[0]]!.h, l)) : undefined;
  return [h, S, HB, {}, { fern: b.fern ?? 1, linsen: b.linsen, ...(aus && !ohne ? { wisch: { aus, k: b.wisch![1] }, ...(b.bogen ? { bogen: { knochen: 'haL', aussen: KEULE, innen: GRIFF, aus, farbe: '#c99a1c', kern: '#fffbd0', von: b.bogen[0], bis: b.bogen[1] } } : {}) } : {}) }];
}
/** Größe im Kampf gegenüber der Zeichenfläche. */ export const MASS = { gloeckner: 1.08, koenigin: 1.0 };
const LICHT: Record<keyof typeof FIGUR, V3> = { gloeckner: [.80, 1, .16], koenigin: [1, .10, .16] };
const AURA: Record<keyof typeof FIGUR, number[]> = { gloeckner: [.26, .10, .36, .42, .12, .56, .02, .06, .05], koenigin: [.62, .20, .78, .02, .10, .03, .05, .12, .09] };
/** Wann im Tod das Licht der Augen ausgeht. */ const AUS = { gloeckner: 1.35, koenigin: 1.0 };
/** Verkürzung in der Ruhe: Der Kopf hängt vor dem Körper. */ const RUHE_LINSE: Record<keyof typeof FIGUR, NonNullable<Extra['linsen']>> = { gloeckner: [['kopf', [450, 230], 430, .20]], koenigin: [] };
const AUGEN: Record<keyof typeof FIGUR, P[]> = { gloeckner: [[416, 276], [476, 275]], koenigin: [[394, 261], [432, 269]] };
/** Bildpunkt eines Orts der Vorlage auf dem Kampfplatz. */
export function ort(st: Stage, n: keyof typeof FIGUR, a: Actor, knochen: string, p: P): P { const [x, y] = a.at(0), F = FIGUR[n].p, m = a.scale * MASS[n]; void st; try { const q = F.punkt(knochen, p); return [x + q[0] * m, y + q[1] * m]; } catch { return [x, y - 200]; } }
/** Spielt Blätter ab. (dx, dy): Weg bis zum Ziel auf dem Kampfplatz, Zeiten durch das Tempo geteilt. */
export function spiele(st: Stage, n: keyof typeof FIGUR, a: Actor, T: Takt[], weg: P = [0, 0], nach = .3): void {
  FIGUR[n].akt = { t0: st.t, T, nach }; const ende = T.at(-1)!.bis, von = (i: number, f: 'weg' | 'z' | 'rot') => i < 0 ? 0 : T[i]![f] ?? 0;
  if (T.some(t => t.weg || t.z || t.rot || t.sq || t.zittert)) st.mod(a, ende + nach, (_, q, o) => {
    let i = T.findIndex(t => q < t.bis); const aus = i < 0; if (aus) i = T.length - 1; const t = T[i]!, ab = i ? T[i - 1]!.bis : 0, k = aus ? 1 : t.fliegt ? Math.min(1, (q - ab) / (t.bis - ab)) : 1, ruhe = aus ? 1 - stufe(0, nach, q - ende) : 1, m = (f: 'weg' | 'z' | 'rot') => (von(i - 1, f) + (von(i, f) - von(i - 1, f)) * k) * ruhe, w = m('weg');
    o.x += weg[0] * w; o.y += weg[1] * w; o.z += m('z'); o.rot += m('rot'); o.sq *= 1 + ((t.sq ?? 1) - 1) * ruhe * (aus ? 1 : Math.exp(-(q - ab) * 9)); if (t.zittert && !aus) o.x += (Math.floor(q * 24) % 2 ? 1 : -1) * .035 * t.zittert; o.hi = 1;
  });
}
/** Einschlagbild eines Bosses, nach denselben Regeln wie bei allen (`darfVoll`): kurz, nie im ruhigen Modus, nie ab Tempo 4×. */
export function bossbild(st: Stage, x: number, y: number, c: V3, bild: Bild, winkel: number): void { if (st.calm || st.tempo > 2.5 || !st.darfVoll(false)) return st.halt(.05); st.halt(.1); st.einschlag = { x, y, c, bild, winkel, t0: performance.now(), dur: 120 / Math.max(1, st.tempo * .7) }; st.gegenlicht(x, y); st.kamera.ruck(st.t, winkel, 34); }
/** Was gerade zu sehen ist: ein Blatt oder nichts (Ruhe), dazu wie weit es schon in die Ruhe übergeht. */
function blattJetzt(F: Figur, t: number): { T: Takt; i: number; k: number; rein: number } | null {
  const A = F.akt; if (!A) return null; const q = t - A.t0, i = A.T.findIndex(x => q < x.bis), L = A.T.at(-1)!; if (i >= 0) { const ab = i ? A.T[i - 1]!.bis : 0; return { T: A.T[i]!, i, k: 0, rein: (q - ab) / (A.T[i]!.bis - ab) }; }
  if (q < L.bis + A.nach) return { T: L, i: A.T.length, k: (q - L.bis) / A.nach, rein: 1 }; F.akt = null; F.ruht = t; return null;
}
/** Haar und Gewand schwingen weiter, solange ein Blatt steht. */
const leben = (n: keyof typeof FIGUR, t: number, z: number): Haltung => n === 'gloeckner' ? { rumpf: { y: 4 * Math.sin(t * 5) * z }, kopf: { y: 3 * Math.sin(t * 5 - .8) * z }, seil: { r: 8 * Math.sin(t * 7) * z }, kL: { r: 16 * Math.sin(t * 8) * z }, kR: { r: 14 * Math.sin(t * 7.4 + 1) * z }, kR2: { r: 16 * Math.sin(t * 8.3 + 2) * z } }
  : { hL: { r: 5 * Math.sin(t * 6) * z }, hL2: { r: 12 * Math.sin(t * 6 - 1) * z }, hR: { r: 4 * Math.sin(t * 6 + 1) * z }, hR2: { r: 11 * Math.sin(t * 6) * z }, saum: { r: 1.4 * Math.sin(t * 5) * z } };
/** stirbt: läuft einmal, sobald die Figur besiegt ist, und spielt ihr Ende ab. */
export function figur(n: keyof typeof FIGUR, stirbt: (st: Stage, a: Actor) => void): NonNullable<Actor['zeichner']> {
  const F = FIGUR[n], C = LICHT[n]; let tot = 0;
  return (st, a, x, y, sy, o, die, born) => {
    if (a.dead && !tot) { tot = 1; a.mods = []; stirbt(st, a); }
    const t = st.t, c = a.clip, m = a.scale * MASS[n], u = stufe(0, .8, t - F.seit), wild = F.seit < 0 ? 0 : F.wild ? u : 1 - u;
    if (c?.n === 't' && !F.akt && !a.dead) spiele(st, n, a, [{ bis: .11, b: 'treff1' }, { bis: .30, b: 'treff2' }], [0, 0], .26);
    const B = blattJetzt(F, t), tod = a.dead ? t - a.dead : -1;
    // Ruhe und gehaltene Blätter in zwölf Bildern je Sekunde, jedes neue Blatt sofort: wirkt gezeichnet
    const uhr = Math.floor(t * (B?.T.glas || B?.k ? 24 : 12)), b = `${uhr}|${B ? B.T.b + B.i : ''}|${st.r.quality}`; let fern = 1, glas = 1;
    if (b !== F.blatt) {
      F.blatt = b; const S = Math.max(.7, 1.7 * st.r.quality); let bild: HTMLCanvasElement;
      if (!B) { const L: Lage = { t, ruhig: st.calm, wild }; bild = F.p.male(n === 'gloeckner' ? gloeckner(L) : koenigin(L).H, S, HB, {}, { linsen: RUHE_LINSE[n] }); F.fern = 1; }
      else {
        const name = B.T.b, f = BLAETTER[n][name]!.fern ?? 1, wisch = !!BLAETTER[n][name]!.wisch, X = blattBild(n, name, Math.min(2.4, S / f), t, leben(n, t, st.calm ? .2 : 1), false);
        if (B.k > 0) { const k = stufe(0, 1, B.k), L: Lage = { t, ruhig: st.calm, wild }; X[0] = misch(X[0], n === 'gloeckner' ? gloeckner(L) : koenigin(L).H, k); X[4] = { fern: f, linsen: [...(X[4].linsen ?? []).map(([a, b, c, d]): [string, P, number, number] => [a, b, c, d * (1 - k)]), ...RUHE_LINSE[n].map(([a, b, c, d]): [string, P, number, number] => [a, b, c, d * k])] }; } else if (wisch && B.rein > .99) X[4].wisch = undefined;
        bild = F.p.male(...X); F.fern = f;
        if (B.T.glas) { F.bruch ??= new Glasbruch(); const g = B.T.glas, w = `${F.akt?.t0}|${g === 'flieg' ? B.i - 1 : B.i}`, s = X[1]; if (F.bruchVon !== w) { F.bruchVon = w; F.bruch.nimm(bild, g === 'riss' ? 74 : 46, HB.x * s, (HB.y - 190 * f) * s, B.i + 1); } const k = g === 'da' ? 1 - B.rein : B.rein; bild = g === 'riss' ? F.bruch.reisst(k, s) : g === 'flieg' ? F.bruch.fliegt(k * (B.T.bis - (F.akt?.T[B.i - 1]?.bis ?? 0)), s * f, .36, 1 - stufe(.5, 1, k)) : F.bruch.fliegt(.42 * k * k, s * f, 0, 1 - stufe(.55, 1, k)); }
      }
      st.r.heroPic(HB.n + 2, bild);
    }
    if (B?.T.glas) glas = B.T.glas === 'riss' ? 1 : B.T.glas === 'da' ? B.rein : 1 - B.rein; fern = F.fern;
    const k = (1 - die) * born * glas, puls = st.calm ? 1 : .88 + .12 * Math.sin(t * (2.6 + 3 * wild)), lebt = !a.dead || !!a.geht && tod < AUS[n]; if (a.dead && a.geht) die = Math.max(0, Math.min(1, (tod - a.geht + 1.1) / 1.05));
    if (n === 'koenigin' && tod > 0 && a.geht) die = 0;
    if (lebt) for (const [i, e] of AUGEN[n].entries()) { const q = F.p.punkt('kopf', e), X = x + q[0] * m, Y = y + q[1] * m, g = n === 'gloeckner' ? 1 : .42; st.r.add.glow(X, Y, (30 + 14 * wild) * g, C, (.5 + .35 * wild) * puls * k, .8); st.r.add.glow(X, Y, 9 * g, [1, 1, .85], .5 * puls * k, .7);
      // Glut zieht aus den Augen nach hinten weg
      if (!st.calm) for (let j = 0; j < 9; j++) { const v = ((t * .55 + j / 9 + i * .4) % 1 + 1) % 1; st.r.add.glow(X + (8 + 34 * v) * g * (i ? 1 : .6), Y - 46 * v * g + 5 * Math.sin(v * 7 + t * 2 + i), (4 + 9 * v) * g, C, (.22 + .25 * wild) * (1 - v) * Math.min(1, v * 6) * k, 1.1); } }
    // In schnellen Bewegungen ziehen die Augen Linien hinter sich her
    if (lebt && !st.calm) { const S = AUGEN[n].map(e => F.p.punkt('kopf', e)).map(([u, v]): [number, number, number] => [x + u * m, y + v * m, t]); S.forEach((p, i) => { const L = F.spur[i] ??= [], z = L.at(-1); if (z && Math.hypot(z[0] - p[0], z[1] - p[1]) > 170) L.length = 0; if (!z || Math.hypot(z[0] - p[0], z[1] - p[1]) > 4) L.push(p); while (L.length && t - L[0]![2] > .17) L.shift(); for (let j = 1; j < L.length; j++) { const u = L[j - 1]!, v = L[j]!; if (Math.hypot(u[0] - v[0], u[1] - v[1]) < 7) continue; const al = (1 - (t - v[2]) / .17) ** 1.5 * k; st.r.lines.seg(K.LINE, u[0], u[1], v[0], v[1], (n === 'gloeckner' ? 4 : 2.6) * al, 12, [1, 1, .9], C, C, .95 * al); } }); }
    st.r.lights.push({ x: x - 60, y: y - 190, r: 440, s: (.26 + .22 * wild) * k * puls, c: C }); st.r.add.glow(x, y + 4, 220, C, (.10 + .06 * wild) * k, .16);
    st.r.sprites.push({ atlas: 'hero', f: String(HB.n + 2), x, y, z: sy, rot: o.rot, sq: o.sq, scale: m / fern, flip: 1, al: a.al * born * (n === 'gloeckner' && a.dead ? (1 - die) ** 1.3 : 1), hi: Math.max(o.hi, n === 'gloeckner' ? .8 : .5), wh: o.wh, die, tint: o.tint, rim: C, left: false, ghost: 0, aura: a.dead ? .15 : ((n === 'gloeckner' ? .3 : .45) + .4 * wild) + (st.calm ? 0 : .05 * Math.sin(t * 3)), auraM: AURA[n] });
  };
}
