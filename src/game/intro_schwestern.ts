/** Schneeweißchen und Rosenrot: 1 im Dunkeln die zwei Hände, eine Dornenranke hält sie aneinander, das Rot dahinter pocht wie ein gemeinsamer Puls, ein weißes und ein rotes Blütenblatt fallen, 2 harter Schnitt auf ihre Augen, oben die Weiße, unten die Schwarze, beide schlagen im selben Moment die Lider auf, 3 langsam zurück, bis man sieht, wie die eine sich an die andere lehnt, 4 der Rosengarten: von dem Bärenfell auf dem Zaun hinüber zu ihnen ans Tor, weiße und rote Blätter treiben von beiden Seiten durch den Schnee, dann der Name.
 *  Alle Bilder stammen vom Auftraggeber und bleiben unverändert, nur die Augen sind unsere (Orte in AUGEN, in Bildpunkten einer 768 breiten Vorlage). */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, breit, clamp, feiner, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten, zf } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [255, 60, 110], KERN: RGB = [255, 190, 210], NEBEL: RGB = [92, 52, 70], KALT: RGB = [60, 70, 96], NACHT: RGB = [4, 4, 7], FARBE: [number, number, number] = [1, .24, .44];
const iris = irisAus('#ff3d72', '#ff9ac0'), licht: [string, string, string] = ['#ffe6ee', '#ff6a96', '#ff2c62'];
/** Schneeweißchen: weiße Wimpern, halb gesenkte Lider. Rosenrot: schwarz, weit offen. */
export const SCHNEE_AUGEN = augenart({ iris, pupille: 'oval', form: { hoch: .80, schraeg: .10, wimpern: .8, braue: .5 }, haut: { licht: '#a89ca2', schatten: '#5c5058', tief: '#1c151b', glut: '#ff86a8' }, weiss: { oben: '#6c6478', unten: '#cfc6d4' }, haar: { dunkel: '#6d6f82', bahn: '#9a9cb0', hell: '#d2d4e2', kante: '#ffc0d4' }, frisur: 'wenig', schimmer: '#d8d2e0', licht });
export const ROSENROT_AUGEN = augenart({ iris, pupille: 'oval', form: { hoch: 1.0, schraeg: .16, wimpern: 1.2, braue: 1 }, haut: { licht: '#8f8186', schatten: '#40343b', tief: '#0e0a0d', glut: '#ff5a84' }, weiss: { oben: '#5c5468', unten: '#bdb2c2' }, haar: { dunkel: '#050406', bahn: '#0d0b10', hell: '#2c2733', kante: '#ff5a86' }, frisur: 'straehnen', schimmer: '#a02c4c', licht });
/** Iris (Mitte, Halbmesser, Seite, Neigung) und die Öffnung zwischen den Lidern. */
interface Auge { x: number; y: number; R: number; s: 1 | -1; w: number; m: P[] }
const AUGEN: Auge[] = [
  { x: 131.8, y: 467.5, R: 17, s: -1, w: .04, m: [[114, 465], [118, 462.5], [128, 461.3], [139, 460.2], [145.5, 462.5], [148.5, 467.5], [148, 472.4], [140, 474.8], [132, 477.4], [125, 478], [118, 474], [114, 469]] },
  { x: 258, y: 445.5, R: 19.6, s: 1, w: -.12, m: [[238.4, 447], [245, 445], [252, 442.6], [262, 440.6], [270, 437.6], [276, 438.2], [278, 443], [277.4, 450], [270, 454.6], [258, 458], [246, 459], [242, 455.6], [239, 451]] },
  { x: 420, y: 536, R: 17.6, s: -1, w: .10, m: [[402, 527], [410, 527.6], [420, 531], [430, 537.4], [437.4, 545.6], [440, 549], [436, 555], [420, 556], [405, 552], [401, 540]] },
  { x: 559.5, y: 540, R: 20.6, s: 1, w: 0, m: [[538, 535.6], [548, 533.4], [560, 532.4], [572, 532.4], [582, 534.6], [582, 562], [538, 562]] }];
/** Dieselben Augen in der Gartenszene, dort nur ein Glimmen. Bildpunkte der 2048 breiten Vorlage. */
const FERN: P[] = [[1300.5, 244.5], [1339, 239], [1498, 237.5], [1533, 241.5]];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };

