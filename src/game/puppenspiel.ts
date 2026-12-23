/** Haltungen von Glöckner und Spiegelkönigin (Figuren aus den Bildern des Auftraggebers, `puppe.ts`). Nur Zahlen und Zeit, gezeichnet wird in `figur()`.
 *  Drehung in Grad, plus dreht im Uhrzeigersinn. L ist die linke Bildseite, dort steht der Held. */
import G from './puppe_gloeckner.json' with { type: 'json' };
import Q from './puppe_koenigin.json' with { type: 'json' };
import { BILD } from './assets.ts';
import { HB } from './gl.ts';
import type { V3 } from './gl.ts';
import { Puppe, dazu, misch, stufe } from './puppe.ts';
import type { Haltung, P, Puppennetz } from './puppe.ts';
import type { Actor, Stage } from './stage.ts';

/** Was eine Figur gerade tut. a: Angriff, z: Zucken, ruf: Läuten oder Beschwören, wild: zweite Phase oder schutzlos, tod: Sekunden seit dem Tod. */
export interface Lage { t: number; ruhig: boolean; a?: { q: number; hit: number; back: number }; z?: number; ruf?: { q: number; dauer: number }; wild: number; tod?: number }
const KETTEN: [string, string[]][] = [['kL', ['uaL', 'oaL', 'rumpf']], ['kR', ['uaR', 'oaR', 'rumpf']], ['kR2', ['haR', 'uaR', 'oaR', 'rumpf']]];

// ---------- Glöckner
const HOLT_AUS: Haltung = { becken: { x: 10, y: 6 }, rumpf: { r: 8, x: 14, y: -8 }, kopf: { r: -10, y: -4 }, oaL: { r: 84, y: -12 }, uaL: { r: 58 }, haL: { r: 24 }, oaR: { r: -14, y: 6 }, uaR: { r: -10 } };
const SCHLAEGT: Haltung = { becken: { x: -26, y: 26 }, rumpf: { r: -15, x: -26, y: 30, sy: .97 }, kopf: { r: 6, x: -8, y: 20 }, oaL: { r: 34, y: 14 }, uaL: { r: -10 }, haL: { r: -16 }, oaR: { r: -40, y: -16 }, uaR: { r: -26 }, haR: { r: -10 } };
const LAEUTET: Haltung = { rumpf: { r: 3, y: -12, sy: 1.02 }, kopf: { r: -6, y: -10 }, oaL: { r: 78, y: -12 }, uaL: { r: 74 }, haL: { r: 26 }, oaR: { r: -22 }, uaR: { r: -16 } };
const GETROFFEN: Haltung = { becken: { x: 14 }, rumpf: { r: 8, x: 16, y: 6 }, kopf: { r: 14, x: 8, y: 6 }, oaL: { r: 20 }, uaL: { r: 16 }, oaR: { r: -24 }, uaR: { r: -14 } };
const FAELLT: Haltung = { becken: { y: 74, x: -8 }, saum: { sy: .84, sx: 1.08 }, rumpf: { r: -13, y: 84, x: -22, sy: .92 }, kopf: { r: -24, x: -16, y: 58 }, oaL: { r: 26, y: 14 }, uaL: { r: -34 }, haL: { r: 30 }, oaR: { r: -20, y: 14 }, uaR: { r: 32 } };
export function gloeckner(L: Lage): Haltung {
  const { t } = L, w = L.wild, tempo = 1.5 + .9 * w, at = Math.sin(t * tempo), nach = Math.sin(t * tempo - .9);
  let H: Haltung = { becken: { y: 1.5 * at }, rumpf: { y: 5 * at + 10 * w, r: .8 * Math.sin(t * .7) - 3 * w, x: -8 * w, sx: 1 + .008 * at }, kopf: { r: 2.2 * Math.sin(t * .7 - .6), y: 2 * nach + 8 * w }, oaL: { r: 2 + 2.4 * nach + 9 * w, y: -3 * at }, uaL: { r: 1.6 * Math.sin(t * tempo - 1.3) }, haL: { r: 2.5 * Math.sin(t * .9) }, oaR: { r: -2 - 2.2 * nach - 9 * w, y: -3 * at }, uaR: { r: -1.6 * Math.sin(t * tempo - 1.4) }, haR: { r: 1.5 * Math.sin(t * 1.1) }, saum: { r: .9 * Math.sin(t * 1.1), sx: 1 + .012 * Math.sin(t * 1.7) }, seil: { r: 2.4 * Math.sin(t * 1.3 - .5) } };
  let schwung = 5 * Math.sin(t * 1.4);
  if (L.ruf) { const { q, dauer } = L.ruf, k = stufe(0, .16, q) * (1 - stufe(dauer - .35, dauer, q)), s = Math.sin(q * 17) * (1 - .5 * q / dauer); H = misch(H, dazu(LAEUTET, { haL: { r: 30 * s }, uaL: { r: 9 * s }, kopf: { r: -5 * s }, rumpf: { r: -2.4 * s } }), k); schwung += 26 * s * k; }
  if (L.a) { const { q, hit, back } = L.a, p = q / hit; if (p < 1) { H = misch(H, HOLT_AUS, stufe(0, .55, p)); H = misch(H, SCHLAEGT, stufe(.72, 1, p) ** 1.4); schwung += -40 * stufe(.1, .6, p) + 80 * stufe(.75, 1, p); } else { const e = q - hit, z = Math.exp(-e * 9) * Math.sin(e * 46); H = misch(dazu(SCHLAEGT, { rumpf: { y: 7 * z }, haL: { r: 5 * z } }), H, stufe(back * .35, back + .35, e)); schwung += 40 * Math.exp(-e * 3) * Math.cos(e * 11); } }
  if (L.z !== undefined) { H = misch(H, dazu(H, GETROFFEN), stufe(-.02, .05, L.z) * (1 - stufe(.1, .42, L.z)) * .8); schwung += 24 * Math.exp(-L.z * 3) * Math.sin(L.z * 12); }
  if (L.tod !== undefined) { const k = stufe(.0, .5, L.tod); H = misch(misch(H, GETROFFEN, stufe(0, .1, L.tod)), dazu(FAELLT, { rumpf: { y: 8 * Math.exp(-Math.max(0, L.tod - .45) * 9) * Math.sin(Math.max(0, L.tod - .45) * 40) } }), k ** 1.6); schwung += 30 * Math.exp(-L.tod * 2) * Math.sin(L.tod * 9); }
  H = { ...H }; // Lose Ketten hängen immer nach unten und pendeln nach
  for (const [n, e] of KETTEN) H[n] = { r: -e.reduce((s, k) => s + (H[k]?.r ?? 0), 0) + schwung * (n === 'kR' ? .8 : 1) };
  return H;
}

