/** Die Dreizehnte Fee: 1 Augen glimmen orange auf (unsere gemalten Augen), 2 harter Schnitt auf die Finger mit der Rosenknospe, 3 langsam nach außen, 4 ganze Figur auf ihrem Stuhl mit Namen.
 *  Beide Bilder stammen von der Person und bleiben unverändert, unsere sind nur die Augen (Orte in Bildpunkten der Vorlage), der Staub, das Licht und die Dornen, die vom Bildrand hereinwachsen. */
import { BILD } from './assets.ts'; import { auftrittFrei, mitAuftritt } from './auftritte.ts';
import { augenart, irisAus } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { AugenImBild, puls } from './augen_im_bild.ts';
import type { AugeImBild } from './augen_im_bild.ts';
import { H, W, ladeBild, lage, male, rand, sanft, schein, seite, zf } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = readonly [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [255, 106, 28], KERN: RGB = [255, 196, 120], NACHT: RGB = [6, 3, 4], FARBE: [number, number, number] = [1, .42, .08];
export const DREIZEHN_AUGEN = augenart({ iris: irisAus('#ff6a14', '#8a2c5a'), pupille: 'kreuz', form: { hoch: .74, schraeg: .10, wimpern: 1.15, braue: .6 }, haut: { licht: '#b9a2a0', schatten: '#5e464e', tief: '#1c1016', glut: '#ff7a2c' }, weiss: { oben: '#4a2c34', unten: '#f0d8cc' }, haar: { dunkel: '#26222a', bahn: '#5c5660', hell: '#a8a0a6', kante: '#ffb48a' }, frisur: 'wenig', schimmer: '#c8501c', licht: ['#fff0e0', '#ff9a4c', '#ff5a10'] });
const AUGEN: AugeImBild[] = [
  { x: 281, y: 478, R: 25.6, s: -1, m: [[255, 470], [275, 470], [285, 472.6], [295, 474.4], [305.4, 480], [307, 489], [303, 493], [298, 498], [292, 501], [269, 501], [263, 495], [255.6, 493]] },
  { x: 487, y: 479, R: 27.4, s: 1, m: [[459, 483], [465, 478.6], [475, 474], [485, 471.4], [497, 469.6], [508, 470], [512, 477], [515.4, 481], [515.4, 487], [511, 490], [505, 498], [499, 501.6], [472, 501], [465, 496], [460, 488]] }];
const AUGEN_GANZ: AugeImBild[] = [
  { x: 361, y: 339.4, R: 5.6, s: -1, m: [[355.4, 337], [361, 337], [366, 338.6], [366.6, 341], [364, 343.8], [358, 343.8], [355.4, 340]] },
  { x: 406, y: 339, R: 5.7, s: 1, m: [[400.6, 338.6], [404, 337], [411.6, 336], [411.6, 341], [409, 343.8], [403, 343.8], [400.6, 341]] }];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };

