/** Das Irrlicht: 1 ein einzelnes Licht in der Ferne, 2 weitere gehen nacheinander an, 3 ganze Totale mit der großen Flamme, 4 harter Schnitt aufs Gesicht mit Namen.
 *  Beide Bilder stammen vom Auftraggeber. Zu jedem gibt es eine Fassung mit ausgeschalteten Lichtern (`_leer`); was beide unterscheidet, ist die Flammenebene, die hier nur an- und ausgeht, flackert und schwebt.
 *  Einzig die Iris ist unsere, sie füllt die schmalen Schlitze ihres Bilds ganz aus (kein Augenweiß), die Pupille ist ein Spalt: keine Wimpern, keine Brauen. Die Augenpartie ist abgedunkelt, sonst gehen Iris und Lichtfäden in der Flamme unter. */
import { BILD } from './assets.ts'; import { augenart, irisAus, malIris } from './auge.ts'; import { Augenfilm } from './augenfilm.ts';
import { H, W, breit, ladeBild, lage, name, nebel, rand, sanft, schein, seite, zf } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = [number, number, number]; type Bild = HTMLImageElement;
const TAU = Math.PI * 2, LICHT: RGB = [20, 225, 200], KERN: RGB = [190, 255, 246], NEBEL: RGB = [70, 170, 165], NACHT: RGB = [1, 6, 9], FARBE = [.35, 1, .92] as const;
/** Das erste Licht, klein über dem Wasser (Bildpunkte der Totale). */
const ERSTES: P = [485, 737];
/** Öffnung der Augen in der Nahaufnahme, dazu unsere Iris: Mitte, Halbmesser, Neigung. s: Seite, zu der das Licht weht, ecke: wo es austritt. */
const AUGEN: { x: number; y: number; R: number; w: number; s: 1 | -1; ecke: P; m: P[] }[] = [
  { x: 327, y: 792, R: 23, w: .3, s: -1, ecke: [327, 790], m: [[268, 767.6], [283, 773], [296, 776], [312, 777.4], [327, 778.4], [338, 781.2], [350, 787.6], [362, 797], [372, 807], [379.6, 816.4], [379.6, 816.4], [372, 812], [364, 809.6], [354, 807.6], [338, 807.2], [322, 805.6], [312, 801], [303, 793], [293, 783], [284, 776]] },
  { x: 498, y: 781, R: 24, w: -.45, s: 1, ecke: [499, 777], m: [[436.4, 816.8], [443, 808.6], [452, 799], [464, 789], [480, 778], [500, 765.6], [520, 756], [538, 748], [550, 741], [550, 741], [544, 749], [535, 761], [530, 770], [525, 781], [518, 789], [508, 795], [496, 798.4], [480, 801], [462, 803.6], [450, 808]] },
];
const ART = augenart({ iris: { ...irisAus('#10e0c8', '#2b5fa8'), lauf: ['#021a24', '#04414c', '#088a8c', '#14d2c0', '#5cf5e2', '#c4fff4', '#ffffff'], ring: '#0a5a66' }, licht: ['#ffffff', '#c8fff6', '#1fe0c8'] });
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: false })!]; };
const punkte = (b: Bild) => { const [, g] = blatt(b.width, b.height); g.drawImage(b, 0, 0); return g.getImageData(0, 0, b.width, b.height); };

