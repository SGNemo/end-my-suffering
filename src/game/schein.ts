/** Das Licht der Effekte. Jeder Stoff leuchtet anders: Ein Hieb ist ein harter Schlag, der mit der Klinge durchs Feld wandert, ein Blitz stottert,
 *  Feuer flackert lange nach, Blut pocht zweimal, Gift atmet. Alle haben dieselben drei Teile: weißer Kern, Farbe, tiefes Nachglühen.
 *  Boden, Kulisse, Schatten und Figuren antworten von selbst auf `r.lights`, hier wird nichts auf den Boden gemalt. */
import type { V3 } from './gl.ts';
import type { Pal, Stage } from './stage.ts';
import type { Ort } from './world.ts';

export type Stoff = 'schlag' | 'blitz' | 'feuer' | 'blut' | 'gift' | 'heil' | 'schild';
const e = (q: number, d: number): number => q < 0 ? 0 : Math.exp(-q / d), rein = (q: number, d: number): number => Math.min(1, q / d);
/** Helligkeit über die Zeit (Sekunden seit dem Einschlag), 1 ist der volle Schlag. `lang` streckt das Nachglühen, `ab` ist seine Dauer bei lang 1. */
const VERLAUF: Record<Stoff, { ab: number; f: (q: number, l: number) => number }> = {
  schlag: { ab: 1.2, f: (q, l) => .95 * e(q, .07) + .62 * e(q, .38 * l) },
  blitz: { ab: 1.5, f: (q, l) => Math.max(e(q, .05), .95 * e(q - .10, .05) * +(q >= .10), .7 * e(q - .21, .07) * +(q >= .21)) + .58 * e(q, .5 * l) },
  feuer: { ab: 1.7, f: (q, l) => rein(q, .045) * (.5 * e(q, .16) + .8 * e(q, .68 * l) * (.86 + .09 * Math.sin(q * 31) + .07 * Math.sin(q * 53 + 1))) },
  blut: { ab: 1.0, f: (q, l) => .85 * e(q, .11) + .6 * e(q - .24, .13) * rein(q - .20, .04) * +(q > .20) + .5 * e(q, .45 * l) },
  gift: { ab: 1.7, f: (q, l) => rein(q, .09) * e(q, .62 * l) * (.84 + .16 * Math.sin(q * 9)) },
  heil: { ab: 1.2, f: (q, l) => rein(q, .22) * e(Math.max(0, q - .22), .34 * l) },
  schild: { ab: .8, f: (q, l) => .8 * e(q, .06) + .62 * e(q, .32 * l) },
};
export interface Leuchten {
  /** Reichweite. Ab 1000 ist der ganze Platz zu sehen. */ r?: number; /** Kraft beim Einschlag */ s?: number; /** Nachglühen länger oder kürzer */ lang?: number;
  /** Höhe über dem Boden: Darunter liegen Lichtpfütze und Spiegelung. */ h?: number; /** Wandert, Punkte je Sekunde (kommt zur Ruhe). Die Schatten schwenken mit. */ vx?: number; vy?: number;
  /** Wetterleuchten hinter dem Platz, 0 bis 1. Nur für Blitze, kritische Hiebe und den letzten Schlag. */ wetter?: number; delay?: number;
}
/** Alles zusammen darf nur so hell werden, sonst brennt das Bild aus. Was schon leuchtet, macht den nächsten Schlag nicht heller, sondern bunter. */
const GRENZE = 2.6; /** Heller Boden wirft mehr Licht zurück und brennt sonst weiß aus, dunkle Erde schluckt es. */ export const STEIN: Partial<Record<Ort, number>> = { kueste: 1.1, dach: .9, machandel: 1.1, winter: .7, rosen: .74, wald: 1.15, moor: 1.15, hoehle: 1.3, schlaf: 1.2, gang: 1.1, theater: 1.1, hoelle: 1.1, hohlweg: 1.15, gruft: 1.1, thronsaal: 1, speicher: 1.1, ballsaal: 1.05, dorn: 1.2, birken: 1, brunnen: 1.05, dorf: 1.05, teich: 1.15 }; export const stein = (st: Stage): number => STEIN[st.world.ort] ?? 1;
/** Himmel, wenn es blitzt */ const KALT: V3 = [.70, .84, 1.08];
const jetzt = { t: -1, s: 0, vor: 0 };
const anteil = (t: number, s: number): number => { if (t !== jetzt.t) { jetzt.vor = t < jetzt.t || t - jetzt.t > .2 ? 0 : jetzt.s; jetzt.s = 0; jetzt.t = t; } jetzt.s += s; return Math.min(1, GRENZE / Math.max(.01, jetzt.vor)); };
const misch = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** Rot und Violett sind für das Auge dunkel. Sie bekommen mehr Kraft, damit der Platz bei jedem Stoff gleich gut zu sehen ist. */
export const farbe = (c: V3): V3 => { const g = Math.min(1.7, Math.max(1, .52 / (.25 * c[0] + .6 * c[1] + .15 * c[2]))); return [c[0] * g, c[1] * g, c[2] * g]; };

