/** Väterchen Frost: 1 Augen in Eisblau (unsere gemalten), vom Bildrand her wachsen Eisblumen, 2 harter Schnitt auf die Laterne, ihre Flamme schlägt einmal hoch, 3 langsam zurück vom Gesicht, die Zacken der Krone leuchten nacheinander auf, 4 er kommt durch das verschneite Dorf: In einem Fenster brennt noch Licht, seine Laterne schlägt hoch, das Fenster geht aus, dann der Name.
 *  Alle Bilder stammen von der Person und bleiben unverändert (die Szene zerlegt `tools/art/frost/auftritt.py` in Dorf und Figur), nur die Augen sind unsere (Orte in AUGEN, in Bildpunkten der Vorlage bei 768 Breite). Schnee, Licht und Eisblumen sind eigene Ebenen. */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, breit, feiner, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten, zf } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [70, 170, 255], KERN: RGB = [214, 240, 255], NEBEL: RGB = [120, 156, 196], NACHT: RGB = [2, 4, 9], FARBE: [number, number, number] = [.30, .72, 1];
export const FROST_AUGEN = augenart({ iris: irisAus('#2a9dff', '#8fe0ff'), pupille: 'schlitz', form: { hoch: .74, schraeg: .10, wimpern: .3, braue: 1.2 }, haut: { licht: '#a9acb8', schatten: '#3c4458', tief: '#0b1220', glut: '#4aa8ff' }, weiss: { oben: '#2c3a52', unten: '#e6f3ff' }, haar: { dunkel: '#06080e', bahn: '#0f1522', hell: '#27364e', kante: '#a8d8ff' }, frisur: 'wenig', schimmer: '#2f6ea8', licht: ['#f4fbff', '#9adcff', '#2f9dff'] });
/** Iris (Mitte, Halbmesser, Seite, Neigung) und die Öffnung zwischen den Lidern. */
interface Auge { x: number; y: number; R: number; s: 1 | -1; w: number; m: P[] }
const AUGEN: Auge[] = [
  { x: 268.7, y: 566.4, R: 15.4, s: -1, w: .08, m: [[229.7, 565.6], [253.3, 566], [271, 567], [283.3, 569.2], [290, 574], [297, 582.6], [288, 581.8], [268.3, 583.4], [250, 583.6], [241.7, 580]] },
  { x: 426.7, y: 546.2, R: 17.8, s: 1, w: -.12, m: [[387.5, 567], [393.3, 557.8], [409.2, 551.7], [426, 548.6], [443.3, 545.8], [465, 543.3], [460, 553.3], [450, 561.7], [435, 567.3], [418.3, 568.4], [400, 568]] }];
/** Szene im Dorf, in Bildpunkten bei 2000 Breite: Augen, Flamme, Füße (um sie wächst er beim Gehen), linke obere Ecke der freigestellten Figur, Scheiben des letzten hellen Fensters. */
const AUGEN_DORF: Auge[] = [
  { x: 1288.9, y: 205.3, R: 2.9, s: -1, w: .1, m: [[1281.4, 203.4], [1286, 203.5], [1293, 203.7], [1298, 207.1], [1292, 208], [1287, 207.6]] },
  { x: 1327, y: 204.2, R: 3.2, s: 1, w: -.12, m: [[1317.8, 207.2], [1322, 203], [1331, 201.1], [1336.5, 201], [1331.5, 206.6], [1325, 207.7]] }];
const FLAMME_DORF: P = [1158, 607], FUESSE: P = [1282, 1062], ECKE: P = [800, 36.4];
const SCHEIBEN: P[][] = [[[400.6, 418], [422, 422], [420.6, 467], [400.4, 464]], [[430, 424], [449.6, 428], [449, 471], [430, 468]], [[400, 471.5], [421.6, 474.5], [422, 521], [400, 518]], [[430, 476], [449, 480], [449, 522], [430, 521]], [[400, 526.5], [421.6, 528], [421, 567], [401, 560]], [[430, 529], [449, 531], [448.6, 569], [430, 570]]];
/** Spitzen der Krone in der Nahaufnahme, von links nach rechts. */ const ZACKEN: P[] = [[118, 188], [169, 130], [286, 24], [381, 242], [464, 80], [521, 294], [609, 128], [626, 233]];
/** Flamme der Laterne im Ganzbild. */ const FLAMME: P = [323, 741];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };

