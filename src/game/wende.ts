/** Was von großen Momenten bleibt: Eine schwere Kette schiebt ihr Ziel über den Boden (`wankt`), bei halbem Leben kippt der Bosskampf (`umschwung`), nach dem Sieg kommt das Licht zurück (`aufatmen`).
 *  Alles nur Anzeige, die Regeln in `core` wissen nichts davon. */
import * as N from './natur.ts';
import { zeige, type Satz } from './posen.ts';
import { RAUM } from './raumlicht.ts';
import { schweben } from './zerfall.ts';
import type { V3 } from './gl.ts';
import { w2s, type Actor, type Stage } from './stage.ts';

const weich = (q: number): number => { const k = Math.max(0, Math.min(1, q)); return k * k * (3 - 2 * k); };
/** Wer sitzt, hängt, steckt oder zu groß ist, rutscht nicht. */ const FEST = new Set(['fee', 'menschenfresser', 'ofen', 'spiegel', 'licht', 'tod']);

/** Das Ziel einer schweren Kette rutscht zurück, reißt den Boden auf, wankt und kommt wieder nach vorn. k: 0 bis 1. */
export function wankt(st: Stage, a: Actor, k: number): void {
  if (a.dead || a === st.hero || a.fest || FEST.has(a.sprite) || st.calm || st.tempo > 2.5 || k <= 0) return;
  const d = a.left ? -1 : 1, weit = d * (.75 + 1.75 * k), rutscht = .34, steht = rutscht + .16 + .3 * k, dur = steht + .5, boden = !a.float;
  const lage = (q: number): number => q < rutscht ? 1 - (1 - q / rutscht) ** 3 : q < steht ? 1 : 1 - weich((q - steht) / (dur - steht));
  st.mod(a, dur, (_, q, o) => { const l = lage(q); o.x += weit * l; o.rot += d * (.07 + .07 * k) * Math.exp(-q * 2.4) * Math.cos(q * 9) * Math.min(1, (dur - q) * 5) * Math.min(1, q * 14); o.sq *= 1 - .07 * k * Math.exp(-q * 7) * Math.sin(Math.min(1, q * 9) * Math.PI); });
  if (!boden) return;
  // Zwei Furchen, wo die Füße schleifen, Staub und Splitter fliegen in Rutschrichtung
  let nr = 0; st.run(rutscht, q => { const soll = Math.ceil(q / rutscht * 9); for (; nr < soll; nr++) { const x = a.x + weit * lage(nr / 9 * rutscht); for (const f of [-.24, .2]) { const [u, v] = w2s(x + f, a.y + f * .5); st.r.arena.spur('russ', u, v + 4, 17 + 12 * k, .5 + .3 * k, 1.9); } if (nr % 3 === 0) { const [u, v] = w2s(x, a.y); N.staub(st, u, v, { r: 70 + 90 * k, al: .34 + .2 * k, dur: .9 }); } } });
  const [x, y] = a.at(0); N.funken(st, x, y - 6, Math.round(12 + 26 * k), { tempo: [120, 520 + 300 * k], boden: y + 10, leben: [.25, .7] }); st.kamera.ruck(st.t, d > 0 ? 0 : Math.PI, 14 + 24 * k);
}

