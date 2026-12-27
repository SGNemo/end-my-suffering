/** Fotorealistische Bausteine für alle Effekte: Feuerball, Flamme, Rauch, Staub, Funken, Bruchstücke, Flüssigkeit, Lichtkegel, Druckwelle, Einschlag.
 *  Feuer, Rauch und Spritzer sind gerechnete Bildfolgen (tools/art/natur/), Rauch, Bruchstücke und Flüssigkeit nehmen das Licht der Szene an.
 *  Regeln: Je Effekt EIN kräftiges Licht (st.licht oder r.lights.push), den Boden hellt der Schauplatz selbst auf. Alles kennt `k` (Größe und Menge: kleine Gegner .5, Held 1, Bosse 1.5).
 *  Die gemeinsame Obergrenze steckt hier: Wird es zu viel, verblasst zuerst der älteste Rauch (`raum`), Teilchen werden weniger (`anzahl`). */
import { K } from './shaders.ts';
import type { V3 } from './gl.ts';
import type { Ort } from './world.ts';
import type { Pal, Stage } from './stage.ts';

const rnd = (a = 0, b = 1) => a + (b - a) * Math.random(), many = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: Math.max(0, Math.round(n)) }, (_, i) => f(i));
const klemm = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const GLUT: Pal = [[1, .93, .70], [1, .46, .09], [.62, .09, .01]], ASCHE: V3 = [.34, .31, .32], ERDE: V3 = [.42, .36, .31];

/** Höchstens so viele Bildschirme voll Rauch und Feuer je Bild, höchstens so viele Teilchen zugleich. */
export const GRENZE = { flaeche: 5.5, teile: 760 };
const B = { t: -1, jetzt: 0, k: 1, teile: 0, vorher: 0 };
const takt = (st: Stage): void => { if (st.t === B.t) return; if (st.t < B.t) { B.k = 1; B.jetzt = 0; } B.k += (Math.min(1, GRENZE.flaeche / Math.max(.01, B.jetzt)) - B.k) * .35; B.t = st.t; B.jetzt = 0; B.vorher = B.teile; B.teile = 0; };
/** Meldet eine Fläche an. alter 0..1: wie weit der Effekt schon abgelaufen ist. Gibt die erlaubte Deckkraft zurück. */
export const raum = (st: Stage, rx: number, ry: number, alter = 0): number => { takt(st); B.jetzt += Math.abs(rx * ry) * 4 / 2073600; return klemm((B.k * 1.25 - alter) / .25); };
const anzahl = (st: Stage, n: number): number => { takt(st); return Math.ceil(n * klemm((GRENZE.teile - B.vorher) / (GRENZE.teile * .4), .15, 1)); };

export const RAUCH = 0, LEUCHT = 1;
/** Ein Blatt einer Bildfolge. buch: 0 Feuerball, 1 Flamme, 2 Staub am Boden. */
export const blatt = (st: Stage, buch: number, f: number, x: number, y: number, rx: number, ry: number, was: number, s: number, pal: readonly [V3, V3, V3], al: number, rot = 0): void => (was ? st.r.add : st.r.front).box(K.BUCH, x, y, rx, ry, s > .5 ? 1 : -1, 1, [klemm(f, 0, 63.99), buch, was, s], pal[0], pal[1], pal[2], al, rot);