/** Staub im Abendlicht: steht fast still, dreht sich nur und fängt dabei Licht. hell(x, y): wie viel Licht dort fällt. */
export function abendstaub(g: Ctx, t: number, n: number, seed: number, k: number, hell: (x: number, y: number) => number = () => 1): void {
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const tief = zf(i, seed + 2), x = zf(i, seed) * W + 9 * Math.sin(t * .35 + i), y = zf(i, seed + 1) * H + 7 * Math.sin(t * .27 + i * 1.7) + t * 3, r = 1 + 2.6 * tief * tief + (i % 17 ? 0 : 6), a = k * hell(x, y) * (.35 + .65 * Math.abs(Math.sin(t * .8 + i * 2.3))) * (i % 17 ? .8 : .2); if (a < .01) continue;
    const v = g.createRadialGradient(x, y, 0, x, y, r * 2); v.addColorStop(0, `rgba(255,206,150,${a})`); v.addColorStop(.4, `rgba(255,140,64,${a * .5})`); v.addColorStop(1, 'rgba(255,110,30,0)'); g.fillStyle = v; g.fillRect(x - r * 2, y - r * 2, r * 4, r * 4); }
  g.restore();
}
/** Eine Dornenranke entlang der Punkte p, bis zum Anteil u gewachsen, im Stil der Ranken auf ihrem Bild: olivgrün, die Seite zum Licht (l) mit hellem Rand, wenige lange Dornen, Seitentriebe. */
export function ranke(g: Ctx, p: readonly P[], u: number, dick: number, l: P = [.5, -.86], seed = 1, trieb = true, hell = 1): void {
  if (u <= .02) return; const n = 120, ort = (q: number): P => { const x = Math.min(.9999, q) * (p.length - 1), i = Math.floor(x), f = x - i, a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(p.length - 1, i + 2)]!, h = (k: 0 | 1) => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f); return [h(0), h(1)]; };
  const S = Array.from({ length: n + 1 }, (_, i) => { const q = i / n * u, a = ort(q), b = ort(q + .004), w = Math.atan2(b[1] - a[1], b[0] - a[0]), o = Math.sin(q * 23 + seed) + .6 * Math.sin(q * 57 + seed * 3); return { x: a[0] + o * dick * .10, y: a[1] + o * dick * .13, c: Math.cos(w), d: Math.sin(w), w, r: dick * (1 - .6 * q) * Math.min(1, .06 + (u - q) * 3.4), q }; });
  // Welche Seite liegt im Licht? Entlang der Ranke immer dieselbe, sonst springt der Rand
  const m = S[Math.floor(n / 2)]!, sg = -m.d * l[0] + m.c * l[1] > 0 ? 1 : -1, ton = (h: string) => { const v = [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * hell)); return `rgb(${v.join()})`; };
  if (trieb) for (const [q, seite2, lang, k, z] of [[.30, 1, 8, .5, 1], [.52, -1, 10, -.4, 2], [.74, 1, 6.5, .35, 3]] as const) { const i = Math.floor(q * n), s = S[i]!, w = s.w + seite2 * (.55 + .3 * zf(z, seed)), L = dick * lang * (.8 + .5 * zf(z, seed + 1)), c = Math.cos(w), d = Math.sin(w); ranke(g, [[s.x, s.y], [s.x + c * L * .5 - d * L * k * .12, s.y + d * L * .5 + c * L * k * .12], [s.x + c * L - d * L * k * .5, s.y + d * L + c * L * k * .5]], Math.min(1, (u - s.q) * 2.4), s.r * .6, l, seed + z * 7, false, hell); }
  const band = (a: number, b: number, f: string) => { g.fillStyle = ton(f); g.beginPath(); S.forEach((s, i) => { const X = s.x - s.d * s.r * a * sg, Y = s.y + s.c * s.r * a * sg; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); for (let i = n; i >= 0; i--) { const s = S[i]!; g.lineTo(s.x - s.d * s.r * b * sg, s.y + s.c * s.r * b * sg); } g.closePath(); g.fill(); };
  const dorn = (s: typeof m, h: number, lang: number, kipp: number, f: string) => { const nx = -s.d * h, ny = s.c * h, b = s.r * .75, X = s.x + nx * s.r * .8, Y = s.y + ny * s.r * .8; g.fillStyle = ton(f); g.beginPath(); g.moveTo(X - s.c * b * 1.2, Y - s.d * b * 1.2); g.quadraticCurveTo(X + nx * lang * .22 - s.c * b * .15, Y + ny * lang * .22 - s.d * b * .15, X + nx * lang + s.c * lang * kipp, Y + ny * lang + s.d * lang * kipp); g.quadraticCurveTo(X + nx * lang * .22 + s.c * b * .5, Y + ny * lang * .22 + s.d * b * .5, X + s.c * b * 1.4, Y + s.d * b * 1.4); g.closePath(); g.fill(); };
  const je = trieb ? 13 : 34, D = S.map((s, i) => ({ s, z: Math.floor(i / je), da: i % je === Math.floor(je * (.25 + .6 * zf(Math.floor(i / je), seed + 1))) && i < n * .95 })).filter(q => q.da);
  g.save(); for (const { s, z } of D) if (z % 3 === 1) dorn(s, -sg, s.r * 1.5 + dick * .5, .5, '#3c3a08');
  band(1, -1, '#3a3808'); band(-.35, -1, '#232106'); band(1, .58, '#e8a01c'); for (const { s, z } of D) if (z % 3 !== 1) dorn(s, sg, s.r * 1.9 + dick * (.6 + .7 * zf(z, seed)), -.25 + .6 * zf(z, seed + 3), '#e8a01c'); g.restore();
}

let ebene: [HTMLCanvasElement, Ctx] | undefined;
/** Vorlage, deren Seitenkanten sich über l und r Bildpunkte verlieren. x0: wo ihr Bild links beginnt. */
function verliert(g: Ctx, b: CanvasImageSource, L: Lage, l: number, r: number, x0 = 0): void {
  const [c, o] = ebene ??= blatt(W, H), w = (768 - x0) * L.s, X = L.x + x0 * L.s, q = (x: number) => x / (768 - x0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, W, H); o.imageSmoothingQuality = 'high'; o.drawImage(b, X, L.y, w, 1280 * L.s); if (!l && !r) { g.drawImage(c, 0, 0); return; }
  const v = o.createLinearGradient(X, 0, X + w, 0); for (const [x, a] of [[0, l ? 0 : 1], [q(l * .3), l ? .12 : 1], [q(l * .65), l ? .62 : 1], [q(l), 1], [1 - q(r), 1], [1 - q(r * .65), r ? .62 : 1], [1 - q(r * .3), r ? .12 : 1], [1, r ? 0 : 1]] as const) v.addColorStop(x, `rgba(0,0,0,${a})`); o.globalCompositeOperation = 'destination-in'; o.fillStyle = v; o.fillRect(0, 0, W, H); g.drawImage(c, 0, 0);
}

