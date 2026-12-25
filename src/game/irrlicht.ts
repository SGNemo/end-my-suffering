/** Flammenformen und Augen des Irrlichts, gemeinsam für Intro (`intro_irrlicht.ts`) und Kampf (`chef/irrlicht.ts`). */
import { augenart, irisAus, malIris } from './auge.ts'; import { schein, sanft, zf } from './intro.ts'; import type { Ctx } from './intro.ts';
export type P = [number, number]; type RGB = [number, number, number];
const TAU = Math.PI * 2; export const LICHT: RGB = [20, 225, 200], KERN: RGB = [190, 255, 246];
/** Öffnung der Augen in der Nahaufnahme, dazu unsere Iris: Mitte, Halbmesser, Neigung. s: Seite, zu der die Flammen wehen, zunge: wo sie am oberen Lid ansetzen (Ort, Länge, Breite), die erste an der Außenecke ist die größte. */
export const AUGEN: { x: number; y: number; R: number; w: number; s: 1 | -1; zunge: [number, number, number, number][]; m: P[] }[] = [
  { x: 327, y: 792, R: 23, w: .3, s: -1, zunge: [[284, 779, 82, 25], [301, 780, 54, 22], [320, 781, 30, 18]], m: [[268, 767.6], [283, 773], [296, 776], [312, 777.4], [327, 778.4], [338, 781.2], [350, 787.6], [362, 797], [372, 807], [379.6, 816.4], [379.6, 816.4], [372, 812], [364, 809.6], [354, 807.6], [338, 807.2], [322, 805.6], [312, 801], [303, 793], [293, 783], [284, 776]] },
  { x: 498, y: 781, R: 24, w: -.45, s: 1, zunge: [[535, 755, 90, 27], [515, 763, 60, 24], [494, 774, 33, 19]], m: [[436.4, 816.8], [443, 808.6], [452, 799], [464, 789], [480, 778], [500, 765.6], [520, 756], [538, 748], [550, 741], [550, 741], [544, 749], [535, 761], [530, 770], [525, 781], [518, 789], [508, 795], [496, 798.4], [480, 801], [462, 803.6], [450, 808]] },
];
export const IRRLICHT_AUGEN = augenart({ iris: { ...irisAus('#10e0c8', '#2b5fa8'), lauf: ['#021a24', '#04414c', '#088a8c', '#14d2c0', '#5cf5e2', '#c4fff4', '#ffffff'], ring: '#0a5a66' }, licht: ['#ffffff', '#c8fff6', '#1fe0c8'] });
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: false })!]; };
/** Weiche Linie durch die Punkte. */
export const linie = (g: Ctx, m: P[]) => { g.beginPath(); g.moveTo(...m[0]!); for (let i = 1; i < m.length - 1; i++) g.quadraticCurveTo(...m[i]!, (m[i]![0] + m[i + 1]![0]) / 2, (m[i]![1] + m[i + 1]![1]) / 2); g.lineTo(...m[m.length - 1]!); };
/** Eine Flammenzunge vom Fuß x, y nach oben: flache Form wie die Flammen der Vorlage, schlängelt sich und züngelt. neigung: seitlicher Zug. */
export function zunge(g: Ctx, x: number, y: number, lang: number, breit: number, neigung: number, t: number, i: number): void {
  const n = 12, l: P[] = [], r: P[] = [], h = lang * (.80 + .16 * Math.sin(t * 9 + i * 2.7) + .10 * Math.sin(t * 15.5 + i * 5.1));
  for (let j = 0; j <= n; j++) { const q = j / n, X = x + neigung * h * q ** 1.5 + lang * .17 * q * Math.sin(q * 5.2 - t * 8 + i * 1.9), Y = y - h * q, b = breit / 2 * (q < .22 ? Math.sqrt(1 - (1 - q / .22) ** 2) : ((1 - q) / .78) ** 1.15); l.push([X - b, Y]); r.push([X + b, Y]); }
  linie(g, [...l, ...r.reverse()]); g.closePath(); g.fill();
}
/** Malt beide Augen in Bildpunkten der Nahaufnahme, das Gesicht sitzt dort um 410, 790. k: Leuchten, auf: 0 leer weiß .. 1 Iris da, lodern: Größe der Zungen aus den Lidern. */
export function augenpaar(): (g: Ctx, t: number, k: number, auf: number, lodern: number) => void {
  const RI = 120, [iris, ig] = blatt(RI * 3, RI * 3);
  ig.translate(RI * 1.5, RI * 1.5); for (const l of ['boden', 'strahlen', 'glas'] as const) malIris(ig, RI, l, IRRLICHT_AUGEN);
  return (g, t, k, auf, lodern) => {
    for (const a of AUGEN) { const form = () => { linie(g, a.m); g.closePath(); };
  // Flammenzungen, nur oberhalb des Lids: außen Türkis, darin ein heller Kern
  if (lodern > 0) { g.save(); { const [x0, y0] = a.m[0]!, [x1, y1] = a.m[9]!; linie(g, a.m.slice(0, 10)); g.lineTo(x1 + 150, y1); g.lineTo(x1 + 150, y1 - 300); g.lineTo(x0 - 150, y1 - 300); g.lineTo(x0 - 150, y0); g.closePath(); g.clip(); } g.shadowColor = 'rgba(40,255,230,.9)'; g.shadowBlur = 16; a.zunge.forEach(([x, y, l, b], i) => { g.fillStyle = '#2ff2dc'; zunge(g, x, y + 3, l * lodern, b, a.s * (.62 - .16 * i), t, i + a.s); }); g.shadowBlur = 0; a.zunge.forEach(([x, y, l, b], i) => { g.fillStyle = '#d6fffa'; zunge(g, x, y + 3, l * .62 * lodern, b * .55, a.s * (.62 - .16 * i), t, i + a.s); });
    // Einzelne Fetzen lösen sich von der großen Zunge
    for (let i = 0; i < 3; i++) { const q = (t * 1.5 + i / 3) % 1, [x, y, l] = a.zunge[0]!; g.globalAlpha = Math.sin(Math.PI * q) * lodern * .9; g.fillStyle = '#8ffff0'; zunge(g, x + a.s * l * (.45 + .65 * q) + 4 * Math.sin(t * 6 + i * 2), y - l * (.75 + .65 * q), 13 * (1 - .5 * q), 5 * (1 - .5 * q), a.s * .6, t, i + 9); } g.restore(); }
  g.save(); form(); g.clip(); { const w = g.createLinearGradient(0, a.y - 16, 0, a.y + 22); w.addColorStop(0, '#0d4a58'); w.addColorStop(.6, '#5fc4c4'); w.addColorStop(1, '#d9fffa'); g.fillStyle = w; g.fillRect(a.x - 90, a.y - 60, 180, 120); } g.imageSmoothingQuality = 'high'; g.save(); g.translate(a.x, a.y); g.rotate(a.w); g.scale(3.5, 1.12); g.drawImage(iris, -a.R * 1.5, -a.R * 1.5, a.R * 3, a.R * 3); g.restore();
  // Pupille: schmaler Spalt mit hellem Saum
  g.save(); g.translate(a.x, a.y); g.rotate(a.w * .35); for (const [b, h, f] of [[.27, 1.25, 'rgba(200,255,246,.85)'], [.19, 1.15, '#01141c']] as const) { g.fillStyle = f; g.beginPath(); g.moveTo(0, -a.R * h); g.quadraticCurveTo(a.R * b * 2, 0, 0, a.R * h); g.quadraticCurveTo(-a.R * b * 2, 0, 0, -a.R * h); g.fill(); } g.restore();
  // Feuer in der Iris: helle Zungen steigen vom unteren Lid auf
  g.save(); g.globalCompositeOperation = 'lighter'; g.translate(a.x, a.y); g.rotate(a.w); for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(90,255,235,${.20 + .10 * Math.sin(t * 7 + i * 2)})`; zunge(g, (i - 4) * 12.5, 24, 34 + 10 * zf(i, 5), 13, .12 * a.s, t * .8, i * 1.7); } g.restore();
  // Noch leeres Weiß über der Iris, seine Unterkante lodert nach oben weg
  if (auf < 1) { const y = a.y + 34 - 76 * auf; g.fillStyle = '#f2fffd'; g.beginPath(); g.moveTo(a.x - 90, a.y - 70); for (let x = -90; x <= 90; x += 6) g.lineTo(a.x + x, y + x * a.w * .8 + 5 * Math.sin(x * .16 + t * 14) + 3 * Math.sin(x * .37 - t * 19)); g.lineTo(a.x + 90, a.y - 70); g.closePath(); g.fill(); }
  // Schatten unter der oberen Kante, dann zwei Lichtpunkte
  g.lineJoin = 'round'; for (const [d, h] of [[9, .30], [4, .5]] as const) { g.strokeStyle = `rgba(0,40,48,${h})`; g.lineWidth = d; linie(g, a.m.slice(0, 10)); g.stroke(); }
  schein(g, a.x, a.y + a.R * .5, a.R * 1.0, KERN, .35 * k, .7); g.globalAlpha = auf; g.fillStyle = '#fff'; for (const [x, y, r] of [[-.42, -.12, .15], [.42, .30, .09]] as const) { g.beginPath(); g.arc(a.x + x * a.R, a.y + y * a.R, r * a.R, 0, TAU); g.fill(); } g.restore();
  schein(g, a.x, a.y + 4, a.R * 2.4, LICHT, .42 * k); g.strokeStyle = 'rgba(0,26,34,.95)'; g.lineWidth = 1.5; form(); g.stroke(); g.lineWidth = 3; g.lineCap = 'round'; linie(g, a.m.slice(0, 10)); g.stroke(); }
  };
}