/** Ein Blitz zeigt die Welt in ihren eigenen Farben: Sein Licht ist fast weiß und wird erst beim Verglimmen golden (oder rot, violett). Farbig bleiben Blitz und Funken selbst. */
const HELL: V3 = [.86, .93, 1]; /** Feuer wirft mehr Gelb, als seine Flammen zeigen. Reines Orange schluckt der dunkle Boden. */ const WARM: V3 = [1, .66, .30];

/** Ein Licht je Einschlag. In einer Kette wird jedes Glied heller und reicht weiter als das davor (`st.kette`). */
export function leuchte(st: Stage, stoff: Stoff, x: number, y: number, pal: Pal, o: Leuchten = {}): void {
  const V = VERLAUF[stoff], l = o.lang ?? 1, weiss = stoff === 'blitz' ? 1 : 0, luft = misch(pal[1], HELL, .62 * weiss), satt = farbe(misch(misch(pal[1], pal[0], .22 * Math.min(1, pal[1][1] * 2.5) /* Rot bleibt rot, nicht rosa */), WARM, stoff === 'feuer' ? .6 : 0)), eng = 1 - .28 * Math.max(0, 1 - 2.5 * pal[1][1]), tief = farbe(misch(pal[2], pal[1], .35)); let an = -1, k = 1;
  st.run(V.ab * (.4 + .6 * l), (q, p) => {
    if (an < 0) { an = 1; k = 1 + .3 * st.kette; }
    // Das Licht der Seite kommt beim großen Blitz dazu, darum hier nicht zusätzlich heller
    const s0 = (o.s ?? 1.4) * k * V.f(q, l) * Math.min(1, (1 - p) * 5) * (st.calm ? .5 : 1); if (s0 < .02) return;
    const s = Math.min(2.1, s0 * anteil(st.t, s0)) * stein(st), weg = .16 * (1 - Math.exp(-q / .16)), c = weiss && q < .34 ? misch(HELL, satt, .12 + .7 * (q / .34) ** 1.5) : q < .07 ? misch(pal[0], satt, .25 + q / .1) : misch(satt, tief, .55 * Math.min(1, (q - .07) / (.7 * l)));
    const X = x + (o.vx ?? 0) * weg, Y = y + (o.vy ?? 0) * weg, R = (o.r ?? 800) * eng * (.72 + .28 * Math.min(1, V.f(q, l))) * (1 + .12 * st.kette), kalt = stoff === 'blitz' && R > 700;
    // Ein großer Blitz ist zweierlei: Gold nur am Einschlag, der Platz selbst liegt im kalten Himmelslicht, das von der Seite kommt und lange Schatten wirft
    st.r.lights.push({ x: X, y: Y, r: kalt ? Math.min(R, 700) : R, s, c, ...(o.h === undefined ? {} : { h: o.h }) }); if (kalt) st.r.lights.push({ x: X + (X > 960 ? -620 : 620), y: Y - 420, r: R * .92, s: s * .82, c: KALT, h: 420 });
    if (o.wetter && !st.calm) { const w = (st.r as { wetter?: number[] }).wetter, g = o.wetter * V.f(q, l) * k * eng ** 4; if (w) for (let i = 0; i < 3; i++) w[i] = Math.min(1.15, (w[i] ?? 0) + g * (stoff === 'blitz' ? misch(luft, KALT, .7) : pal[1])[i as 0 | 1 | 2]); }
  }, o.delay ?? 0);
}