/** Eisblumen: Farnwedel aus Kristallen wachsen vom Rand ins Bild. Alle Striche liegen fertig in einer Liste mit ihrer Zeit, gezeichnet wird nur, was neu dazukommt. */
class Eisblumen {
  private s: [number, number, number, number, number, number][] = []; private c: HTMLCanvasElement; private g: Ctx; private n = 0;
  constructor() {
    [this.c, this.g] = blatt(W, H); let k = 0; const z = () => zf(++k, 3);
    const wedel = (x: number, y: number, w: number, l: number, t: number, br: number, tief: number): void => {
      const n = Math.max(3, Math.round(l / 13)), b = (z() - .5) * .05; let a = w;
      for (let i = 0; i < n; i++) {
        const u = i / n, nx = x + Math.cos(a) * l / n, ny = y + Math.sin(a) * l / n; this.s.push([x, y, nx, ny, t, br * (1 - .75 * u)]); x = nx; y = ny; a += b + (z() - .5) * .07; t += .010 + .006 * tief;
        if (tief < 2 && i > 0) for (const s of [-1, 1]) if (z() < .86) wedel(x, y, a + s * (.86 + .22 * z()), l * (tief ? .26 : .36) * (1 - u * .85) * (.6 + .6 * z()), t + .012, br * .55 * (1 - .5 * u), tief + 1);
      }
    };
    for (let i = 0; i < 26; i++) { const seite = i % 4, q = z(), [x, y, w] = seite === 0 ? [q * W, -6, Math.PI / 2] : seite === 1 ? [q * W, H + 6, -Math.PI / 2] : seite === 2 ? [-6, q * H, 0] : [W + 6, q * H, Math.PI], ecke = Math.abs((seite < 2 ? q : .5) - .5) * 2; wedel(x!, y!, w! + (z() - .5) * .9 + (seite === 0 ? 1 : seite === 1 ? -1 : 0) * (.5 - q) * -1.1, (110 + 190 * z()) * (.75 + .6 * ecke), z() * .22, 2.6, 0); }
    this.s.sort((a, b) => a[4] - b[4]);
  }
  /** `bis`: gewachsene Zeit in Sekunden, k: Deckkraft. */
  male(g: Ctx, bis: number, k: number): void {
    const o = this.g; if (this.n && this.s[this.n - 1]![4] > bis) { o.clearRect(0, 0, W, H); this.n = 0; } o.lineCap = 'round';
    for (; this.n < this.s.length && this.s[this.n]![4] <= bis; this.n++) { const [a, b, c, d, , w] = this.s[this.n]!; o.strokeStyle = `rgba(${150 + 90 * zf(this.n, 1)},${206 + 40 * zf(this.n, 1)},255,${.34 + .5 * zf(this.n, 7)})`; o.lineWidth = w; o.beginPath(); o.moveTo(a, b); o.lineTo(c, d); o.stroke(); }
    if (k <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = k * .30; g.filter = 'blur(7px)'; g.drawImage(this.c, 0, 0); g.filter = 'none'; g.globalAlpha = k * .8; g.drawImage(this.c, 0, 0); g.restore();
  }
}
/** Schnee in drei Tiefen, die nächste unscharf und schnell. */
function schnee(g: Ctx, t: number, n: number, k: number, saat = 0): void {
  g.save(); for (let i = 0; i < n; i++) { const z = zf(i, saat + 1), nah = z > .9, r = nah ? 7 + 9 * zf(i, 5) : 1 + 2.6 * z, v = nah ? 260 : 50 + 90 * z, y = (zf(i, saat + 2) * 1.2 * H + t * v) % (H * 1.2) - H * .1, x = ((zf(i, saat + 3) * 1.2 * W - t * v * .32 + 22 * Math.sin(t * (.8 + z) + i)) % (W * 1.2) + W * 1.2) % (W * 1.2) - W * .1; g.globalAlpha = k * (nah ? .16 : .25 + .5 * z);
    if (nah) { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, '#dcefff'); f.addColorStop(1, 'rgba(200,228,255,0)'); g.fillStyle = f; } else g.fillStyle = '#dcefff'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.restore();
}
async function baue(): Promise<Einstellung[]> {
  const [nah, ganz, dorf, geht] = await Promise.all((['nah', 'ganz', 'dorf', 'geht'] as const).map(n => ladeBild(BILD['p_intro_frost_' + n]!))) as [HTMLImageElement, HTMLImageElement, HTMLImageElement, HTMLImageElement]; for (const b of [nah, ganz]) feiner.set(b, b.width / 768); for (const b of [dorf, geht]) feiner.set(b, dorf.width / 2000);
  const film = new Augenfilm(1920, 560, false, FROST_AUGEN), faden = new Augenfilm(64, 64, true, FROST_AUGEN), [streif, so] = blatt(1920, 560), eis = new Eisblumen(), puls = (t: number) => .88 + .12 * Math.sin(t * 2.6);
  const RI = 60, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', FROST_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .3); v.addColorStop(0, 'rgba(2,10,34,.55)'); v.addColorStop(1, 'rgba(2,10,34,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); ig.fillStyle = '#fff'; for (const [x, y, r] of [[-.40, .12, .13], [.42, .34, .08]] as const) { ig.beginPath(); ig.ellipse(x * RI, y * RI, r * RI, r * 1.25 * RI, .3, 0, TAU); ig.fill(); } }
  const augen = (g: Ctx, L: Lage, t: number, A: Auge[], stark: number) => { for (const a of A) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s, k = puls(t); g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(a.w); g.drawImage(iris, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore();
    schein(g, X, Y + R * .3, R * 3.4, LICHT, .40 * k * stark); schein(g, X, Y + R * .3, R * 1.1, KERN, .24 * k * stark, .7);
    g.save(); g.translate(X + a.s * R * .7, Y + R * .1); faden.faeden(g, { zu: 0, x: -a.s * .95, y: 0, pup: 1, dreh: 0 }, t, 1, k * .7 * stark, FARBE, 0, 56, [{ x: 0, y: 0, s: a.s, R: R * 1.1 }]); g.restore(); } };
  const dunst = (g: Ctx, t: number, y: number, h: number, k: number, v: number) => nebel(g, t, y, h, k, v, NEBEL);
  /** Die Flamme atmet: ein schmaler heller Kern, der steigt und sich neigt, um die gemalte Flamme herum. */
  const flamme = (g: Ctx, L: Lage, t: number, k: number, ort: P = FLAMME) => { const [x, y] = L.p(...ort), s = L.s; schein(g, x, y, 150 * s, LICHT, .34 * k); schein(g, x, y, 46 * s, KERN, .34 * k); for (let i = 0; i < 5; i++) { const u = (t * 1.5 + i / 5) % 1, b = Math.sin(t * 5 + i * 2) * 2.4 * u; schein(g, x + b * s, y - (2 + 20 * u) * s, (9 - 6 * u) * s, KERN, .40 * k * Math.sin(Math.PI * u), .5); } };
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); eis.male(g, .02 + .52 * sanft(.1, 1, u), .75); } },
    { s: .8, ein: 'schnitt', male(g, t, u) { const s = 3.9 + .14 * u, L = lage(FLAMME[0], FLAMME[1] - 6, W * .5, H * .52, s), hoch = Math.exp(-(((u - .16) / .16) ** 2)); g.fillStyle = '#02040a'; g.fillRect(0, 0, W, H); male(g, ganz, L); flamme(g, L, t, .62 + .85 * hoch); rand(g, .7, NACHT); dunst(g, t, H * .72, H * .5, .26, 50); schnee(g, t, 46, .8, 4); eis.male(g, .54 + .10 * u, .62 * (1 - sanft(.35, 1, u))); } },
    { s: 1.35, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 2.7 * Math.pow(1.22 / 2.7, u), L = lage(384 - 20 * (1 - u), 560 - 40 * u, W * .5, H * .50, s); g.fillStyle = '#02040a'; g.fillRect(0, 0, W, H); seiten(g, nah, L, 90); breit(g, nah, L, 90); augen(g, L, t, AUGEN, 1);
      // Das Licht läuft über die Krone, eine Zacke nach der anderen
      ZACKEN.forEach(([x, y], i) => { const v = q - .30 - i * .055, k = v < 0 ? 0 : Math.min(1, v / .03) * Math.exp(-v * 5.5), [X, Y] = L.p(x, y + 26); if (k > .02) { schein(g, X, Y, 120 * L.s, LICHT, .42 * k); schein(g, X, Y, 34 * L.s, KERN, .8 * k); } });
      rand(g, .5, NACHT); dunst(g, t, H * .74, H * .46, .28, 46); schnee(g, t, 70, .8, 9); } },
    { s: 2.5, ein: 'dunkel', kurz: { s: 1.5, ab: 1 }, male(g, t, u) { const L = lage(1000, 562, W * .5, H * .5, .968 + .022 * u), an = sanft(.16, .46, u), hoch = Math.exp(-(((u - .42) / .09) ** 2)), aus = 1 - sanft(.36, .50, u);
      g.fillStyle = '#02040a'; g.fillRect(0, 0, W, H); male(g, dorf, L); g.fillStyle = `rgba(2,5,12,${.62 - .44 * an})`; g.fillRect(0, 0, W, H);
      // Das letzte warme Fenster flackert und geht aus, sobald sein Licht es erreicht
      if (aus > .01) { const k = aus * (.86 + .10 * Math.sin(t * 9) + .06 * Math.sin(t * 23)), [x, y] = L.p(425, 492); g.save(); g.globalCompositeOperation = 'lighter'; const v = g.createRadialGradient(x, y + 24, 4, x, y + 24, 96); v.addColorStop(0, `rgba(255,176,84,${.95 * k})`); v.addColorStop(1, `rgba(176,70,16,${.55 * k})`); g.fillStyle = v; for (const m of SCHEIBEN) { g.beginPath(); for (const q of m) g.lineTo(...L.p(...q)); g.closePath(); g.fill(); } g.restore(); schein(g, x, y, 190, [255, 130, 44], .30 * k); schein(g, x + 20, y + 260, 170, [255, 120, 40], .10 * k); }
      // Er kommt näher: Die Figur wächst aus den Füßen heraus, mit zwei Schritten Gewicht
      const s = L.s * (.962 + .075 * u), [fx, fy] = L.p(...FUESSE), F = lage(FUESSE[0], FUESSE[1], fx, fy + 12 * u - 3.5 * Math.abs(Math.sin(u * TAU)), s), licht = F.p(...FLAMME_DORF);
      schein(g, licht[0], licht[1], 760, LICHT, .10 + .10 * an + .22 * hoch); schein(g, licht[0], fy, 420, LICHT, .10 * an + .16 * hoch); male(g, geht, lage(0, 0, ...F.p(...ECKE), s));
      flamme(g, F, t, .55 + .35 * an + .75 * hoch, FLAMME_DORF); augen(g, F, t, AUGEN_DORF, .8);
      seite(g, W * .60, .30 + .50 * sanft(.44, .64, u), NACHT); rand(g, .34, NACHT); dunst(g, t, H * .84, H * .30, .24, 36); schnee(g, t, 90, .85, 15); eis.male(g, .30 * sanft(.42, .85, u), .5); name(g, '', 'Väterchen Frost', sanft(.52, .70, u), [70, 170, 255], '#e6f3ff'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_FROST: Intro = { id: 'frost', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
