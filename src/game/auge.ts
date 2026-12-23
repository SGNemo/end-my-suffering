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

/** Iris um den Nullpunkt, Radius R: oben tiefes Violett, unten glühendes Gold, dazwischen kristallene Splitter und Spiegelungen. */
export function malIris(g: G, R: number, lage: 'alles' | 'boden' | 'strahlen' | 'glas' = 'alles'): void {
  const kreis = (r: number, X = 0, Y = 0) => { g.beginPath(); g.arc(X, Y, r, 0, TAU); }, keil = (a: number, b: number, r0: number, r1: number) => { g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a - b) * r1, Math.sin(a - b) * r1); g.lineTo(Math.cos(a) * r1 * 1.05, Math.sin(a) * r1 * 1.05); g.lineTo(Math.cos(a + b) * r1, Math.sin(a + b) * r1); g.closePath(); };
  const da = (l: string) => lage === 'alles' || lage === l; g.save(); if (da('boden')) { kreis(R); g.fillStyle = '#16031a'; g.fill(); } kreis(R * .945); g.clip();
  if (da('boden')) {
  g.fillStyle = verlauf(g, -R, R, [[0, '#1c0630'], [.22, '#4a0d3a'], [.42, '#a82a14'], [.6, '#ee6a06'], [.76, '#ffa912'], [.90, '#ffe04a'], [1, '#fff6bc']]); g.fillRect(-R, -R, 2 * R, 2 * R);
  // Splitter in drei Lagen: dunkel vom Rand, hell von der Pupille, wenige sehr helle unten
  for (let i = 0; i < 34; i++) { const a = (i + zufall(i, 1)) / 34 * TAU, u = Math.sin(a) * .5 + .5; keil(a, .035 + .05 * zufall(i, 2), R * (.62 + .2 * zufall(i, 3)), R * .97); g.fillStyle = `rgba(${70 + 90 * u | 0},${6 + 40 * u | 0},${40 - 30 * u | 0},${.62 - .3 * u})`; g.fill(); }
  }
  if (da('strahlen')) for (let i = 0; i < 40; i++) { const a = (i + zufall(i, 4)) / 40 * TAU, u = Math.sin(a) * .5 + .5, r = R * (.38 + .5 * zufall(i, 5) * (.4 + .6 * u)); g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); const b = .03 + .035 * zufall(i, 6); g.lineTo(Math.cos(a - b) * R * .36, Math.sin(a - b) * R * .36); g.lineTo(Math.cos(a + b) * R * .36, Math.sin(a + b) * R * .36); g.fillStyle = `rgba(255,${120 + 120 * u | 0},${40 + 120 * u | 0},${.25 + .6 * u})`; g.fill(); }
  if (da('glas')) {
  // Lichtsee unten: harte, helle Flächen, wie Spiegelungen auf Wasser
  g.save(); kreis(R * .84); g.clip(); g.fillStyle = 'rgba(255,226,96,.62)'; g.beginPath(); g.moveTo(-R, R * .62); for (let i = 0; i <= 14; i++) g.lineTo(-R + i / 7 * R, R * (.70 + (i % 2 ? -.16 : .08) * (.4 + zufall(i, 7)) - .10 * Math.sin(i / 14 * Math.PI))); g.lineTo(R, R); g.lineTo(-R, R); g.fill();
  g.fillStyle = '#fffdf0'; g.beginPath(); g.moveTo(-R, R * .84); for (let i = 0; i <= 10; i++) g.lineTo(-R + i / 5 * R, R * (.86 + (i % 2 ? -.12 : .05) * (.4 + zufall(i, 8)))); g.lineTo(R, R); g.lineTo(-R, R); g.fill(); g.restore();
  g.lineWidth = R * .035; g.strokeStyle = 'rgba(255,70,140,.9)'; g.beginPath(); g.arc(0, 0, R * .885, .08 * Math.PI, .92 * Math.PI); g.stroke();
  // Himmel spiegelt sich oben, kalt gegen das Gold
  g.save(); kreis(R * .86); g.clip(); g.fillStyle = 'rgba(122,92,255,.55)'; g.beginPath(); g.moveTo(-R, -R); g.lineTo(R, -R); g.lineTo(R * .9, -R * .36); g.lineTo(R * .52, -R * .50); g.lineTo(R * .30, -R * .34); g.lineTo(0, -R * .56); g.lineTo(-R * .34, -R * .42); g.lineTo(-R * .6, -R * .56); g.lineTo(-R, -R * .3); g.fill(); g.restore();
  }
  if (lage === 'alles') malPupille(g, R);
  g.restore();
}
/** Pupille: schmal, mit glühendem Saum. */
export function malPupille(g: G, R: number): void {
  const pupille = (r: number, f: string) => { g.beginPath(); g.ellipse(0, 0, r * .76, r, 0, 0, TAU); g.fillStyle = f; g.fill(); }; pupille(R * .415, '#ff5a1c'); pupille(R * .385, '#ffd24a'); pupille(R * .35, '#12020f'); g.save(); g.beginPath(); g.ellipse(0, 0, R * .25, R * .33, 0, 0, TAU); g.clip(); g.fillStyle = verlauf(g, 0, R * .34, [[0, 'rgba(120,30,90,0)'], [1, 'rgba(190,60,90,.8)']]); g.fillRect(-R, 0, 2 * R, R); g.restore();
}
/** Harte Lichtpunkte, liegen über dem Schatten des Lids. */
export function malGlanz(g: G, R: number): void {
  g.fillStyle = '#fff'; const e = (x: number, y: number, a: number, b: number, w: number) => { g.beginPath(); g.ellipse(x * R, y * R, a * R, b * R, w, 0, TAU); g.fill(); }; e(-.36, -.34, .17, .26, .5); e(-.12, -.60, .07, .10, .5); e(.46, .34, .09, .13, .5); e(.30, .58, .045, .06, 0); e(-.52, .16, .04, .06, 0);
  g.fillStyle = 'rgba(140,240,255,.95)'; g.beginPath(); g.moveTo(R * .30, -R * .52); g.quadraticCurveTo(R * .56, -R * .44, R * .66, -R * .20); g.quadraticCurveTo(R * .50, -R * .36, R * .30, -R * .52); g.fill();
}
/** Textur für das Modell: zwei Augen nebeneinander auf 2:1. */
export function iris(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d')!, R = 214;
  for (const [x, y] of [[522, 484], [1526, 484]] as const) { g.save(); g.translate(x, y); g.scale(.96, 1); malIris(g, R); g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip(); g.fillStyle = 'rgba(20,3,34,.6)'; g.beginPath(); g.moveTo(-R, -R); g.lineTo(R, -R); g.lineTo(R, -R * .2); g.quadraticCurveTo(0, -R * .6, -R, -R * .2); g.fill(); g.restore(); malGlanz(g, R); g.restore(); }
  return c;
}