// ---------- Spiegelkönigin
const SAUM = Object.keys(Q.knochen).filter(n => /^s\d/.test(n)), KRONE = Object.keys(Q.knochen).filter(n => /^z\d/.test(n)), FUSS = Q.fuss as P;
const HEBT: Haltung = { rumpf: { r: 4, x: 6, y: -6 }, kopf: { r: 5 }, oaL: { r: 16, y: -6 }, uaL: { r: 22 }, haL: { r: 12 }, saum: { r: -1.5 } };
const STOESST: Haltung = { rumpf: { r: -7, x: -14, y: 4 }, kopf: { r: -4, x: -4 }, oaL: { r: 34, x: -8, y: -4 }, uaL: { r: -74 }, haL: { r: -24 }, oaR: { r: -14 }, uaR: { r: -10 }, saum: { r: 4, sx: 1.03 } };
const BESCHWOERT: Haltung = { rumpf: { y: -10, sy: 1.015 }, kopf: { r: 3, y: -6 }, oaL: { r: 26, y: -8 }, uaL: { r: 10 }, haL: { r: -10 }, oaR: { r: -46 }, uaR: { r: -58 }, haR: { r: -20 } };
const TAUMELT: Haltung = { rumpf: { r: 9, x: 12, y: 6 }, kopf: { r: 15, x: 4, y: 3 }, oaL: { r: 24 }, uaL: { r: 18 }, oaR: { r: -20 }, uaR: { r: -12 }, saum: { r: -4 } };
export function koenigin(L: Lage): { H: Haltung; sicht: Record<string, number> } {
  const { t } = L, w = L.wild, at = Math.sin(t * 1.25), wind = L.ruhig ? .3 : 1; let H: Haltung = { rumpf: { y: 2.4 * at, r: .7 * Math.sin(t * .6) + 5 * w, sx: 1 + .005 * at }, kopf: { r: 1.8 * Math.sin(t * .6 - .7) + 7 * w, y: at + 5 * w }, oaL: { r: 1.5 * Math.sin(t * .9) + 12 * w }, uaL: { r: 3 * Math.sin(t * .9 - .5) + 16 * w }, haL: { r: 5 * Math.sin(t * .9 - 1) + 10 * w }, oaR: { r: -1.5 - 1.4 * at }, uaR: { r: -2 - 1.6 * Math.sin(t * 1.25 - .6) }, haR: { r: 2 * Math.sin(t * .8) }, saum: { r: 1.1 * wind * Math.sin(t * .9), sx: 1 + .012 * Math.sin(t * 1.3) }, hL: { r: 2 * wind * Math.sin(t * 1.1) + 2 }, hL2: { r: 6 * wind * Math.sin(t * 1.1 - .9) + 3 }, hR: { r: 1.6 * wind * Math.sin(t * 1.1 + .5) - 1 }, hR2: { r: 5 * wind * Math.sin(t * 1.1 - .5) - 2 } };
  /** Wie weit sich die Scherben von ihr lösen. */ let auf = 0, vor = 0;
  if (L.ruf) { const { q, dauer } = L.ruf, k = stufe(0, .25, q) * (1 - stufe(dauer - .4, dauer, q)); H = misch(H, dazu(H, BESCHWOERT), k); auf = Math.max(auf, .9 * k); }
  if (L.a) { const { q, hit, back } = L.a, p = q / hit; const k = p < 1 ? stufe(0, .6, p) : 1 - stufe(back * .4, back + .3, q - hit), s = p < 1 ? stufe(.62, .92, p) : 1; H = misch(H, misch(HEBT, STOESST, s), k); auf = Math.max(auf, k * (1 - .4 * s)); vor = s * k; }
  if (L.z !== undefined) { const k = stufe(-.02, .05, L.z) * (1 - stufe(.1, .45, L.z)); H = misch(H, dazu(H, TAUMELT), k * .8); auf += .35 * k; }
  // Das Haar schwingt den Bewegungen nach
  const zug = -(H.rumpf?.r ?? 0) * 1.1 - (H.kopf?.r ?? 0) * .8; H = { ...H }; for (const n of ['hL', 'hR']) H[n] = { ...H[n], r: (H[n]?.r ?? 0) + zug * .8 };
  const tod = L.tod; if (tod !== undefined) H = misch(H, dazu(TAUMELT, { rumpf: { r: 6, y: 60, sy: .9 }, saum: { sy: .82, sx: 1.1 }, kopf: { r: 12, y: 20 } }), stufe(0, .8, tod));
  H = { ...H }; // Krone und Saum: jede Scherbe schwebt für sich
  KRONE.forEach((n, i) => { const [, x] = Q.knochen[n as 'z0'] as [string, number, number], r = (x - 407) / 62, f = tod === undefined ? 0 : tod * (260 + 60 * (i % 3)); H[n] = { x: 9 * auf * r + r * f, y: 3.4 * Math.sin(t * 1.5 + i * 1.7) - 15 * auf * (1 - .4 * Math.abs(r)) - (tod === undefined ? 0 : f * .7 - 620 * tod * tod), r: 3 * Math.sin(t * 1.1 + i * 2.1) + 7 * auf * r + (tod ?? 0) * 300 * (i % 2 ? 1 : -1) }; });
  SAUM.forEach((n, i) => { const [, x, y] = Q.knochen[n as 's1'] as [string, number, number], dx = (x - FUSS[0]) / 330, hoch = (.5 + .5 * Math.sin(i * 2.4)) * auf, f = tod === undefined ? 0 : tod * (180 + 70 * (i % 4)); H[n] = { x: 3 * Math.sin(t * .9 + i * 1.9) + dx * 46 * auf - 70 * vor * hoch + dx * f * 1.6, y: 4 * Math.sin(t * 1.2 + i * 1.3) - 3 - 90 * hoch - (tod === undefined ? 0 : Math.max(-(FUSS[1] - y), f * 1.4 - 700 * tod * tod)), r: 2.6 * Math.sin(t + i * 2.2) + 24 * auf * Math.sin(i * 3.1) + (tod ?? 0) * 240 * Math.sin(i * 5) }; });
  return { H, sicht: {} };
}

