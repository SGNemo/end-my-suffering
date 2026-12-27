/** Die Tänzerin in den roten Schuhen: 1 ein roter Schuh auf der Spitze im Dunkeln, Glut läuft einmal den Kreis entlang, den er ins Holz geschliffen hat, 2 harter Schnitt auf ihre Augen, 3 langsam zurück, bis man ihr müdes Gesicht sieht, 4 der Ballsaal: die Kamera steigt vom Schuh auf und fährt zurück, Kreis um Kreis fängt Feuer, Mondlicht fällt durch die Fenster, dann der Name.
 *  Beide Bilder stammen vom Auftraggeber und bleiben unverändert, nur die Augen sind unsere (Orte in AUGEN, Nahaufnahme in Bildpunkten einer 768 breiten Vorlage, Saal bei 2000 Breite). Haar, Rock und Bänder bewegt `auftritt.ts` über die Karte aus `tools/art/taenzerin/bilder.py`. */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { Szenenbild } from './auftritt.ts';
import type { Licht, RGB as FARBTON } from './auftritt.ts';
import { H, W, breit, feiner, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [255, 34, 30], KERN: RGB = [255, 196, 178], NEBEL: RGB = [84, 44, 48], NACHT: RGB = [5, 3, 4], FARBE: [number, number, number] = [1, .14, .12];
export const TAENZERIN_AUGEN = augenart({ iris: irisAus('#e0121c', '#ff7a68'), form: { hoch: .72, schraeg: .10, wimpern: 1.15, braue: .6 }, haut: { licht: '#cbb4aa', schatten: '#7c6462', tief: '#2a1a1e', glut: '#ff4038' }, haar: { dunkel: '#070608', bahn: '#141318', hell: '#34323a', kante: '#ff4a42' }, schimmer: '#a01418', licht: ['#ffe6e0', '#ff5a4c', '#e01218'] });
/** Iris (Mitte, Halbmesser, Neigung) und die Öffnung zwischen den Lidern. */ interface Auge { x: number; y: number; R: number; s: 1 | -1; w: number; m: P[] }
const E1 = (x: number, y: number): P => [(270 + x / 4) * 768 / 787, (400 + y / 4) * 768 / 787], E2 = (x: number, y: number): P => [(800 + x / 6.364) / .7, (100 + y / 6.364) / .7];
const auge = (f: (x: number, y: number) => P, x: number, y: number, R: number, s: 1 | -1, w: number, m: P[]): Auge => { const [a, b] = f(x, y); return { x: a, y: b, R, s, w, m: m.map(q => f(...q)) }; };
const AUGEN = [auge(E1, 438, 336, 22, -1, .02, [[352, 344], [372, 326], [400, 314], [440, 304], [490, 297], [523, 297], [560, 302], [600, 316], [616, 334], [590, 360], [540, 387], [480, 404], [420, 408], [372, 396], [340, 376]])];
const SAAL = [auge(E2, 654, 405, 5.9, -1, -.1, [[612, 414], [632, 396], [660, 386], [690, 390], [686, 408], [668, 424], [640, 430], [620, 424]]), auge(E2, 808, 330, 6.2, 1, -.25, [[768, 346], [780, 324], [806, 308], [836, 303], [838, 320], [822, 342], [798, 352], [778, 354]])];
/** Die Kreise, wie sie im Bild ins Parkett geschliffen sind (Mitte, Halbmesser). Der erste gehört zum Schuh. */ const KREISE = [[1336, 992, 418, 82], [1333, 868, 416, 54]] as const, SCHUH: P = [1337, 996];
const leinwand = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };

