/** Gemalte Augen des Helden. malIris() ist überall dieselbe Iris: iris() legt sie als Textur auf die Figur, Augenbild malt die Großaufnahme ganz von Hand
 *  (Lider, dichte Wimpern, Braue, Strähnen vor dem Auge, harte Schattenflecken im Gesicht). */
type G = CanvasRenderingContext2D; type P = [number, number];
const TAU = Math.PI * 2, zufall = (i: number, k: number) => Math.abs(Math.sin(i * 91.3 + k * 47.9) * 43758.5) % 1;
const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const verlauf = (g: G, y0: number, y1: number, F: readonly (readonly [number, string])[]) => { const f = g.createLinearGradient(0, y0, 0, y1); for (const [s, q] of F) f.addColorStop(s, q); return f; };
/** Weiche Kurve durch alle Punkte (Catmull-Rom). */
function kurve(g: G, p: P[], weiter = false): void { if (!weiter) g.moveTo(...p[0]!); else g.lineTo(...p[0]!); for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(p.length - 1, i + 2)]!; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } }
/** Punkt auf einem Linienzug, t 0..1. */
function auf(p: P[], t: number): P { const x = Math.min(.9999, Math.max(0, t)) * (p.length - 1), i = Math.floor(x), u = x - i, a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(p.length - 1, i + 2)]!, f = (k: 0 | 1) => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u); return [f(0), f(1)]; }

/** #rrggbb mit Deckkraft. */
export const fa = (h: string, a = 1): string => `rgba(${[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',')},${a})`;
/** Mischt zwei Farben. */
export const misch = (a: string, b: string, t: number): string => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
/** Aussehen der Augen einer Figur. Neue Figur: augenart({ iris: irisAus('#ff2030'), ... }), alles Übrige kommt vom Helden. */
export interface Irisfarben { /** Verlauf von oben nach unten, sieben Farben. */ lauf: string[]; /** Dunkle Splitter, oben und unten. */ splitter: [string, string]; /** Strahlen um die Pupille, oben und unten. */ strahl: [string, string]; /** Lichtsee unten, außen und innen. */ see: [string, string]; ring: string; /** Spiegelung oben, am besten kalt gegen warm oder umgekehrt. */ himmel: string; saum: [string, string]; glanz: string; }
export interface Augenart {
  iris: Irisfarben; /** punkt: schwarzes Auge, statt der Pupille ein ruhiger weißer Lichtpunkt, keine weiteren Glanzlichter. spirale: aufgerollte Linie wie der Rüssel eines Falters. */ pupille: 'oval' | 'schlitz' | 'kreuz' | 'ringe' | 'punkt' | 'spirale';
  /** hoch: Öffnung des Lids (1 Held, 1.5 große Augen, .7 schmal). schraeg: Neigung nach außen (0 Held, plus steigt an, minus hängt). wimpern, braue: 1 wie der Held, 0 keine. */
  form: { hoch: number; schraeg: number; wimpern: number; braue: number };
  haut: { licht: string; schatten: string; tief: string; /** Glühende Kante zwischen Licht und Schatten. */ glut: string }; weiss: { oben: string; unten: string };
  haar: { dunkel: string; bahn: string; hell: string; kante: string }; frisur: 'straehnen' | 'wenig' | 'keine'; /** Schimmer in den Wimpern. */ schimmer: string;
  /** Licht aus dem Auge: Kern, Mitte, außen. */ licht: [string, string, string];
  /** Altes Gesicht: schweres Lid, Tränensäcke, Krähenfüße. 0 oder ohne Angabe keine, 1 sehr alt. */ falten?: number;
}
/** Alle Farben der Iris aus einer Grundfarbe. himmel ist die Spiegelung oben. */
export function irisAus(f: string, himmel = '#7a5cff'): Irisfarben {
  const w = '#ffffff', t = '#12031c'; return { lauf: [misch(f, t, .92), misch(f, t, .76), misch(f, t, .42), f, misch(f, w, .22), misch(f, w, .55), misch(f, w, .85)], splitter: [misch(f, t, .82), misch(f, t, .5)], strahl: [misch(f, w, .15), misch(f, w, .7)], see: [misch(f, w, .5), misch(f, w, .95)], ring: misch(f, himmel, .5), himmel, saum: [f, misch(f, w, .6)], glanz: misch(himmel, w, .6) };
}
export const HELD: Augenart = {
  iris: { lauf: ['#1c0630', '#4a0d3a', '#a82a14', '#ee6a06', '#ffa912', '#ffe04a', '#fff6bc'], splitter: ['#460628', '#a02e0a'], strahl: ['#ff7828', '#fff0a0'], see: ['#ffe260', '#fffdf0'], ring: '#ff468c', himmel: '#7a5cff', saum: ['#ff5a1c', '#ffd24a'], glanz: '#8cf0ff' }, pupille: 'oval',
  form: { hoch: 1, schraeg: 0, wimpern: 1, braue: 1 }, haut: { licht: '#f7c3a4', schatten: '#6f3763', tief: '#371746', glut: '#e8465a' }, weiss: { oben: '#4d3f86', unten: '#f4ecff' },
  haar: { dunkel: '#1d0e45', bahn: '#33198a', hell: '#6a45e0', kante: '#d9c8ff' }, frisur: 'straehnen', schimmer: '#be3a60', licht: ['#ffecaa', '#ffbe50', '#ff6030'],
};
export const augenart = (o: Partial<Augenart>): Augenart => ({ ...HELD, ...o });

