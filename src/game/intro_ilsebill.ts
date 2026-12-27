/** Die Frau des Fischers: 1 der alte Eimer im dunklen Schuppen, ein Blitz zeigt ihn, sonst nichts, 2 harter Schnitt auf ihre Augen, 3 die Kamera sinkt an drei Kronen herab, eine nach der anderen fängt Licht, bis zu ihrem Gesicht, 4 der Schuppen: vom Eimer hinauf zum Thron aus Wrackholz, durch das offene Dach leuchtet das Gewitter, dann der Name.
 *  Beide Bilder stammen vom Auftraggeber und bleiben unverändert, nur die Augen sind unsere (Nahaufnahme in Bildpunkten einer 768 breiten Vorlage, Schuppen bei 2000 Breite). Die Netze bewegt `auftritt.ts` über die Karte aus `tools/art/ilsebill/bilder.py`. */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { Szenenbild } from './auftritt.ts';
import type { Licht, RGB as FARBTON } from './auftritt.ts';
import { H, W, breit, feiner, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [70, 235, 165], KERN: RGB = [214, 255, 236], NEBEL: RGB = [70, 104, 100], NACHT: RGB = [2, 5, 5], FARBE: [number, number, number] = [.28, .95, .66];
export const ILSEBILL_AUGEN = augenart({ iris: irisAus('#35c98a', '#b4ffd9'), pupille: 'schlitz', form: { hoch: .66, schraeg: .12, wimpern: 1.2, braue: .9 }, haut: { licht: '#a3aea4', schatten: '#4c5853', tief: '#141c1b', glut: '#3fe0a0' }, haar: { dunkel: '#050707', bahn: '#101514', hell: '#2c3a37', kante: '#6af0bc' }, schimmer: '#1c6b50', licht: ['#effff8', '#8af5c8', '#1fae78'] });
/** Iris (Mitte, Halbmesser, Neigung) und die Öffnung zwischen den Lidern. */ interface Auge { x: number; y: number; R: number; s: 1 | -1; w: number; m: P[] }
const E1 = (x: number, y: number): P => [(560 + x / 4) / 2, (1080 + y / 4) / 2], E2 = (x: number, y: number): P => [1290 + x / 16, 270 + y / 16];
const auge = (f: (x: number, y: number) => P, x: number, y: number, R: number, s: 1 | -1, w: number, m: P[]): Auge => { const [a, b] = f(x, y); return { x: a, y: b, R, s, w, m: m.map(q => f(...q)) }; };
const AUGEN = [auge(E1, 342, 452, 12.4, -1, -.12, [[130, 498], [185, 455], [245, 428], [330, 404], [420, 402], [470, 425], [440, 450], [380, 478], [300, 505], [220, 528], [175, 525]]), auge(E1, 1220, 236, 14.4, 1, -.06, [[960, 310], [1000, 270], [1060, 228], [1130, 200], [1220, 186], [1330, 186], [1418, 192], [1380, 235], [1310, 272], [1220, 285], [1120, 290], [1010, 312]])];
const THRON = [auge(E2, 270, 500, 3.4, -1, -.1, [[196, 492], [250, 474], [332, 474], [322, 502], [290, 526], [226, 530]]), auge(E2, 655, 420, 3.8, 1, -.1, [[546, 432], [620, 395], [742, 388], [736, 420], [700, 446], [606, 456]])];
const EIMER: P = [738, 950];
/** Gewitter: kurzes Doppelzucken ab `ab`. */ const zuckt = (t: number, ab: number): number => t < ab ? 0 : Math.exp(-(t - ab) * 9) + (t > ab + .16 ? .8 * Math.exp(-(t - ab - .16) * 5) : 0);
const leinwand = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };

async function baue(): Promise<Einstellung[]> {
  const [nah, raum] = await Promise.all([ladeBild(BILD.p_intro_ilsebill_nah!), Szenenbild.lade('ilsebill')]); feiner.set(nah, nah.width / 768); buehne = raum;
  const film = new Augenfilm(1920, 560, false, ILSEBILL_AUGEN), faden = new Augenfilm(64, 64, true, ILSEBILL_AUGEN), [streif, so] = leinwand(1920, 560), puls = (t: number) => .90 + .10 * Math.sin(t * 2.1);
  const RI = 60, [iris, ig] = leinwand(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', ILSEBILL_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .4); v.addColorStop(0, 'rgba(0,26,18,.55)'); v.addColorStop(1, 'rgba(0,26,18,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); }
  const augen = (g: Ctx, p: (x: number, y: number) => P, s: number, t: number, A: Auge[], stark: number, mitFaden = true) => { for (const a of A) { const [X, Y] = p(a.x, a.y), R = a.R * s, k = puls(t); g.save(); g.beginPath(); for (const q of a.m) g.lineTo(...p(...q)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(a.w); g.drawImage(iris, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore();
    schein(g, X, Y, R * 3.6, LICHT, .34 * k * stark); schein(g, X, Y, R * 1.1, KERN, .16 * k * stark, .7); if (mitFaden) { g.save(); g.translate(X + a.s * R * .7, Y); faden.faeden(g, { zu: 0, x: -a.s * .95, y: 0, pup: 1, dreh: 0 }, t, 1, k * .6 * stark, FARBE, 0, 56, [{ x: 0, y: 0, s: a.s, R: R * 1.15 }]); g.restore(); } } };
  const gischt = (g: Ctx, t: number, n: number, seed: number, k = .5) => glut(g, t, n, 2.4, seed, k, [150, 205, 192], '#e4fff6');
  /** Regen fällt durch das Loch im Dach, nur im Licht des Gewitters zu sehen. */
  const regen = (g: Ctx, z: number, t: number, k: number) => { if (k < .02) return; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (let i = 0; i < 90; i++) { const h = (n: number) => { const s = Math.sin(i * 91.7 + n * 47.3) * 43758.5; return s - Math.floor(s); }, u = (h(1) + t * (1.5 + .5 * h(2))) % 1, x = 760 + 320 * h(3) - 40 * u, y = 60 + 960 * u, a = k * (.10 + .26 * h(4)) * (1 - u * .7); const [X, Y] = raum.p(x, y); g.strokeStyle = `rgba(176,214,220,${a})`; g.lineWidth = (.6 + 1.1 * h(5)) * z; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + 2 * z, Y - (22 + 26 * h(6)) * z); g.stroke(); } g.restore(); };
  const LL = (x: number, y: number, r: number, f: FARBTON, k: number): Licht => ({ x, y, r, f, k }), BLITZ: FARBTON = [1.0, 1.18, 1.26], GRUEN: FARBTON = [.62, 1.20, 1.0], WARM: FARBTON = [1.35, 1.0, .68];
  return [
    { s: 1.7, ein: 'dunkel', male(g, t, u) { const l = u * 1.7, z = 2.75 - .22 * u, b = zuckt(l, .42), da = sanft(.05, .5, u); // nur der Eimer, dann ein Blitz
      raum.male(g, t, { x: EIMER[0] + 40 * u, y: EIMER[1] - 34 * u, z, quer: 22 - 40 * u, tief: .06, ruhe: [.05, .065, .07], weht: 4, nebel: [.10, .17, .17], dunst: .6, licht: [LL(EIMER[0] - 10, EIMER[1] - 40, 230, [.86, 1, .98], .42 * da + .9 * b), LL(820, 120, 700, BLITZ, .7 * b), LL(940, 900, 500, BLITZ, .45 * b)] });
      regen(g, z, t, .25 + b); rand(g, .72, NACHT); nebel(g, t, H * .80, H * .36, .30, 40, NEBEL); gischt(g, t, 8, 31, .3); } },
    { s: 1.0, ein: 'schnitt', male(g, t, u) { void t; const an = sanft(.0, .5, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; g.fillStyle = '#020505'; g.fillRect(0, 0, W, H); so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); } },
    { s: 1.9, ein: 'weich', male(g, t, q) { const u = sanft(0, .92, q), s = 2.35 - .85 * u, L = lage(452 - 52 * u, 130 + 420 * u, W / 2, H / 2, s); g.fillStyle = '#020505'; g.fillRect(0, 0, W, H); if (L.x <= 0 && L.x + 768 * L.s >= W) male(g, nah, L); else { seiten(g, nah, L, 90); breit(g, nah, L, 90); }
      // Je Krone ein Glanz, von oben nach unten
      for (const [x, y, r, ab] of [[466, 96, 110, .04], [440, 238, 140, .22], [440, 380, 170, .42]] as const) { const k = Math.exp(-(((q - ab - .08) / .10) ** 2)); if (k > .01) schein(g, ...L.p(x, y), r * L.s, [190, 240, 220], .30 * k); }
      augen(g, L.p, L.s, t, AUGEN, .5 + .5 * sanft(.45, .9, q)); rand(g, .46, NACHT); nebel(g, t, H * .74, H * .46, .4, 42, NEBEL); gischt(g, t, 10, 17); } },
    { s: 3.4, ein: 'dunkel', kurz: { s: 1.6, ab: .75 }, male(g, t, u) { const l = u * 3.4, v = sanft(0, .60, u), z = 2.1 * Math.pow(.975 / 2.1, v), b = zuckt(l, .75) + .9 * zuckt(l, 2.0), da = sanft(.16, .52, u);
      raum.male(g, t, { x: 760 + 240 * v, y: 890 - 328 * v, z, quer: 36 - 32 * v, tief: .10 * v, ruhe: [.13, .155, .165], weht: 6, nebel: [.22, .33, .34], dunst: 1.0, licht: [LL(EIMER[0], EIMER[1] - 40, 300, [.9, 1, .98], .5 - .2 * v), LL(1330, 480, 470, GRUEN, .25 + .62 * da), LL(1335, 200, 190, WARM, .60 * sanft(.34, .6, u)), LL(1350, 820, 480, GRUEN, .42 * da), LL(820, 120, 620, BLITZ, .40 + 1.0 * b), LL(880, 420, 640, BLITZ, .20 + .55 * b), LL(1750, 420, 420, BLITZ, .12 + .40 * b), LL(380, 420, 420, BLITZ, .10 + .35 * b)] });
      regen(g, z, t, .35 + .8 * b); { const [X, Y] = raum.p(1335, 215); schein(g, X, Y, 150 * z, [255, 206, 130], .13 * sanft(.34, .6, u)); } augen(g, (x, y) => raum.p(x, y), z, t, THRON, .9 * sanft(.2, .45, u), false);
      seite(g, W * .5, .58 * v, NACHT); rand(g, .34, NACHT); nebel(g, t, H * .74, H * .38, .4, 34, NEBEL); gischt(g, t, 16, 23, .6); name(g, 'Die Frau des', 'Fischers', sanft(.54, .70, u), [90, 235, 175], '#e6f5ee'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined, buehne: Szenenbild | undefined;
export const INTRO_ILSEBILL: Intro = { id: 'ilsebill', lade: () => fertig ??= baue(), frei: () => { buehne?.frei(); buehne = undefined; fertig = undefined; } };