/** Flammenebene: was im Bild anders ist als in der leeren Fassung, mit weichem Rand. wohin wählt je Bildpunkt das Blatt. */
function ebenen(an: Bild, aus: Bild, von: number, bis: number, n: number, wohin: (i: number) => number): HTMLCanvasElement[] {
  const A = punkte(an), B = punkte(aus), w = an.width, h = an.height, D = Array.from({ length: n }, () => new ImageData(w, h));
  for (let i = 0; i < w * h; i++) { const o = i * 4, d = Math.max(A.data[o]! - B.data[o]!, A.data[o + 1]! - B.data[o + 1]!, A.data[o + 2]! - B.data[o + 2]!, 0); if (d <= von) continue; const q = D[wohin(i)]!.data; q[o] = A.data[o]!; q[o + 1] = A.data[o + 1]!; q[o + 2] = A.data[o + 2]!; q[o + 3] = 255 * sanft(von, bis, d); }
  return D.map(d => { const [c, g] = blatt(w, h); g.putImageData(d, 0, 0); return c; });
}
/** Weiche Linie durch die Punkte. */
const linie = (g: Ctx, m: P[]) => { g.beginPath(); g.moveTo(...m[0]!); for (let i = 1; i < m.length - 1; i++) g.quadraticCurveTo(...m[i]!, (m[i]![0] + m[i + 1]![0]) / 2, (m[i]![1] + m[i + 1]![1]) / 2); g.lineTo(...m[m.length - 1]!); };
interface Fleck { x: number; y: number; w: number; h: number; n: number; }
/** Zusammenhängende Lichter der Totale. */
function flecken(an: Bild, aus: Bild): { F: Fleck[]; nr: Int16Array } {
  const A = punkte(an).data, B = punkte(aus).data, w = an.width, h = an.height, nr = new Int16Array(w * h).fill(-1), F: Fleck[] = [], hell = (i: number) => A[i * 4 + 1]! - B[i * 4 + 1]! > 14;
  for (let i = 0; i < w * h; i++) { if (nr[i]! >= 0 || !hell(i)) continue; const s = [i], k = F.length; nr[i] = k; let x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0;
    while (s.length) { const j = s.pop()!, x = j % w, y = (j - x) / w; n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const X = x + a, Y = y + b, z = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && nr[z]! < 0 && hell(z)) { nr[z] = k; s.push(z); } } }
    F.push({ x: x0 - 2, y: y0 - 2, w: x1 - x0 + 5, h: y1 - y0 + 5, n }); }
  return { F, nr };
}
/** Leere Fassung, zu beiden Seiten gespiegelt und verwischt: der Wald neben dem Hochformat. */
function rundum(b: Bild, unscharf: number, hell: number): HTMLCanvasElement { const [c, g] = blatt(b.width * 5, b.height); g.filter = `blur(${unscharf}px) brightness(${hell})`; for (let i = 0; i < 5; i++) { g.save(); g.translate(i * b.width, 0); if (i % 2) { g.translate(b.width, 0); g.scale(-1, 1); } g.drawImage(b, 0, 0, b.width + 1, b.height); g.restore(); } return c; }