/** Iris um den Nullpunkt, Radius R: oben tiefes Violett, unten glühendes Gold, dazwischen kristallene Splitter und Spiegelungen. */
export function malIris(g: G, R: number, lage: 'alles' | 'boden' | 'strahlen' | 'glas' = 'alles', art = HELD): void {
  const I = art.iris;
  const kreis = (r: number, X = 0, Y = 0) => { g.beginPath(); g.arc(X, Y, r, 0, TAU); }, keil = (a: number, b: number, r0: number, r1: number) => { g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a - b) * r1, Math.sin(a - b) * r1); g.lineTo(Math.cos(a) * r1 * 1.05, Math.sin(a) * r1 * 1.05); g.lineTo(Math.cos(a + b) * r1, Math.sin(a + b) * r1); g.closePath(); };
  const da = (l: string) => lage === 'alles' || lage === l; g.save(); if (da('boden')) { kreis(R); g.fillStyle = art.pupille === 'punkt' ? '#010103' : '#16031a'; g.fill(); } kreis(R * .945); g.clip();
  if (da('boden')) {
  g.fillStyle = verlauf(g, -R, R, [0, .22, .42, .6, .76, .90, 1].map((q, i) => [q, I.lauf[i]!] as const)); g.fillRect(-R, -R, 2 * R, 2 * R);
  // Splitter in drei Lagen: dunkel vom Rand, hell von der Pupille, wenige sehr helle unten
  for (let i = 0; i < 34; i++) { const a = (i + zufall(i, 1)) / 34 * TAU, u = Math.sin(a) * .5 + .5; keil(a, .035 + .05 * zufall(i, 2), R * (.62 + .2 * zufall(i, 3)), R * .97); g.fillStyle = fa(misch(I.splitter[0], I.splitter[1], u), .62 - .3 * u); g.fill(); }
  }
  if (da('strahlen')) for (let i = 0; i < 40; i++) { const a = (i + zufall(i, 4)) / 40 * TAU, u = Math.sin(a) * .5 + .5, r = R * (.38 + .5 * zufall(i, 5) * (.4 + .6 * u)); g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); const b = .03 + .035 * zufall(i, 6); g.lineTo(Math.cos(a - b) * R * .36, Math.sin(a - b) * R * .36); g.lineTo(Math.cos(a + b) * R * .36, Math.sin(a + b) * R * .36); g.fillStyle = fa(misch(I.strahl[0], I.strahl[1], u), .25 + .6 * u); g.fill(); }
  if (da('glas')) {
  // Lichtsee unten: harte, helle Flächen, wie Spiegelungen auf Wasser
  g.save(); kreis(R * .84); g.clip(); g.fillStyle = fa(I.see[0], .62); g.beginPath(); g.moveTo(-R, R * .62); for (let i = 0; i <= 14; i++) g.lineTo(-R + i / 7 * R, R * (.70 + (i % 2 ? -.16 : .08) * (.4 + zufall(i, 7)) - .10 * Math.sin(i / 14 * Math.PI))); g.lineTo(R, R); g.lineTo(-R, R); g.fill();
  g.fillStyle = I.see[1]; g.beginPath(); g.moveTo(-R, R * .84); for (let i = 0; i <= 10; i++) g.lineTo(-R + i / 5 * R, R * (.86 + (i % 2 ? -.12 : .05) * (.4 + zufall(i, 8)))); g.lineTo(R, R); g.lineTo(-R, R); g.fill(); g.restore();
  g.lineWidth = R * .035; g.strokeStyle = fa(I.ring, .9); g.beginPath(); g.arc(0, 0, R * .885, .08 * Math.PI, .92 * Math.PI); g.stroke();
  // Himmel spiegelt sich oben, kalt gegen das Gold
  g.save(); kreis(R * .86); g.clip(); g.fillStyle = fa(I.himmel, .55); g.beginPath(); g.moveTo(-R, -R); g.lineTo(R, -R); g.lineTo(R * .9, -R * .36); g.lineTo(R * .52, -R * .50); g.lineTo(R * .30, -R * .34); g.lineTo(0, -R * .56); g.lineTo(-R * .34, -R * .42); g.lineTo(-R * .6, -R * .56); g.lineTo(-R, -R * .3); g.fill(); g.restore();
  }
  if (lage === 'alles') malPupille(g, R, art);
  g.restore();
}
/** Pupille: schmal, mit glühendem Saum. */
export function malPupille(g: G, R: number, art = HELD): void {
  const { saum, lauf, ring } = art.iris, kern = '#12020f', b = art.pupille === 'schlitz' ? .24 : .76, form = (r: number, f: string) => { g.fillStyle = f; g.beginPath(); if (art.pupille === 'schlitz') { g.moveTo(0, -r * 1.75); g.quadraticCurveTo(r * b * 2, 0, 0, r * 1.75); g.quadraticCurveTo(-r * b * 2, 0, 0, -r * 1.75); } else if (art.pupille === 'kreuz') { for (let i = 0; i < 8; i++) { const w = i / 8 * TAU, q = i % 2 ? .26 : 1.5; g.lineTo(Math.cos(w) * r * q, Math.sin(w) * r * q); } g.closePath(); } else g.ellipse(0, 0, r * b, r, 0, 0, TAU); g.fill(); };
  if (art.pupille === 'punkt') { const h = g.createRadialGradient(0, 0, R * .14, 0, 0, R * .7); h.addColorStop(0, fa(art.licht[1], .7)); h.addColorStop(.35, fa(art.licht[2], .28)); h.addColorStop(1, fa(art.licht[2], 0)); g.fillStyle = h; g.fillRect(-R, -R, 2 * R, 2 * R); g.fillStyle = art.licht[1]; g.beginPath(); g.arc(0, 0, R * .225, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, R * .20, 0, TAU); g.fill(); return; }
  if (art.pupille === 'ringe') { for (const r of [.78, .56, .34]) { g.lineWidth = R * .035; g.strokeStyle = kern; g.beginPath(); g.arc(0, 0, R * r, 0, TAU); g.stroke(); g.lineWidth = R * .012; g.strokeStyle = saum[1]; g.beginPath(); g.arc(0, 0, R * (r - .03), 0, TAU); g.stroke(); } g.fillStyle = kern; g.beginPath(); g.arc(0, 0, R * .13, 0, TAU); g.fill(); return; }
  if (art.pupille === 'spirale') { const roll = (b: number, f: string) => { g.lineCap = 'round'; g.lineWidth = R * b; g.strokeStyle = f; g.beginPath(); for (let i = 0; i <= 90; i++) { const u = i / 90, w = -1.2 + u * TAU * 2.15, r = R * (.05 + .53 * u); g.lineTo(Math.cos(w) * r * .84, Math.sin(w) * r); } g.stroke(); }; roll(.19, saum[1]); roll(.115, kern); return; }
  form(R * .415, saum[0]); form(R * .385, saum[1]); form(R * .35, kern); if (art.pupille !== 'oval') return;
  g.save(); g.beginPath(); g.ellipse(0, 0, R * .25, R * .33, 0, 0, TAU); g.clip(); const f = misch(lauf[2]!, ring, .5); g.fillStyle = verlauf(g, 0, R * .34, [[0, fa(f, 0)], [1, fa(f, .8)]]); g.fillRect(-R, 0, 2 * R, R); g.restore();
}
/** Harte Lichtpunkte, liegen über dem Schatten des Lids. */
export function malGlanz(g: G, R: number, art = HELD): void {
  if (art.pupille === 'punkt') return;
  g.fillStyle = '#fff'; const e = (x: number, y: number, a: number, b: number, w: number) => { g.beginPath(); g.ellipse(x * R, y * R, a * R, b * R, w, 0, TAU); g.fill(); }; e(-.36, -.34, .17, .26, .5); e(-.12, -.60, .07, .10, .5); e(.46, .34, .09, .13, .5); e(.30, .58, .045, .06, 0); e(-.52, .16, .04, .06, 0);
  g.fillStyle = fa(art.iris.glanz, .95); g.beginPath(); g.moveTo(R * .30, -R * .52); g.quadraticCurveTo(R * .56, -R * .44, R * .66, -R * .20); g.quadraticCurveTo(R * .50, -R * .36, R * .30, -R * .52); g.fill();
}
/** Textur für das Modell: zwei Augen nebeneinander auf 2:1. */
export function iris(art = HELD): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d')!, R = 214;
  for (const [x, y] of [[522, 484], [1526, 484]] as const) { g.save(); g.translate(x, y); g.scale(.96, 1); malIris(g, R, 'alles', art); if (art.pupille === 'punkt') { g.restore(); continue; } g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip(); g.fillStyle = 'rgba(20,3,34,.6)'; g.beginPath(); g.moveTo(-R, -R); g.lineTo(R, -R); g.lineTo(R, -R * .2); g.quadraticCurveTo(0, -R * .6, -R, -R * .2); g.fill(); g.restore(); malGlanz(g, R); g.restore(); }
  return c;
}