async function baue(): Promise<Einstellung[]> {
  const [hand, nah, garten, rosen] = await Promise.all(['p_intro_schwestern_hand', 'p_intro_schwestern_nah', 'p_intro_schwestern_auftritt', 'p_schwestern_rosen'].map(n => ladeBild(BILD[n]!))) as [HTMLImageElement, HTMLImageElement, HTMLImageElement, HTMLImageElement]; feiner.set(hand, hand.width / 300); feiner.set(nah, 1.5);
  const weiss = new Augenfilm(1920, 560, false, SCHNEE_AUGEN), schwarz = new Augenfilm(1920, 560, false, ROSENROT_AUGEN), faden = new Augenfilm(64, 64, true, ROSENROT_AUGEN), [streif, so] = blatt(1920, 560), puls = (t: number) => .86 + .14 * Math.sin(t * 2.4);
  /** Beide haben denselben Puls: zwei kurze Schläge, dann Ruhe. */
  const herz = (t: number) => { const q = (t * 1.15) % 1; return Math.exp(-((q - .12) ** 2) * 160) + .6 * Math.exp(-((q - .34) ** 2) * 160); };
  const RI = 60, [ir, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', ROSENROT_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .5); v.addColorStop(0, 'rgba(40,2,14,.72)'); v.addColorStop(1, 'rgba(40,2,14,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); }
  // Die Nahaufnahme ist oben um 60 von 2048 beschnitten, daher 40 weniger in der Höhe
  const augen = (g: Ctx, L: Lage, t: number, stark: number) => { for (const a of AUGEN) { const [X, Y] = L.p(a.x, a.y - 40), R = a.R * L.s, k = puls(t); g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y - 40)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(a.w); g.drawImage(ir, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore();
    schein(g, X, Y, R * 3.4, LICHT, .34 * k * stark); schein(g, X, Y, R * 1.1, KERN, .16 * k * stark, .7);
    g.save(); g.translate(X + a.s * R * .7, Y); faden.faeden(g, { zu: 0, x: -a.s * .95, y: 0, pup: 1, dreh: 0 }, t, 1, k * .6 * stark, FARBE, 0, 56, [{ x: 0, y: 0, s: a.s, R: R * 1.1 }]); g.restore(); } };
  const leer = (g: Ctx) => { g.fillStyle = '#050407'; g.fillRect(0, 0, W, H); };
  /** Ein echtes Blütenblatt, das sich im Fallen überschlägt. */
  const bluete = (g: Ctx, art: 0 | 1, x: number, y: number, gr: number, dreh: number, kipp: number, k: number) => { if (k <= 0) return; g.save(); g.globalAlpha = k; g.translate(x, y); g.rotate(dreh); const c = Math.cos(kipp); g.scale(gr / 320 * (Math.abs(c) < .12 ? .12 : c), gr / 320); g.filter = `brightness(${(.55 + .45 * Math.abs(c)).toFixed(2)})`; g.drawImage(rosen, (4 + art) * 320 % rosen.width, Math.floor((4 + art) * 320 / rosen.width) * 290, 320, 290, -160, -145, 320, 290); g.restore(); };
  /** Weiße Blätter treiben von links, rote von rechts, in der Mitte mischen sie sich. */
  const treiben = (g: Ctx, t: number, n: number, k: number) => { for (let i = 0; i < n; i++) { const art = (i & 1) as 0 | 1, d = art ? -1 : 1, v = .07 + .06 * zf(i, 1), q = (zf(i, 2) + t * v) % 1, tief = .5 + zf(i, 3), x = W / 2 - d * (W * .60 - W * .95 * q) + 40 * Math.sin(t * 1.3 + i), y = H * (.05 + .75 * zf(i, 4)) + H * .28 * q + 30 * Math.sin(t * 1.9 + i * 2); bluete(g, art, x, y, 30 * tief, t * (.6 + zf(i, 5)) * d + i, t * (1.4 + zf(i, 6)) + i, k * Math.min(1, 6 * q, 6 * (1 - q))); } };
  const schnee = (g: Ctx, t: number, k: number) => { g.fillStyle = '#c8d4e8'; for (let i = 0; i < 70; i++) { const v = .10 + .12 * zf(i, 7), y = (zf(i, 8) + t * v) % 1, x = (zf(i, 9) + .03 * Math.sin(t + i) - t * .012 + 1) % 1; g.globalAlpha = k * (.25 + .5 * zf(i, 10)); g.beginPath(); g.arc(x * W, y * H, 1.2 + 2.6 * zf(i, 11) ** 3, 0, TAU); g.fill(); } g.globalAlpha = 1; };
  const setze = (g: Ctx, b: HTMLImageElement, L: Lage) => { leer(g); if (L.x <= 0 && L.x + 768 * L.s >= W) male(g, b, L); else { seiten(g, b, L, 90); breit(g, b, L, 90); } };
  const band = (g: Ctx, film: Augenfilm, y: number, h: number, zoom: number, u: number) => { so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.save(); g.beginPath(); g.rect(0, y, W, h); g.clip(); g.drawImage(streif, W / 2 - 960 * zoom, y + h / 2 - 280 * zoom, 1920 * zoom, 560 * zoom); for (const [a, b] of [[y, 1], [y + h, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 60); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 60), W, 60); } g.restore(); };
  return [
    { s: 1.7, ein: 'dunkel', male(g, t, u) { const s = 7.4 + .5 * u, L = lage(150, 78, W / 2, H / 2, s), p = herz(t); leer(g); male(g, hand, L); g.fillStyle = `rgba(4,4,7,${.50 - .26 * p})`; g.fillRect(0, 0, W, H);
      const [X, Y] = L.p(150, 100); schein(g, X, Y, 620, LICHT, .16 + .34 * p); schein(g, X, Y, 210, KERN, .10 + .26 * p); nebel(g, t, H * .74, H * .46, .3, 38, KALT);
      for (const art of [0, 1] as const) { const q = clamp((u - .10 - art * .16) / .8), d = art ? 1 : -1; bluete(g, art, W / 2 + d * (330 - 90 * q) + 70 * Math.sin(q * 6 + art * 2), -120 + (H + 260) * q, 210, d * (.5 + 1.6 * q), 1 + q * 5 * d, q > 0 && q < 1 ? 1 : 0); }
      rand(g, .74, NACHT); } },
    { s: 1.15, ein: 'schnitt', male(g, t, u) { void t; const z = 1.0 + .04 * u, h = 510; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); band(g, weiss, H / 2 - 12 - h, h, z, u); band(g, schwarz, H / 2 + 12, h, z, u); g.fillStyle = `rgba(0,0,0,${.9 * (1 - sanft(0, .45, u))})`; g.fillRect(0, 0, W, H); rand(g, .5, NACHT); } },
    { s: 1.7, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 4.0 * Math.pow(1.72 / 4.0, u), L = lage(345 + 30 * u, 462 - 26 * u, W / 2, H / 2, s); setze(g, nah, L); const [X, Y] = L.p(330, 640); schein(g, X, Y, 700, LICHT, .10 * herz(t)); augen(g, L, t, .6 + .4 * sanft(.2, .7, q)); rand(g, .5, NACHT); nebel(g, t, H * .76, H * .44, .4, 42, NEBEL); treiben(g, t, 10, .8 * sanft(.3, .8, q)); glut(g, t, 10, 2.6, 17, .5, [255, 90, 130], '#ffd0dc'); } },
    { s: 3.6, ein: 'dunkel', kurz: { s: 1.6, ab: .9 }, male(g, t, u) { const v = sanft(0, .52, u), s = 1.62 * Math.pow(1.0 / 1.62, v) + .03 * u, half = W / 2 / s, hh = H / 2 / s, x = Math.min(2048 - half, Math.max(half, 640 + 700 * v)), y = Math.min(1152 - hh, Math.max(hh, 470 + 60 * v)), L = lage(x, y, W / 2, H / 2, s), auf = sanft(.22, .55, u), p = herz(t);
      leer(g); male(g, garten, L); g.fillStyle = `rgba(3,4,8,${.30 * (1 - auf)})`; g.fillRect(0, 0, W, H);
      { const [X, Y] = L.p(1412, 560); schein(g, X, Y, 620 * s, LICHT, (.07 + .09 * p) * auf); }
      for (const [a, b] of FERN) { const [X, Y] = L.p(a, b); schein(g, X, Y, 26 * s, LICHT, .55 * puls(t) * auf); schein(g, X, Y, 6 * s, KERN, .5 * puls(t) * auf, .7); }
      schnee(g, t, .75); seite(g, W * .58, .80 * auf, NACHT); rand(g, .32, NACHT); nebel(g, t, H * .80, H * .34, .4, 34, KALT); nebel(g, t + 5, H * .88, H * .26, .4, 54, NEBEL); treiben(g, t, 22, .9 * auf); name(g, 'Schneeweißchen', 'und Rosenrot', sanft(.54, .70, u), [255, 70, 120], '#f6e6ea'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_SCHWESTERN: Intro = { id: 'schwestern', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