async function baue(): Promise<Einstellung[]> {
  const [weit, weitLeer, nah, nahLeer] = await Promise.all(['weit', 'weit_leer', 'nah', 'nah_leer'].map(n => ladeBild(BILD['p_intro_irrlicht_' + n]!))) as [Bild, Bild, Bild, Bild];
  const { F, nr } = flecken(weit, weitLeer), gross = F.reduce((a, f, i) => f.n > F[a]!.n ? i : a, 0), B = weit.width, WASSER = 866;
  const [klein, flamme, spiegel] = ebenen(weit, weitLeer, 5, 30, 3, i => i >= WASSER * B ? 2 : nr[i] === gross || nr[i - 1] === gross || nr[i + 1] === gross || nr[i - B] === gross || nr[i + B] === gross ? 1 : 0) as [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];
  const [kopf, kopfSpiegel] = ebenen(nah, nahLeer, 4, 46, 2, i => i >= 1060 * B ? 1 : 0) as [HTMLCanvasElement, HTMLCanvasElement];
  const umWeit = rundum(weitLeer, 15, .62), umNah = rundum(nahLeer, 16, .7), faden = new Augenfilm(64, 64, true, ART), RI = 120, [iris, ig] = blatt(RI * 3, RI * 3);
  ig.translate(RI * 1.5, RI * 1.5); for (const l of ['boden', 'strahlen', 'glas'] as const) malIris(ig, RI, l, ART);
  // Reihenfolge der kleinen Lichter: das erste, dann die Flämmchen am Himmel, dazwischen die Punkte am Horizont
  const L1 = F.reduce((a, f, i) => Math.hypot(f.x + f.w / 2 - ERSTES[0], f.y + f.h / 2 - ERSTES[1]) < Math.hypot(F[a]!.x + F[a]!.w / 2 - ERSTES[0], F[a]!.y + F[a]!.h / 2 - ERSTES[1]) ? i : a, 0);
  const oben = F.map((f, i) => i).filter(i => i !== gross && i !== L1 && F[i]!.y < 725).sort((a, b) => F[b]!.y - F[a]!.y + 160 * (zf(a, 3) - zf(b, 3))), rang = new Map(oben.map((i, k) => [i, k / oben.length] as const));
  const T1 = .8, T2 = 1.05, T3 = .95, zuend = F.map((f, i) => i === L1 ? .12 : f.y > WASSER ? 9 : T1 + .06 + (rang.get(i) ?? .25 + .75 * zf(i, 8)) * (T2 - .16));
  const atem = (t: number, i: number) => .86 + .09 * Math.sin(t * 9 + i * 2.3) + .05 * Math.sin(t * 17 + i * 4.1);

  const grund = (g: Ctx, b: Bild, um: HTMLCanvasElement, L: Lage, k: number) => { g.save(); g.imageSmoothingQuality = 'high'; g.drawImage(um, L.x - 2 * b.width * L.s, L.y, um.width * L.s, um.height * L.s); g.restore(); breit(g, b, L, 110 * L.s); if (k < 1) { g.fillStyle = `rgba(0,2,4,${1 - k})`; g.fillRect(0, 0, W, H); } };
  /** Kleine Lichter, jedes geht zu seiner Zeit an, flackert und schwebt für sich. */
  const lichter = (g: Ctx, L: Lage, t: number) => F.forEach((f, i) => { if (i === gross || f.y > WASSER) return; const a = sanft(zuend[i]!, zuend[i]! + (i === L1 ? .5 : .16), t); if (a <= 0) return;
    const gr = Math.min(1, f.h / 40), auf = 1 + .9 * a * (1 - sanft(zuend[i]! + .06, zuend[i]! + .4, t)), y = (1 + 4 * gr) * Math.sin(t * 2.2 + i), k = atem(t, i), [X, Y] = L.p(f.x + f.w / 2, f.y + f.h * .72 + y);
    g.save(); g.globalAlpha = a; g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.transform(1, 0, -.10 * gr * Math.sin(t * 5 + i), .9 + .14 * k, 0, 0); g.drawImage(klein, f.x, f.y, f.w, f.h, -f.w / 2 * L.s, -f.h * .72 * L.s, f.w * L.s, f.h * L.s); g.restore();
    if (f.n < 5) return;
    schein(g, X, Y, (5 + f.h * 1.1) * L.s * (i === L1 ? 1.5 : 1), LICHT, a * auf * (f.y > 725 && i !== L1 ? .13 : .34 + .2 * gr) * k, .6); if (i === L1) schein(g, X, Y, 9 * L.s, KERN, a * .8 * k, .8); });
  /** Zeichnet eine Ebene in Streifen: oben weht sie, ab fest steht sie still. */
  const weht = (g: Ctx, c: HTMLCanvasElement, L: Lage, x: number, y0: number, w: number, y1: number, dy: number, versatz: (y: number) => number) => { g.imageSmoothingQuality = 'high'; const n = 4; for (let y = y0; y < y1; y += n) { const h = Math.min(n, y1 - y), Y = Math.round(L.y + (y + dy) * L.s), Y2 = Math.round(L.y + (y + h + dy) * L.s); g.drawImage(c, x, y, w, h, L.x + (x + versatz(y)) * L.s, Y, w * L.s, Y2 - Y); } };
  const grosse = (g: Ctx, L: Lage, t: number, a: number) => { if (a <= 0) return; const dy = 5 * Math.sin(t * 2.4), k = atem(t, 0), [X, Y] = L.p(392, 605 + dy);
    g.save(); g.globalAlpha = a; weht(g, flamme, L, 285, 170, 225, 725, dy, y => 9 * ((1 - sanft(170, 640, y)) ** 1.2) * Math.sin(t * 5 + y * .021)); g.restore();
    // Spiegelung: schwebt gegenläufig mit, jede Welle zieht für sich
    g.save(); g.globalAlpha = a * (.86 + .14 * k); weht(g, spiegel, L, 270, WASSER, 240, 1225, -dy * .7, y => (2 + 5 * sanft(870, 1200, y)) * Math.sin(t * 4.2 + y * .11)); g.restore();
    schein(g, X, Y, 330 * L.s, LICHT, .42 * a * k, .5); schein(g, X, L.p(0, 960)[1], 210 * L.s, LICHT, .20 * a * k, .5); };
  const boden = (g: Ctx, t: number, y: number, h: number, k: number, v: number) => nebel(g, t, y, h, k, v, NEBEL);

  // Kamera 1 und 2: ein Zug, vom einzelnen Licht zurück in die Weite
  const zug = (t: number): Lage => { const q = sanft(.45, T1 + T2, t), s = 2.9 * (1.5 / 2.9) ** q; return lage(ERSTES[0] + (384 - ERSTES[0]) * q, 716 + (478 - 716) * q, W / 2, H / 2, s); };
  const fern = (g: Ctx, t: number) => { const L = zug(t); grund(g, weitLeer, umWeit, L, .16 + .10 * sanft(.1, T1, t) + .52 * sanft(T1, T1 + T2, t)); lichter(g, L, t); rand(g, .75, NACHT); boden(g, t, H * .66, H * .5, .30 * sanft(.3, T1 + .8, t), 40); };
  const auge = (g: Ctx, L: Lage, t: number, dy: number) => { const k = .8 + .2 * Math.sin(t * 4.2); g.save(); g.translate(L.x, L.y + dy * L.s); g.scale(L.s, L.s);
    // Das ganze Gesicht dämpft sich zur Augenlinie hin, damit Iris und Lichtfäden gegen die helle Flamme stehen
    g.save(); g.globalCompositeOperation = 'multiply'; g.translate(410, 772); g.scale(1, .46); const v = g.createRadialGradient(0, 0, 30, 0, 0, 225); for (const [q, d] of [[0, .62], [.4, .54], [.7, .26], [1, 0]] as const) v.addColorStop(q, `rgba(0,122,132,${d})`); g.fillStyle = v; g.fillRect(-230, -230, 460, 460); g.restore();
    for (const a of AUGEN) { const form = () => { linie(g, a.m); g.closePath(); };
    g.save(); form(); g.clip(); { const w = g.createLinearGradient(0, a.y - 16, 0, a.y + 22); w.addColorStop(0, '#0d4a58'); w.addColorStop(.6, '#5fc4c4'); w.addColorStop(1, '#d9fffa'); g.fillStyle = w; g.fillRect(a.x - 90, a.y - 60, 180, 120); } g.imageSmoothingQuality = 'high'; g.save(); g.translate(a.x, a.y); g.rotate(a.w); g.scale(3.5, 1.12); g.drawImage(iris, -a.R * 1.5, -a.R * 1.5, a.R * 3, a.R * 3); g.restore();
    // Pupille: schmaler Spalt mit hellem Saum
    g.save(); g.translate(a.x, a.y); g.rotate(a.w * .35); for (const [b, h, f] of [[.27, 1.25, 'rgba(200,255,246,.85)'], [.19, 1.15, '#01141c']] as const) { g.fillStyle = f; g.beginPath(); g.moveTo(0, -a.R * h); g.quadraticCurveTo(a.R * b * 2, 0, 0, a.R * h); g.quadraticCurveTo(-a.R * b * 2, 0, 0, -a.R * h); g.fill(); } g.restore();
    // Schatten unter der oberen Kante, dann zwei Lichtpunkte
    g.lineJoin = 'round'; for (const [d, h] of [[9, .30], [4, .5]] as const) { g.strokeStyle = `rgba(0,40,48,${h})`; g.lineWidth = d; linie(g, a.m.slice(0, 10)); g.stroke(); }
    schein(g, a.x, a.y + a.R * .5, a.R * 1.0, KERN, .35 * k, .7); g.fillStyle = '#fff'; for (const [x, y, r] of [[-.42, -.12, .15], [.42, .30, .09]] as const) { g.beginPath(); g.arc(a.x + x * a.R, a.y + y * a.R, r * a.R, 0, TAU); g.fill(); } g.restore();
    schein(g, a.x, a.y + 4, a.R * 2.4, LICHT, .42 * k); g.strokeStyle = 'rgba(0,26,34,.95)'; g.lineWidth = 1.5; form(); g.stroke(); g.lineWidth = 3; g.lineCap = 'round'; linie(g, a.m.slice(0, 10)); g.stroke();
    faden.faeden(g, { zu: 0, x: 0, y: 0, pup: 1, dreh: 0 }, t, 1, 1.25 * k, FARBE, 0, 56, [{ x: a.ecke[0], y: a.ecke[1], s: a.s, R: a.R * 1.2 }]); } g.restore(); };
  return [
    { s: T1, ein: 'schnitt', male: fern },
    { s: T2, ein: 'schnitt', male: fern },
    { s: T3, ein: 'weich', male(g, t, u) { const q = sanft(-.3, 1.15, u), L = lage(384 + 6 * q, 640 - 60 * q, W / 2, H / 2, .86 + .52 * q); grund(g, weitLeer, umWeit, L, .92); const a = sanft(0, .3, u); lichter(g, L, t); grosse(g, L, t, a); rand(g, .6, NACHT); boden(g, t, H * .60, H * .5, .16, 40); boden(g, t + 5, H * .84, H * .34, .20, 80); } },
    { s: 1.2, ein: 'schnitt', male(g, t, u) { const L = lage(410, 742, W * .66, H / 2, 1.38 + .03 * u), dy = 5 * Math.sin(t * 2.4), k = atem(t, 0); grund(g, nahLeer, umNah, L, .9);
      weht(g, kopfSpiegel, L, 150, 1060, 500, 1280, -dy * .6, y => 5 * Math.sin(t * 4.2 + y * .09)); weht(g, kopf, L, 140, 0, 520, 1060, dy, y => 12 * (1 - sanft(120, 660, y)) * Math.sin(t * 5 + y * .016)); auge(g, L, t, dy);
      const [X, Y] = L.p(410, 760 + dy); schein(g, X, Y, 620 * L.s, LICHT, .16 * k, .5); seite(g, W * .52, .82, NACHT); rand(g, .5, NACHT); boden(g, t, H * .70, H * .46, .30, 46); boden(g, t + 5, H * .84, H * .34, .34, 80); name(g, 'Das', 'Irrlicht', sanft(.10, .42, u), LICHT, '#e4fffa'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_IRRLICHT: Intro = { id: 'irrlicht', lade: () => fertig ??= baue() };