async function baue(): Promise<Einstellung[]> {
  const [nah, ganz] = await Promise.all([ladeBild(BILD['p_intro_fee_nah']!), ladeBild(BILD['p_intro_fee_ganz']!)]), film = new Augenfilm(1920, 560, false, DREIZEHN_AUGEN), augen = new AugenImBild(DREIZEHN_AUGEN, LICHT, KERN), [streif, so] = blatt(1920, 560);
  // Links endet die Vorlage mitten im Fenster: Die andere Hälfte ist dieselbe, gespiegelt, mit der Sprosse dazwischen
  const EX = 150, [saal, sg] = blatt(768 + EX, 1280); sg.drawImage(ganz, EX, 0); sg.save(); sg.translate(EX, 0); sg.scale(-1, 1); sg.drawImage(ganz, 0, 0, EX, 1280, 0, 0, EX, 1280); sg.restore(); sg.fillStyle = '#0b0608'; sg.fillRect(EX - 3, 0, 6, 474);
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); abendstaub(g, t, 60, 5, an * .5); } },
    { s: .75, ein: 'schnitt', male(g, t, u) { const L = lage(384, 893, W / 2, H / 2, 2.56 - .05 * u), k = 1 - sanft(0, .8, u); male(g, nah, L);
      // Der eine Akzent: Abendlicht springt auf die Knospe und klingt ab
      const [X, Y] = L.p(368, 745); schein(g, X, Y, 560, LICHT, .08 + .34 * k); schein(g, X, Y - 30, 230, [255, 214, 170], .04 + .26 * k); rand(g, .62, NACHT);
      abendstaub(g, t, 150, 11, .7); } },
    { s: 1.05, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 3.0 - 1.16 * u, L = lage(384, 478 + 92 * u, W / 2, H / 2, s); g.fillStyle = '#0e0807'; g.fillRect(0, 0, W, H); verliert(g, nah, L, 70 * u, 70 * u); augen.male(g, L, AUGEN, t, .8);
      ranke(g, [[-60, 1120], [60, 940], [150, 800], [120, 640], [230, 520], [330, 470]], .50 + .24 * u, 15, [.9, -.4], 7, true, .72); ranke(g, [[1990, 60], [1840, 170], [1800, 320], [1870, 450], [1760, 600], [1690, 640]], .46 + .26 * u, 13, [-.9, -.4], 4, true, .72);
      rand(g, .5, NACHT); abendstaub(g, t, 200, 17, .75); } },
    { s: 1.2, ein: 'dunkel', male(g, t, u) { const z = 1.04 - .02 * u, L = lage(768, 24, W + 3, 0, z), k = puls(t); { const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#060406'); v.addColorStop(.7, '#070405'); v.addColorStop(.86, '#1a0905'); v.addColorStop(1, '#070405'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
      verliert(g, saal, L, 235, 0, -EX); augen.male(g, L, AUGEN_GANZ, t, 0, [0, 0], .9 + .2 * k);
      // Abendlicht fällt schräg durch das linke Fenster in den Saal
      const [fx, fy] = L.p(0, 250); g.save(); g.globalCompositeOperation = 'lighter'; for (const [a, b, h] of [[-52, 0, .10], [6, 54, .08]] as const) { const v = g.createLinearGradient(fx, fy, fx - 820, fy + 760); v.addColorStop(0, `rgba(255,120,40,${h * 1.6})`); v.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = v; g.filter = 'blur(10px)'; g.beginPath(); g.moveTo(fx + a * z, 0); g.lineTo(fx + b * z, 0); g.lineTo(fx + b * z, fy + 250 * z); g.lineTo(fx + b * z - 760, H + 40); g.lineTo(fx + a * z - 1150, H + 40); g.closePath(); g.fill(); } g.restore();
      seite(g, W * .42, .55, NACHT); rand(g, .28, NACHT); ranke(g, [[-60, 1150], [90, 1010], [280, 990], [430, 1040], [620, 960], [800, 985]], .48 + .22 * u, 15, [.6, -.8], 9, true, .7);
      abendstaub(g, t, 260, 23, .85, x => .35 + .65 * sanft(500, 1300, x)); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_FEE: Intro = { id: 'fee', lade: () => fertig ??= mitAuftritt(baue(), 'fee', DREIZEHN_AUGEN), frei: () => { auftrittFrei('fee'); fertig = undefined; } };