async function baue(): Promise<Einstellung[]> {
  const [nah, saal] = await Promise.all([ladeBild(BILD.p_intro_taenzerin_nah!), Szenenbild.lade('taenzerin')]); feiner.set(nah, nah.width / 768); buehne = saal;
  const film = new Augenfilm(1920, 560, false, TAENZERIN_AUGEN), faden = new Augenfilm(64, 64, true, TAENZERIN_AUGEN), [streif, so] = leinwand(1920, 560), puls = (t: number) => .88 + .12 * Math.sin(t * 2.7);
  const RI = 60, [iris, ig] = leinwand(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', TAENZERIN_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .4); v.addColorStop(0, 'rgba(60,0,6,.55)'); v.addColorStop(1, 'rgba(60,0,6,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); }
  const augen = (g: Ctx, p: (x: number, y: number) => P, s: number, t: number, A: Auge[], stark: number, mitFaden = true) => { for (const a of A) { const [X, Y] = p(a.x, a.y), R = a.R * s, k = puls(t); g.save(); g.beginPath(); for (const q of a.m) g.lineTo(...p(...q)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(a.w); g.drawImage(iris, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore();
    schein(g, X, Y, R * 3.6, LICHT, .40 * k * stark); schein(g, X, Y, R * 1.1, KERN, .18 * k * stark, .7); if (mitFaden) { g.save(); g.translate(X + a.s * R * .7, Y); faden.faeden(g, { zu: 0, x: -a.s * .95, y: 0, pup: 1, dreh: 0 }, t, 1, k * .7 * stark, FARBE, 0, 56, [{ x: 0, y: 0, s: a.s, R: R * 1.15 }]); g.restore(); } } };
  const funken = (g: Ctx, t: number, n: number, seed: number, k = .7) => glut(g, t, n, 3.0, seed, k, [255, 70, 56], '#ffc8ba');
  /** Glut läuft vom Schuh aus einmal um den Kreis, `k` 0 bis 1. Vorn weiß, dahinter rot, am Ende glimmt der ganze Kreis. */
  const kreis = (g: Ctx, z: number, n: number, k: number, t: number, al: number) => {
    if (k <= 0 || al <= 0) return; const [cx, cy, rx, ry] = KREISE[n]!, N = 120, ab = n ? 2.6 : 1.1, o = (i: number, r: number): P => { const w = ab + i / N * TAU; return saal.p(cx + rx * r * Math.cos(w) + 3 * Math.sin(w * 5 + n), cy + ry * r * Math.sin(w)); };
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (const [r, b, f] of [[1, 4.2, 1], [.955, 2.2, .7], [1.03, 1.8, .55], [.90, 1.4, .4]] as const) for (let i = 0; i < N * k; i++) { const alt = k >= 1 ? 1 : (k * N - i) / N, heiss = k >= 1 ? 0 : Math.exp(-alt * 9), flack = .45 + .55 * Math.sin(i * .7 + r * 90) * Math.sin(i * .23 + t * 2.4 + r * 40), a = al * f * (.34 + .30 * flack + .9 * heiss), p = o(i, r), q = o(i + 1.15, r); for (const [w, c] of [[7, `rgba(255,24,22,${.16 * a})`], [2.6, `rgba(255,${50 + 120 * heiss | 0},${40 + 100 * heiss | 0},${.55 * a})`], [1, `rgba(255,${130 + 110 * heiss | 0},${110 + 120 * heiss | 0},${.75 * a})`]] as const) { g.strokeStyle = c; g.lineWidth = b * w * z * .52; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); } }
    g.restore(); if (k < 1) { const p = o(N * k, 1); schein(g, ...p, 90 * z, KERN, .9 * al); schein(g, ...p, 300 * z, LICHT, .5 * al); }
  };
  const LL = (x: number, y: number, r: number, f: FARBTON, k: number): Licht => ({ x, y, r, f, k }), MOND: FARBTON = [.82, .98, 1.22], GLUT: FARBTON = [1.5, .62, .56];
  return [
    { s: 1.6, ein: 'dunkel', male(g, t, u) { const z = 3.1 - .25 * u, k = sanft(.10, .92, u), an = sanft(0, .3, u); // nur der Schuh und der Kreis um ihn
      saal.male(g, t, { x: SCHUH[0] + 10 - 26 * u, y: SCHUH[1] - 34, z, quer: 16 - 30 * u, tief: .05, ruhe: [.045, .04, .05], weht: 5, nebel: [.4, .16, .16], dunst: .7, licht: [LL(SCHUH[0], SCHUH[1] - 20, 210, GLUT, .55 * an + .25 * k), LL(1290, 850, 150, [1.2, .7, .7], .30 * an)] });
      kreis(g, z, 0, k, t, 1); { const [X, Y] = saal.p(SCHUH[0], SCHUH[1] - 6); schein(g, X, Y, 210, LICHT, .30 * an); } rand(g, .74, NACHT); nebel(g, t, H * .78, H * .4, .35, 40, NEBEL); funken(g, t, 12, 31, .6 * k); } },
    { s: 1.0, ein: 'schnitt', male(g, t, u) { void t; const an = sanft(.0, .5, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; g.fillStyle = '#050304'; g.fillRect(0, 0, W, H); so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); } },
    { s: 1.45, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 3.4 * Math.pow(1.36 / 3.4, u), L = lage(370 + 34 * u, 472 + 70 * u, W / 2, H / 2 - 10 * u, s); g.fillStyle = '#050304'; g.fillRect(0, 0, W, H); if (L.x <= 0 && L.x + 768 * L.s >= W) male(g, nah, L); else { seiten(g, nah, L, 90); breit(g, nah, L, 90); } augen(g, L.p, L.s, t, AUGEN, .6 + .4 * sanft(.2, .7, q)); rand(g, .46, NACHT); nebel(g, t, H * .74, H * .46, .4, 42, NEBEL); funken(g, t, 12, 17); } },
    { s: 3.3, ein: 'dunkel', kurz: { s: 1.6, ab: .75 }, male(g, t, u) { const l = u * 3.3, v = sanft(0, .58, u), z = 2.3 * Math.pow(.975 / 2.3, v), a = sanft(.05, .36, u), b = sanft(.22, .52, u), mond = sanft(.30, .62, u), fl = .94 + .06 * Math.sin(t * 5.1);
      saal.male(g, t, { x: 1325 - 325 * v, y: 900 - 338 * v, z, quer: 34 - 30 * v, tief: .10 * v, ruhe: [.19, .19, .24], weht: 7, nebel: [.34, .30, .40], dunst: 1.0, licht: [LL(SCHUH[0], SCHUH[1] - 30, 330, GLUT, .8 * fl), LL(1320, 560, 420, [1, .92, .94], .30 + .62 * sanft(.12, .5, u)), LL(1310, 250, 230, [1.05, .95, .95], .75 * sanft(.24, .5, u)), LL(860, 130, 430, MOND, .95 * mond), LL(640, 0, 330, MOND, .7 * mond), LL(1010, 230, 260, MOND, .6 * mond), LL(1180, 780, 420, MOND, .5 * mond), LL(250, 420, 520, [.7, .8, 1], .24 * mond)] });
      kreis(g, z, 0, a, t, .85); kreis(g, z, 1, b, t, .26); augen(g, (x, y) => saal.p(x, y), z, t, SAAL, .9 * sanft(.2, .45, u), false); void l;
      seite(g, W * .5, .58 * v, NACHT); rand(g, .34, NACHT); nebel(g, t, H * .74, H * .38, .4, 34, NEBEL); funken(g, t, 20, 23, .8 * (.3 + .7 * b)); name(g, 'Die Tänzerin in den', 'roten Schuhen', sanft(.54, .70, u), [255, 48, 40], '#fbe8e4'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined, buehne: Szenenbild | undefined;
export const INTRO_TAENZERIN: Intro = { id: 'taenzerin', lade: () => fertig ??= baue(), frei: () => { buehne?.frei(); buehne = undefined; fertig = undefined; } };