/** Zeichnung der Wut aus dem Blatt _moment, wo ein Boss eine hat. */
const WUT: Record<string, string> = { teufel: 'm2', nixe: 'm2', frost: 'm2', marionette: 'm2', geist: 'm2', maus: 'm2', einhorn: 'm2', taenzerin: 'm2', froschkoenig: 'm2', ilsebill: 'm2', kater: 'm2', machandel: 'm2', heinrich: 'm2', hans: 'm1' };
/** Der Boss ist zur Hälfte besiegt: Die Lichter des Orts gehen aus, er bäumt sich auf, und sie kommen in seiner Farbe zurück, bis zum Ende des Kampfs. Gibt zurück, wie lange der Kampf dafür stehen bleibt. */
export function umschwung(st: Stage, a: Actor): number {
  const R = RAUM[a.sprite]; if (!R) return 0; const r = st.r, tod = a.sprite === 'tod', kurz = st.tempo > 2.5, c = R.pal[1], schnee = /rosen|winter/.test(st.world.ort) ? .45 : 1 /* heller Boden brennt sonst aus */, viele = a.sprite === 'licht' /* welches Irrlicht das echte ist, darf hier niemand verraten */, [x, y] = viele ? [1420, 430] : a.at(a.size * .55), boden = viele ? 640 : a.at(0)[1], da = kurz || st.calm ? 0 : .55;
  r.wut = c; r.wutK = 0; const t0 = st.t;
  // Bleibt bis zum Sieg: Licht der Lampen, des Monds und der Dunst in seiner Farbe, etwas treibt durch die Luft
  let naechst = da + .6, weg: number | null = null; st.run(1e6, q => {
    r.licht = q < da ? 1 - .9 * weich(q / .22) : 1 - .9 * Math.exp(-(q - da) * 7) + (kurz || st.calm ? 0 : .9 * schnee * Math.exp(-(q - da) * 1.6)); if (st.siegt) { weg ??= st.t; r.wutK = (tod ? .45 : .85) * (.4 + .6 * schnee) * Math.exp(-(st.t - weg) * 1.4); return; } r.wutK = (tod ? .45 : .85) * (.4 + .6 * schnee) * weich((q - da) / .4) * (st.calm ? 1 : .94 + .06 * Math.sin(q * 1.7));
    if (!tod && !st.calm && st.tempo < 2.5 && q > naechst) { naechst = q + 1.5; schweben(st, 960, 560, [900, 260], 12, R.schwebt === 'glas' || R.schwebt === 'gold' ? 'licht' : R.schwebt, R.pal, { wind: [R.wind[0] * 1.6 - 30, R.wind[1] - 20], dur: 3.2, boden: 860, ...(R.farbe ? { farbe: R.farbe } : {}) }); }
  });
  if (kurz || st.calm) return 0;
  st.dimTo = 1; const b = WUT[a.sprite]; if (b && t0 >= (a.benommen ?? 0)) { const p = { b }, T: Satz[] = [{ bis: .16, p, sq: .92 }, { bis: da, p, sq: .95, zittert: .8 }, { bis: da + .12, p, sq: 1.07, gross: 1.05, zittert: 1.2 }, { bis: da + .75, p, sq: 1.02, gross: 1.03, zittert: .7 }]; zeige(st, a, T, [0, 0], .3); }
  else if (!viele) st.mod(a, da + .7, (_, q, o) => { o.sq *= q < da ? 1 - .07 * weich(q / .2) : 1 + .08 * Math.exp(-(q - da) * 4); o.x += (Math.floor(q * 24) % 2 ? 1 : -1) * .03; });
  st.kamera.fahrt(st.t, x, y, .2, .3, .55, .8);
  st.after(da, () => {
    st.dimTo = 0; st.licht(x, y, 1500, c, 2.1 * schnee, 1.5); r.lights.push({ x, y, r: 900, s: 2, c: R.pal[0] }); st.run(.8, (_, p) => { const s = (1 - p) ** 2 * .9 * schnee; for (let i = 0; i < 3; i++) r.wetter[i]! += c[i]! * s; });
    if (tod) return; N.druck(st, x, boden, 1100, 1.5, ...(schnee < 1 ? [[.42, .46, .56] as V3] : [])); st.shake(26); st.kamera.ruck(st.t, Math.PI, 40);
    schweben(st, x, y, [520, 300], 70, R.schwebt, R.pal, { wind: [R.wind[0] * 2 - 160, R.wind[1] - 60], dur: 2.6, boden, ...(R.farbe ? { farbe: R.farbe } : {}), ...(R.schwer ? { schwer: R.schwer } : {}) });
    // Der Wind seiner Wut fegt über den Platz und trifft den Helden
    const [hx, hy] = st.hero.at(0); st.after(.22, () => N.staub(st, hx + 60, hy, { r: 200, al: .4, dur: 1.2 })); st.mod(st.hero, .7, (_, q, o) => { const w = Math.sin(Math.min(1, q / .7) * Math.PI); o.x -= .22 * w; o.rot -= .05 * w; }, .2);
  });
  return da + .85;
}

/** Gewonnen: Die Farbe des Bosses weicht, der Mond kommt durch und die Lichter des Orts brennen heller, die Kamera geht langsam zum Helden. */
export function aufatmen(st: Stage, boss: boolean, dauer: number): void {
  if (st.tempo > 2.5) return; const r = st.r, von = r.licht; st.run(1e6, q => { r.licht = von + ((boss ? 2.4 : 1.9) - von) * weich(q / Math.max(1, dauer * .7)); }); if (st.calm) return;
  const [x, y] = w2s(st.hero.x + .5, st.hero.y, 1.2), los = boss ? Math.max(0, dauer - 1.9) : 0; st.kamera.schaut(); st.after(los, () => st.kamera.fahrt(st.t, x, y, .24, boss ? 1.1 : .7, 3, 1));
}