const TINTE = '#0b0312';
/** Spitz zulaufendes Haar von a über k nach b, d = halbe Dicke am Ansatz. */
function haar(g: G, a: P, k: P, b: P, d: number): void { const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / n * d, y = (b[0] - a[0]) / n * d; g.beginPath(); g.moveTo(a[0] + x, a[1] + y); g.quadraticCurveTo(k[0] + x * .6, k[1] + y * .6, b[0], b[1]); g.quadraticCurveTo(k[0] - x * .6, k[1] - y * .6, a[0] - x, a[1] - y); g.fill(); }
/** Stellung eines Auges. zu: 0 offen .. 1 geschlossen, unter 0 aufgerissen. x, y: Blick in Irisradien (x nach rechts im Bild). pup: Größe der Pupille, 1 normal. dreh: Drehung der Strahlen in der Iris. */
export interface Stellung { zu: number; x: number; y: number; pup: number; dreh: number; }
export const RUHIG: Stellung = { zu: 0, x: 0, y: 0, pup: 1, dreh: 0 };
const lagen = new WeakMap<Augenart, Record<string, HTMLCanvasElement>>();
/** Lage der Iris als fertiges Bild, damit sie sich ohne neues Malen bewegen lässt. */
function lage(art: Augenart, l: 'boden' | 'strahlen' | 'glas'): HTMLCanvasElement { let m = lagen.get(art); if (!m) lagen.set(art, m = {}); let c = m[l]; if (!c) { c = m[l] = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!; g.translate(256, 256); malIris(g, 254, l, art); } return c; }
/** Ein Auge um den Nullpunkt, Einheit = Radius der Iris, +x zeigt nach außen. s: 1 rechts im Bild, -1 links. */
export function auge(g: G, b: Stellung, s: 1 | -1, art = HELD): void {
  const { zu } = b, bx = b.x * s;
  const { hoch, schraeg } = art.form, F = (p: P[]): P[] => p.map(([x, y]): P => [x, .74 + (y - .74) * hoch - schraeg * (x + 2.12) * .22]), u = F([[-2.12, .74], [-1.82, .50], [-1.42, .22], [-.80, -.08], [.0, -.34], [.85, -.50], [1.66, -.52], [2.30, -.36]]), l = F([[2.30, -.36], [1.96, .06], [1.40, .44], [.55, .73], [-.35, .80], [-1.12, .74], [-1.72, .72], [-2.12, .74]]);
  const unten = [...l].reverse(), O = u.map((p, i) => mix(p, auf(unten, i / 7), zu * .97)), form = () => { g.beginPath(); kurve(g, O); kurve(g, l, true); g.closePath(); };
  // Augenhöhle: Schatten über dem Lid
  g.fillStyle = fa(misch(art.haut.tief, '#200838', .3), .62); g.beginPath(); kurve(g, F([[-2.5, .95], [-2.1, .05], [-.8, -.70], [.6, -1.04], [1.9, -1.0], [3.0, -.52]])); kurve(g, F([[2.3, -.3], [.9, .3], [-.8, .4], [-1.9, .62], [-2.5, .95]]), true); g.fill();
  if (zu < .95) {
    g.save(); form(); g.clip(); g.fillStyle = verlauf(g, -.8, .9, [[0, art.weiss.oben], [.45, misch(art.weiss.oben, art.weiss.unten, .4)], [.72, misch(art.weiss.oben, art.weiss.unten, .8)], [1, art.weiss.unten]]); g.fillRect(-3, -2, 6, 4);
    g.fillStyle = art.pupille === 'punkt' ? fa(art.schimmer, .35) : 'rgba(232,84,120,.6)'; g.beginPath(); kurve(g, [[-2.1, .3], [-1.62, .50], [-1.74, .70], [-2.2, .8]]); g.fill();
    // Farbe der Iris strahlt auf das Augenweiß
    const w = g.createRadialGradient(bx, .1, .9, bx, .1, 1.7); w.addColorStop(0, fa(misch(art.licht[1], art.licht[2], .5), art.pupille === 'punkt' ? .05 : .55)); w.addColorStop(1, fa(art.licht[2], 0)); g.fillStyle = w; g.fillRect(-3, -2, 6, 4);
    g.save(); g.translate(.02 + bx, .02 + b.y); g.scale(.95 * (1 - .10 * Math.abs(bx)), 1); const L = (l: 'boden' | 'strahlen' | 'glas', k = 1) => g.drawImage(lage(art, l), -k, -k, 2 * k, 2 * k); L('boden'); g.save(); g.beginPath(); g.arc(0, 0, .94, 0, TAU); g.clip(); g.translate(-bx * .10, -b.y * .10); g.rotate(b.dreh); L('strahlen', .55 + .45 * b.pup); g.restore(); L('glas'); g.translate(-bx * .10, -b.y * .10); malPupille(g, b.pup, art); g.restore();
    // Schlagschatten von Lid und Wimpern, harte Kante
    g.fillStyle = 'rgba(16,3,40,.62)'; g.beginPath(); kurve(g, O.map(([x, y]): P => [x, y - .4])); kurve(g, O.map(([x, y], i): P => [x, y + .10 + .20 * Math.sin(Math.PI * i / 7)]).reverse(), true); g.fill();
    g.save(); g.translate(.02 + bx * .7, .06 + b.y * .7); malGlanz(g, 1, art); if (art.pupille === 'punkt') malPupille(g, b.pup, art); g.restore();
    // Heller Saum am unteren Lid
    g.strokeStyle = art.pupille === 'punkt' ? fa(art.licht[1], .55) : 'rgba(255,214,190,.9)'; g.lineWidth = .05; g.beginPath(); kurve(g, l.slice(1, 7).map(([x, y]): P => [x, y - .035])); g.stroke(); g.restore();
  }
  g.fillStyle = misch(art.haut.tief, TINTE, .35); const falte = (a: P, k: P, e: P, d: number) => { const [x, y, z] = F([a, k, e]); haar(g, x!, y!, z!, d); }; falte([.4, -.90], [-.7, -.70], [-1.66, .04], .035); falte([.3, -.90], [1.5, -1.02], [2.6, -.70], .035); falte([.1, -1.04], [.9, -1.17], [1.5, -1.14], .02);
  // Oberer Wimpernkranz: glatte dunkle Masse, daraus wachsen feine geschwungene Haare, außen lang. Ihre Rückseite glimmt rot.
  const dick = (t: number) => .05 + .21 * (1 - .6 * (art.falten ?? 0)) * Math.sin(Math.PI * Math.min(1, t * .78 + .1)) ** 1.3, wimpern = (f: string, d: number, L: number) => { g.fillStyle = f; for (let i = 0; i < 15; i++) { const t = .50 + i / 14 * .50, [x, y] = auf(O, t), len = (.10 + 1.0 * t ** 4) * (.62 + .5 * zufall(i, 9)) * L * art.form.wimpern, a = -2.05 + 1.92 * t ** 1.3 + (zufall(i, 12) - .5) * .3 + zu * .55 * t; const X = x + Math.cos(a) * len, Y = y - dick(t) * .7 + Math.sin(a) * len; haar(g, [x - .06, y - dick(t) * .35], [x + Math.cos(a - .55) * -len * .1 + len * .34, y - dick(t) * .6 + Math.sin(a) * len * .28], [X, Y], d * (.6 + .6 * t)); } };
  g.save(); g.translate(.03, -.035); wimpern(misch(art.schimmer, TINTE, .4), .095, .96); g.restore(); wimpern(TINTE, .11, 1);
  g.fillStyle = TINTE; g.beginPath(); kurve(g, O); { const [e] = F([[2.46, -.42]]); g.lineTo(e![0], e![1] + zu * .3); }; for (let i = 24; i >= 0; i--) { const [x, y] = auf(O, i / 24); g.lineTo(x, y - dick(i / 24)); } g.fill();
  g.strokeStyle = fa(art.schimmer, .7); g.lineWidth = .018; g.beginPath(); for (let i = 7; i <= 19; i++) { const t = i / 24, [x, y] = auf(O, t); g.lineTo(x, y - dick(t) - .012); } g.stroke();
  // Unteres Lid: innen offen, außen dichter, kurze feine Wimpern
  g.fillStyle = TINTE; g.beginPath(); for (let i = 0; i <= 20; i++) { const [x, y] = auf(l, i / 20 * .86); g.lineTo(x, y - .012); } for (let i = 20; i >= 0; i--) { const t = i / 20, [x, y] = auf(l, t * .86); g.lineTo(x, y + .085 * (1 - t) ** 1.2 + .010); } g.fill();
  for (let i = 0; i < 8; i++) { const t = .04 + i * .05, [x, y] = auf(l, t), L = (.30 - .014 * i) * art.form.wimpern * (.6 + .6 * zufall(i, 11)); g.fillStyle = i % 4 ? TINTE : misch(art.schimmer, TINTE, .3); haar(g, [x, y], [x + L * .10, y + L * .55], [x + L * (.62 - i * .045), y + L], .028); }
  g.fillStyle = fa(art.schimmer, .6); haar(g, [.1, 1.12], [-.7, 1.10], [-1.5, .90], .022); haar(g, [.1, 1.12], [.8, 1.12], [1.5, .84], .022);
  if (art.falten) runzeln(g, F, art, art.falten);
}
/** Falten einer alten Figur: das Oberlid hängt außen über, darunter Tränensäcke, außen Krähenfüße. Jede Falte hat eine dunkle Rinne und darunter eine schmale Lichtkante. */
function runzeln(g: G, F: (p: P[]) => P[], art: Augenart, k: number): void {
  const strich = (a: P, m: P, e: P, d: number) => { const n = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, x = -(e[1] - a[1]) / n * d * 1.6, y = (e[0] - a[0]) / n * d * 1.6; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(m[0] + x, m[1] + y, ...e); g.quadraticCurveTo(m[0] - x, m[1] - y, ...a); g.fill(); }; // an beiden Enden spitz
  const dunkel = misch(art.haut.tief, TINTE, .55), hell = misch(art.haut.schatten, art.haut.licht, .55), rinne = (a: P, m: P, e: P, d: number) => { const [x, y, z] = F([a, m, e]) as [P, P, P], v = (p: P): P => [p[0] + .01, p[1] + d * 1.9]; g.fillStyle = fa(hell, .8 * k); strich(v(x), v(y), v(z), d * .8); g.fillStyle = fa(dunkel, .95 * k); strich(x, y, z, d); };
  // Hängendes Lid: Hautfalte, die sich außen über den Wimpernkranz legt
  g.save(); g.globalAlpha = Math.min(1, k * 1.9); g.beginPath(); kurve(g, F([[-1.7, -.34], [-.6, -.80], [.6, -.98], [1.7, -.86], [2.6, -.34], [2.95, .16]])); kurve(g, F([[2.95, .16], [2.35, -.24], [1.6, -.58], [.5, -.70], [-.6, -.50], [-1.7, -.34]]), true); g.closePath(); g.fillStyle = verlauf(g, -1.1, .1, [[0, art.haut.tief], [.7, misch(art.haut.schatten, art.haut.tief, .25)], [1, misch(art.haut.schatten, art.haut.licht, .22)]]); g.fill(); g.restore();
  if (k === 1) rinne([-1.7, -.30], [.5, -.86], [2.95, .20], .035); rinne([-1.5, -.62], [.3, -1.26], [2.5, -.86], .030); rinne([-.9, -1.0], [.5, -1.46], [2.2, -1.16], .020);
  // Tränensack in drei Bögen
  rinne([-1.95, .98], [-.2, 1.46], [1.9, .62], .032); rinne([-2.05, 1.16], [-.3, 1.98], [2.1, .92], .040); rinne([-1.2, 1.72], [-.1, 2.12], [1.3, 1.64], .020); rinne([-2.2, .86], [-2.35, 1.4], [-1.9, 2.1], .030);
  rinne([-1.6, 2.0], [-.2, 2.62], [1.5, 2.06], .024); rinne([-.2, 1.36], [.9, 1.40], [2.2, .80], .016); rinne([-1.7, 1.0], [-1.0, 1.24], [-.1, 1.26], .014);
  // Nasenwurzel und Stirn
  rinne([-2.55, .30], [-2.75, -.3], [-2.45, -1.1], .030); rinne([-2.9, .1], [-3.05, -.4], [-2.85, -.95], .022); for (const [y, x0, x1] of [[-2.05, -2.3, 2.6], [-2.42, -2.7, 2.0], [-2.78, -1.9, 2.9]] as const) rinne([x0, y + .25], [0, y - .35], [x1, y + .5], .026);
  // Krähenfüße
  for (const [y, x1, y1, d] of [[-.30, 3.5, -.98, .024], [-.14, 3.85, -.44, .032], [.02, 3.9, .10, .034], [.18, 3.7, .62, .030], [.36, 3.3, 1.08, .024]] as const) rinne([2.42, y], [3.0, (y + y1) / 2 - .05], [x1, y1], d);
}
/** Braue: schmale, geschwungene Masse aus Strichen, tief zur Nase gezogen. */
export function braue(g: G, art = HELD): void {
  if (!art.form.braue) return;
  const o = (art.form.hoch - 1) * .9, p = ([[-2.25, -.44], [-1.3, -.92], [.1, -1.46], [1.6, -1.86], [3.1, -1.72]] as P[]).map(([x, y]): P => [x, y - o - art.form.schraeg * (x + 2.12) * .22 + (art.falten ?? 0) * (.26 * (x + 2.12) - .42)]), b = (t: number) => .20 * art.form.braue * Math.min(1, t * 6 + .35) * (1 - t ** 2.4);
  g.fillStyle = misch(TINTE, art.haar.bahn, .75 * (art.falten ?? 0)); g.beginPath(); for (let i = 0; i <= 30; i++) { const [x, y] = auf(p, i / 30); g.lineTo(x, y - b(i / 30)); } for (let i = 30; i >= 0; i--) { const [x, y] = auf(p, i / 30); g.lineTo(x, y + b(i / 30)); } g.fill();
  for (let i = 0; i < 16; i++) { const t = i / 17, [x, y] = auf(p, t), [X, Y] = auf(p, Math.min(1, t + .16)); haar(g, [x, y + b(t) * .5], [(x + X) / 2, (y + Y) / 2 - b(t) * .7], [X + .05, Y - b(t) * (.9 + .5 * zufall(i, 5))], .05); }
  g.fillStyle = misch(art.haar.bahn, art.haar.hell, .2); for (let i = 1; i < 9; i++) { const t = i / 11, [x, y] = auf(p, t), [X, Y] = auf(p, t + .11); haar(g, [x, y + .05], [(x + X) / 2, (y + Y) / 2 - .06], [X, Y - b(t) * .6], .018); }
}
type Strang = { p: P[]; b: number };
const rand = (s: Strang, t: number, k: number, plus = 0): P => { const [x, y] = auf(s.p, t), [X, Y] = auf(s.p, Math.min(1, t + .02)), [U, V] = auf(s.p, Math.max(0, t - .02)), n = Math.hypot(X - U, Y - V) || 1, w = s.b * (1 - t ** 2.2) * k + plus * (1 - t ** 8); return [x - (Y - V) / n * w, y + (X - U) / n * w]; };
const flaeche = (g: G, s: Strang, a: number, b: number, plus = 0) => { g.beginPath(); for (let i = 0; i <= 26; i++) g.lineTo(...rand(s, i / 26, a, -plus)); for (let i = 26; i >= 0; i--) g.lineTo(...rand(s, i / 26, b, plus)); g.closePath(); };
/** Bahn innerhalb der Strähne, an beiden Enden spitz. */
const bahn = (g: G, s: Strang, m: number, d: number, von: number, bis: number) => { g.beginPath(); for (let i = 0; i <= 22; i++) g.lineTo(...rand(s, von + (bis - von) * i / 22, m - d * Math.sin(Math.PI * i / 22))); for (let i = 22; i >= 0; i--) g.lineTo(...rand(s, von + (bis - von) * i / 22, m + d * Math.sin(Math.PI * i / 22))); g.closePath(); };
/** Haarsträhne: feiner Tuscherand, dunkle Fläche, hellere Bahn, wenige scharfe Lichtkanten. */
function straehne(g: G, s: Strang, k: number, fein: number, H: Augenart['haar']): void {
  flaeche(g, s, -1, 1, 2.6 * fein); g.fillStyle = TINTE; g.fill(); flaeche(g, s, -1, 1); g.fillStyle = k % 3 === 1 ? misch(H.dunkel, TINTE, .3) : H.dunkel; g.fill();
  if (s.b < 14 * fein) { bahn(g, s, .3, .4, .2, .9); g.fillStyle = misch(H.bahn, H.hell, .7); g.fill(); return; }
  bahn(g, s, .38, .46, .06, 1); g.fillStyle = H.bahn; g.fill(); bahn(g, s, .62, .20, .30 + .2 * zufall(k, 1), .92); g.fillStyle = H.hell; g.fill(); bahn(g, s, .80, .075, .42 + .2 * zufall(k, 2), .86); g.fillStyle = H.kante; g.fill();
  g.fillStyle = TINTE; bahn(g, s, -.42, .05, .1, .95); g.fill(); if (k % 2) { bahn(g, s, -.05, .035, .3, 1); g.fill(); }
}
/** Aus einer Leitsträhne wird ein Büschel: sie selbst und dünne Ausreißer daneben. */
function bueschel(leit: Strang[]): Strang[] {
  return leit.flatMap((s, i) => { const aus: Strang[] = []; for (let k = 0; k < 2; k++) { const v = (k - .5) * s.b * 2.2 + (zufall(i, k + 20) - .5) * s.b, q = zufall(i, k + 30), n = s.p.length - 1; aus.push({ p: s.p.map(([x, y], j): P => [x + v * (.6 + .9 * j / n * (q - .1)) + (j === n ? (q - .5) * s.b * 2.6 : 0), y - (j === n ? s.b * (1.4 * q - .3) : 0)]), b: s.b * (.10 + .22 * zufall(i, k + 40)) }); } return [aus[0]!, s, aus[1]!]; });
}
/** Wind im Haar: Phase, Stärke und wie weit das Licht die Spitzen hebt. */
interface Wind { t: number; stark: number; hebt: number; }
/** Aufbau der Großaufnahme in ihrem Zeichenraum (1600 oder 1500 breit, Nullpunkt in der Bildmitte). einzeln: ein Auge füllt das Bild, das zweite glüht hinter dem Haar. */
export class Augenbild {
  readonly augen: { x: number; y: number; s: 1 | -1; R: number }[]; readonly breit: number; readonly winkel: number; private haut: HTMLCanvasElement; private vorn: Strang[]; private fein: number;
  readonly W: number; readonly H: number; readonly einzeln: boolean; readonly art: Augenart;
  constructor(W: number, H: number, einzeln: boolean, art = HELD) { this.art = art; this.W = W; this.H = H; this.einzeln = einzeln;
    const R = einzeln ? 178 : 92; this.breit = einzeln ? 1600 : 1500; this.winkel = einzeln ? -.15 : 0; this.fein = einzeln ? 1 : .6; this.augen = einzeln ? [{ x: 150, y: 50, s: 1, R }, { x: -720, y: 84, s: -1, R: R * .96 }] : [{ x: 330, y: 24, s: 1, R }, { x: -330, y: 24, s: -1, R }];
    const leit: Strang[] = einzeln ? [{ p: [[-960, -800], [-800, -330], [-650, 20], [-640, 330]], b: 66 }, { p: [[-800, -800], [-640, -400], [-500, -60], [-330, 210]], b: 58 }, { p: [[-560, -800], [-440, -380], [-350, -60], [-352, 300]], b: 60 }, { p: [[-330, -800], [-270, -420], [-170, -160], [-196, 120]], b: 44 }, { p: [[-120, -800], [-110, -500], [-60, -250], [70, 40]], b: 34 }, { p: [[180, -800], [210, -480], [170, -260], [40, -90]], b: 40 }, { p: [[420, -800], [440, -420], [400, -170], [270, 118]], b: 30 }, { p: [[700, -800], [690, -420], [620, -110], [470, 190]], b: 52 }, { p: [[900, -800], [880, -360], [790, 40], [590, 400]], b: 62 }, { p: [[1080, -700], [1010, -240], [930, 160], [800, 520]], b: 74 }]
      : [{ p: [[-820, -600], [-800, -240], [-740, 40], [-640, 250]], b: 62 }, { p: [[-640, -600], [-620, -280], [-590, -60], [-520, 90]], b: 34 }, { p: [[-440, -600], [-400, -300], [-370, -130], [-420, 44]], b: 26 }, { p: [[-260, -600], [-220, -280], [-160, -80], [-180, 140]], b: 34 }, { p: [[-110, -600], [-70, -300], [-30, -70], [30, 170]], b: 38 }, { p: [[80, -600], [110, -330], [100, -130], [20, 10]], b: 28 }, { p: [[290, -600], [310, -330], [280, -130], [190, 60]], b: 26 }, { p: [[520, -600], [520, -330], [470, -120], [370, 50]], b: 22 }, { p: [[680, -600], [680, -260], [630, -40], [530, 130]], b: 36 }, { p: [[860, -600], [830, -200], [760, 60], [620, 270]], b: 62 }];
    this.vorn = art.frisur === 'keine' ? [] : bueschel(art.frisur === 'wenig' ? leit.filter((_, i) => i < 2 || i > leit.length - 3) : leit); this.haut = document.createElement('canvas'); this.haut.width = W; this.haut.height = H; this.malHaut(this.haut.getContext('2d')!);
  }
  stell(g: G): void { g.translate(this.W / 2, this.H / 2); g.scale(this.W / this.breit, this.W / this.breit); g.rotate(this.winkel); }
  /** Haut mit Licht und Schatten, ändert sich nie. */
  private malHaut(g: G): void {
    const { W, H, einzeln, fein, vorn } = this, { licht: HAUT, schatten: SCHATTEN, tief: TIEF, glut } = this.art.haut; g.save(); this.stell(g); g.fillStyle = verlauf(g, einzeln ? -450 : -200, einzeln ? 450 : 200, [[0, TIEF], [.5, SCHATTEN], [1, misch(SCHATTEN, HAUT, .1)]]); g.fillRect(-1300, -900, 2600, 1800);
    const licht: P[][] = einzeln ? [[[-262, 900], [-236, 420], [-196, 300], [-60, 262], [150, 268], [360, 214], [560, 70], [700, -90], [980, -300], [1400, -420], [1400, 900]], [[-600, 900], [-520, 300], [-420, 170], [-330, 120], [-300, 330], [-330, 900]]] : [[[-60, 700], [-46, 190], [-18, 70], [40, 30], [120, 126], [330, 152], [500, 96], [640, -40], [900, -150], [1100, 700]], [[-700, 700], [-560, 190], [-400, 150], [-230, 150], [-170, 100], [-210, 260], [-300, 700]]];
    const T = document.createElement('canvas'); T.width = W; T.height = H; const h = T.getContext('2d')!; this.stell(h); h.lineJoin = 'round'; for (const p of licht) { h.beginPath(); kurve(h, p); h.closePath(); h.fillStyle = verlauf(h, einzeln ? -200 : -60, einzeln ? 480 : 220, [[0, misch(HAUT, '#ffffff', .4)], [1, HAUT]]); h.fill(); h.lineWidth = 34 * fein; h.globalCompositeOperation = 'source-atop'; h.strokeStyle = fa(misch(glut, HAUT, .35), .55); h.stroke(); h.lineWidth = 12 * fein; h.strokeStyle = glut; h.stroke(); h.globalCompositeOperation = 'source-over'; }
    h.translate(einzeln ? -120 : -64, einzeln ? 96 : 50); for (const s of vorn) { h.globalCompositeOperation = 'source-atop'; flaeche(h, s, -1.1, 1.1, 5 * fein); h.fillStyle = glut; h.fill(); } for (const s of vorn) { h.globalCompositeOperation = 'destination-out'; flaeche(h, s, -1.1, 1.1); h.fill(); }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(T, 0, 0); g.restore();
    g.fillStyle = misch(TIEF, TINTE, .35); const N = einzeln ? -285 : 0, F = einzeln ? 1.7 : 1; haar(g, [N - 30 * F, -10 * F], [N - 14 * F, -40 * F], [N - 34 * F, -88 * F], 3 * F); haar(g, [N + 26 * F, -4 * F], [N + 8 * F, -40 * F], [N + 24 * F, -92 * F], 3 * F); haar(g, [N - 8 * F, 60 * F], [N - 26 * F, 110 * F], [N - 22 * F, 190 * F], 2.4 * F);
    g.restore();
  }
  /** Haut, Augen und Brauen. zorn: 0..1 zieht die Brauen herunter. */
  gesicht(g: G, b: Stellung, zorn: number): void {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.haut, 0, 0); g.restore();
    for (const a of this.augen) { g.save(); g.translate(a.x, a.y); g.scale(a.s * a.R, a.R); auge(g, b, a.s, this.art); g.translate(-.10 * zorn, Math.max(0, b.zu) * .22 + .13 * zorn - .16 * Math.max(0, -b.zu)); g.rotate(-.03 * zorn); braue(g, this.art); g.restore(); }
    g.fillStyle = verlauf(g, this.einzeln ? -450 : -230, this.einzeln ? -120 : -60, [[0, 'rgba(16,5,34,.85)'], [1, 'rgba(16,5,34,0)']]); g.fillRect(-1300, -900, 2600, 1800);
  }
  /** Strähnen vor dem Gesicht. Die Spitzen wehen am stärksten, das Licht drückt sie vom Auge weg. */
  haare(g: G, w: Wind): void {
    const A = this.augen[0]!, F = this.fein; this.vorn.forEach((s, k) => {
      const n = s.p.length - 1, leicht = Math.min(2, 60 * F / (s.b + 14 * F)), weg = Math.sign(s.p[n]![0] - A.x) || 1, p = s.p.map(([x, y], j): P => { const u = (j / n) ** 1.7, z = Math.sin(w.t * 7.3 + k * 1.9 - j * .9) + .5 * Math.sin(w.t * 13.1 + k * 4.1 - j * 1.3); return [x + u * F * (z * 15 * w.stark * leicht + weg * 54 * w.hebt * leicht), y - u * F * (46 * w.hebt * leicht + 5 * z * w.stark)]; }); straehne(g, { p, b: s.b }, k, F, this.art.haar);
    });
  }
}