// ---------- Zeichnen
export interface Figur { p: Puppe; blatt: string; ruf: { t0: number; dauer: number } | null; wild: number; seit: number }
const macht = (N: unknown, klein: number): Figur => ({ p: new Puppe(N as Puppennetz, klein), blatt: '', ruf: null, wild: 0, seit: -9 });
export const FIGUR = { gloeckner: macht(G, .285), koenigin: macht(Q, .345) };
const laedt: Partial<Record<keyof typeof FIGUR, Promise<void>>> = {};
export const ladeFigur = (n: keyof typeof FIGUR): Promise<void> => laedt[n] ??= FIGUR[n].p.lade(BILD[`p_puppe_${n}`]!);
export const raeumeFigur = (n: keyof typeof FIGUR): void => { if (!laedt[n]) return; delete laedt[n]; FIGUR[n].blatt = ''; FIGUR[n].p.frei(); };
/** Größe im Kampf gegenüber der Zeichenfläche. */ export const MASS = { gloeckner: 1.08, koenigin: 1.0 };
const LICHT: Record<keyof typeof FIGUR, V3> = { gloeckner: [.80, 1, .16], koenigin: [1, .10, .16] };
const AURA: Record<keyof typeof FIGUR, number[]> = { gloeckner: [.26, .10, .36, .42, .12, .56, .02, .06, .05], koenigin: [.62, .20, .78, .02, .10, .03, .05, .12, .09] };
const AUGEN: Record<keyof typeof FIGUR, P[]> = { gloeckner: [[416, 276], [476, 275]], koenigin: [[394, 261], [432, 269]] };
/** Bildpunkt eines Orts der Vorlage auf dem Kampfplatz. */
export function ort(st: Stage, n: keyof typeof FIGUR, a: Actor, knochen: string, p: P): P { const [x, y] = a.at(0), F = FIGUR[n].p, m = a.scale * MASS[n]; void st; try { const q = F.punkt(knochen, p); return [x + q[0] * m, y + q[1] * m]; } catch { return [x, y - 200]; } }
export function figur(n: keyof typeof FIGUR): NonNullable<Actor['zeichner']> {
  const F = FIGUR[n], C = LICHT[n];
  return (st, a, x, y, sy, o, die, born) => {
    const t = st.t, c = a.clip, ruf = F.ruf && t - F.ruf.t0 < F.ruf.dauer ? F.ruf : null, m = a.scale * MASS[n], u = stufe(0, .8, t - F.seit), wild = F.seit < 0 ? 0 : F.wild ? u : 1 - u;
    // Ruhe in zwölf Blättern je Sekunde, schnelle Bewegung in vierundzwanzig: wirkt gezeichnet
    const schnell = !!c || !!a.dead || !!ruf, b = `${Math.floor(t * (schnell ? 24 : 12))}|${schnell}|${st.r.quality}`;
    if (b !== F.blatt) { F.blatt = b; const L: Lage = { t, ruhig: st.calm, wild, ...(c?.n === 'a' ? { a: { q: t - c.t0, hit: c.hit, back: c.back } } : {}), ...(c?.n === 't' ? { z: t - c.t0 } : {}), ...(ruf ? { ruf: { q: t - ruf.t0, dauer: ruf.dauer } } : {}), ...(a.dead ? { tod: t - a.dead } : {}) }; const H = n === 'gloeckner' ? gloeckner(L) : koenigin(L).H; st.r.heroPic(HB.n + 2, F.p.male(H, Math.max(.7, 1.7 * st.r.quality), HB)); }
    const k = (1 - die) * born, puls = st.calm ? 1 : .88 + .12 * Math.sin(t * (2.6 + 3 * wild)), lebt = !a.dead;
    if (lebt) for (const [i, e] of AUGEN[n].entries()) { const q = F.p.punkt('kopf', e), X = x + q[0] * m, Y = y + q[1] * m, g = n === 'gloeckner' ? 1 : .42; st.r.add.glow(X, Y, (30 + 14 * wild) * g, C, (.5 + .35 * wild) * puls * k, .8); st.r.add.glow(X, Y, 9 * g, [1, 1, .85], .5 * puls * k, .7);
      // Glut zieht aus den Augen nach hinten weg
      if (!st.calm) for (let j = 0; j < 9; j++) { const v = ((t * .55 + j / 9 + i * .4) % 1 + 1) % 1; st.r.add.glow(X + (8 + 34 * v) * g * (i ? 1 : .6), Y - 46 * v * g + 5 * Math.sin(v * 7 + t * 2 + i), (4 + 9 * v) * g, C, (.22 + .25 * wild) * (1 - v) * Math.min(1, v * 6) * k, 1.1); } }
    st.r.lights.push({ x: x - 60, y: y - 190, r: 440, s: (.26 + .22 * wild) * k * puls, c: C }); st.r.add.glow(x, y + 4, 220, C, (.10 + .06 * wild) * k, .16);
    st.r.sprites.push({ atlas: 'hero', f: String(HB.n + 2), x, y, z: sy, rot: a.dead ? 0 : o.rot * .6, sq: o.sq, scale: m, flip: 1, al: a.al * born, hi: Math.max(o.hi, .5), wh: o.wh, die, tint: o.tint, rim: C, left: false, ghost: 0, aura: a.dead ? .15 : (.5 + .4 * wild) + (st.calm ? 0 : .05 * Math.sin(t * 3)), auraM: AURA[n] });
  };
}