const HAUT = '#f7c3a4', SCHATTEN = '#6f3763', TIEF = '#371746', TINTE = '#0b0312';
/** Spitz zulaufendes Haar von a über k nach b, d = halbe Dicke am Ansatz. */
function haar(g: G, a: P, k: P, b: P, d: number): void { const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / n * d, y = (b[0] - a[0]) / n * d; g.beginPath(); g.moveTo(a[0] + x, a[1] + y); g.quadraticCurveTo(k[0] + x * .6, k[1] + y * .6, b[0], b[1]); g.quadraticCurveTo(k[0] - x * .6, k[1] - y * .6, a[0] - x, a[1] - y); g.fill(); }
/** Stellung eines Auges. zu: 0 offen .. 1 geschlossen, unter 0 aufgerissen. x, y: Blick in Irisradien (x nach rechts im Bild). pup: Größe der Pupille, 1 normal. dreh: Drehung der Strahlen in der Iris. */
export interface Stellung { zu: number; x: number; y: number; pup: number; dreh: number; }
export const RUHIG: Stellung = { zu: 0, x: 0, y: 0, pup: 1, dreh: 0 };
const lagen = new Map<string, HTMLCanvasElement>();
/** Lage der Iris als fertiges Bild, damit sie sich ohne neues Malen bewegen lässt. */
function lage(l: 'boden' | 'strahlen' | 'glas'): HTMLCanvasElement { let c = lagen.get(l); if (!c) { c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!; g.translate(256, 256); malIris(g, 254, l); lagen.set(l, c); } return c; }
/** Ein Auge um den Nullpunkt, Einheit = Radius der Iris, +x zeigt nach außen. s: 1 rechts im Bild, -1 links. */
function auge(g: G, b: Stellung, s: 1 | -1): void {
  const { zu } = b, bx = b.x * s;
  const u: P[] = [[-2.12, .74], [-1.82, .50], [-1.42, .22], [-.80, -.08], [.0, -.34], [.85, -.50], [1.66, -.52], [2.30, -.36]], l: P[] = [[2.30, -.36], [1.96, .06], [1.40, .44], [.55, .73], [-.35, .80], [-1.12, .74], [-1.72, .72], [-2.12, .74]];
  const unten = [...l].reverse(), O = u.map((p, i) => mix(p, auf(unten, i / 7), zu * .97)), form = () => { g.beginPath(); kurve(g, O); kurve(g, l, true); g.closePath(); };
  // Augenhöhle: Schatten über dem Lid
  g.fillStyle = 'rgba(48,16,66,.62)'; g.beginPath(); kurve(g, [[-2.5, .95], [-2.1, .05], [-.8, -.70], [.6, -1.04], [1.9, -1.0], [3.0, -.52]]); kurve(g, [[2.3, -.3], [.9, .3], [-.8, .4], [-1.9, .62], [-2.5, .95]], true); g.fill();
  if (zu < .95) {
    g.save(); form(); g.clip(); g.fillStyle = verlauf(g, -.8, .9, [[0, '#4d3f86'], [.45, '#8f7fc0'], [.72, '#d3c6ee'], [1, '#f4ecff']]); g.fillRect(-3, -2, 6, 4);
    g.fillStyle = 'rgba(232,84,120,.6)'; g.beginPath(); kurve(g, [[-2.1, .3], [-1.62, .50], [-1.74, .70], [-2.2, .8]]); g.fill();
    // Farbe der Iris strahlt auf das Augenweiß
    const w = g.createRadialGradient(bx, .1, .9, bx, .1, 1.7); w.addColorStop(0, 'rgba(255,150,50,.55)'); w.addColorStop(1, 'rgba(255,90,60,0)'); g.fillStyle = w; g.fillRect(-3, -2, 6, 4);
    g.save(); g.translate(.02 + bx, .02 + b.y); g.scale(.95 * (1 - .10 * Math.abs(bx)), 1); const L = (l: 'boden' | 'strahlen' | 'glas', k = 1) => g.drawImage(lage(l), -k, -k, 2 * k, 2 * k); L('boden'); g.save(); g.beginPath(); g.arc(0, 0, .94, 0, TAU); g.clip(); g.translate(-bx * .10, -b.y * .10); g.rotate(b.dreh); L('strahlen', .55 + .45 * b.pup); g.restore(); L('glas'); g.translate(-bx * .10, -b.y * .10); malPupille(g, b.pup); g.restore();
    // Schlagschatten von Lid und Wimpern, harte Kante
    g.fillStyle = 'rgba(16,3,40,.62)'; g.beginPath(); kurve(g, O.map(([x, y]): P => [x, y - .4])); kurve(g, O.map(([x, y], i): P => [x, y + .10 + .20 * Math.sin(Math.PI * i / 7)]).reverse(), true); g.fill();
    g.save(); g.translate(.02 + bx * .7, .06 + b.y * .7); malGlanz(g, 1); g.restore();
    // Heller Saum am unteren Lid
    g.strokeStyle = 'rgba(255,214,190,.9)'; g.lineWidth = .05; g.beginPath(); kurve(g, l.slice(1, 7).map(([x, y]): P => [x, y - .035])); g.stroke(); g.restore();
  }
  g.fillStyle = '#2c0b33'; haar(g, [.4, -.90], [-.7, -.70], [-1.66, .04], .035); haar(g, [.3, -.90], [1.5, -1.02], [2.6, -.70], .035); haar(g, [.1, -1.04], [.9, -1.17], [1.5, -1.14], .02);
  // Oberer Wimpernkranz: glatte dunkle Masse, daraus wachsen feine geschwungene Haare, außen lang. Ihre Rückseite glimmt rot.
  const dick = (t: number) => .05 + .21 * Math.sin(Math.PI * Math.min(1, t * .78 + .1)) ** 1.3, wimpern = (f: string, d: number, L: number) => { g.fillStyle = f; for (let i = 0; i < 15; i++) { const t = .50 + i / 14 * .50, [x, y] = auf(O, t), len = (.10 + 1.0 * t ** 4) * (.62 + .5 * zufall(i, 9)) * L, a = -2.05 + 1.92 * t ** 1.3 + (zufall(i, 12) - .5) * .3 + zu * .55 * t; const X = x + Math.cos(a) * len, Y = y - dick(t) * .7 + Math.sin(a) * len; haar(g, [x - .06, y - dick(t) * .35], [x + Math.cos(a - .55) * -len * .1 + len * .34, y - dick(t) * .6 + Math.sin(a) * len * .28], [X, Y], d * (.6 + .6 * t)); } };
  g.save(); g.translate(.03, -.035); wimpern('#7d2145', .095, .96); g.restore(); wimpern(TINTE, .11, 1);
  g.fillStyle = TINTE; g.beginPath(); kurve(g, O); g.lineTo(2.46, -.42 + zu * .3); for (let i = 24; i >= 0; i--) { const [x, y] = auf(O, i / 24); g.lineTo(x, y - dick(i / 24)); } g.fill();
  g.strokeStyle = 'rgba(190,58,96,.7)'; g.lineWidth = .018; g.beginPath(); for (let i = 7; i <= 19; i++) { const t = i / 24, [x, y] = auf(O, t); g.lineTo(x, y - dick(t) - .012); } g.stroke();
  // Unteres Lid: innen offen, außen dichter, kurze feine Wimpern
  g.fillStyle = TINTE; g.beginPath(); for (let i = 0; i <= 20; i++) { const [x, y] = auf(l, i / 20 * .86); g.lineTo(x, y - .012); } for (let i = 20; i >= 0; i--) { const t = i / 20, [x, y] = auf(l, t * .86); g.lineTo(x, y + .085 * (1 - t) ** 1.2 + .010); } g.fill();
  for (let i = 0; i < 8; i++) { const t = .04 + i * .05, [x, y] = auf(l, t), L = (.30 - .014 * i) * (.6 + .6 * zufall(i, 11)); g.fillStyle = i % 4 ? TINTE : '#8c2342'; haar(g, [x, y], [x + L * .10, y + L * .55], [x + L * (.62 - i * .045), y + L], .028); }
  g.fillStyle = 'rgba(190,50,84,.6)'; haar(g, [.1, 1.12], [-.7, 1.10], [-1.5, .90], .022); haar(g, [.1, 1.12], [.8, 1.12], [1.5, .84], .022);
}
/** Braue: schmale, geschwungene Masse aus Strichen, tief zur Nase gezogen. */
function braue(g: G): void {
  const p: P[] = [[-2.25, -.44], [-1.3, -.92], [.1, -1.46], [1.6, -1.86], [3.1, -1.72]], b = (t: number) => .20 * Math.min(1, t * 6 + .35) * (1 - t ** 2.4);
  g.fillStyle = TINTE; g.beginPath(); for (let i = 0; i <= 30; i++) { const [x, y] = auf(p, i / 30); g.lineTo(x, y - b(i / 30)); } for (let i = 30; i >= 0; i--) { const [x, y] = auf(p, i / 30); g.lineTo(x, y + b(i / 30)); } g.fill();
  for (let i = 0; i < 16; i++) { const t = i / 17, [x, y] = auf(p, t), [X, Y] = auf(p, Math.min(1, t + .16)); haar(g, [x, y + b(t) * .5], [(x + X) / 2, (y + Y) / 2 - b(t) * .7], [X + .05, Y - b(t) * (.9 + .5 * zufall(i, 5))], .05); }
  g.fillStyle = '#3f2280'; for (let i = 1; i < 9; i++) { const t = i / 11, [x, y] = auf(p, t), [X, Y] = auf(p, t + .11); haar(g, [x, y + .05], [(x + X) / 2, (y + Y) / 2 - .06], [X, Y - b(t) * .6], .018); }
}
type Strang = { p: P[]; b: number };
const rand = (s: Strang, t: number, k: number, plus = 0): P => { const [x, y] = auf(s.p, t), [X, Y] = auf(s.p, Math.min(1, t + .02)), [U, V] = auf(s.p, Math.max(0, t - .02)), n = Math.hypot(X - U, Y - V) || 1, w = s.b * (1 - t ** 2.2) * k + plus * (1 - t ** 8); return [x - (Y - V) / n * w, y + (X - U) / n * w]; };
const flaeche = (g: G, s: Strang, a: number, b: number, plus = 0) => { g.beginPath(); for (let i = 0; i <= 26; i++) g.lineTo(...rand(s, i / 26, a, -plus)); for (let i = 26; i >= 0; i--) g.lineTo(...rand(s, i / 26, b, plus)); g.closePath(); };
/** Bahn innerhalb der Strähne, an beiden Enden spitz. */
const bahn = (g: G, s: Strang, m: number, d: number, von: number, bis: number) => { g.beginPath(); for (let i = 0; i <= 22; i++) g.lineTo(...rand(s, von + (bis - von) * i / 22, m - d * Math.sin(Math.PI * i / 22))); for (let i = 22; i >= 0; i--) g.lineTo(...rand(s, von + (bis - von) * i / 22, m + d * Math.sin(Math.PI * i / 22))); g.closePath(); };
/** Haarsträhne: feiner Tuscherand, dunkle Fläche, hellere Bahn, wenige scharfe Lichtkanten. */
function straehne(g: G, s: Strang, k: number, fein: number): void {
  flaeche(g, s, -1, 1, 2.6 * fein); g.fillStyle = TINTE; g.fill(); flaeche(g, s, -1, 1); g.fillStyle = k % 3 === 1 ? '#160a35' : '#1d0e45'; g.fill();
  if (s.b < 14 * fein) { bahn(g, s, .3, .4, .2, .9); g.fillStyle = '#5a35c4'; g.fill(); return; }
  bahn(g, s, .38, .46, .06, 1); g.fillStyle = '#33198a'; g.fill(); bahn(g, s, .62, .20, .30 + .2 * zufall(k, 1), .92); g.fillStyle = '#6a45e0'; g.fill(); bahn(g, s, .80, .075, .42 + .2 * zufall(k, 2), .86); g.fillStyle = '#d9c8ff'; g.fill();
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
  readonly W: number; readonly H: number; readonly einzeln: boolean;
  constructor(W: number, H: number, einzeln: boolean) { this.W = W; this.H = H; this.einzeln = einzeln;
    const R = einzeln ? 178 : 92; this.breit = einzeln ? 1600 : 1500; this.winkel = einzeln ? -.15 : 0; this.fein = einzeln ? 1 : .6; this.augen = einzeln ? [{ x: 150, y: 50, s: 1, R }, { x: -720, y: 84, s: -1, R: R * .96 }] : [{ x: 330, y: 24, s: 1, R }, { x: -330, y: 24, s: -1, R }];
    const leit: Strang[] = einzeln ? [{ p: [[-960, -800], [-800, -330], [-650, 20], [-640, 330]], b: 66 }, { p: [[-800, -800], [-640, -400], [-500, -60], [-330, 210]], b: 58 }, { p: [[-560, -800], [-440, -380], [-350, -60], [-352, 300]], b: 60 }, { p: [[-330, -800], [-270, -420], [-170, -160], [-196, 120]], b: 44 }, { p: [[-120, -800], [-110, -500], [-60, -250], [70, 40]], b: 34 }, { p: [[180, -800], [210, -480], [170, -260], [40, -90]], b: 40 }, { p: [[420, -800], [440, -420], [400, -170], [270, 118]], b: 30 }, { p: [[700, -800], [690, -420], [620, -110], [470, 190]], b: 52 }, { p: [[900, -800], [880, -360], [790, 40], [590, 400]], b: 62 }, { p: [[1080, -700], [1010, -240], [930, 160], [800, 520]], b: 74 }]
      : [{ p: [[-820, -600], [-800, -240], [-740, 40], [-640, 250]], b: 62 }, { p: [[-640, -600], [-620, -280], [-590, -60], [-520, 90]], b: 34 }, { p: [[-440, -600], [-400, -300], [-370, -130], [-420, 44]], b: 26 }, { p: [[-260, -600], [-220, -280], [-160, -80], [-180, 140]], b: 34 }, { p: [[-110, -600], [-70, -300], [-30, -70], [30, 170]], b: 38 }, { p: [[80, -600], [110, -330], [100, -130], [20, 10]], b: 28 }, { p: [[290, -600], [310, -330], [280, -130], [190, 60]], b: 26 }, { p: [[520, -600], [520, -330], [470, -120], [370, 50]], b: 22 }, { p: [[680, -600], [680, -260], [630, -40], [530, 130]], b: 36 }, { p: [[860, -600], [830, -200], [760, 60], [620, 270]], b: 62 }];
    this.vorn = bueschel(leit); this.haut = document.createElement('canvas'); this.haut.width = W; this.haut.height = H; this.malHaut(this.haut.getContext('2d')!);
  }
  stell(g: G): void { g.translate(this.W / 2, this.H / 2); g.scale(this.W / this.breit, this.W / this.breit); g.rotate(this.winkel); }
  /** Haut mit Licht und Schatten, ändert sich nie. */
  private malHaut(g: G): void {
    const { W, H, einzeln, fein, vorn } = this; g.save(); this.stell(g); g.fillStyle = verlauf(g, einzeln ? -450 : -200, einzeln ? 450 : 200, [[0, TIEF], [.5, SCHATTEN], [1, '#7d4069']]); g.fillRect(-1300, -900, 2600, 1800);
    const licht: P[][] = einzeln ? [[[-262, 900], [-236, 420], [-196, 300], [-60, 262], [150, 268], [360, 214], [560, 70], [700, -90], [980, -300], [1400, -420], [1400, 900]], [[-600, 900], [-520, 300], [-420, 170], [-330, 120], [-300, 330], [-330, 900]]] : [[[-60, 700], [-46, 190], [-18, 70], [40, 30], [120, 126], [330, 152], [500, 96], [640, -40], [900, -150], [1100, 700]], [[-700, 700], [-560, 190], [-400, 150], [-230, 150], [-170, 100], [-210, 260], [-300, 700]]];
    const T = document.createElement('canvas'); T.width = W; T.height = H; const h = T.getContext('2d')!; this.stell(h); h.lineJoin = 'round'; for (const p of licht) { h.beginPath(); kurve(h, p); h.closePath(); h.fillStyle = verlauf(h, einzeln ? -200 : -60, einzeln ? 480 : 220, [[0, '#ffe0c6'], [1, HAUT]]); h.fill(); h.lineWidth = 34 * fein; h.globalCompositeOperation = 'source-atop'; h.strokeStyle = 'rgba(255,120,96,.55)'; h.stroke(); h.lineWidth = 12 * fein; h.strokeStyle = '#e8465a'; h.stroke(); h.globalCompositeOperation = 'source-over'; }
    h.translate(einzeln ? -120 : -64, einzeln ? 96 : 50); for (const s of vorn) { h.globalCompositeOperation = 'source-atop'; flaeche(h, s, -1.1, 1.1, 5 * fein); h.fillStyle = '#e8465a'; h.fill(); } for (const s of vorn) { h.globalCompositeOperation = 'destination-out'; flaeche(h, s, -1.1, 1.1); h.fill(); }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(T, 0, 0); g.restore();
    g.fillStyle = '#2c0b33'; const N = einzeln ? -285 : 0, F = einzeln ? 1.7 : 1; haar(g, [N - 30 * F, -10 * F], [N - 14 * F, -40 * F], [N - 34 * F, -88 * F], 3 * F); haar(g, [N + 26 * F, -4 * F], [N + 8 * F, -40 * F], [N + 24 * F, -92 * F], 3 * F); haar(g, [N - 8 * F, 60 * F], [N - 26 * F, 110 * F], [N - 22 * F, 190 * F], 2.4 * F);
    g.restore();
  }
  /** Haut, Augen und Brauen. zorn: 0..1 zieht die Brauen herunter. */
  gesicht(g: G, b: Stellung, zorn: number): void {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.haut, 0, 0); g.restore();
    for (const a of this.augen) { g.save(); g.translate(a.x, a.y); g.scale(a.s * a.R, a.R); auge(g, b, a.s); g.translate(-.10 * zorn, Math.max(0, b.zu) * .22 + .13 * zorn - .16 * Math.max(0, -b.zu)); g.rotate(-.03 * zorn); braue(g); g.restore(); }
    g.fillStyle = verlauf(g, this.einzeln ? -450 : -230, this.einzeln ? -120 : -60, [[0, 'rgba(16,5,34,.85)'], [1, 'rgba(16,5,34,0)']]); g.fillRect(-1300, -900, 2600, 1800);
  }
  /** Strähnen vor dem Gesicht. Die Spitzen wehen am stärksten, das Licht drückt sie vom Auge weg. */
  haare(g: G, w: Wind): void {
    const A = this.augen[0]!, F = this.fein; this.vorn.forEach((s, k) => {
      const n = s.p.length - 1, leicht = Math.min(2, 60 * F / (s.b + 14 * F)), weg = Math.sign(s.p[n]![0] - A.x) || 1, p = s.p.map(([x, y], j): P => { const u = (j / n) ** 1.7, z = Math.sin(w.t * 7.3 + k * 1.9 - j * .9) + .5 * Math.sin(w.t * 13.1 + k * 4.1 - j * 1.3); return [x + u * F * (z * 15 * w.stark * leicht + weg * 54 * w.hebt * leicht), y - u * F * (46 * w.hebt * leicht + 5 * z * w.stark)]; }); straehne(g, { p, b: s.b }, k, F);
    });
  }
}
