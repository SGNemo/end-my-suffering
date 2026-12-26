/** Das Irrlicht: 1 ein einzelnes Licht in der Ferne, 2 weitere gehen nacheinander an, 3 ganze Totale mit der großen Flamme, 4 harter Schnitt aufs Gesicht über dem Wasser mit Namen.
 *  Beide Bilder stammen vom Auftraggeber. Zur Totale gibt es eine Fassung mit ausgeschalteten Lichtern (`_leer`); was beide unterscheidet, ist die Flammenebene, die hier nur an- und ausgeht, flackert und schwebt. In der Totale bleibt die große Flamme ohne Gesicht, erst die Nahaufnahme zeigt es.
 *  Einzig die Iris ist unsere. */
import { BILD } from './assets.ts'; import { auftrittFrei, mitAuftritt } from './auftritte.ts'; import { IRRLICHT_AUGEN, KERN, LICHT } from './irrlicht.ts'; import { AugenImBild } from './augen_im_bild.ts'; import type { AugeImBild } from './augen_im_bild.ts';
import { H, W, breit, ladeBild, lage, nebel, rand, sanft, schein, seite, zf } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = [number, number, number]; type Bild = HTMLImageElement;
const TAU = Math.PI * 2, NEBEL: RGB = [70, 170, 165], NACHT: RGB = [1, 6, 9];
/** Das erste Licht, klein über dem Wasser (Bildpunkte der Totale). */
const ERSTES: P = [485, 737];
/** Augen in der Nahaufnahme, in Bildpunkten einer 768 breiten Vorlage. */
const AUGEN: AugeImBild[] = [
  { x: 193, y: 517, R: 14, s: -1, m: [[172, 506], [184, 503], [200, 509], [209, 515], [207, 529], [196, 534], [182, 523]] },
  { x: 337, y: 443, R: 28, s: 1, m: [[287, 477], [297, 456], [318, 437], [345, 425], [378, 416], [379, 428], [367, 448], [345, 464], [315, 475], [296, 483]] }];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: false })!]; };
const punkte = (b: Bild) => { const [, g] = blatt(b.width, b.height); g.drawImage(b, 0, 0); return g.getImageData(0, 0, b.width, b.height); };