export interface Wolke { /** Halbmesser */ r?: number; farbe?: V3; /** Deckkraft */ al?: number; dur?: number; /** steigt um so viele Punkte je Sekunde */ steig?: number; /** verteilt sich so weit */ weit?: number; /** treibt zur Seite, Punkte je Sekunde */ zieht?: number; n?: number; delay?: number; k?: number; /** weich einblenden (Atem, Nebel) statt aufplatzen */ sanft?: boolean; }
/** Was aus Rauch und Staub wird: Er hängt danach in der Luft der Arena, Violettes als Gas. */
const bleibt = (st: Stage, f: V3, x: number, y: number, r: number, menge: number): void => { const gas = f[2] > f[1] * 1.6 && f[2] > f[0] * 1.15, blut = f[0] > f[1] * 3; if (!blut) st.r.arena.qualm(gas ? 'gas' : f[0] > f[2] * 1.2 ? 'staub' : 'rauch', x, y, r, gas ? menge * .45 : menge); };
/** Rauch oder Nebel, quillt und löst sich auf. Farbe ist die Farbe des Rauchs, hell wird er nur im Licht. */
export function rauch(st: Stage, x: number, y: number, o: Wolke = {}): void {
  { const f = o.farbe ?? ASCHE, k = o.k ?? 1; st.after((o.delay ?? 0) + (o.dur ?? 1.6) * .3, () => bleibt(st, f, x, y - (o.steig ?? 45) * .4, ((o.r ?? 90) * 1.5 + (o.weit ?? 60)) * k, (o.al ?? .8) * (o.n ?? 3) * .085)); }
  const k = o.k ?? 1, r = (o.r ?? 90) * k, weit = (o.weit ?? 60) * k, dur = o.dur ?? 1.6, f = o.farbe ?? ASCHE, P = many(o.n ?? 3, i => { const w = rnd(0, 6.28), d = i ? rnd(.35, 1) : 0; return { x: Math.cos(w) * d, y: Math.sin(w) * d * .55, s: rnd(), r: rnd(.75, 1.2), v: rnd(.7, 1.3), w: rnd(-.5, .5), t: rnd(0, .08) }; });
  st.run(dur, (q, p) => { for (const c of P) { const u = klemm(p + c.t), g = 1 - Math.exp(-q * 4), R = r * c.r * (o.sanft ? .7 + .6 * u : .62 + .55 * g), h = o.sanft ? Math.sin(Math.PI * Math.min(1, u)) : Math.min(1, q * 16) * (1 - u) ** .8; const a = (o.al ?? .8) * h * raum(st, R, R, u);
    if (a > .01) blatt(st, 0, 15 + 46 * u ** .8, x + c.x * weit * (.35 + .65 * g) + (o.zieht ?? 0) * q * c.v, y + c.y * weit * (.35 + .65 * g) - (o.steig ?? 45) * q * c.v, R, R, RAUCH, c.s, [f, f, f], a, c.w); } }, o.delay ?? 0);
}
/** Staub und Erde am Boden: ein Kranz, der flach nach außen rollt. y ist der Boden. */
export function staub(st: Stage, x: number, y: number, o: Wolke = {}): void {
  const k = o.k ?? 1, r = (o.r ?? 200) * k, dur = o.dur ?? 1.3, f = o.farbe ?? ERDE, P = many(o.n ?? 2, i => ({ s: i % 2 ? rnd(0, .49) : rnd(.51, 1), r: i ? rnd(.6, .85) : 1, x: i ? rnd(-.35, .35) : 0, t: i * .04 }));
  st.run(dur + .1, q => { for (const c of P) { const p = (q - c.t) / dur; if (p < 0 || p > 1) continue; const R = r * c.r * 1.25, a = (o.al ?? .85) * Math.min(1, q * 20) * (1 - p) ** .7 * raum(st, R, R * .5, p); if (a > .01) blatt(st, 2, 63 * p ** .62, x + c.x * r + (o.zieht ?? 0) * q, y - R * .5 + R * .16, R, R * .5, RAUCH, c.s, [f, f, f], a); } }, o.delay ?? 0);
}
export interface Knall { /** Wie stark es von innen leuchtet, 1 ist Feuer, .3 ein Schwall Gas */ glut?: number; r?: number; pal?: Pal; /** Farbe des Rauchs danach */ rauch?: V3; dur?: number; delay?: number; k?: number; /** ohne Licht, wenn der Aufrufer eins setzt */ dunkel?: boolean; }
const mischV = (a: V3, b: V3, h: number): V3 => [a[0] + (b[0] - a[0]) * h, a[1] + (b[1] - a[1]) * h, a[2] + (b[2] - a[2]) * h];
/** Feuerball, der aufquillt, abkühlt und als Rauch vergeht. */
export function explosion(st: Stage, x: number, y: number, o: Knall = {}): void {
  const r = (o.r ?? 230) * (o.k ?? 1), dur = o.dur ?? 1.25, pal = o.pal ?? GLUT, f = o.rauch ?? ASCHE, P = many(3, i => ({ s: i === 1 ? rnd(0, .49) : rnd(.51, 1), x: [0, -.52, .55][i]! * r, y: [0, .20, .12][i]! * r, r: [1, .62, .56][i]!, t: [0, .045, .08][i]!, w: [0, 1.25, -1.05][i]! + rnd(-.35, .35) }));
  st.run(dur + .1, q => { for (const c of P) { const p = (q - c.t) / dur; if (p < 0 || p > 1) continue; const F = 6 + 57 * p ** .78 /* die ersten Blätter sind noch eine glatte Kugel */, R = r * c.r * (1.12 + .25 * p) * (.62 + .38 * (1 - Math.exp(-(q - c.t) * 34))), X = x + c.x, Y = y + c.y - r * .28 * p, m = raum(st, R, R, p), h = Math.exp(-(q - c.t) * 13); if (m < .01) continue; const heiss: Pal = [mischV(pal[0], pal[1], h), mischV(pal[1], pal[2], h), pal[2]]; // zuerst weißglühend, dann kühlt es ab
    blatt(st, 0, F, X, Y, R, R, RAUCH, c.s, [f, pal[1], f], .92 * Math.min(1, .3 + (q - c.t) * 6) /* erst Glut, dann Rauch */ * (1 - klemm((p - .45) / .55)) * m, c.w); blatt(st, 0, F, X, Y, R, R, LEUCHT, c.s, heiss, (o.glut ?? 1) * (st.calm ? .55 : 1.05 + 1.6 * h) * (1 - klemm((p - .3) / .45)), c.w); } }, o.delay ?? 0);
  st.after((o.delay ?? 0) + dur * .3, () => { bleibt(st, f, x, y - r * .3, r * 1.5, .55); st.r.arena.qualm('hitze', x, y - r * .2, r * 1.2, .45); });
  if (!o.dunkel) st.licht(x, y, r * 4.2, pal[1], 1.7, dur * .8, o.delay ?? 0);
}
const KOHLE: V3 = [.05, .035, .03];
export interface Flamme { breite?: number; pal?: Pal; amp?: number; /** 0..1, damit nicht alle gleich brennen */ saat?: number; tempo?: number; /** kleine ruhige Flamme wie an einer Kerze */ ruhig?: boolean; neigung?: number; }
/** Flamme mit Fuß bei (x, y). Je Bild aufrufen, dann brennt sie, solange man will. */
export function feuer(st: Stage, x: number, y: number, hoehe: number, o: Flamme = {}): void {
  const pal = o.pal ?? GLUT, s = o.saat ?? .7, amp = (o.amp ?? 1) * (st.calm ? .7 : 1), n = o.neigung ?? 0; if (o.ruhig) { st.r.add.box(K.KERZE, x, y - hoehe * .5, o.breite ?? hoehe * .5, hoehe * .5, 1, 1, [s, st.calm ? .3 : 1], pal[0], pal[1], pal[2], amp, n); return; }
  const H = hoehe * .72, W = o.breite ?? hoehe * .52; if (raum(st, W, H) < .01) return; const c = Math.cos(n), d = Math.sin(n), B1 = (st.t * 34 * (o.tempo ?? 1) + s * 640) % 64;
  if (hoehe > 110) blatt(st, 1, B1, x + H * .94 * d, y - H * .94 * c, W * 1.04, H * 1.03, RAUCH, s, [KOHLE, pal[2], KOHLE], .8 * Math.min(1, amp), n); // Ruß in der Flamme deckt die hell beleuchtete Welt dahinter ab, sonst wird das Feuer durchsichtig
  blatt(st, 1, B1, x + H * .94 * d, y - H * .94 * c, W, H, LEUCHT, s, pal, amp, n);
}
export interface Funken { pal?: Pal; /** von, bis in Punkten je Sekunde */ tempo?: [number, number]; /** von, bis in Bogenmaß, 0 rechts, negativ nach oben */ winkel?: [number, number]; leben?: [number, number]; /** Höhe des Bodens, dort prallen sie ab */ boden?: number; w?: number; schwer?: number; delay?: number; k?: number; }
/** Glühende Funken: fliegen schnell, prallen am Boden ab und kühlen von Weiß über die Farbe zu Dunkel ab. */
export function funken(st: Stage, x: number, y: number, n: number, o: Funken = {}): void {
  const k = o.k ?? 1, pal = o.pal ?? GLUT, t = o.tempo ?? [250, 1500], w = o.winkel ?? [0, 6.28], l = o.leben ?? [.25, 1], G = 1500 * (o.schwer ?? 1), dick = (o.w ?? 2.6) * .8; let vor = 0; let P: { x: number; y: number; u: number; v: number; l: number; w: number; b: number }[] | null = null;
  st.run(l[1], q => { P ??= many(anzahl(st, n * k * 1.7), () => { const a = rnd(...w), v = rnd(...t) * Math.sqrt(k); return { x, y, u: Math.cos(a) * v, v: Math.sin(a) * v, l: l[0] + (l[1] - l[0]) * Math.random() ** 1.7, w: (.30 + .95 * Math.random() ** 3.2) * dick, b: (o.boden ?? 1e9) + rnd(-14, 26) }; }); const dt = Math.min(.05, q - vor); vor = q;
    for (const p of P) { if (q > p.l) continue; B.teile++; const z = Math.exp(-(1.1 + 3.6 / (.5 + p.w)) * dt); /* kleine bremst die Luft stärker */ p.u += rnd(-900, 900) * dt; p.v += rnd(-900, 900) * dt; p.u *= z; p.v = p.v * z + G * dt; p.x += p.u * dt; p.y += p.v * dt; if (p.y > p.b && p.v > 0) { p.y = p.b; p.v *= -.42 * rnd(.6, 1); p.u *= .6; }
      const h = 1 - q / p.l, s = .021, m = h > .5 ? pal[0] : pal[1]; st.r.lines.seg(K.FUNKE, p.x - p.u * s, p.y - p.v * s, p.x, p.y, Math.max(.7, p.w * (.45 + .55 * h)), 7, m, h > .25 ? pal[1] : pal[2], pal[2], Math.min(1, h * 2.4) * (.8 + .2 * Math.sin(q * 60 + p.l * 90))); } }, o.delay ?? 0);
}
/** Glut, die in der Luft treibt und langsam verglüht. */
export function glut(st: Stage, x: number, y: number, n: number, o: { pal?: Pal; weit?: number; steig?: number; dur?: number; zieht?: number; delay?: number; k?: number } = {}): void {
  const k = o.k ?? 1, pal = o.pal ?? GLUT, dur = o.dur ?? 1.8, weit = (o.weit ?? 70) * k, S = many(anzahl(st, n), () => ({ x: rnd(-1, 1) * weit, y: rnd(-.5, .5) * weit, v: rnd(.35, 1.2) * (o.steig ?? 170), l: rnd(.45, 1) * dur, s: rnd(0, 6.28), a: rnd(8, 42), w: (.9 + 2.1 * Math.random() ** 2.5) * Math.sqrt(k), t: rnd(0, .15) }));
  st.run(dur + .15, q0 => { for (const c of S) { const q = q0 - c.t; if (q < 0 || q > c.l) continue; B.teile++; const f = (t: number): [number, number] => [x + c.x + (o.zieht ?? 0) * t + c.a * (Math.sin(c.s + t * 4.2) + .5 * Math.sin(c.s * 2 + t * 9.5)) * Math.min(1, t * 2), y + c.y - c.v * t * (1 - .25 * t / dur)], a = f(Math.max(0, q - .03)), b = f(q), h = 1 - q / c.l; st.r.lines.seg(K.FUNKE, a[0], a[1], b[0], b[1], c.w * (.35 + .65 * h), 7, h > .5 ? pal[0] : pal[1], pal[1], pal[2], Math.min(1, h * 2) * (.72 + .28 * Math.sin(c.s * 9 + q * 23))); } }, o.delay ?? 0);
}
/** Woraus Bruchstücke sind: dunkle und helle Seite, Glanz, Form (0 kantig, 1 Span, 2 Krume, 3 Fetzen), Länge zu Breite, wie schwer. */
export const STOFF = {
  stein: { c: [[.17, .16, .20], [.62, .60, .62]], glanz: .1, form: 0, lang: 1.2, schwer: 1 }, holz: { c: [[.13, .07, .035], [.58, .38, .21]], glanz: .08, form: 1, lang: 3.4, schwer: .85 }, stroh: { c: [[.24, .17, .05], [.85, .68, .30]], glanz: .1, form: 1, lang: 8, schwer: .3 },
  blech: { c: [[.10, .11, .14], [.60, .64, .72]], glanz: 1.2, form: 0, lang: 1.7, schwer: 1 }, glas: { c: [[.10, .14, .20], [.55, .68, .82]], glanz: 1.8, form: 0, lang: 1.9, schwer: .95 }, wachs: { c: [[.42, .33, .20], [.95, .87, .68]], glanz: .5, form: 2, lang: 1.2, schwer: .8 },
  krume: { c: [[.20, .09, .03], [.66, .37, .16]], glanz: .05, form: 2, lang: 1.1, schwer: .8 }, fetzen: { c: [[.07, .06, .08], [.36, .32, .38]], glanz: .04, form: 3, lang: 1.4, schwer: .28 }, knochen: { c: [[.34, .29, .22], [.92, .87, .76]], glanz: .35, form: 1, lang: 2.4, schwer: .9 }, gold: { c: [[.30, .16, .03], [1, .76, .28]], glanz: 1.6, form: 0, lang: 1.3, schwer: 1 },
} as const satisfies Record<string, { c: readonly [V3, V3]; glanz: number; form: number; lang: number; schwer: number }>;
/** Was ein Schlag aus dem Boden reißt, je Ort: dunkle und helle Seite, Form, Länge zu Breite. Gilt überall, wo kein Stoff genannt ist. */
const BODEN: Partial<Record<Ort, readonly [V3, V3, number, number]>> = { kueste: [[.065, .05, .04], [.36, .30, .24], 1, 3.1], wald: [[.09, .055, .035], [.44, .31, .21], 2, 1.25], moor: [[.06, .055, .04], [.34, .31, .22], 2, 1.3], schloss: [[.17, .15, .17], [.74, .69, .66], 0, 1.5], stadt: [[.11, .12, .13], [.50, .52, .53], 0, 1.25], lebkuchen: [[.10, .05, .03], [.46, .27, .15], 2, 1.15], hoehle: [[.09, .085, .10], [.46, .44, .46], 0, 1.4], dach: [[.07, .08, .10], [.40, .43, .50], 0, 2.3], schlaf: [[.14, .11, .09], [.56, .47, .38], 0, 1.35], gang: [[.09, .05, .03], [.42, .27, .16], 1, 3.1], theater: [[.08, .05, .035], [.40, .27, .18], 1, 3.1], hoelle: [[.08, .06, .06], [.40, .33, .34], 0, 1.6], thronsaal: [[.09, .08, .065], [.46, .42, .35], 0, 1.4], ballsaal: [[.07, .042, .03], [.40, .25, .16], 1, 3.1], speicher: [[.07, .045, .03], [.38, .26, .17], 1, 3.1], gruft: [[.08, .07, .10], [.44, .41, .50], 0, 1.5], winter: [[.30, .37, .47], [.82, .89, .96], 0, 1.2], rosen: [[.30, .34, .44], [.84, .87, .94], 0, 1.2], hohlweg: [[.09, .045, .028], [.42, .22, .13], 2, 1.3], dorf: [[.10, .11, .125], [.48, .51, .56], 0, 1.3], machandel: [[.07, .065, .07], [.40, .41, .44], 0, 1.3], birken: [[.10, .07, .035], [.50, .38, .19], 2, 1.25], dorn: [[.08, .045, .03], [.40, .26, .18], 2, 1.25], brunnen: [[.10, .11, .10], [.46, .48, .42], 0, 1.4], teich: [[.05, .055, .045], [.30, .33, .27], 2, 1.3] };
export interface Bruch { stoff?: keyof typeof STOFF; /** eigene Farben statt derer des Stoffs: dunkel, hell */ farbe?: readonly [V3, V3]; kraft?: number; r?: [number, number]; winkel?: [number, number]; /** glüht nach, in dieser Farbe */ glut?: V3; /** wie lange sie liegen bleiben */ liegt?: number; delay?: number; k?: number; }
/** Bruchstücke drehen sich, nehmen Licht an, prallen auf, werfen Schatten und bleiben kurz liegen. */
export function splitter(st: Stage, x: number, y: number, boden: number, n: number, o: Bruch = {}): void {
  const k = o.k ?? 1, ort = o.stoff || o.farbe ? undefined : BODEN[st.world.ort], M = ort ? { ...STOFF.stein, form: ort[2], lang: ort[3] } : STOFF[o.stoff ?? 'stein'], [c0, c1] = ort ?? o.farbe ?? STOFF[o.stoff ?? 'stein'].c, kr = (o.kraft ?? 1) * Math.sqrt(k), w = o.winkel ?? [-2.7, -.45], r = o.r ?? [8, 24], G = 1650 * (.35 + .65 * M.schwer), z = M.schwer < .5 ? 2.6 : .5, liegt = o.liegt ?? .9, dur = 1.1 + liegt; let vor = 0;
  let P: { x: number; y: number; u: number; v: number; r: number; w: number; d: number; s: number; b: number; ruht: boolean }[] | null = null;
  st.run(dur, q => { P ??= many(anzahl(st, n * k * 1.9), () => { const a = rnd(...w), g = Math.random() ** 3.4, v = rnd(260, 980) * kr * (1.25 - .5 * g); /* viel Kleines, wenig Großes, Kleines fliegt weiter */ return { x, y, u: Math.cos(a) * v, v: Math.sin(a) * v, r: (r[0] * .38 + (r[1] * .92 - r[0] * .38) * g) * Math.sqrt(k), w: rnd(0, 6.28), d: rnd(-17, 17), s: rnd(), b: boden + rnd(-18, 40), ruht: false }; }); const dt = Math.min(.05, q - vor); vor = q; const al = 1 - klemm((q - dur + .5) / .5);
    for (const p of P) { B.teile++; if (!p.ruht) { const e = Math.exp(-z * dt); p.u *= e; p.v = p.v * e + G * dt; p.x += p.u * dt; p.y += p.v * dt; p.w += p.d * dt; if (p.y > p.b && p.v > 0) { p.y = p.b; if (p.v < 130) p.ruht = true; p.v *= -.34; p.u *= .55; p.d *= -.5; } }
      const h = klemm((p.b - p.y) / 260), L = Math.sqrt(M.lang), platt = p.ruht ? .62 : .45 + .55 * Math.abs(Math.sin(p.w * 1.7 + p.s * 9)); st.r.img.box(K.FLECK, p.x + 10 * h, p.b + 4, p.r * L * (1.1 + h), p.r * .4 * (1.1 + h), 1, 1, [p.s * 50], [0, 0, 0], [0, 0, 0], undefined, .55 * (1 - h) * al);
      st.r.front.box(K.STUECK, p.x, p.y - p.r * .3, p.r * L * 1.15, p.r / L * 1.15 * platt, 1, 1, [p.s, p.w, M.glanz, M.form], c0, c1, undefined, al, p.w); if (o.glut && q < 1.1) st.r.add.glow(p.x, p.y, p.r * 2.4, o.glut, .8 * (1 - q / 1.1)); } }, o.delay ?? 0);
}
export interface Guss { r?: number; farbe?: V3; /** 0 matt, 1 nass */ glanz?: number; /** 1 nach rechts, -1 nach links */ dir?: number; dur?: number; /** leuchtet durch (Gelee, Saft, Gift) */ durch?: number; boden?: number; delay?: number; k?: number; rot?: number; }
/** Flüssigkeit spritzt aus (x, y), zieht Fäden, reißt in Tropfen und hinterlässt nasse Flecken. */
export function spritzer(st: Stage, x: number, y: number, o: Guss = {}): void {
  const dir = o.dir ?? 1, h = st.hero, amHelden = !!h && Math.abs(x - h.at(1)[0]) < 70 && Math.abs(y - h.at(1.35)[1]) < 130, R = (o.r ?? 190) * (o.k ?? 1) * (amHelden ? .9 : 1); if (amHelden) { x += dir * 40; y -= 26; } // Am Helden liegt es hinter ihm (Ebene `img`), er selbst bleibt zu sehen
  const dur = o.dur ?? .62, f = o.farbe ?? [.40, .008, .02], s = Math.sin(o.rot ?? 0), c = Math.cos(o.rot ?? 0), dx = .52 * R, dy = -.32 * R; // Austritt liegt im Bild links unten
  st.run(dur, (_, p) => { const a = raum(st, R, R, p * .5) * (1 - klemm((p - .46) / .5)), W = R * (1 + .10 * p), H = R * (1 - .16 * p * p); /* der Bogen kippt nach außen und fällt, er steht nie in der Luft */ if (amHelden && st.einschlag && performance.now() - st.einschlag.t0 < st.einschlag.dur) return; (amHelden ? st.r.img : st.r.front).box(K.NASS, x + dir * (dx * c - dy * s + R * .16 * p), y + dx * s + dy * c + R * .62 * p * p, W, H, dir, 1, [63 * p ** .8, o.glanz ?? 1, dir, o.durch ?? .15], f, f, undefined, a, dir * ((o.rot ?? 0) + .34 * p * p)); }, o.delay ?? 0);
  if (o.boden !== undefined) for (let i = 0, n = Math.min(7, Math.ceil(R / 34)); i < n; i++) { const blut = f[0] > .3 && f[1] < .05 && f[2] < .05, gift = f[2] > f[0] * 1.5 && f[1] < .1; st.fleck(x + dir * R * rnd(.05, 1.45), o.boden + rnd(-20, 38), R * rnd(.06, .19), gift ? 1 : 0, (o.delay ?? 0) + dur * rnd(.45, .95), blut || gift ? undefined : f); }
}
/** Lichtkegel im Dunst von (x0, y0) nach (x1, y1), am Ende so breit wie `breite`. Je Bild aufrufen. */
export function kegel(st: Stage, x0: number, y0: number, x1: number, y1: number, breite: number, farbe: V3, amp = 1, anfang = .12): void {
  const l = Math.hypot(x1 - x0, y1 - y0); if (raum(st, l / 2, breite) > .01) st.r.add.box(K.KEGEL, (x0 + x1) / 2, (y0 + y1) / 2, l / 2, breite, 1, 1, [anfang, x0 * .001], farbe, farbe, farbe, amp * (st.calm ? .7 : 1), Math.atan2(y1 - y0, x1 - x0));
}
/** Druckwelle: verzerrt das Bild, schiebt Gras und Nebel weg und reißt Staub mit. y ist der Boden. */
export function druck(st: Stage, x: number, y: number, r = 500, kraft = 1, farbe: V3 = ERDE): void { st.welle(x, y - 30, r, 22 * kraft, .3 + r / 2600); st.world.druck(x, y, 1.6 * kraft, st.t); staub(st, x, y, { r: r * .55, farbe, al: .7 * Math.min(1, kraft), dur: 1 + r / 1400 }); }
export interface Schuss { r?: number; pal?: Pal; /** wie hoch der Bogen ist */ bogen?: number; delay?: number; k?: number; /** kaltes Licht ohne Flammen */ licht?: boolean; }
/** Feuer- oder Lichtkugel mit Schweif von a nach b. Der Einschlag am Ende ist Sache des Aufrufers (gleiche Dauer). */
export function kugel(st: Stage, a: readonly [number, number], b: readonly [number, number], dur: number, o: Schuss = {}): void {
  const r = (o.r ?? 34) * (o.k ?? 1), pal = o.pal ?? GLUT, h = o.bogen ?? 60, s = rnd(0, 60), ort = (u: number): [number, number] => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - h * 4 * u * (1 - u)]; let vor = 0;
  st.run(dur, (q, p) => { const [x, y] = ort(p), n = 9; for (let i = n; i >= 0; i--) { const u = p - i * .026 / Math.max(.3, dur); if (u < 0) continue; const [X, Y] = ort(u), k = 1 - i / (n + 1); st.r.add.box(K.BALL, X, Y - i * 1.4, r * (.45 + 1.05 * k), r * (.45 + 1.05 * k), 1, 1, [s + i * 3, (o.licht ? .25 : .15) + .62 * (1 - k)], pal[0], pal[1], pal[2], .55 * k); }
    st.r.add.glow(x, y, r * 2.6, pal[1], .8); st.r.add.glow(x, y, r * .8, pal[0], 1.4); st.r.lights.push({ x, y, r: r * 15, s: 1.3, c: pal[1] }); if (q - vor > .03) { vor = q; glut(st, x, y, 1, { pal, weit: r * .5, steig: 40, dur: .8 }); } }, o.delay ?? 0);
}
export interface Wucht { kraft?: number; pal?: Pal; /** Stoff der Bruchstücke, null ohne */ stoff?: keyof typeof STOFF | null; staub?: V3; delay?: number; }
/** Schwerer Einschlag am Boden: Staubkranz, Rauch, Bruchstücke, Funken, Druckwelle und ein Licht. y Treffer, boden Fuß. Wackeln und Einschlagbild setzt der Aufrufer. */
export function einschlag(st: Stage, x: number, y: number, boden: number, o: Wucht = {}): void {
  const k = o.kraft ?? 1, pal = o.pal ?? GLUT; st.after(o.delay ?? 0, () => { druck(st, x, boden, 420 * k, k, o.staub ?? ERDE); rauch(st, x, boden - 40 * k, { r: 95, weit: 130, n: 3, al: .6, dur: 1.5, steig: 60, k, farbe: o.staub ?? ASCHE }); if (o.stoff !== null) splitter(st, x, boden - 14, boden, 13, { k, stoff: o.stoff ?? 'stein' }); funken(st, x, y, 34, { k, pal, boden }); glut(st, x, boden - 50, 9 * k, { pal, weit: 90 * k }); st.licht(x, y, 760 * Math.sqrt(k), pal[1], 1.5, .5); });
}