/** Flammenebene: was im Bild anders ist als in der leeren Fassung, mit weichem Rand. wohin wählt je Bildpunkt das Blatt. */
function ebenen(an: Bild, aus: Bild, von: number, bis: number, n: number, wohin: (i: number) => number): HTMLCanvasElement[] {
  const A = punkte(an), B = punkte(aus), w = an.width, h = an.height, D = Array.from({ length: n }, () => new ImageData(w, h));
  for (let i = 0; i < w * h; i++) { const o = i * 4, d = Math.max(A.data[o]! - B.data[o]!, A.data[o + 1]! - B.data[o + 1]!, A.data[o + 2]! - B.data[o + 2]!, 0); if (d <= von) continue; const q = D[wohin(i)]!.data; q[o] = A.data[o]!; q[o + 1] = A.data[o + 1]!; q[o + 2] = A.data[o + 2]!; q[o + 3] = 255 * sanft(von, bis, d); }
  return D.map(d => { const [c, g] = blatt(w, h); g.putImageData(d, 0, 0); return c; });
}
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
  const [weit, weitLeer, nah] = await Promise.all(['weit', 'weit_leer', 'nah'].map(n => ladeBild(BILD['p_intro_irrlicht_' + n]!))) as [Bild, Bild, Bild];
  const { F, nr } = flecken(weit, weitLeer), gross = F.reduce((a, f, i) => f.n > F[a]!.n ? i : a, 0), B = weit.width, WASSER = 866;
  const [klein, flamme, spiegel] = ebenen(weit, weitLeer, 5, 30, 3, i => i >= WASSER * B ? 2 : nr[i] === gross || nr[i - 1] === gross || nr[i + 1] === gross || nr[i - B] === gross || nr[i + B] === gross ? 1 : 0) as [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];
  const umWeit = rundum(weitLeer, 15, .62), augen = new AugenImBild(IRRLICHT_AUGEN, LICHT, KERN);
  // Reihenfolge der kleinen Lichter: das erste, dann die Flämmchen am Himmel, dazwischen die Punkte am Horizont
  const L1 = F.reduce((a, f, i) => Math.hypot(f.x + f.w / 2 - ERSTES[0], f.y + f.h / 2 - ERSTES[1]) < Math.hypot(F[a]!.x + F[a]!.w / 2 - ERSTES[0], F[a]!.y + F[a]!.h / 2 - ERSTES[1]) ? i : a, 0);
  const oben = F.map((f, i) => i).filter(i => i !== gross && i !== L1 && F[i]!.y < 725).sort((a, b) => F[b]!.y - F[a]!.y + 160 * (zf(a, 3) - zf(b, 3))), rang = new Map(oben.map((i, k) => [i, k / oben.length] as const));
  const T1 = .8, T2 = 1.05, T3 = .95, T4 = 1.05, zuend = F.map((f, i) => i === L1 ? .12 : f.y > WASSER ? 9 : T1 + .06 + (rang.get(i) ?? .25 + .75 * zf(i, 8)) * (T2 - .16));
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

  // Kamera 1 und 2: ein Zug, vom einzelnen Licht zurück in die Weite, 3 beginnt genau dort und fährt wieder heran
  const zug = (t: number): Lage => { const q = sanft(.45, T1 + T2, t), s = 2.9 * (.86 / 2.9) ** q; return lage(ERSTES[0] + (384 - ERSTES[0]) * q, 716 + (640 - 716) * q, W / 2, H / 2, s); };
  const fern = (g: Ctx, t: number) => { const L = zug(t); grund(g, weitLeer, umWeit, L, .16 + .10 * sanft(.1, T1, t) + .52 * sanft(T1, T1 + T2, t)); lichter(g, L, t); rand(g, .75, NACHT); boden(g, t, H * .66, H * .5, .30 * sanft(.3, T1 + .8, t), 40); };
  // Das Gesicht: Die Flammen wehen, je weiter vom Gesicht weg, desto stärker, das Gesicht selbst steht still. Ihr Spiegelbild zieht mit den Wellen.
  const [cg, og] = blatt(W, H), rechts = (y: number): number => y < 300 ? 60 + 190 * sanft(150, 300, y) : 250 + 330 * sanft(300, 430, y) - 60 * sanft(560, 700, y);
  const gesicht = (g: Ctx, L: Lage, t: number, dy: number) => { og.globalCompositeOperation = 'source-over'; og.clearRect(0, 0, W, H); og.imageSmoothingQuality = 'high'; const f = nah.width / 768, n = 3;
    for (let y = Math.max(0, Math.floor(-L.y / L.s) - 9); y < 1280 && L.y + y * L.s < H + 20; y += n) { const wasser = sanft(800, 850, y), Y = Math.round(L.y + (y + dy * (1 - 1.6 * wasser)) * L.s), Y2 = Math.round(L.y + (y + n + dy * (1 - 1.6 * wasser)) * L.s) + 1;
      if (wasser > 0) { const v = wasser * (2.5 + 5 * sanft(900, 1200, y)) * Math.sin(t * 3.4 + y * .085); og.drawImage(nah, 0, y * f, nah.width, n * f, L.x + v * L.s, Y, 768 * L.s, Y2 - Y); continue; }
      const x = rechts(y), oben = 1 - sanft(120, 420, y), v = (9 + 13 * oben) * Math.sin(t * 4.6 + y * .019) + 6 * Math.sin(t * 7.3 - y * .034), l = 9 * oben * Math.sin(t * 4.1 + y * .023);
      og.drawImage(nah, 0, y * f, x * f, n * f, L.x + l * L.s, Y, (x - l) * L.s + 1, Y2 - Y); og.drawImage(nah, x * f, y * f, (768 - x) * f, n * f, L.x + x * L.s, Y, (768 - x + v) * L.s, Y2 - Y); }
    const v = og.createLinearGradient(L.x, 0, L.x + 768 * L.s, 0); for (const [q, a] of [[0, 0], [.07, .35], [.16, 1], [.74, 1], [.88, .5], [.97, .08], [1, 0]] as const) v.addColorStop(q, `rgba(0,0,0,${a})`); og.globalCompositeOperation = 'destination-in'; og.fillStyle = v; og.fillRect(0, 0, W, H); g.drawImage(cg, 0, 0); };
  return [
    { s: T1, ein: 'schnitt', male: fern },
    { s: T2, ein: 'schnitt', male: fern },
    { s: T3, ein: 'schnitt', male(g, t, u) { const q = u * u * (1.6 - .6 * u), an = sanft(0, .4, u), L = lage(384 + 6 * q, 640 - 60 * q, W / 2, H / 2, .86 + .52 * q); grund(g, weitLeer, umWeit, L, .78 + .14 * an); const a = sanft(0, .3, u); lichter(g, L, t); grosse(g, L, t, a); rand(g, .75 - .15 * an, NACHT); boden(g, t, H * .66, H * .5, .30 - .14 * an, 40); boden(g, t + 5, H * .84, H * .34, .20 * an, 80); } },
    { s: T4, ein: 'schnitt', male(g, t, u) { const L = lage(400, 452, W * .655, H * .47, 1.34 + .05 * u), dy = 4 * Math.sin(t * 2.1), k = atem(t, 0), auf = sanft(.12, .45, u * T4); g.fillStyle = '#01070a'; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = .55; g.drawImage(umWeit, -500, -340, umWeit.width * .9, umWeit.height * .9 + 300); g.restore();
      gesicht(g, L, t, dy); const A = { ...L, p: (a: number, b: number): P => L.p(a, b + dy) } as Lage; augen.male(g, A, AUGEN, t, .9 * auf, [-.12, 0], .75 + .5 * auf);
      const [X, Y] = L.p(410, 520 + dy); schein(g, X, Y, 640 * L.s, LICHT, .13 * k, .5); seite(g, W * .46, .85, NACHT); rand(g, .5, NACHT); boden(g, t, H * .74, H * .42, .24, 46); boden(g, t + 5, H * .86, H * .32, .30, 80); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_IRRLICHT: Intro = { id: 'irrlicht', lade: () => fertig ??= mitAuftritt(baue(), 'irrlicht', IRRLICHT_AUGEN), frei: () => { auftrittFrei('irrlicht'); fertig = undefined; } };
